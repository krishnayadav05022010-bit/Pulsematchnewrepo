"""PulseMatch Plus - add-on module (additive: does not change existing routes).

Adds:
  * Hospitals / blood banks directory with distance      (/plus, /plus/api/facilities)
  * "I need blood" extras: hours needed + km range        (/plus/api/request)
  * Donor contact only after the donor allows it          (/plus/api/contact-request, /plus/api/respond)

Safe by design: init_plus() never raises, so a problem here can never stop the main app.
"""
import csv
import json
import math
import os
import re
import secrets
import smtplib
import sqlite3
import threading
import time
import urllib.parse
import urllib.request
from datetime import date, datetime
from email.message import EmailMessage

from flask import Blueprint, jsonify, request, send_from_directory

HERE = os.path.dirname(os.path.abspath(__file__))
STATIC = os.path.join(HERE, "static")
CSV_PATH = os.path.join(HERE, "data", "facilities.csv")

# recipient blood type -> donor blood types that can give to them
COMPAT = {
    "O-": ["O-"],
    "O+": ["O-", "O+"],
    "A-": ["O-", "A-"],
    "A+": ["O-", "O+", "A-", "A+"],
    "B-": ["O-", "B-"],
    "B+": ["O-", "O+", "B-", "B+"],
    "AB-": ["O-", "A-", "B-", "AB-"],
    "AB+": ["O-", "O+", "A-", "A+", "B-", "B+", "AB-", "AB+"],
}

bp = Blueprint("pm_plus", __name__, static_folder=STATIC, static_url_path="/plus/static")
_state = {"db": None, "facilities": []}
_lock = threading.Lock()


# ---------------------------------------------------------------- helpers
def norm_blood(v):
    s = re.sub(r"\s+", "", str(v or "")).upper()
    s = s.replace("\u2212", "-").replace("POSITIVE", "+").replace("NEGATIVE", "-")
    s = s.replace("VE", "")
    return s if s in COMPAT else ""


_STATE_KEYS = {}


def _load_state_keys():
    try:
        path = os.path.join(os.path.dirname(HERE), "data", "locations.json")
        with open(path, encoding="utf-8") as f:
            for st in json.load(f):
                for k in (st.get("code"), st.get("en"), st.get("hi")):
                    if k:
                        _STATE_KEYS[str(k).strip().lower()] = st["code"]
    except Exception as e:
        print("PulseMatch Plus: could not read locations.json:", e)


def state_key(v):
    s = str(v or "").strip().lower()
    return _STATE_KEYS.get(s, s)


def digits(v):
    return re.sub(r"\D", "", str(v or ""))[-10:]


def haversine(lat1, lon1, lat2, lon2):
    r = 6371.0
    p1, p2 = math.radians(lat1), math.radians(lat2)
    dp, dl = p2 - p1, math.radians(lon2 - lon1)
    a = math.sin(dp / 2) ** 2 + math.cos(p1) * math.cos(p2) * math.sin(dl / 2) ** 2
    return 2 * r * math.asin(math.sqrt(a))


def fnum(v):
    try:
        return float(v)
    except (TypeError, ValueError):
        return None


def conn():
    c = sqlite3.connect(_state["db"], timeout=10)
    c.row_factory = sqlite3.Row
    return c


def ensure_tables():
    with _lock:
        c = conn()
        try:
            c.execute(
                """CREATE TABLE IF NOT EXISTS plus_requests(
                id INTEGER PRIMARY KEY AUTOINCREMENT, secret TEXT, patient_name TEXT,
                patient_phone TEXT, blood_type TEXT, hours INTEGER, radius_km INTEGER,
                state TEXT, city TEXT, lat REAL, lon REAL, note TEXT, created_at TEXT)"""
            )
            c.execute(
                """CREATE TABLE IF NOT EXISTS plus_contact(
                id INTEGER PRIMARY KEY AUTOINCREMENT, request_id INTEGER, donor_id INTEGER,
                token TEXT UNIQUE, status TEXT DEFAULT 'pending',
                created_at TEXT, responded_at TEXT)"""
            )
            c.commit()
        finally:
            c.close()


