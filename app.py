"""
PulseMatch - Emergency Blood Donor Matcher
Run:  pip install flask  &&  python app.py   ->  http://127.0.0.1:5000
"""
import json
import math
import os
import re
import sqlite3
from datetime import date, datetime, timedelta

from flask import Flask, g, jsonify, render_template, request

app = Flask(__name__)
BASE = os.path.dirname(os.path.abspath(__file__))
DB = "/tmp/pulsematch.db" if __import__("os").environ.get("VERCEL") else (os.path.join(BASE, "blood.db"))

# ---------- Locations (states / UTs / cities) ----------
with open(os.path.join(BASE, "data", "locations.json"), encoding="utf-8") as f:
    LOCATIONS = json.load(f)
STATE_BY_CODE = {s["code"]: s for s in LOCATIONS}

# ---------- Server messages (English / Hindi) ----------
MSG = {
    "en": {
        "required": "Please fill in all required fields.",
        "bad_state": "Please select a valid state or union territory.",
        "bad_city": "Please select or type a valid city (2-60 characters).",
        "bad_blood": "Invalid blood type.",
        "health_q": "Please answer the health question.",
        "describe": "Please describe your condition.",
        "age_weight": "Please enter a valid age and weight.",
        "age_weight_range": "Age or weight looks incorrect.",
        "health_all": "Please answer all health questions.",
        "bad_email": "Please enter a valid email address (or leave it empty).",
        "donor_ok": "Thank you! You are registered as a donor. Your phone and email stay hidden until you allow a patient to see them.",
        "donor_no": ("Thank you for being honest. For patient safety you are not eligible "
                     "to donate right now (health condition, recent tattoo/surgery, age or "
                     "weight limits), so you won't appear in matches. You can register again "
                     "once you qualify."),
    },
    "hi": {
        "required": "कृपया सभी आवश्यक जानकारी भरें।",
        "bad_state": "कृपया सही राज्य या केंद्र शासित प्रदेश चुनें।",
        "bad_city": "कृपया सही शहर चुनें या लिखें (2-60 अक्षर)।",
        "bad_blood": "अमान्य रक्त समूह।",
        "health_q": "कृपया स्वास्थ्य संबंधी प्रश्न का उत्तर दें।",
        "describe": "कृपया अपनी स्थिति का विवरण दें।",
        "age_weight": "कृपया सही आयु और वज़न दर्ज करें।",
        "age_weight_range": "आयु या वज़न गलत लग रहा है।",
        "health_all": "कृपया सभी स्वास्थ्य प्रश्नों के उत्तर दें।",
        "bad_email": "कृपया सही ईमेल लिखें (या खाली छोड़ दें)।",
        "donor_ok": "धन्यवाद! आप दाता के रूप में पंजीकृत हो गए हैं। जब तक आप अनुमति नहीं देंगे, आपका फ़ोन और ईमेल किसी को नहीं दिखेगा।",
        "donor_no": ("ईमानदारी से बताने के लिए धन्यवाद। मरीज़ों की सुरक्षा के लिए आप अभी रक्तदान के पात्र नहीं हैं "
                     "(स्वास्थ्य स्थिति, हाल का टैटू/सर्जरी, आयु या वज़न सीमा), इसलिए आप मिलान सूची में नहीं दिखेंगे। "
                     "पात्र होने पर आप दोबारा पंजीकरण कर सकते हैं।"),
    },
}


def msg(key, lang="en"):
    return MSG.get(lang, MSG["en"]).get(key, MSG["en"][key])


def check_location(d, lang):
    """Returns (state_code, city, error_response_or_None)."""
    state = str(d.get("state", "")).strip()
    city = str(d.get("city", "")).strip()
    if state not in STATE_BY_CODE:
        return None, None, (jsonify(error=msg("bad_state", lang)), 400)
    if not (2 <= len(city) <= 60):
        return None, None, (jsonify(error=msg("bad_city", lang)), 400)
    return state, city, None

