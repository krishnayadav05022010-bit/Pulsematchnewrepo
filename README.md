# PulseMatch – Emergency Blood Donor Matcher
Flask + SQLite app that matches blood requests with compatible donors.

Run locally: `pip install -r requirements.txt && python app.py`
Deploy: start command `gunicorn app:app`

## Structure
- `app.py` – Flask backend, SQLite, matching, APIs
- `templates/index.html`, `static/` – mobile-friendly frontend (English/Hindi in `static/i18n.js`)
- `data/locations.json` – states, UTs, cities (add more cities here)
- `docs/ROADMAP.md` – module plan
