#!/usr/bin/env python3
"""
Strictly clean & refresh Hookstep catalog:
- Every CLIP must be an actual short dance video (no official MVs, teasers, edits, status, lyrics).
- Every TUTORIAL must explicitly be a step-by-step tutorial (no covers, full songs, lyrical, Zumba, workouts).
- Every video ID must return status=OK, playableInEmbed=true, and valid oEmbed title.
- Drops any song that lacks BOTH a verified real dance clip AND a verified real tutorial.
"""

from __future__ import annotations
import concurrent.futures
import datetime as dt
import json
import re
import subprocess
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB_OUT = ROOT / "public" / "catalog.json"
SRC_OUT = ROOT / "src" / "data" / "catalog.json"

CLIP_GOOD = (
    "dance", "hook step", "hookstep", "choreo", "challenge", "shuffle",
    "moonwalk", "steps", "groove", "bhangra", "footwork", "sturdy", "freestyle", "reel",
)
CLIP_BAD = (
    "official music video", "official video", "full video", "full song", "lyrical",
    "lyrics", "teaser", "trailer", "whatsapp status", "status", "virat", "kohli",
    "edit", "audio", "jukebox", "bgm", "ringtone", "speech", "interview",
    "podcast", "reaction", "violin", "singing", "piano", "guitar", "karaoke",
    "mirrored tutorial", "m/v teaser", "mv teaser", "making of", "behind the scenes",
    "live concert", "miss india",
)
TUT_GOOD = (
    "tutorial", "step by step", "how to", "breakdown", "learn", "easy steps",
    "teach", "slowed", "explain", "mirror tutorial", "dance class",
)
TUT_BAD = (
    "lyrical", "lyrics", "full video", "video song", "full song", "official video",
    "official music video", "teaser", "trailer", "audio", "jukebox", "zumba",
    "workout", "cardio", "fitness", "bollyfit", "aerobics", "violin", "karaoke",
    "dance practice video", "dance practice", "workshop", "kids dance cover",
    "wedding choreography", "song cover",
)
# Official music label channels rarely post step-by-step tutorials (usually full songs)
LABEL_BLOCK = (
    "t-series", "sony music", "zee music", "aditya music", "yrf", "tips official",
    "saregama", "sun tv", "vevo", "blackpink", "hybe labels", "smtown", "jyp",
    "yg entertainment",
)


def fetch_oembed_and_embed(vid: str) -> dict | None:
    try:
        oe_url = f"https://www.youtube.com/oembed?url={urllib.parse.quote(f'https://www.youtube.com/watch?v={vid}', safe='')}&format=json"
        oe = json.loads(urllib.request.urlopen(oe_url, timeout=6).read().decode("utf-8"))
        title = oe.get("title", "")
        author = oe.get("author_name", "")
        if not title:
            return None
        req = urllib.request.Request(
            f"https://www.youtube.com/watch?v={vid}",
            headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "Accept-Language": "en-US,en;q=0.9"},
        )
        html = urllib.request.urlopen(req, timeout=8).read().decode("utf-8", "ignore")
        if '"playableInEmbed":true' not in html or '"status":"OK"' not in html:
            return None
        return {"id": vid, "title": title, "author": author}
    except Exception:
        return None


def is_good_clip(title: str, author: str, duration: int) -> bool:
    tl = title.lower()
    al = author.lower()
    if any(b in tl for b in CLIP_BAD):
        return False
    if any(l in al for l in ("vevo", "t-series", "sony music", "zee music", "aditya music", "yrf", "tips official", "saregama", "sun tv")):
        return False
    if not any(g in tl for g in CLIP_GOOD):
        return False
    # Reject official full music video lengths when titled just song name
    if duration > 105:
        return False
    return True


def is_good_tutorial(title: str, author: str, duration: int) -> bool:
    tl = title.lower()
    al = author.lower()
    if any(l in al for l in LABEL_BLOCK):
        return False
    if any(b in tl for b in TUT_BAD):
        return False
    if "dance cover" in tl and "tutorial" not in tl and "learn" not in tl and "step by step" not in tl:
        return False
    # Must explicitly state it teaches / breaks down the dance
    if not any(g in tl for g in TUT_GOOD):
        return False
    if "#shorts" in tl and duration and duration < 45 and "step by step" not in tl and "tutorial" not in tl:
        return False
    if duration and duration > 1200:
        return False
    return True


def yt_search(query: str, limit: int = 12) -> list[dict]:
    try:
        proc = subprocess.run(
            ["yt-dlp", "--flat-playlist", "--dump-json", "--no-warnings", f"ytsearch{limit}:{query}"],
            capture_output=True, text=True, timeout=22,
        )
        rows = []
        for line in proc.stdout.splitlines():
            try:
                d = json.loads(line)
                vid = d.get("id")
                if vid and len(vid) == 11:
                    rows.append({
                        "id": vid,
                        "title": d.get("title") or "",
                        "author": d.get("channel") or d.get("uploader") or "",
                        "duration": int(d.get("duration") or 0),
                        "views": int(d.get("view_count") or 0),
                    })
            except Exception:
                pass
        return rows
    except Exception:
        return []