def load_facilities():
    rows = []
    try:
        with open(CSV_PATH, newline="", encoding="utf-8-sig") as f:
            for r in csv.DictReader(f):
                if not (r.get("name") or "").strip():
                    continue
                lat, lon = fnum(r.get("lat")), fnum(r.get("lon"))
                rows.append(
                    {
                        "name": r["name"].strip(),
                        "type": (r.get("type") or "hospital").strip().lower(),
                        "state": (r.get("state") or "").strip(),
                        "city": (r.get("city") or "").strip(),
                        "address": (r.get("address") or "").strip(),
                        "lat": lat,
                        "lon": lon,
                        "phone": (r.get("phone") or "").strip(),
                        "open_24x7": (r.get("open_24x7") or "").strip().lower() == "yes",
                        "blood": [b for b in (norm_blood(x) for x in (r.get("blood_available") or "").split(";")) if b],
                        "verified": (r.get("verified") or "").strip().lower() == "yes",
                        "last_checked": (r.get("last_checked") or "").strip(),
                    }
                )
    except Exception as e:  # missing csv must not break anything
        print("PulseMatch Plus: could not read facilities.csv:", e)
    _state["facilities"] = rows


# ------------------------------------------------- donor table auto-detect
def _pick(low, names):
    for n in names:
        if n in low:
            return low[n]
    return None


def donor_meta(c):
    best, best_score = None, -99
    tabs = [
        r[0]
        for r in c.execute(
            "SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' AND name NOT LIKE 'plus_%'"
        )
    ]
    for t in tabs:
        cols = [r[1] for r in c.execute('PRAGMA table_info("%s")' % t.replace('"', ""))]
        low = {x.lower(): x for x in cols}
        phone = _pick(low, ["phone", "mobile", "phone_number", "mobile_no", "contact", "contact_no"])
        blood = _pick(low, ["blood_type", "bloodtype", "blood_group", "bloodgroup", "blood", "bg"])
        if not (phone and blood):
            continue
        score = (2 if "donor" in t.lower() else 0) - (3 if re.search(r"request|need|patient|plus", t.lower()) else 0)
        if score > best_score:
            best_score = score
            best = {
                "table": t,
                "phone": phone,
                "blood": blood,
                "name": _pick(low, ["name", "full_name", "donor_name", "fullname"]),
                "email": _pick(low, ["email", "email_id", "mail"]),
                "state": _pick(low, ["state", "state_name"]),
                "city": _pick(low, ["city", "district", "city_name"]),
                "last": _pick(low, ["last_donation", "last_donation_date", "last_donated", "lastdonation"]),
                "lat": _pick(low, ["lat", "latitude"]),
                "lon": _pick(low, ["lon", "lng", "longitude"]),
                "cond": _pick(low, ["has_condition"]),
                "tattoo": _pick(low, ["recent_tattoo"]),
                "surgery": _pick(low, ["recent_surgery"]),
                "age": _pick(low, ["age"]),
                "weight": _pick(low, ["weight_kg", "weight"]),
                "avail": _pick(low, ["available"]),
            }
    return best


def q(col):
    return '"%s"' % col.replace('"', "") if col else None


def donor_select(m):
    parts = ["rowid AS _id", "%s AS _phone" % q(m["phone"]), "%s AS _blood" % q(m["blood"])]
    for key in ("name", "email", "state", "city", "last", "lat", "lon", "cond", "tattoo", "surgery", "age", "weight", "avail"):
        parts.append("%s AS _%s" % (q(m[key]), key) if m[key] else "NULL AS _%s" % key)
    return "SELECT %s FROM %s" % (", ".join(parts), q(m["table"]))


def public_donor(r, dist=None):
    name = (r["_name"] or "Donor").strip()
    bits = name.split()
    short = bits[0] + (" " + bits[1][0] + "." if len(bits) > 1 and bits[1] else "") if bits else "Donor"
    return {
        "id": r["_id"],
        "name": short,
        "blood": norm_blood(r["_blood"]) or str(r["_blood"] or ""),
        "state": r["_state"] or "",
        "city": r["_city"] or "",
        "last_donation": str(r["_last"] or ""),
        "distance_km": None if dist is None else round(dist, 1),
    }


def donor_ok(r):
    """Same safety rules as the main matcher: no condition / recent tattoo / recent surgery,
    age 18-65, weight >= 50 kg, available, and 90 days since the last donation."""
    if r["_cond"] or r["_tattoo"] or r["_surgery"]:
        return False
    if r["_avail"] is not None and not r["_avail"]:
        return False
    age, wt = fnum(r["_age"]), fnum(r["_weight"])
    if age is not None and not (18 <= age <= 65):
        return False
    if wt is not None and wt < 50:
        return False
    last = str(r["_last"] or "").strip()
    if last:
        try:
            if (date.today() - datetime.strptime(last[:10], "%Y-%m-%d").date()).days < 90:
                return False
        except ValueError:
            pass
    return True


