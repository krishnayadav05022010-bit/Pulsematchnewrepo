# PulseMatch - Emergency Blood Finder (React Prototype)

React (CDN se) + localStorage. Koi backend, npm, build ya login nahi.

## Chalane ka tareeka
- `index.html` browser me kholo (internet chahiye, kyunki React CDN se aata hai), ya
- folder me `python3 -m http.server 8000` chalao aur `localhost:8000` kholo.
- Online (free): GitHub repo > Settings > Pages > Branch `main` > Save.

GPS sirf https ya localhost pe chalta hai. Na chale to shehar dropdown se location chuno.

## Features
- Need Blood: nearest hospitals/blood banks (stock ke saath), nearby donors, distance, ETA, map
- Become Donor: naam, phone, email, blood group, age, weight, last bimari + date, last donation, tattoo/surgery, location, contact permission
- Eligibility auto-check (age 18-65, weight 45+ kg, donation gap 90 din, bimari wait period)
- Hospital Stock: hospital/blood bank add karo, group-wise units update karo
- Reset demo data: 12 shehron ka dummy data

## Code ka structure
Sab React code `index.html` ke andar `<script type="text/babel">` me hai:
`App` > `FindBlood`, `DonorTab`, `HospitalTab` (+ `LocationPicker`, `MapView`, cards).
Matching logic: `findMatches()`, eligibility: `checkEligibility()`.

Eligibility rules sirf basic guideline hain, final jaanch doctor/blood bank ki hogi.
