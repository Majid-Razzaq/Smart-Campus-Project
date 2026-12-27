"""Build the labeled complaint dataset.

Reads the 240 real complaints from database/data/seed.json, then augments
every category up to TARGET rows using slot-filled templates, and writes
data/complaints.csv with columns: text, category, priority.

Run:  venv\\Scripts\\python build_dataset.py
"""
import csv
import json
import random
from pathlib import Path

random.seed(42)  # same CSV every run, so results are reproducible

TARGET = 70  # minimum rows per category; above the largest real count (62)
             # so every category gets some template rows and their vocabulary

SEED_JSON = Path(__file__).parent.parent / "database" / "data" / "seed.json"
OUT_CSV = Path(__file__).parent / "data" / "complaints.csv"

# ---- slot values used inside templates -------------------------------------
BUILDINGS = ["Main Block", "CS Department", "Business School", "Library",
             "Engineering Block", "Admin Block", "Hostel B", "Science Block"]
ROOMS = ["Room 101", "Room 204", "Room 310", "Lecture Hall 2", "Room 118",
         "Seminar Room 5", "Room 402", "the 2nd floor corridor"]
LABS = ["Computer Lab 1", "Electronics Lab 2", "Physics Lab", "Chemistry Lab",
        "Networking Lab", "Digital Logic Lab"]
ITEMS = ["chair", "desk", "table", "bench", "cupboard", "whiteboard", "podium"]
DAYS = ["two days", "a week", "three days", "since Monday", "over a month"]

# ---- templates: (text with {slots}, priority) per category -----------------
TEMPLATES = {
    "electrical": [
        ("Sparks coming from the switchboard in {room} of {building}. It smells like burning plastic.", "critical"),
        ("Exposed wiring near the entrance of {building}. Students can touch it by accident.", "critical"),
        ("The ceiling fan in {room} is not working and the class gets very hot.", "medium"),
        ("Tube lights in {room} of {building} keep flickering during lectures.", "low"),
        ("None of the power outlets in {room} are working, we cannot charge laptops.", "medium"),
        ("The air conditioner in {room} of {building} stopped cooling {days} ago.", "medium"),
        ("Frequent power tripping in {building}, the breaker shuts off every hour.", "high"),
        ("A light fixture is hanging loose from the ceiling in {room} and may fall.", "high"),
    ],
    "plumbing": [
        ("Water is leaking from the ceiling of {room} in {building} whenever it rains.", "high"),
        ("The washroom on the ground floor of {building} is flooded, water everywhere.", "high"),
        ("A tap in the {building} washroom has been running continuously for {days}.", "medium"),
        ("No water supply in the washrooms of {building} since this morning.", "high"),
        ("The drain in the {building} washroom is blocked and smells terrible.", "medium"),
        ("Water cooler near {room} is dripping and making the floor slippery.", "medium"),
        ("Flush is broken in the second floor washroom of {building}.", "low"),
        ("A pipe burst near {building} and water is spreading to the corridor.", "critical"),
    ],
    "cleaning": [
        ("The washroom in {building} has not been cleaned for {days} and is unusable.", "high"),
        ("Garbage bins outside {building} are overflowing and attracting flies.", "medium"),
        ("Someone spilled food in {room} and it has not been cleaned since morning.", "medium"),
        ("The corridor of {building} is full of dust and litter.", "low"),
        ("Broken glass on the floor near {room} in {building} needs urgent cleanup.", "high"),
        ("Bad smell in {room} of {building}, it seems a dead rodent is stuck somewhere.", "high"),
        ("The cafeteria tables are sticky and dirty every afternoon.", "medium"),
        ("Windows of {room} in {building} have not been cleaned in {days}.", "low"),
    ],
    "security": [
        ("The main gate guard was absent and unknown people entered {building}.", "high"),
        ("My laptop was stolen from {room} in {building} during the lunch break.", "critical"),
        ("The CCTV camera near {building} entrance has been broken for {days}.", "high"),
        ("The lock of {room} in {building} is broken, anyone can enter at night.", "high"),
        ("Suspicious person loitering near the {building} parking area in the evening.", "high"),
        ("Street lights outside {building} are off, the path feels unsafe at night.", "medium"),
        ("A group of outsiders was harassing students near the {building} gate.", "critical"),
        ("Emergency exit of {building} is locked with a chain, dangerous in case of fire.", "critical"),
        ("My bicycle was stolen from the stand outside {building}.", "high"),
    ],
    "lab": [
        ("Half the computers in {lab} do not boot, we cannot complete our assignments.", "high"),
        ("The projector in {lab} shows a blurred image, demonstrations are impossible.", "medium"),
        ("The oscilloscope at bench 4 of {lab} gives wrong readings.", "medium"),
        ("Required software is not installed on the machines in {lab}.", "medium"),
        ("The air conditioner in {lab} failed and the servers are overheating.", "high"),
        ("Chemical bottles in {lab} are unlabeled, this is a safety hazard.", "critical"),
        ("Three keyboards and two mice are missing from {lab}.", "medium"),
        ("The printer in {lab} is out of toner for {days}.", "low"),
        ("Power supply units at several benches in {lab} are burnt out.", "high"),
    ],
    "furniture": [
        ("Several chairs in {room} of {building} are broken, students sit on the floor.", "medium"),
        ("The {item} in {room} is wobbly and about to collapse.", "medium"),
        ("The whiteboard in {room} of {building} is cracked and markers do not erase.", "low"),
        ("Desks in {room} have sharp broken edges, a student tore a uniform.", "high"),
        ("The {item} in the {building} staff room drawer lock is jammed.", "low"),
        ("Not enough chairs in {room}, thirty students share twenty seats.", "medium"),
        ("The door of the cupboard in {room} fell off its hinges.", "low"),
        ("Benches in {room} of {building} are termite-infested and crumbling.", "medium"),
    ],
    "maintenance": [
        ("The main door of {room} in {building} does not close properly.", "low"),
        ("Paint is peeling off the walls of {room} and falling on desks.", "low"),
        ("A window glass in {room} of {building} is cracked and may shatter.", "high"),
        ("The elevator in {building} has been out of order for {days}.", "high"),
        ("Ceiling tiles in {room} are loose and one already fell during a lecture.", "critical"),
        ("The staircase railing in {building} is loose and unsafe.", "high"),
        ("Door handle of {room} came off completely, the room cannot be locked.", "medium"),
        ("The notice board outside {room} fell off the wall.", "low"),
    ],
    "it": [
        ("WiFi in {building} has been down for {days}, we cannot access the LMS.", "high"),
        ("The student portal shows a server error when submitting assignments.", "high"),
        ("Internet in {room} is extremely slow, pages take minutes to load.", "medium"),
        ("The network printer in {building} is not reachable from any computer.", "medium"),
        ("LMS logs me out every few minutes, I lost my quiz attempt twice.", "high"),
        ("The smart board in {room} of {building} does not connect to laptops.", "medium"),
    ],
    "other": [
        ("The cafeteria food quality has dropped, several students got stomach aches.", "high"),
        ("The university bus on the north route is always {days} late.", "medium"),
        ("There is no shaded waiting area near the {building} bus stop.", "low"),
        ("Lost my student card somewhere near {building}, need help recovering it.", "low"),
        ("The parking area near {building} is too small, bikes block the walkway.", "medium"),
        ("Loud construction noise next to {room} makes it impossible to focus in class.", "medium"),
        ("The prayer room in {building} is too small for Friday gatherings.", "low"),
        ("Photocopy shop near {building} overcharges students for printouts.", "low"),
        ("No drinking water dispenser on the top floor of {building}.", "medium"),
        ("The library closes too early during exam season, please extend timings.", "medium"),
        ("ATM machine inside {building} has been out of cash for {days}.", "medium"),
        ("Stray dogs roam near the {building} entrance and scare students.", "high"),
    ],
}