def match_donors(c, req):
    m = donor_meta(c)
    if not m:
        return [], False
    ok = set(COMPAT.get(req["blood_type"], []))
    out = []
    for r in c.execute(donor_select(m)):
        if norm_blood(r["_blood"]) not in ok or not donor_ok(r):
            continue
        dist = None
        la, lo = fnum(r["_lat"]), fnum(r["_lon"])
        if la is not None and lo is not None and req["lat"] is not None and req["lon"] is not None:
            dist = haversine(req["lat"], req["lon"], la, lo)
            if req["radius_km"] and dist > req["radius_km"]:
                continue
        same_city = bool(req["city"]) and str(r["_city"] or "").strip().lower() == req["city"].strip().lower()
        same_state = bool(req["state"]) and state_key(r["_state"]) == state_key(req["state"])
        if dist is None and (req["city"] or req["state"]) and not (same_city or same_state):
            continue
        rank = (0 if same_city else 1 if same_state else 2, dist if dist is not None else 9999, 0 if norm_blood(r["_blood"]) == req["blood_type"] else 1)
        out.append((rank, public_donor(r, dist)))
    out.sort(key=lambda x: x[0])
    return [d for _, d in out[:40]], True


def get_request(c, rid, secret):
    r = c.execute("SELECT * FROM plus_requests WHERE id=?", (rid,)).fetchone()
    if r and secret and secrets.compare_digest(str(r["secret"]), str(secret)):
        return dict(r)
    return None


def get_donor(c, did):
    m = donor_meta(c)
    if not m:
        return None, None
    r = c.execute(donor_select(m) + " WHERE rowid=?", (did,)).fetchone()
    return r, m


# ----------------------------------------------- live nearby places (OpenStreetMap)
OVERPASS = ["https://overpass-api.de/api/interpreter", "https://overpass.kumi.systems/api/interpreter"]
_osm_cache = {}


def _osm_item(el, lat, lon):
    tags = el.get("tags") or {}
    name = (tags.get("name:en") or tags.get("name") or "").strip()
    la = el.get("lat", (el.get("center") or {}).get("lat"))
    lo = el.get("lon", (el.get("center") or {}).get("lon"))
    if not name or la is None or lo is None:
        return None
    is_bank = tags.get("healthcare") in ("blood_bank", "blood_donation") or tags.get("amenity") == "blood_bank"
    addr = ", ".join(
        x for x in (
            tags.get("addr:housename"), tags.get("addr:street") or tags.get("addr:place"),
            tags.get("addr:suburb"), tags.get("addr:city") or tags.get("addr:district"),
        ) if x
    )
    return {
        "name": name,
        "type": "blood_bank" if is_bank else "hospital",
        "state": (tags.get("addr:state") or "").strip(),
        "city": (tags.get("addr:city") or tags.get("addr:district") or "").strip(),
        "address": addr,
        "lat": float(la),
        "lon": float(lo),
        "phone": (tags.get("phone") or tags.get("contact:phone") or "").split(";")[0].strip(),
        "open_24x7": (tags.get("opening_hours") or "").strip() == "24/7",
        "blood": [],
        "verified": False,
        "last_checked": "",
        "source": "osm",
    }


def osm_nearby(lat, lon, radius_km):
    """Hospitals and blood banks around a point, from OpenStreetMap. Never raises; returns [] on any problem."""
    try:
        rkm = max(1, min(60, int(radius_km or 25)))
        key = (round(lat, 2), round(lon, 2), rkm)
        hit = _osm_cache.get(key)
        if hit and time.time() - hit[0] < 600:
            return hit[1]
        around = "(around:%d,%.2f,%.2f)" % (rkm * 1000, key[0], key[1])
        q = (
            "[out:json][timeout:10];("
            'nwr["amenity"="hospital"]%s;nwr["healthcare"="blood_bank"]%s;'
            'nwr["healthcare"="blood_donation"]%s;nwr["amenity"="blood_bank"]%s;'
            ");out center tags 80;" % (around, around, around, around)
        )
        data = None
        for url in OVERPASS:
            try:
                req = urllib.request.Request(
                    url, data=("data=" + urllib.parse.quote(q)).encode(),
                    headers={"User-Agent": "PulseMatch/1.0 (blood donor matcher)", "Content-Type": "application/x-www-form-urlencoded"},
                )
                with urllib.request.urlopen(req, timeout=10) as r:
                    data = json.loads(r.read().decode("utf-8"))
                break
            except Exception as e:
                print("PulseMatch Plus: overpass failed:", url, e)
        if data is None:
            return []
        out = []
        for el in data.get("elements", []):
            it = _osm_item(el, lat, lon)
            if it:
                out.append(it)
        _osm_cache[key] = (time.time(), out)
        if len(_osm_cache) > 200:
            _osm_cache.pop(next(iter(_osm_cache)))
        return out
    except Exception as e:
        print("PulseMatch Plus: nearby lookup failed:", e)
        return []


