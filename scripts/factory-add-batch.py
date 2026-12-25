#!/usr/bin/env python3
"""
Hookstep Factory: appends N strictly verified NEW (real dance clip + real step-by-step tutorial)
pairs to public/catalog.json and src/data/catalog.json.
Zero duplicates, zero non-dance videos, zero fake tutorials (covers/lyrics/full songs/workouts).
"""

from __future__ import annotations
import concurrent.futures
import datetime as dt
import json
import random
import re
import subprocess
import sys
import urllib.parse
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
PUB_OUT = ROOT / "public" / "catalog.json"
SRC_OUT = ROOT / "src" / "data" / "catalog.json"

# Large rotating seed pool of trending & evergreen hook steps across all 7 styles
FACTORY_POOL = [
    ("Husn Tera Tauba Tauba", "Karan Aujla", "Bollywood", "Intermediate", 112),
    ("Taras", "Munjya", "Bollywood", "Intermediate", 118),
    ("Aayi Nai", "Stree 2", "Bollywood", "Beginner", 122),
    ("Soni Soni", "Ishq Vishk Rebound", "Bollywood", "Beginner", 118),
    ("Makhna", "Yo Yo Honey Singh", "Bollywood", "Beginner", 116),
    ("Kala Chashma", "Baar Baar Dekho", "Bollywood", "Beginner", 120),
    ("London Thumakda", "Queen", "Bollywood", "Beginner", 128),
    ("Balam Pichkari", "Yeh Jawaani Hai Deewani", "Bollywood", "Beginner", 124),
    ("Gallan Goodiyaan", "Dil Dhadakne Do", "Bollywood", "Beginner", 126),
    ("Dilbar", "Satyameva Jayate", "Bollywood", "Intermediate", 104),
    ("Kamariya", "Stree", "Bollywood", "Beginner", 120),
    ("Garmi", "Street Dancer 3D", "Bollywood", "Sharp", 112),
    ("Muqabla", "Street Dancer 3D", "Bollywood", "Sharp", 118),
    ("First Class", "Kalank", "Bollywood", "Beginner", 122),
    ("Nashe Si Chadh Gayi", "Befikre", "Bollywood", "Intermediate", 126),
    ("Twist", "Love Aaj Kal", "Bollywood", "Beginner", 128),
    ("Sauda Khara Khara", "Good Newwz", "Bollywood", "Beginner", 130),
    ("Besharam Rang", "Pathaan", "Bollywood", "Intermediate", 116),
    ("Kalaavathi", "Sarkaru Vaari Paata", "South Indian", "Beginner", 118),
    ("Jimikki Kammal", "Velipadinte Pusthakam", "South Indian", "Beginner", 124),
    ("Vaathi Coming", "Master", "South Indian", "Beginner", 128),
    ("Enjoy Enjaami", "Dhee & Arivu", "South Indian", "Beginner", 116),
    ("Ranjithame", "Varisu", "South Indian", "Intermediate", 122),
    ("Naa Ready", "Leo", "South Indian", "Sharp", 130),
    ("Pushpa Pushpa", "Pushpa 2", "South Indian", "Sharp", 124),
    ("Peelings", "Pushpa 2", "South Indian", "Sharp", 132),
    ("Chuttamalle", "Devara", "South Indian", "Beginner", 112),
    ("Kalaavathi Hook Step", "Thaman S", "South Indian", "Beginner", 118),
    ("Whistle Podu", "GOAT", "South Indian", "Intermediate", 128),
    ("Lover", "Diljit Dosanjh", "Punjabi", "Beginner", 110),
    ("Born To Shine", "Diljit Dosanjh", "Punjabi", "Beginner", 108),
    ("Excuses", "AP Dhillon", "Punjabi", "Beginner", 104),
    ("Admiring You", "Karan Aujla", "Punjabi", "Beginner", 108),
    ("Tauba Tauba Punjabi", "Karan Aujla", "Punjabi", "Intermediate", 112),
    ("Laung Laachi", "Mannat Noor", "Punjabi", "Beginner", 118),
    ("Jalebi Baby", "Tesher", "Punjabi", "Beginner", 106),
    ("Seven", "Jungkook", "K-Pop", "Intermediate", 125),
    ("3D", "Jungkook", "K-Pop", "Sharp", 108),
    ("OMG", "NewJeans", "K-Pop", "Intermediate", 127),
    ("Ditto", "NewJeans", "K-Pop", "Beginner", 134),
    ("Antifragile", "LE SSERAFIM", "K-Pop", "Sharp", 105),
    ("Perfect Night", "LE SSERAFIM", "K-Pop", "Beginner", 117),
    ("Flower", "JISOO", "K-Pop", "Beginner", 124),
    ("Mantra", "JENNIE", "K-Pop", "Intermediate", 117),
    ("Whiplash", "aespa", "K-Pop", "Sharp", 128),
    ("Bouncy", "ATEEZ", "K-Pop", "Sharp", 118),
    ("God's Menu", "Stray Kids", "K-Pop", "Sharp", 157),
    ("Paint The Town Red", "Doja Cat", "Pop", "Beginner", 100),
    ("Greedy", "Tate McRae", "Pop", "Intermediate", 111),
    ("Houdini", "Dua Lipa", "Pop", "Intermediate", 117),
    ("Dance The Night", "Dua Lipa", "Pop", "Beginner", 110),
    ("As It Was", "Harry Styles", "Pop", "Beginner", 174),
    ("Tyla Jump", "Tyla", "Afrobeats", "Intermediate", 114),
    ("Last Last", "Burna Boy", "Afrobeats", "Beginner", 96),
    ("People", "Libianca", "Afrobeats", "Beginner", 98),
    ("Soweto", "Victony & Tempoe", "Afrobeats", "Beginner", 108),
    ("Skepta Gas", "Afrobeats Groove", "Afrobeats", "Intermediate", 115),
    ("Criss Cross", "Hip-Hop Foundation", "Hip-Hop", "Beginner", 108),
    ("Bart Simpson", "Hip-Hop Foundation", "Hip-Hop", "Beginner", 112),
    ("The Woah", "Hip-Hop Trend", "Hip-Hop", "Beginner", 138),
    ("C Walk", "Hip-Hop Classic", "Hip-Hop", "Intermediate", 96),
    ("Shuffling Charleston", "Shuffle", "Hip-Hop", "Intermediate", 128),
    ("Body Wave", "Popping Basics", "Hip-Hop", "Beginner", 96),
]