# Red cell compatibility: recipient -> blood types they can RECEIVE from
CAN_RECEIVE_FROM = {
    "O-":  ["O-"],
    "O+":  ["O-", "O+"],
    "A-":  ["O-", "A-"],
    "A+":  ["O-", "O+", "A-", "A+"],
    "B-":  ["O-", "B-"],
    "B+":  ["O-", "O+", "B-", "B+"],
    "AB-": ["O-", "A-", "B-", "AB-"],
    "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
}
BLOOD_TYPES = list(CAN_RECEIVE_FROM)
DONATION_GAP_DAYS = 90  # minimum days between whole-blood donations


# ---------------- Database ----------------
def get_db():
    if "db" not in g:
        g.db = sqlite3.connect(DB)
        g.db.row_factory = sqlite3.Row
    return g.db


@app.teardown_appcontext
def close_db(_):
    db = g.pop("db", None)
    if db:
        db.close()


def init_db():
    db = sqlite3.connect(DB)
    db.executescript(
        """
        CREATE TABLE IF NOT EXISTS donors (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            name TEXT NOT NULL,
            phone TEXT NOT NULL,
            email TEXT,
            blood_type TEXT NOT NULL,
            state TEXT,
            city TEXT NOT NULL,
            lat REAL, lon REAL,
            last_donation TEXT,
            blood_test_date TEXT,
            has_condition INTEGER NOT NULL DEFAULT 0,
            condition_details TEXT,
            age INTEGER,
            weight_kg REAL,
            recent_tattoo INTEGER NOT NULL DEFAULT 0,
            recent_surgery INTEGER NOT NULL DEFAULT 0,
            on_medication INTEGER NOT NULL DEFAULT 0,
            available INTEGER NOT NULL DEFAULT 1,
            created_at TEXT NOT NULL
        );
        CREATE TABLE IF NOT EXISTS requests (
            id INTEGER PRIMARY KEY AUTOINCREMENT,
            patient_name TEXT NOT NULL,
            contact_phone TEXT NOT NULL,
            blood_type TEXT NOT NULL,
            units INTEGER NOT NULL DEFAULT 1,
            hospital TEXT,
            state TEXT,
            city TEXT NOT NULL,
            lat REAL, lon REAL,
            urgency TEXT NOT NULL DEFAULT 'critical',
            created_at TEXT NOT NULL
        );
        CREATE INDEX IF NOT EXISTS idx_donors_type ON donors(blood_type, city);
        """
    )
    # migrate older databases that lack the new health columns
    cols = [r[1] for r in db.execute("PRAGMA table_info(donors)")]
    for name, ddl in [
        ("blood_test_date", "TEXT"),
        ("has_condition", "INTEGER NOT NULL DEFAULT 0"),
        ("condition_details", "TEXT"),
        ("age", "INTEGER"),
        ("weight_kg", "REAL"),
        ("recent_tattoo", "INTEGER NOT NULL DEFAULT 0"),
        ("recent_surgery", "INTEGER NOT NULL DEFAULT 0"),
        ("on_medication", "INTEGER NOT NULL DEFAULT 0"),
        ("available", "INTEGER NOT NULL DEFAULT 1"),
        ("email", "TEXT"),
    ]:
        if name not in cols:
            db.execute(f"ALTER TABLE donors ADD COLUMN {name} {ddl}")
    rcols = [r[1] for r in db.execute("PRAGMA table_info(requests)")]
    if "state" not in cols:
        db.execute("ALTER TABLE donors ADD COLUMN state TEXT")
    if "state" not in rcols:
        db.execute("ALTER TABLE requests ADD COLUMN state TEXT")
    db.commit()
    db.close()


TEST_VALID_DAYS = 180  # a blood test within ~6 months counts as recent


def test_is_recent(test_date):
    if not test_date:
        return False
    try:
        t = datetime.strptime(test_date, "%Y-%m-%d").date()
    except ValueError:
        return False
    return 0 <= (date.today() - t).days <= TEST_VALID_DAYS