# ------------------------------------------------------------- email (optional)
def send_email(to, subject, body):
    host = os.environ.get("SMTP_HOST")
    user = os.environ.get("SMTP_USER")
    pwd = os.environ.get("SMTP_PASS")
    if not (host and user and pwd and to):
        return False
    try:
        msg = EmailMessage()
        msg["From"] = os.environ.get("SMTP_FROM", user)
        msg["To"] = to
        msg["Subject"] = subject
        msg.set_content(body)
        with smtplib.SMTP(host, int(os.environ.get("SMTP_PORT", "587")), timeout=8) as s:
            s.starttls()
            s.login(user, pwd)
            s.send_message(msg)
        return True
    except Exception as e:
        print("PulseMatch Plus: email failed:", e)
        return False


# ----------------------------------------------------------------- routes
def err(msg, code=400):
    return jsonify({"ok": False, "error": msg}), code


@bp.route("/plus")
@bp.route("/plus/")
@bp.route("/plus/respond/<token>")
def page(token=None):
    return send_from_directory(STATIC, "plus_page.html")


@bp.route("/plus/api/cities")
def api_cities():
    seen, out = set(), []
    for f in _state["facilities"]:
        k = (f["city"], f["state"])
        if f["city"] and k not in seen:
            seen.add(k)
            out.append({"city": f["city"], "state": f["state"]})
    out.sort(key=lambda x: (x["state"], x["city"]))
    return jsonify(out)


@bp.route("/plus/api/facilities")
def api_facilities():
    lat, lon = fnum(request.args.get("lat")), fnum(request.args.get("lon"))
    radius = fnum(request.args.get("radius"))
    city = (request.args.get("city") or "").strip().lower()
    blood = norm_blood(request.args.get("blood"))
    kind = (request.args.get("type") or "").strip().lower()
    have_pos = lat is not None and lon is not None
    pool = list(_state["facilities"])
    if have_pos:  # add real places around the user (OpenStreetMap), skipping ones already in our list
        known = {f["name"].strip().lower() for f in pool}
        pool += [o for o in osm_nearby(lat, lon, radius or 25) if o["name"].strip().lower() not in known]
    res = []
    for f in pool:
        if kind in ("hospital", "blood_bank") and f["type"] != kind:
            continue
        if blood and f["blood"] and blood not in f["blood"]:
            continue
        d = None
        if have_pos and f["lat"] is not None and f["lon"] is not None:
            d = haversine(lat, lon, f["lat"], f["lon"])
            if radius and d > radius:
                continue
        elif city and f["city"].lower() != city:
            continue
        item = dict(f)
        item["distance_km"] = None if d is None else round(d, 1)
        item["blood_known"] = bool(f["blood"])
        res.append(item)
    res.sort(key=lambda x: (x["distance_km"] is None, x["distance_km"] or 0, x["name"]))
    return jsonify({"ok": True, "count": len(res), "items": res[:40]})


def _create_request(d):
    """Save a patient request. Returns (request_id, secret, record)."""
    bt = norm_blood(d.get("blood_type"))
    if not bt:
        raise ValueError("Choose a valid blood type.")
    try:
        hours = max(1, min(720, int(float(d.get("hours") or 24))))
        radius = max(1, min(3000, int(float(d.get("radius_km") or 25))))
    except ValueError:
        raise ValueError("Hours and range must be numbers.")
    rec = {
        "secret": secrets.token_urlsafe(16),
        "patient_name": str(d.get("patient_name") or "")[:80],
        "patient_phone": str(d.get("patient_phone") or "")[:20],
        "blood_type": bt,
        "hours": hours,
        "radius_km": radius,
        "state": str(d.get("state") or "")[:60],
        "city": str(d.get("city") or "")[:60],
        "lat": fnum(d.get("lat")),
        "lon": fnum(d.get("lon")),
        "note": str(d.get("note") or "")[:200],
        "created_at": datetime.utcnow().isoformat(timespec="seconds"),
    }
    ensure_tables()
    with _lock:
        c = conn()
        try:
            cur = c.execute(
                "INSERT INTO plus_requests(secret,patient_name,patient_phone,blood_type,hours,radius_km,state,city,lat,lon,note,created_at) VALUES(?,?,?,?,?,?,?,?,?,?,?,?)",
                tuple(rec[k] for k in ("secret", "patient_name", "patient_phone", "blood_type", "hours", "radius_km", "state", "city", "lat", "lon", "note", "created_at")),
            )
            c.commit()
            rid = cur.lastrowid
        finally:
            c.close()
    rec["id"] = rid
    return rid, rec["secret"], rec