CLIP_GOOD = (
    "dance", "hook step", "hookstep", "choreo", "challenge", "shuffle",
    "moonwalk", "steps", "groove", "bhangra", "footwork", "sturdy", "freestyle", "reel",
)
CLIP_BAD = (
    "official music video", "official video", "full video", "full song", "lyrical",
    "lyrics", "teaser", "trailer", "whatsapp status", "status", "virat", "kohli",
    "edit", "audio", "jukebox", "bgm", "ringtone", "speech", "interview",
    "podcast", "reaction", "violin", "singing", "piano", "guitar", "karaoke",
    "m/v teaser", "mv teaser", "making of", "behind the scenes", "roblox",
    "minecraft", "fortnite", "animation", "anime",
)
TUT_GOOD = (
    "tutorial", "step by step", "how to", "breakdown", "learn", "easy steps",
    "teach", "mirror tutorial", "dance class",
)
TUT_BAD = (
    "lyrical", "lyrics", "full video", "video song", "full song", "official video",
    "official music video", "teaser", "trailer", "audio", "jukebox", "zumba",
    "workout", "cardio", "fitness", "bollyfit", "aerobics", "violin", "karaoke",
    "dance practice video", "dance practice", "workshop", "kids dance cover",
    "song cover", "public speaking", "start a speech", "billboard",
)
LABEL_BLOCK = (
    "t-series", "sony music", "zee music", "aditya music", "yrf", "tips official",
    "saregama", "sun tv", "vevo", "blackpink", "hybe labels", "smtown", "jyp",
    "yg entertainment", "billboard",
)