def find_replacement_clip(item: dict, used: set[str]) -> dict | None:
    song = item["song"]
    for q in [f"{song} hook step dance #shorts", f"{song} dance challenge #shorts", f"{song} dance cover shorts"]:
        cands = yt_search(q, limit=12)
        cands = [c for c in cands if c["id"] not in used and is_good_clip(c["title"], c["author"], c["duration"])]
        cands.sort(key=lambda c: (0 if 10 <= c["duration"] <= 70 else 1, -c["views"]))
        for c in cands[:6]:
            meta = fetch_oembed_and_embed(c["id"])
            if meta and is_good_clip(meta["title"], meta["author"], c["duration"]):
                return {**meta, "duration": c["duration"], "views": c["views"]}
    return None


def find_replacement_tut(item: dict, used: set[str]) -> dict | None:
    song = item["song"]
    for q in [f"{song} hook step dance tutorial", f"{song} dance tutorial step by step", f"{song} dance tutorial mirrored slow"]:
        cands = yt_search(q, limit=12)
        cands = [c for c in cands if c["id"] not in used and is_good_tutorial(c["title"], c["author"], c["duration"])]
        # Prefer dedicated tutorials 60s–600s over tiny clips or huge compilations
        cands.sort(key=lambda c: (0 if 55 <= c["duration"] <= 600 else 1, 0 if "tutorial" in c["title"].lower() else 1, -c["views"]))
        for c in cands[:6]:
            meta = fetch_oembed_and_embed(c["id"])
            if meta and is_good_tutorial(meta["title"], meta["author"], c["duration"]):
                return {**meta, "duration": c["duration"], "views": c["views"]}
    return None


def process_item(item: dict, used_snapshot: set[str]) -> tuple[dict | None, str]:
    it = dict(item)
    clip_meta = fetch_oembed_and_embed(it["clipVideoId"])
    tut_meta = fetch_oembed_and_embed(it["tutorialVideoId"])

    def parse_dur(lbl: str) -> int:
        try:
            m, s = lbl.split(":")
            return int(m) * 60 + int(s)
        except Exception:
            return 30

    clip_ok = bool(clip_meta and is_good_clip(clip_meta["title"], clip_meta["author"], parse_dur(it.get("durationLabel", "0:30"))))
    tut_ok = bool(tut_meta and is_good_tutorial(tut_meta["title"], tut_meta["author"], 180))

    changed = []
    local_used = set(used_snapshot)

    if not clip_ok:
        rep = find_replacement_clip(it, local_used)
        if not rep:
            return None, f"DROP {it['id']} (no valid dance clip)"
        it["clipVideoId"] = rep["id"]
        it["durationLabel"] = f"{rep['duration']//60}:{rep['duration']%60:02d}" if rep["duration"] > 0 else "0:30"
        handle = re.sub(r"[^a-z0-9]", "", rep["author"].lower())[:18] or "dancecreator"
        it["creatorHandle"] = f"@{handle}"
        it["likesBase"] = max(12000, min(950000, int((rep["views"] or 80000) * 0.045)))
        local_used.add(rep["id"])
        clip_meta = rep
        changed.append("CLIP")

    if not tut_ok:
        rep = find_replacement_tut(it, local_used | {it["clipVideoId"]})
        if not rep:
            return None, f"DROP {it['id']} (no real step-by-step tutorial)"
        it["tutorialVideoId"] = rep["id"]
        it["tutorialCreator"] = rep["author"]
        changed.append("TUT")

    # Clean empty handle
    if not it.get("creatorHandle") or it["creatorHandle"] == "@":
        handle = re.sub(r"[^a-z0-9]", "", (clip_meta["author"] if clip_meta else "").lower())[:18] or "dancecreator"
        it["creatorHandle"] = f"@{handle}"

    tag = f"FIXED({','.join(changed)})" if changed else "KEPT"
    return it, f"{tag:16s} {it['id']:22s} | CLIP: {clip_meta['title'][:38]:38s} | TUT: {(tut_meta['title'] if 'TUT' not in changed else it['tutorialCreator'] + ' tut')[:38]}"


def main():
    raw = json.loads(PUB_OUT.read_text(encoding="utf-8"))
    items = raw["items"]
    used_all = {x["clipVideoId"] for x in items} | {x["tutorialVideoId"] for x in items}
    # Allow keeping valid existing IDs while checking replacements against everything else
    print(f"Strictly auditing & repairing {len(items)} pairs...")
    cleaned = []
    seen_ids = set()
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futs = [pool.submit(process_item, it, set()) for it in items]
        for fut in concurrent.futures.as_completed(futs):
            res, msg = fut.result()
            print(" ", msg)
            if not res:
                continue
            if res["clipVideoId"] in seen_ids or res["tutorialVideoId"] in seen_ids:
                continue
            seen_ids.add(res["clipVideoId"])
            seen_ids.add(res["tutorialVideoId"])
            cleaned.append(res)

    payload = {
        "version": 3,
        "updatedAt": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
        "count": len(cleaned),
        "items": cleaned,
    }
    text = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
    PUB_OUT.write_text(text, encoding="utf-8")
    SRC_OUT.write_text(text, encoding="utf-8")
    print(f"\nSaved {len(cleaned)} strictly verified (real dance + real tutorial) pairs!")


if __name__ == "__main__":
    main()