def fill(template: str) -> str:
    return template.format(
        building=random.choice(BUILDINGS), room=random.choice(ROOMS),
        lab=random.choice(LABS), item=random.choice(ITEMS),
        days=random.choice(DAYS),
    )


def load_real_complaints() -> list[dict]:
    data = json.loads(SEED_JSON.read_text(encoding="utf-8"))
    rows = []
    for c in data["complaints"]:
        rows.append({
            "text": f"{c['title']}. {c['description']}".strip(),
            "category": c["category"],
            "priority": c["priority"],
        })
    return rows


def augment(rows: list[dict]) -> list[dict]:
    counts = {cat: sum(r["category"] == cat for r in rows) for cat in TEMPLATES}
    seen = {r["text"] for r in rows}
    for cat, templates in TEMPLATES.items():
        attempts = 0
        while counts[cat] < TARGET and attempts < 2000:
            attempts += 1
            template, priority = random.choice(templates)
            text = fill(template)
            if text in seen:
                continue
            seen.add(text)
            rows.append({"text": text, "category": cat, "priority": priority})
            counts[cat] += 1
        if counts[cat] < TARGET:
            print(f"warning: {cat} stuck at {counts[cat]} rows (not enough template variety)")
    return rows


def main() -> None:
    rows = augment(load_real_complaints())
    random.shuffle(rows)
    OUT_CSV.parent.mkdir(exist_ok=True)
    with OUT_CSV.open("w", newline="", encoding="utf-8") as f:
        writer = csv.DictWriter(f, fieldnames=["text", "category", "priority"])
        writer.writeheader()
        writer.writerows(rows)

    print(f"wrote {len(rows)} rows to {OUT_CSV}")
    for cat in sorted(TEMPLATES):
        n = sum(r["category"] == cat for r in rows)
        print(f"  {cat:<12} {n}")
    for pri in ["critical", "high", "medium", "low"]:
        n = sum(r["priority"] == pri for r in rows)
        print(f"  priority {pri:<9} {n}")


if __name__ == "__main__":
    main()