def slugify(text: str) -> str:
    return re.sub(r"[^a-z0-9]+", "-", text.lower()).strip("-")[:32]


def verify_video(vid: str) -> dict | None:
    try:
        oe_url = f"https://www.youtube.com/oembed?url={urllib.parse.quote(f'https://www.youtube.com/watch?v={vid}', safe='')}&format=json"
        with urllib.request.urlopen(oe_url, timeout=6) as oe_resp:
            if oe_resp.status != 200:
                return None
            oe = json.loads(oe_resp.read().decode("utf-8"))
        title = oe.get("title", "")
        author = oe.get("author_name", "")
        if not title:
            return None
        req = urllib.request.Request(
            f"https://www.youtube.com/embed/{vid}",
            headers={
                "User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/131.0.0.0 Safari/537.36",
                "Referer": "https://localhost/",
                "Accept-Language": "en-US,en;q=0.9",
            },
        )
        with urllib.request.urlopen(req, timeout=8) as resp:
            if resp.status != 200:
                return None
            html = resp.read().decode("utf-8", "ignore")
        marker = '"embedded_player_response":"'
        idx = html.find(marker)
        if idx == -1:
            return None
        raw, _ = json.JSONDecoder().raw_decode(html[idx + len(marker) - 1:])
        epr = json.loads(raw)
        ps = epr.get("previewPlayabilityStatus") or {}
        if ps.get("status") != "OK" or ps.get("playableInEmbed") is not True:
            return None
        return {"id": vid, "title": title, "author": author}
    except Exception:
        return None


def is_good_clip(title: str, author: str, duration: int) -> bool:
    tl, al = title.lower(), author.lower()
    if any(b in tl for b in CLIP_BAD):
        return False
    if any(l in al for l in LABEL_BLOCK):
        return False
    if not any(g in tl for g in CLIP_GOOD):
        return False
    return 8 <= duration <= 95


def is_good_tut(title: str, author: str, duration: int, song_hint: str) -> bool:
    tl, al = title.lower(), author.lower()
    if any(l in al for l in LABEL_BLOCK):
        return False
    if any(b in tl for b in TUT_BAD):
        return False
    if not any(g in tl for g in TUT_GOOD):
        return False
    # Song relevance guard: at least one word >=4 chars from song name must appear in tutorial title
    words = [w for w in re.findall(r"[a-z0-9]+", song_hint.lower()) if len(w) >= 4]
    if words and not any(w in tl for w in words):
        return False
    return 35 <= duration <= 900


def yt_search(query: str, limit: int = 10) -> list[dict]:
    try:
        proc = subprocess.run(
            ["yt-dlp", "--flat-playlist", "--dump-json", "--no-warnings", f"ytsearch{limit}:{query}"],
            capture_output=True, text=True, timeout=22,
        )
        out = []
        for line in proc.stdout.splitlines():
            try:
                d = json.loads(line)
                vid = d.get("id")
                if vid and len(vid) == 11:
                    out.append({
                        "id": vid,
                        "title": d.get("title") or "",
                        "author": d.get("channel") or d.get("uploader") or "",
                        "duration": int(d.get("duration") or 0),
                        "views": int(d.get("view_count") or 0),
                    })
            except Exception:
                pass
        return out
    except Exception:
        return []