# ---------------- Matching logic ----------------
def haversine_km(lat1, lon1, lat2, lon2):
    r = 6371
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dphi = p2 - p1
    dl = math.radians(lon2 - lon1)
    a = math.sin(dphi / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def is_eligible(last_donation):
    if not last_donation:
        return True
    try:
        last = datetime.strptime(last_donation, "%Y-%m-%d").date()
    except ValueError:
        return True
    return date.today() - last >= timedelta(days=DONATION_GAP_DAYS)


def short_name(full):
    """Public display name: first name + last initial (full name stays private)."""
    bits = str(full or "").split()
    if not bits:
        return "Donor"
    return bits[0] + (" " + bits[1][0] + "." if len(bits) > 1 and bits[1] else "")


def find_matches(blood_type, state, city, lat=None, lon=None, limit=50, radius_km=None):
    """Rank compatible, eligible, available donors.
    Excluded: disease/condition, tattoo or surgery in last 6 months,
    age outside 18-65, weight under 50 kg.
    Score: exact blood-type match (+50), same city+state (+30) or same state (+10),
    recent blood test (+10),
    distance bonus (up to +20) when coordinates exist."""
    compatible = CAN_RECEIVE_FROM[blood_type]
    marks = ",".join("?" * len(compatible))
    rows = get_db().execute(
        f"SELECT * FROM donors WHERE available=1 AND has_condition=0 AND recent_tattoo=0 AND recent_surgery=0 AND (age IS NULL OR age BETWEEN 18 AND 65) AND (weight_kg IS NULL OR weight_kg >= 50) AND blood_type IN ({marks})",
        compatible,
    ).fetchall()

    results = []
    for d in rows:
        if not is_eligible(d["last_donation"]):
            continue
        score = 0
        exact = d["blood_type"] == blood_type
        score += 50 if exact else 0
        same_state = bool(d["state"]) and d["state"] == state
        same_city = same_state and d["city"].strip().lower() == city.strip().lower()
        score += 30 if same_city else (10 if same_state else 0)
        tested = test_is_recent(d["blood_test_date"])
        score += 10 if tested else 0
        dist = None
        if None not in (lat, lon, d["lat"], d["lon"]):
            dist = round(haversine_km(lat, lon, d["lat"], d["lon"]), 1)
            if radius_km and dist > radius_km:
                continue
            score += max(0, 20 - dist / 5)  # lose 1 point per 5 km
        results.append(
            {
                "id": d["id"],
                "name": short_name(d["name"]),
                # phone / email are NEVER sent here: they are shared only after the donor allows it
                "blood_type": d["blood_type"],
                "city": d["city"],
                "state": d["state"] or "",
                "distance_km": dist,
                "exact_match": exact,
                "recently_tested": tested,
                "needs_medical_check": bool(d["on_medication"]),
                "score": round(score, 1),
            }
        )
    results.sort(key=lambda x: (-x["score"], x["distance_km"] if x["distance_km"] is not None else 1e9))
    return results[:limit]


# ---------------- API ----------------
def _float(v):
    try:
        return float(v) if v not in (None, "") else None
    except ValueError:
        return None


@app.post("/api/donors")
def add_donor():
    d = request.get_json(force=True)
    lang = d.get("lang", "en")
    for f in ("name", "phone", "blood_type"):
        if not str(d.get(f, "")).strip():
            return jsonify(error=msg("required", lang)), 400
    state, city, err = check_location(d, lang)
    if err:
        return err
    if d["blood_type"] not in BLOOD_TYPES:
        return jsonify(error=msg("bad_blood", lang)), 400
    if d.get("has_condition") not in ("yes", "no"):
        return jsonify(error=msg("health_q", lang)), 400
    has_condition = 1 if d["has_condition"] == "yes" else 0
    details = str(d.get("condition_details", "")).strip()
    if has_condition and not details:
        return jsonify(error=msg("describe", lang)), 400
    try:
        age = int(d.get("age"))
        weight = float(d.get("weight_kg"))
    except (TypeError, ValueError):
        return jsonify(error=msg("age_weight", lang)), 400
    if not (10 <= age <= 100) or not (20 <= weight <= 250):
        return jsonify(error=msg("age_weight_range", lang)), 400
    flags = {}
    for k in ("recent_tattoo", "recent_surgery", "on_medication"):
        if d.get(k) not in ("yes", "no"):
            return jsonify(error=msg("health_all", lang)), 400
        flags[k] = 1 if d[k] == "yes" else 0
    email = str(d.get("email", "")).strip().lower()
    if email and not re.match(r"^[^@\s]+@[^@\s]+\.[^@\s]+$", email):
        return jsonify(error=msg("bad_email", lang)), 400
    not_eligible = has_condition or flags["recent_tattoo"] or flags["recent_surgery"] \
        or not (18 <= age <= 65) or weight < 50
    db = get_db()
    db.execute(
        "INSERT INTO donors (name, phone, email, blood_type, state, city, lat, lon, last_donation, "
        "blood_test_date, has_condition, condition_details, age, weight_kg, "
        "recent_tattoo, recent_surgery, on_medication, created_at) "
        "VALUES (?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?,?)",
        (
            d["name"].strip(), d["phone"].strip(), email or None, d["blood_type"], state, city,
            _float(d.get("lat")), _float(d.get("lon")),
            d.get("last_donation") or None, d.get("blood_test_date") or None,
            has_condition, details, age, weight,
            flags["recent_tattoo"], flags["recent_surgery"], flags["on_medication"],
            datetime.utcnow().isoformat(),
        ),
    )
    db.commit()
    return jsonify(message=msg("donor_no" if not_eligible else "donor_ok", lang)), 201


@app.post("/api/requests")
def add_request():
    d = request.get_json(force=True)
    lang = d.get("lang", "en")
    for f in ("patient_name", "contact_phone", "blood_type"):
        if not str(d.get(f, "")).strip():
            return jsonify(error=msg("required", lang)), 400
    state, city, err = check_location(d, lang)
    if err:
        return err
    if d["blood_type"] not in BLOOD_TYPES:
        return jsonify(error=msg("bad_blood", lang)), 400
    lat, lon = _float(d.get("lat")), _float(d.get("lon"))
    hours = _float(d.get("hours"))
    radius_km = _float(d.get("radius_km"))
    db = get_db()
    db.execute(
        "INSERT INTO requests (patient_name, contact_phone, blood_type, units, hospital, state, city, lat, lon, urgency, created_at) "
        "VALUES (?,?,?,?,?,?,?,?,?,?,?)",
        (
            d["patient_name"].strip(), d["contact_phone"].strip(), d["blood_type"],
            int(d.get("units") or 1), d.get("hospital", "").strip(), state, city,
            lat, lon, d.get("urgency", "critical"), datetime.utcnow().isoformat(),
        ),
    )
    db.commit()
    matches = find_matches(d["blood_type"], state, city, lat, lon, radius_km=radius_km)
    # consent flow (PulseMatch Plus): lets the patient ask a donor to share contact details
    request_id = secret = None
    try:
        from plus import create_request as _plus_create
        request_id, secret = _plus_create({
            "patient_name": d["patient_name"], "patient_phone": d["contact_phone"],
            "blood_type": d["blood_type"], "hours": hours or 24, "radius_km": radius_km or 25,
            "state": STATE_BY_CODE[state]["en"], "city": city, "lat": lat, "lon": lon,
            "note": d.get("hospital", ""),
        })
    except Exception as e:  # matching still works; only the contact request is unavailable
        print("PulseMatch Plus: consent request not created:", e)
    return jsonify(matches=matches, count=len(matches), request_id=request_id, secret=secret), 201


@app.get("/api/stats")
def stats():
    db = get_db()
    rows = db.execute("SELECT blood_type, COUNT(*) c FROM donors WHERE available=1 GROUP BY blood_type").fetchall()
    return jsonify({r["blood_type"]: r["c"] for r in rows})


# ---------------- Locations API ----------------
@app.get("/api/states")
def api_states():
    return jsonify([{"code": x["code"], "en": x["en"], "hi": x["hi"], "type": x["type"]} for x in LOCATIONS])


@app.get("/api/states/<code>/cities")
def api_cities(code):
    st = STATE_BY_CODE.get(code.upper())
    if not st:
        return jsonify(error="unknown state"), 404
    return jsonify(cities=st["cities"])


# ---------------- Frontend ----------------
@app.get("/")
def index():
    return render_template("index.html", types=BLOOD_TYPES)


init_db()  # runs on import so gunicorn also creates the tables


# --- PulseMatch Plus (hospitals/blood banks, urgency range, donor consent) ---
try:
    from plus import init_plus
    init_plus(app, DB)
except Exception as _plus_err:  # never block the main app
    print('PulseMatch Plus not loaded:', _plus_err)

if __name__ == "__main__":
    app.run(debug=True)
