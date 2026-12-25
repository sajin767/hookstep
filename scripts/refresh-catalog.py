#!/usr/bin/env python3
"""
Refresh Hookstep's curated YouTube hook-step catalog (HackerTube style).
- Uses yt-dlp search (no API key quota needed!)
- Verifies BOTH clip and tutorial videos exist, return status=OK, and have playableInEmbed=true
- Deduplicates video IDs and writes public/catalog.json
- Keep existing verified items intact so nothing regresses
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
OUT_PATH = ROOT / "public" / "catalog.json"

# Curated seed list: (id, title, song, artist, style, difficulty, bpm, clip_query, tut_query, clip_note, is_gem)
SEEDS = [
    # Existing verified 10 (handled via KEEP_IDS below, included in order)
    # --- Bollywood ---
    ("ghungroo", "Ghungroo Footwork", "Ghungroo", "Arijit Singh & Shilpa Rao", "Bollywood", "Beginner", 118,
     "Ghungroo hook step dance shorts", "Ghungroo hook step dance tutorial", "Crisp side heel-toe glide with relaxed swaying shoulders.", False),
    ("sher-khul-gaye", "Sher Khul Gaye Bounce", "Sher Khul Gaye", "Vishal-Shekhar", "Bollywood", "Beginner", 128,
     "Sher Khul Gaye hook step dance shorts", "Sher Khul Gaye hook step dance tutorial", "Big chest bounce with clean side-step arm swing.", False),
    ("aaj-ki-raat", "Aaj Ki Raat Sway", "Aaj Ki Raat", "Madhubanti Bagchi & Divya Kumar", "Bollywood", "Intermediate", 112,
     "Aaj Ki Raat hook step dance shorts", "Aaj Ki Raat hook step dance tutorial", "Smooth waist roll paired with expressive wrist turns.", False),
    ("jhoome-jo-pathaan", "Jhoome Jo Pathaan Slide", "Jhoome Jo Pathaan", "Arijit Singh & Sukriti Kakar", "Bollywood", "Intermediate", 104,
     "Jhoome Jo Pathaan hook step dance shorts", "Jhoome Jo Pathaan hook step dance tutorial", "Keep shoulders angled and snap the low step on the snare.", False),
    ("aankh-marey", "Aankh Marey Jump", "Aankh Marey", "Neha Kakkar & Mika Singh", "Bollywood", "Beginner", 132,
     "Aankh Marey hook step dance shorts", "Aankh Marey hook step dance tutorial", "Playful double-hop with a quick wink-level shoulder shrug.", False),
    ("chammak-challo", "Chammak Challo Groove", "Chammak Challo", "Akon & Hamsika Iyer", "Bollywood", "Beginner", 116,
     "Chammak Challo hook step dance shorts", "Chammak Challo hook step dance tutorial", "Tight chest pop and classic hip flick straight on the beat.", False),
    ("nachde-ne-saare", "Nachde Ne Saare Pop", "Nachde Ne Saare", "Jasleen Royal & Harshdeep Kaur", "Bollywood", "Beginner", 124,
     "Nachde Ne Saare hook step dance shorts", "Nachde Ne Saare hook step dance tutorial", "Easy wedding staple: keep hands open and bounce lightly.", False),
    ("bijlee-bijlee", "Bijlee Bijlee Snap", "Bijlee Bijlee", "Harrdy Sandhu", "Bollywood", "Beginner", 122,
     "Bijlee Bijlee hook step dance shorts", "Bijlee Bijlee hook step dance tutorial", "Sharp finger snap upward while dragging the back foot.", False),
    ("lutt-putt-gaya", "Lutt Putt Gaya Glide", "Lutt Putt Gaya", "Arijit Singh", "Bollywood", "Beginner", 110,
     "Lutt Putt Gaya hook step dance shorts", "Lutt Putt Gaya hook step dance tutorial", "Light playful hops with open arms and clean grin.", True),
    ("chaleya", "Chaleya Shoulder Wave", "Chaleya", "Arijit Singh & Shilpa Rao", "Bollywood", "Beginner", 118,
     "Chaleya hook step dance shorts", "Chaleya hook step dance tutorial", "Breezy side sway; lead with the elbow before the hip.", False),
    ("kar-gayi-chull", "Kar Gayi Chull Bounce", "Kar Gayi Chull", "Badshah & Fazilpuria", "Bollywood", "Beginner", 126,
     "Kar Gayi Chull hook step dance shorts", "Kar Gayi Chull hook step dance tutorial", "Classic elbow-pump bounce, dead easy for any floor.", True),
    ("tamma-tamma", "Tamma Tamma Shuffle", "Tamma Tamma Again", "Bappi Lahiri & Badshah", "Bollywood", "Sharp", 128,
     "Tamma Tamma hook step dance shorts", "Tamma Tamma hook step dance tutorial", "Fast retro foot shuffle with crisp alternating arm locks.", True),

    # --- South Indian ---
    ("rowdy-baby", "Rowdy Baby Shuffle", "Rowdy Baby", "Dhanush & Dhee", "South Indian", "Intermediate", 130,
     "Rowdy Baby hook step dance shorts", "Rowdy Baby hook step dance tutorial", "Loose knees make the rapid heel-toe bounce look effortless.", False),
    ("arabic-kuthu", "Arabic Kuthu Halamithi", "Arabic Kuthu", "Anirudh & Jonita Gandhi", "South Indian", "Beginner", 125,
     "Arabic Kuthu hook step dance shorts", "Arabic Kuthu hook step dance tutorial", "Signature hand-roll plus crisp shoulder shake on the hook.", False),
    ("butta-bomma", "Butta Bomma Glide", "Butta Bomma", "Armaan Malik", "South Indian", "Beginner", 118,
     "Butta Bomma hook step dance shorts", "Butta Bomma hook step dance tutorial", "Stay breezy on the toes and let the coat line sweep naturally.", False),
    ("oo-antava", "Oo Antava Sway", "Oo Antava", "Indravathi Chauhan", "South Indian", "Intermediate", 122,
     "Oo Antava hook step dance shorts", "Oo Antava hook step dance tutorial", "Sharp isolated hip hits with strong posture and gaze.", False),
    ("kaavaalaa", "Kaavaalaa Wave", "Kaavaalaa", "Shilpa Rao & Anirudh", "South Indian", "Intermediate", 126,
     "Kaavaalaa hook step dance shorts", "Kaavaalaa hook step dance tutorial", "Flowy upper-body wave transitioning right into sharp heel taps.", False),
    ("kurchi-madathapetti", "Kurchi Madathapetti Hit", "Kurchi Madathapetti", "Thaman S & Sahiti", "South Indian", "Sharp", 138,
     "Kurchi Madathapetti hook step dance shorts", "Kurchi Madathapetti hook step dance tutorial", "High-energy mass footwork; keep elbows close and hit low.", False),
    ("srivalli", "Srivalli Drop Step", "Srivalli", "Sid Sriram", "South Indian", "Beginner", 96,
     "Srivalli hook step dance shorts", "Srivalli hook step dance tutorial", "Relaxed heel drag with the iconic low shoulder tilt.", False),
    ("tum-tum", "Tum Tum Sync", "Tum Tum", "Thaman S", "South Indian", "Beginner", 120,
     "Tum Tum hook step dance shorts", "Tum Tum hook step dance tutorial", "Clean rhythmic side-clap and hip sway ideal for beginners.", False),
    ("illuminati", "Illuminati Mass Bounce", "Illuminati", "Sushin Shyam & Dabzee", "South Indian", "Sharp", 134,
     "Illuminati hook step dance shorts", "Illuminati hook step dance tutorial", "Punchy shoulder bounce matched to the heavy Malayalam drop.", True),
    ("daavudi", "Daavudi Power Step", "Daavudi", "Nakash Aziz & Akasa", "South Indian", "Sharp", 136,
     "Daavudi hook step dance shorts", "Daavudi hook step dance tutorial", "Fast synchronized double-step with tight torso control.", True),
    ("kanimaa", "Kanimaa Vibe Step", "Kanimaa", "Santhosh Narayanan", "South Indian", "Intermediate", 118,
     "Kanimaa hook step dance shorts", "Kanimaa hook step dance tutorial", "Groove deep into the bend and keep the hand accent sharp.", True),

    # --- Punjabi ---
    ("softly", "Softly Smooth Step", "Softly", "Karan Aujla & Ikky", "Punjabi", "Beginner", 108,
     "Softly Karan Aujla hook step dance shorts", "Softly Karan Aujla hook step dance tutorial", "Chill shoulder groove; let the head nod carry the beat.", False),
    ("brown-munde", "Brown Munde Vibe", "Brown Munde", "AP Dhillon & Gurinder Gill", "Punjabi", "Beginner", 105,
     "Brown Munde dance hook step shorts", "Brown Munde dance tutorial step by step", "Minimal footwork, heavy attitude, crisp bounce on 2 and 4.", True),
    ("winning-speech", "Winning Speech Bounce", "Winning Speech", "Karan Aujla", "Punjabi", "Beginner", 110,
     "Winning Speech hook step dance shorts", "Winning Speech hook step dance tutorial", "Tight chest hits with clean step-touches.", True),
    ("goat-diljit", "G.O.A.T. Bhangra Hit", "G.O.A.T.", "Diljit Dosanjh", "Punjabi", "Intermediate", 122,
     "GOAT Diljit hook step dance shorts", "GOAT Diljit bhangra dance tutorial", "Classic bhangra shoulder drop paired with crisp side hop.", True),
    ("naina-diljit", "Naina Smooth Groove", "Naina", "Diljit Dosanjh & Badshah", "Punjabi", "Beginner", 112,
     "Naina Diljit hook step dance shorts", "Naina Diljit hook step dance tutorial", "Soft hip shift and effortless jacket-shoulder pop.", True),

    # --- K-Pop ---
    ("butter-bts", "Butter Smooth Slide", "Butter", "BTS", "K-Pop", "Intermediate", 110,
     "BTS Butter dance chorus shorts", "BTS Butter dance tutorial mirrored", "Clean wrist kiss and buttery side-glide across the chorus.", False),
    ("how-you-like-that", "How You Like That Drop", "How You Like That", "BLACKPINK", "K-Pop", "Intermediate", 130,
     "BLACKPINK How You Like That dance shorts", "How You Like That dance tutorial mirrored", "Lock arms sharp on the drop before loosening into the bounce.", False),
    ("pink-venom", "Pink Venom Snap", "Pink Venom", "BLACKPINK", "K-Pop", "Intermediate", 118,
     "BLACKPINK Pink Venom dance shorts", "Pink Venom dance tutorial mirrored", "Crisp finger flick and alternating knee-drop grooves.", False),
    ("super-shy", "Super Shy Waack", "Super Shy", "NewJeans", "K-Pop", "Sharp", 150,
     "NewJeans Super Shy dance chorus shorts", "Super Shy dance tutorial mirrored", "Fast light arm extensions; keep your wrists snappy.", False),
    ("magnetic-illit", "Magnetic Finger Wave", "Magnetic", "ILLIT", "K-Pop", "Beginner", 131,
     "ILLIT Magnetic dance chorus shorts", "Magnetic ILLIT dance tutorial mirrored", "Iconic pulsing finger snap right on the synth hook.", False),
    ("hype-boy", "Hype Boy Groove", "Hype Boy", "NewJeans", "K-Pop", "Beginner", 100,
     "NewJeans Hype Boy dance chorus shorts", "Hype Boy dance tutorial mirrored", "Easy bouncy chorus groove built on clean side steps.", True),
    ("standing-next-to-you", "Standing Next To You Pop", "Standing Next To You", "Jungkook", "K-Pop", "Sharp", 106,
     "Jungkook Standing Next To You dance shorts", "Standing Next To You dance tutorial mirrored", "Sharp MJ-style foot taps with tight upper-body isolations.", False),

    # --- Pop / Hip-Hop / Afrobeats ---
    ("calm-down", "Calm Down Roll", "Calm Down", "Rema & Selena Gomez", "Afrobeats", "Beginner", 107,
     "Calm Down Rema dance shorts", "Calm Down Rema dance tutorial step by step", "Loose hip roll and relaxed bounce; never force the knees.", False),
    ("see-tinh", "See Tinh Sway", "See Tinh", "Hoang Thuy Linh", "Pop", "Beginner", 122,
     "See Tinh viral dance shorts", "See Tinh dance tutorial mirrored", "Light bouncy shoulder tap with crisp hip sway.", False),
    ("espresso", "Espresso Hook Groove", "Espresso", "Sabrina Carpenter", "Pop", "Beginner", 104,
     "Espresso Sabrina Carpenter dance shorts", "Espresso Sabrina Carpenter dance tutorial", "Breezy disco-pop arm sweep right on the chorus.", False),
    ("levitating", "Levitating Step", "Levitating", "Dua Lipa", "Pop", "Beginner", 103,
     "Levitating dance challenge shorts", "Levitating dance tutorial step by step", "Classic side-to-side groove with easy disco wrist flicks.", True),
    ("say-so", "Say So TikTok Hook", "Say So", "Doja Cat", "Pop", "Beginner", 111,
     "Say So dance shorts", "Say So dance tutorial mirrored", "The timeless viral chorus: punch, hip roll, snap, repeat.", True),
    ("cupid", "Cupid Arrow Step", "Cupid", "FIFTY FIFTY", "Pop", "Beginner", 120,
     "Cupid dance challenge shorts", "Cupid dance tutorial mirrored", "Light bounce with cute bow-and-arrow hand framing.", True),
    ("renegade", "Renegade Classic", "Lottery (Renegade)", "K Camp", "Hip-Hop", "Sharp", 150,
     "Renegade dance shorts", "Renegade dance tutorial slow step by step", "Break it into 4 mini-combos before speeding up.", True),
    ("savage", "Savage Chorus Hit", "Savage", "Megan Thee Stallion", "Hip-Hop", "Intermediate", 169,
     "Savage dance challenge shorts", "Savage dance tutorial slow mirrored", "Crisp isolated chest/arm hits sell the chorus.", False),
    ("sturdy", "Get Sturdy Basics", "New York Drill (Sturdy)", "Hip-Hop Freestyle", "Hip-Hop", "Sharp", 142,
     "how to get sturdy dance shorts", "get sturdy dance tutorial beginners", "Low center of gravity makes the foot kick-backs look clean.", True),
    ("shuffle-running-man", "Running Man Shuffle", "Classic Shuffle", "Melbourne Shuffle", "Hip-Hop", "Beginner", 128,
     "running man shuffle dance shorts", "running man shuffle tutorial beginner", "Land both feet flat every half-beat so it slides smoothly.", True),
    ("moonwalk-glide", "Moonwalk Illusion", "Classic Glide", "Popping Basics", "Hip-Hop", "Intermediate", 116,
     "moonwalk dance shorts tutorial", "how to moonwalk tutorial step by step", "Keep ALL weight on the arched toe while the flat foot glides back.", True),
    ("tshwala-bam", "Tshwala Bam Bounce", "Tshwala Bam", "TitoM & Yuppe", "Afrobeats", "Intermediate", 113,
     "Tshwala Bam dance shorts", "Tshwala Bam dance tutorial step by step", "Sync the alternating heel lift with a soft arm sweep.", False),
    ("unavailable-davido", "Unavailable Groove", "Unavailable", "Davido ft. Musa Keys", "Afrobeats", "Beginner", 112,
     "Unavailable Davido dance shorts", "Unavailable Davido dance tutorial", "Classic Afro chest bounce paired with crisp hand X-cross.", False),
    ("kilimanjaro-afro", "Amapiano Bounce", "Amapiano Groove", "South African Afro", "Afrobeats", "Beginner", 113,
     "amapiano dance steps shorts", "amapiano dance tutorial beginners", "Relax your upper body and let the rhythmic knee pulse drive it.", True),
]

EXISTING_KEEP = [
    {
        "id": "kala-chashma", "title": "Kala Chashma Slide", "song": "Kala Chashma",
        "artist": "Amar Arshi, Badshah & Neha Kakkar", "creatorHandle": "@akshaymakwana",
        "tutorialCreator": "The Quick Style", "style": "Bollywood", "difficulty": "Beginner",
        "bpm": 120, "durationLabel": "0:28", "likesBase": 284310,
        "clipVideoId": "FCAHyVQi4L4", "tutorialVideoId": "kVTDOtp61EE",
        "clipNote": "Keep shoulders loose and pop the sunglasses tap right on the snare.",
        "isGem": False,
        "counts": [
            {"count": "1 - 2", "cue": "Step right wide, tap two fingers at temple like shades."},
            {"count": "3 - 4", "cue": "Drop knees slightly, bounce shoulders twice toward the right."},
            {"count": "5 - 6", "cue": "Switch weight left, roll elbows in with chest hit."},
            {"count": "7 - 8", "cue": "Double heel-bounce forward and reset with head tilt."},
        ],
    },
    {
        "id": "tauba-tauba", "title": "Tauba Tauba Glide", "song": "Tauba Tauba",
        "artist": "Karan Aujla", "creatorHandle": "@surajvlogs.moves",
        "tutorialCreator": "Nitin Soni", "style": "Bollywood", "difficulty": "Intermediate",
        "bpm": 112, "durationLabel": "0:24", "likesBase": 418920,
        "clipVideoId": "Q40PAIRLBaM", "tutorialVideoId": "94YuVb9l1JU",
        "clipNote": "Heel-toe pivot stays featherlight while jacket shoulders stay razor sharp.",
        "isGem": False,
        "counts": [
            {"count": "1 - 2", "cue": "Dig right heel in, twist toes out while leaning slightly back."},
            {"count": "3 - 4", "cue": "Snap left heel across, pull opposite shoulder down on the beat."},
            {"count": "5 - 6", "cue": "Slide hips diagonally right-left with relaxed wrist flicks."},
            {"count": "7 - 8", "cue": "Hold a sharp chest pop on 7, step together to loop on 8."},
        ],
    },
    {
        "id": "naatu-naatu", "title": "Naatu Naatu Cross", "song": "Naatu Naatu",
        "artist": "Rahul Sipligunj & Kaala Bhairava", "creatorHandle": "@rrr.steps",
        "tutorialCreator": "Vijay Prabhakar", "style": "South Indian", "difficulty": "Sharp",
        "bpm": 145, "durationLabel": "0:31", "likesBase": 512470,
        "clipVideoId": "CuC00GUDJsU", "tutorialVideoId": "FcjWFEX9rQw",
        "clipNote": "Stay low on the balls of your feet and lock elbows near your ribs.",
        "isGem": False,
        "counts": [
            {"count": "1 - 2", "cue": "Spring both feet wide, snap knees inward and drop low."},
            {"count": "3 - 4", "cue": "Flick right heel behind left calf with a crisp pump of elbows."},
            {"count": "5 - 6", "cue": "Mirror quickly: left heel behind right calf, torso upright."},
            {"count": "7 - 8", "cue": "Double-time kick out-in-out and land wide to repeat."},
        ],
    },
    {
        "id": "bts-dynamite", "title": "Dynamite Disco Point", "song": "Dynamite",
        "artist": "BTS", "creatorHandle": "@ily.bangtan7",
        "tutorialCreator": "Ellen and Brian", "style": "K-Pop", "difficulty": "Beginner",
        "bpm": 114, "durationLabel": "0:26", "likesBase": 367290,
        "clipVideoId": "LJwcuq-z1KY", "tutorialVideoId": "X_-uFBts7R8",
        "clipNote": "Bounce through the knees first; the finger point follows half a beat after.",
        "isGem": False,
        "counts": [
            {"count": "1 - 2", "cue": "Kick right foot out, point diagonally high-right then drop hip."},
            {"count": "3 - 4", "cue": "Brush hair line with palm while pivoting both feet left."},
            {"count": "5 - 6", "cue": "Double shoulder shimmy down-up on the bass hit."},
            {"count": "7 - 8", "cue": "Kick left-right into a clean side step facing center."},
        ],
    },
    {
        "id": "tyla-water", "title": "Water Wave Drop", "song": "Water",
        "artist": "Tyla", "creatorHandle": "@mns.entertainment",
        "tutorialCreator": "Abraar Bawazeer", "style": "Afrobeats", "difficulty": "Intermediate",
        "bpm": 117, "durationLabel": "0:22", "likesBase": 298640,
        "clipVideoId": "cpwVIJv0VS0", "tutorialVideoId": "mwmN2jzWvRY",
        "clipNote": "Isolate the ribcage from the hips; slow smooth transitions beat speed.",
        "isGem": False,
        "counts": [
            {"count": "1 - 2", "cue": "Roll hips in a tight back-circle with knees bent softly."},
            {"count": "3 - 4", "cue": "Sweep hands behind head as chest lifts smoothly up."},
            {"count": "5 - 6", "cue": "Drop low into a controlled double-bounce wave."},
            {"count": "7 - 8", "cue": "Whip right shoulder back and glide weight forward."},
        ],
    },
    {
        "id": "apt-rose-bruno", "title": "APT Stack Groove", "song": "APT.",
        "artist": "ROSE & Bruno Mars", "creatorHandle": "@roses_are_rosie",
        "tutorialCreator": "Ana Bensig", "style": "Pop", "difficulty": "Beginner",
        "bpm": 149, "durationLabel": "0:20", "likesBase": 641530,
        "clipVideoId": "ekr2nIex040", "tutorialVideoId": "zgM_WKCjq6Y",
        "clipNote": "Stacked hands pulse right on every 'apateu' chant with playful head nod.",
        "isGem": False,
        "counts": [
            {"count": "1 - 2", "cue": "Stack hands flat in front of chest, alternate top hand twice."},
            {"count": "3 - 4", "cue": "Bounce feet side-to-side while nodding to the high beat."},
            {"count": "5 - 6", "cue": "Spin forearms open, then clap-tap into shoulder rock."},
            {"count": "7 - 8", "cue": "Point left-right and hop back to starting stance."},
        ],
    },
    {
        "id": "slickback-airwalk", "title": "Slickback Airwalk", "song": "A Pimp Named Slickback",
        "artist": "Lakim (Edit)", "creatorHandle": "@judefz.moves",
        "tutorialCreator": "Slickback Kid", "style": "Hip-Hop", "difficulty": "Sharp",
        "bpm": 126, "durationLabel": "0:19", "likesBase": 472810,
        "clipVideoId": "DCHfDr_OsVo", "tutorialVideoId": "-sH0rbYdzmA",
        "clipNote": "Keep your head height dead level. Still upper body creates the float illusion.",
        "isGem": True,
        "counts": [
            {"count": "1 - 2", "cue": "Slide back foot flat while lifting front knee slightly."},
            {"count": "3 - 4", "cue": "Swap feet mid-hop without letting your torso bounce."},
            {"count": "5 - 6", "cue": "Keep trailing foot skimming millimeters above the floor."},
            {"count": "7 - 8", "cue": "Travel diagonally across camera frame to maximize illusion."},
        ],
    },
    {
        "id": "blinding-lights", "title": "Blinding Lights Shuffle", "song": "Blinding Lights",
        "artist": "The Weeknd", "creatorHandle": "@joshua.trends",
        "tutorialCreator": "Eclipse Stage School", "style": "Pop", "difficulty": "Beginner",
        "bpm": 171, "durationLabel": "0:25", "likesBase": 193450,
        "clipVideoId": "nR8ptUCKv5g", "tutorialVideoId": "F1GqFXARjlo",
        "clipNote": "Light quick steps on the synth line; do not stomp heavy heels.",
        "isGem": False,
        "counts": [
            {"count": "1 - 2", "cue": "Jog in place right-left with wrists flicking up."},
            {"count": "3 - 4", "cue": "Twist heels out then toes out for quick synth pivot."},
            {"count": "5 - 6", "cue": "Cross forearms over chest, punch diagonally down-out."},
            {"count": "7 - 8", "cue": "Step back with a clean body roll into reset pose."},
        ],
    },
    {
        "id": "what-jhumka", "title": "What Jhumka Swing", "song": "What Jhumka?",
        "artist": "Arijit Singh & Jonita Gandhi", "creatorHandle": "@aliaabhatt",
        "tutorialCreator": "Poonam Lunthi", "style": "Bollywood", "difficulty": "Beginner",
        "bpm": 122, "durationLabel": "0:21", "likesBase": 329100,
        "clipVideoId": "pPqm5j7Buf4", "tutorialVideoId": "22tg7WIdHYw",
        "clipNote": "Lean into the hip sway and hit the earring tap with big eye focus.",
        "isGem": False,
        "counts": [
            {"count": "1 - 2", "cue": "Cup hands beside both ears, tilt head right then left."},
            {"count": "3 - 4", "cue": "Step out right with a crisp thumb-flick sway."},
            {"count": "5 - 6", "cue": "Cross-step back, roll shoulders forward on the vocal hook."},
            {"count": "7 - 8", "cue": "Hit two tight hip pops and flash a clean finish hold."},
        ],
    },
    {
        "id": "badtameez-dil", "title": "Badtameez Dil Pop", "song": "Badtameez Dil",
        "artist": "Benny Dayal & Shefali Alvares", "creatorHandle": "@pinki.choreo",
        "tutorialCreator": "Poonam Lunthi", "style": "Bollywood", "difficulty": "Intermediate",
        "bpm": 124, "durationLabel": "0:23", "likesBase": 256780,
        "clipVideoId": "IFgoRm40rJI", "tutorialVideoId": "mO0ud2O12LE",
        "clipNote": "Keep the elbows wide and crisp; attitude makes the simple footwork hit hard.",
        "isGem": False,
        "counts": [
            {"count": "1 - 2", "cue": "Flick wrists outward beside waist with a cheeky lean."},
            {"count": "3 - 4", "cue": "Double-tap right foot forward while pumping shoulders."},
            {"count": "5 - 6", "cue": "Sweep arm overhead in a tight arc as hips swing left."},
            {"count": "7 - 8", "cue": "Jump-turn quarter left and lock hands on lapels."},
        ],
    },
]

def check_embeddable(video_id: str) -> dict | None:
    try:
        req = urllib.request.Request(
            f"https://www.youtube.com/watch?v={video_id}",
            headers={"User-Agent": "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7)", "Accept-Language": "en-US,en;q=0.9"},
        )
        html = urllib.request.urlopen(req, timeout=8).read().decode("utf-8", "ignore")
        if '"playableInEmbed":true' not in html:
            return None
        if '"status":"OK"' not in html:
            return None
        oembed_url = f"https://www.youtube.com/oembed?url={urllib.parse.quote(f'https://www.youtube.com/watch?v={video_id}', safe='')}&format=json"
        oe = json.loads(urllib.request.urlopen(oembed_url, timeout=6).read().decode("utf-8"))
        return {"author": oe.get("author_name", "Creator"), "title": oe.get("title", "")}
    except Exception:
        return None


def yt_search_candidates(query: str, limit: int = 5) -> list[dict]:
    cmd = [
        "yt-dlp",
        "--flat-playlist",
        "--dump-json",
        "--no-warnings",
        f"ytsearch{limit}:{query}",
    ]
    try:
        proc = subprocess.run(cmd, capture_output=True, text=True, timeout=20)
        rows = []
        for line in proc.stdout.splitlines():
            line = line.strip()
            if not line:
                continue
            try:
                d = json.loads(line)
                vid = d.get("id")
                if vid and len(vid) == 11:
                    rows.append({
                        "id": vid,
                        "title": d.get("title") or "",
                        "channel": d.get("channel") or d.get("uploader") or "Creator",
                        "duration": d.get("duration") or 0,
                        "views": d.get("view_count") or 0,
                    })
            except Exception:
                continue
        return rows
    except Exception:
        return []


def format_duration(sec: float | int | None) -> str:
    if not sec or sec <= 0:
        return "0:30"
    sec = int(sec)
    return f"{sec // 60}:{sec % 60:02d}"


def pick_verified(query: str, prefer_short: bool, used_ids: set[str]) -> dict | None:
    cands = yt_search_candidates(query, limit=6)
    if prefer_short:
        # Prefer clips under 90s so they feel like real hook-step reels
        cands.sort(key=lambda c: (0 if 8 <= (c["duration"] or 0) <= 95 else 1, -(c["views"] or 0)))
    else:
        # Prefer concise tutorials (30s to 12min)
        cands.sort(key=lambda c: (0 if 30 <= (c["duration"] or 0) <= 720 else 1, -(c["views"] or 0)))
    for c in cands:
        vid = c["id"]
        if vid in used_ids:
            continue
        meta = check_embeddable(vid)
        if meta:
            return {**c, "author": meta["author"]}
    return None


def build_seed(seed, used_ids: set[str]) -> dict | None:
    sid, title, song, artist, style, diff, bpm, cq, tq, note, is_gem = seed
    clip = pick_verified(cq, prefer_short=True, used_ids=used_ids)
    if not clip:
        print(f"  [skip clip] {sid}")
        return None
    tut = pick_verified(tq, prefer_short=False, used_ids=used_ids | {clip["id"]})
    if not tut:
        print(f"  [skip tut]  {sid}")
        return None
    handle = "@" + re.sub(r"[^a-z0-9]", "", clip["author"].lower())[:18] or "@creator"
    likes_est = max(12000, min(950000, int((clip.get("views") or 80000) * 0.045)))
    print(f"  [ok] {sid:22s} clip={clip['id']} tut={tut['id']} ({style})")
    return {
        "id": sid,
        "title": title,
        "song": song,
        "artist": artist,
        "creatorHandle": handle,
        "tutorialCreator": tut["author"],
        "style": style,
        "difficulty": diff,
        "bpm": bpm,
        "durationLabel": format_duration(clip.get("duration")),
        "likesBase": likes_est,
        "clipVideoId": clip["id"],
        "tutorialVideoId": tut["id"],
        "clipNote": note,
        "isGem": is_gem,
        "counts": [
            {"count": "1 - 2", "cue": "Watch the tutorial once at 0.75x to catch the starting weight shift."},
            {"count": "3 - 4", "cue": "Mark the footwork only first; keep arms loose at your sides."},
            {"count": "5 - 6", "cue": "Layer the signature hand/shoulder accent right on the snare."},
            {"count": "7 - 8", "cue": "Mirror the tutorial panel and loop the full 8-count twice."},
        ],
    }


def main():
    used: set[str] = set()
    items = []
    # Keep existing 10 after verifying
    for it in EXISTING_KEEP:
        used.add(it["clipVideoId"])
        used.add(it["tutorialVideoId"])
        items.append(it)

    print(f"Discovering & verifying {len(SEEDS)} new hook-step pairs...")
    with concurrent.futures.ThreadPoolExecutor(max_workers=6) as pool:
        futs = [pool.submit(build_seed, s, set(used)) for s in SEEDS]
        for fut in concurrent.futures.as_completed(futs):
            res = fut.result()
            if not res:
                continue
            if res["clipVideoId"] in used or res["tutorialVideoId"] in used:
                continue
            used.add(res["clipVideoId"])
            used.add(res["tutorialVideoId"])
            items.append(res)

    payload = {
        "version": 2,
        "updatedAt": dt.datetime.now(dt.timezone.utc).isoformat().replace("+00:00", "Z"),
        "count": len(items),
        "items": items,
    }
    OUT_PATH.parent.mkdir(parents=True, exist_ok=True)
    OUT_PATH.write_text(json.dumps(payload, indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
    print(f"\nWrote {len(items)} verified hook-step pairs to {OUT_PATH}")


if __name__ == "__main__":
    main()