def create_request(d):
    """Used by the main page: returns (request_id, secret)."""
    rid, secret, _ = _create_request(d)
    return rid, secret


@bp.route("/plus/api/request", methods=["POST"])
def api_request():
    d = request.get_json(silent=True) or {}
    try:
        rid, secret, rec = _create_request(d)
        c = conn()
        try:
            donors, found_table = match_donors(c, rec)
        finally:
            c.close()
    except ValueError as e:
        return err(str(e))
    except Exception as e:
        print("PulseMatch Plus request error:", e)
        return err("Could not save the request right now. Please try again.", 503)
    return jsonify({"ok": True, "request_id": rid, "secret": secret, "donors": donors, "donor_table_found": found_table})


@bp.route("/plus/api/donors")
def api_donors():
    try:
        c = conn()
        try:
            req = get_request(c, request.args.get("request_id"), request.args.get("secret"))
            if not req:
                return err("Request not found.", 404)
            donors, _ = match_donors(c, req)
        finally:
            c.close()
        return jsonify({"ok": True, "donors": donors})
    except Exception as e:
        print("PulseMatch Plus donors error:", e)
        return err("Could not load donors.", 503)


@bp.route("/plus/api/contact-request", methods=["POST"])
def api_contact_request():
    d = request.get_json(silent=True) or {}
    try:
        with _lock:
            c = conn()
            try:
                req = get_request(c, d.get("request_id"), d.get("secret"))
                if not req:
                    return err("Request not found.", 404)
                donor, m = get_donor(c, d.get("donor_id"))
                if not donor:
                    return err("Donor not found.", 404)
                row = c.execute("SELECT * FROM plus_contact WHERE request_id=? AND donor_id=?", (req["id"], donor["_id"])).fetchone()
                if row:
                    return jsonify({"ok": True, "status": row["status"]})
                token = secrets.token_urlsafe(18)
                c.execute(
                    "INSERT INTO plus_contact(request_id,donor_id,token,status,created_at) VALUES(?,?,?,?,?)",
                    (req["id"], donor["_id"], token, "pending", datetime.utcnow().isoformat(timespec="seconds")),
                )
                c.commit()
                email, name = donor["_email"], donor["_name"] or "Donor"
            finally:
                c.close()
        link = request.url_root.rstrip("/") + "/plus/respond/" + token
        sent = False
        if email:
            sent = send_email(
                email,
                "Someone needs your blood type - PulseMatch",
                "Hi %s,\n\nA patient needs %s blood within %s hours near %s.\n"
                "You can allow or decline sharing your phone/email here:\n%s\n\n"
                "Nothing is shared unless you allow it.\n" % (name, req["blood_type"], req["hours"], req["city"] or req["state"] or "your area", link),
            )
        return jsonify({"ok": True, "status": "pending", "emailed": sent})
    except Exception as e:
        print("PulseMatch Plus contact error:", e)
        return err("Could not send the request.", 503)


@bp.route("/plus/api/contact-status", methods=["POST"])
def api_contact_status():
    d = request.get_json(silent=True) or {}
    try:
        c = conn()
        try:
            req = get_request(c, d.get("request_id"), d.get("secret"))
            if not req:
                return err("Request not found.", 404)
            out = []
            for r in c.execute("SELECT * FROM plus_contact WHERE request_id=?", (req["id"],)).fetchall():
                item = {"donor_id": r["donor_id"], "status": r["status"]}
                if r["status"] == "allowed":
                    donor, _ = get_donor(c, r["donor_id"])
                    if donor:
                        item["phone"] = donor["_phone"] or ""
                        item["email"] = donor["_email"] or ""
                out.append(item)
        finally:
            c.close()
        return jsonify({"ok": True, "items": out})
    except Exception as e:
        print("PulseMatch Plus status error:", e)
        return err("Could not load status.", 503)


