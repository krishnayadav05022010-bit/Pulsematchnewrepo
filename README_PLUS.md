# PulseMatch Plus

New (nothing existing is removed; originals are saved in `backup_before_plus/`):

1. **Hospitals & Blood Banks** - third tab on the home page, plus the full page at `/plus`.
   Shows distance (tap "Use my location"), blood availability, call and directions buttons.
2. **I need blood** - two new questions: blood needed within (hours) and search range (km).
3. **Donor contact only with permission** - phone/email stay hidden. The patient taps
   "Ask donor to share contact". The donor allows or declines (email link if SMTP is set,
   or at `/plus` > Donor inbox). Only after "Allow" does the patient see the contact.

## Add your city's hospitals and blood banks
Edit `plus/data/facilities.csv` (one row each). Use only details you have checked.
Set `verified` to `yes` only after you confirm the phone and address yourself.
`blood_available` looks like `O+;O-;A+` (leave blank if unknown).
The 9 starter rows are well-known hospitals with approximate map points, marked not verified, with no phone numbers.

## Optional: email the donor
Set these environment variables (Vercel > Settings > Environment Variables):
`SMTP_HOST`, `SMTP_PORT` (587), `SMTP_USER`, `SMTP_PASS`, optional `SMTP_FROM`.
Without them, donors see requests under `/plus` > Donor inbox.

## Remember
On Vercel the SQLite file lives in `/tmp` and resets. Requests and consent answers are not permanent until you move to a hosted database.

## Update: third tab built into the main page + donor privacy fixed
- The home page now has a real third tab, **Hospitals & Blood Banks** (no more floating button).
  With "Use my location" it lists nearby hospitals and blood banks with distance, address, call and directions.
  Places come from `plus/data/facilities.csv` plus live OpenStreetMap data (marked "Map data - call to confirm").
  If the map service is unreachable, the CSV list still works.
- The main "I need blood" results no longer contain donor phone/email at all. The patient taps
  **Ask donor to share contact**. Phone and email appear only after the donor taps **Allow**
  (email link, or Donor inbox at `/plus?tab=inbox`). Donors only appear as "First name + initial".
- Donors can add an optional email when registering (needed for the email notification).
- "Blood needed within" and "Search donors within" are now on the main form.
- The Plus matcher also applies the health rules (condition, tattoo, surgery, age, weight, 90-day gap).