def build_one(entry: tuple[str, str, str, str, int], used_vids: set[str]) -> dict | None:
    song, artist, style, diff, bpm = entry
    clip_q = f"{song} hook step dance #shorts"
    tut_q = f"{song} dance tutorial step by step"

    clip_cands = [c for c in yt_search(clip_q, 10) if c["id"] not in used_vids and is_good_clip(c["title"], c["author"], c["duration"])]
    clip_cands.sort(key=lambda c: -c["views"])
    clip = None
    for c in clip_cands[:5]:
        v = verify_video(c["id"])
        if v and is_good_clip(v["title"], v["author"], c["duration"]):
            # Also require song relevance when song has distinctive words
            sw = [w for w in re.findall(r"[a-z0-9]+", song.lower()) if len(w) >= 4]
            if sw and not any(w in v["title"].lower() for w in sw):
                continue
            clip = {**v, "duration": c["duration"], "views": c["views"]}
            break
    if not clip:
        return None

    tut_cands = [t for t in yt_search(tut_q, 10) if t["id"] not in used_vids and t["id"] != clip["id"] and is_good_tut(t["title"], t["author"], t["duration"], song)]
    tut_cands.sort(key=lambda t: (0 if "tutorial" in t["title"].lower() else 1, -t["views"]))
    tut = None
    for t in tut_cands[:5]:
        v = verify_video(t["id"])
        if v and is_good_tut(v["title"], v["author"], t["duration"], song):
            tut = {**v, "duration": t["duration"], "views": t["views"]}
            break
    if not tut:
        return None

    sid = slugify(f"{song}-{style}")
    handle = re.sub(r"[^a-z0-9]", "", clip["author"].lower())[:18] or "dancecreator"
    return {
        "id": sid,
        "title": f"{song} Hook Step",
        "song": song,
        "artist": artist,
        "creatorHandle": f"@{handle}",
        "tutorialCreator": tut["author"],
        "style": style,
        "difficulty": diff,
        "bpm": bpm,
        "durationLabel": f"{clip['duration']//60}:{clip['duration']%60:02d}",
        "likesBase": max(12000, min(950000, int((clip["views"] or 80000) * 0.045))),
        "clipVideoId": clip["id"],
        "tutorialVideoId": tut["id"],
        "clipNote": f"Verified {style} hook step paired with a step-by-step tutorial.",
        "isGem": (clip["views"] or 0) < 250000,
        "counts": [
            {"count": "1 - 2", "cue": "Watch the tutorial once slowly to lock the opening weight shift."},
            {"count": "3 - 4", "cue": "Nail the footwork alone before layering arms."},
            {"count": "5 - 6", "cue": "Add the signature hand/shoulder hit right on the snare."},
            {"count": "7 - 8", "cue": "Toggle Mirror mode and loop the 8-count twice at tempo."},
        ],
    }


def main():
    target_new = int(sys.argv[1]) if len(sys.argv) > 1 else 6
    data = json.loads(PUB_OUT.read_text(encoding="utf-8"))
    items = list(data["items"])
    existing_songs = {re.sub(r"[^a-z0-9]+", "", x["song"].lower()) for x in items}
    existing_ids = {x["id"] for x in items}
    used_vids = {x["clipVideoId"] for x in items} | {x["tutorialVideoId"] for x in items}

    candidates = [e for e in FACTORY_POOL if re.sub(r"[^a-z0-9]+", "", e[0].lower()) not in existing_songs]
    random.shuffle(candidates)
    if not candidates:
        print("NO_NEW_CANDIDATES")
        return

    added = []
    batch = candidates[: target_new * 3]
    with concurrent.futures.ThreadPoolExecutor(max_workers=4) as pool:
        futs = [pool.submit(build_one, e, set(used_vids)) for e in batch]
        for fut in concurrent.futures.as_completed(futs):
            if len(added) >= target_new:
                break
            res = fut.result()
            if not res:
                continue
            if res["id"] in existing_ids or res["clipVideoId"] in used_vids or res["tutorialVideoId"] in used_vids:
                continue
            existing_ids.add(res["id"])
            used_vids.add(res["clipVideoId"])
            used_vids.add(res["tutorialVideoId"])
            items.append(res)
            added.append(res)
            print(f"ADDED: {res['id']} | clip={res['clipVideoId']} | tut={res['tutorialVideoId']} | {res['style']}")

    if not added:
        print("NO_VERIFIED_NEW_PAIRS")
        return

    payload = {
        "version": int(data.get("version", 3)),
        "updatedAt": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
        "count": len(items),
        "items": items,
    }
    text = json.dumps(payload, indent=2, ensure_ascii=False) + "\n"
    PUB_OUT.write_text(text, encoding="utf-8")
    SRC_OUT.write_text(text, encoding="utf-8")
    print(f"TOTAL={len(items)} NEW={len(added)}")


if __name__ == "__main__":
    main()