def _req_info(c, token):
    row = c.execute("SELECT * FROM plus_contact WHERE token=?", (token,)).fetchone()
    if not row:
        return None, None
    req = c.execute("SELECT * FROM plus_requests WHERE id=?", (row["request_id"],)).fetchone()
    return row, req


def _info_json(row, req):
    return {
        "token": row["token"],
        "status": row["status"],
        "blood_type": req["blood_type"],
        "hours": req["hours"],
        "radius_km": req["radius_km"],
        "city": req["city"],
        "state": req["state"],
        "patient_name": req["patient_name"],
        "note": req["note"],
    }


@bp.route("/plus/api/respond-info")
def api_respond_info():
    try:
        c = conn()
        try:
            row, req = _req_info(c, request.args.get("token", ""))
            if not row:
                return err("This link is not valid.", 404)
            return jsonify({"ok": True, "item": _info_json(row, req)})
        finally:
            c.close()
    except Exception as e:
        print("PulseMatch Plus respond-info error:", e)
        return err("Could not load.", 503)


@bp.route("/plus/api/respond", methods=["POST"])
def api_respond():
    d = request.get_json(silent=True) or {}
    action = d.get("action")
    if action not in ("allow", "decline"):
        return err("Choose allow or decline.")
    try:
        with _lock:
            c = conn()
            try:
                row, req = _req_info(c, str(d.get("token", "")))
                if not row:
                    return err("This link is not valid.", 404)
                status = "allowed" if action == "allow" else "declined"
                c.execute("UPDATE plus_contact SET status=?, responded_at=? WHERE id=?", (status, datetime.utcnow().isoformat(timespec="seconds"), row["id"]))
                c.commit()
            finally:
                c.close()
        return jsonify({"ok": True, "status": status})
    except Exception as e:
        print("PulseMatch Plus respond error:", e)
        return err("Could not save your answer.", 503)


@bp.route("/plus/api/inbox", methods=["POST"])
def api_inbox():
    d = request.get_json(silent=True) or {}
    phone, email = digits(d.get("phone")), str(d.get("email") or "").strip().lower()
    if len(phone) < 10:
        return err("Enter the 10-digit phone number you registered with.")
    try:
        c = conn()
        try:
            m = donor_meta(c)
            if not m:
                return err("Donor list not found.", 404)
            mine = []
            for r in c.execute(donor_select(m)):
                if digits(r["_phone"]) != phone:
                    continue
                if r["_email"] and str(r["_email"]).strip().lower() != email:
                    continue
                mine.append(r["_id"])
            items = []
            for did in mine:
                for row in c.execute("SELECT * FROM plus_contact WHERE donor_id=? ORDER BY id DESC", (did,)).fetchall():
                    req = c.execute("SELECT * FROM plus_requests WHERE id=?", (row["request_id"],)).fetchone()
                    if req:
                        items.append(_info_json(row, req))
        finally:
            c.close()
        if not mine:
            return err("No donor found with these details. Check your phone and email.", 404)
        return jsonify({"ok": True, "items": items})
    except Exception as e:
        print("PulseMatch Plus inbox error:", e)
        return err("Could not load your requests.", 503)


# ------------------------------------------------------------------- setup
INJECT = '<link rel="stylesheet" href="/plus/static/plus.css?v=1"><script src="/plus/static/plus.js?v=1" defer></script>'


def init_plus(app, db_path):
    """Attach PulseMatch Plus to an existing Flask app. Never raises."""
    try:
        _state["db"] = db_path
        load_facilities()
        _load_state_keys()
        try:
            ensure_tables()
        except Exception as e:
            print("PulseMatch Plus: tables not ready yet:", e)
        if "pm_plus" not in app.blueprints:
            app.register_blueprint(bp)

            @app.after_request
            def _pm_inject(resp):
                try:
                    if (
                        request.method == "GET"
                        and not request.path.startswith("/plus")
                        and resp.status_code == 200
                        and resp.mimetype == "text/html"
                        and not resp.direct_passthrough
                    ):
                        body = resp.get_data(as_text=True)
                        if "/plus/static/plus.js" not in body and "data-pm-native" not in body and "</body>" in body:
                            head, _, tail = body.rpartition("</body>")
                            resp.set_data(head + INJECT + "</body>" + tail)
                except Exception:
                    pass
                return resp

        return True
    except Exception as e:
        print("PulseMatch Plus failed to load:", e)
        return False
