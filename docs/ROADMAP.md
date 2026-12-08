# PulseMatch – India-wide roadmap

Status: Module 1 done. Each module is built, tested and pushed separately.

1. DONE  Hindi/English switch, all states + UTs, cities, validation, DB migration
2. Accounts & security: donor/requester/admin login, hide donor phone until donor accepts, rate limits, privacy of exact location
3. Blood request v2: urgency (1-24h), radius (5-100 km/custom), hospital address, smart matching, accept/decline
4. Hospital & blood bank directory: import ONLY from official sources, admin verifies each entry (no invented data)
5. Maps, distance, directions, notifications: Leaflet + OpenStreetMap (free), Google Maps directions links, donor alerts
6. Admin dashboard: donors, requests, hospitals, verification, cities, reported accounts

## Data rules
- No fake hospitals, donors or blood stock. Directory entries need a source URL + "verified" flag set by an admin.
- Real-time blood stock is shown only where an official integration exists; otherwise "call to confirm".
- Donor home addresses are never shown; only approximate distance.
