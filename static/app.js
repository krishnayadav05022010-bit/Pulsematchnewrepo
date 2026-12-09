let LANG = "en";
try { LANG = localStorage.getItem("pm_lang") || "en"; } catch (e) {}
const T = (k, v = {}) => {
  let s = (I18N[LANG] && I18N[LANG][k]) ?? I18N.en[k] ?? k;
  for (const x in v) s = s.replace("{" + x + "}", v[x]);
  return s;
};
const $ = (id) => document.getElementById(id);
const loc = { r: {}, d: {} };
let STATES = [];
const CITY_CACHE = {};
let lastMatches = null;
let lastInfo = null;

// ---------- language ----------
function applyLang() {
  document.documentElement.lang = LANG;
  document.title = T("title") + " – " + T("subtitle");
  document.querySelectorAll("[data-i18n]").forEach((el) => (el.textContent = T(el.dataset.i18n)));
  document.querySelectorAll("[data-i18n-ph]").forEach((el) => (el.placeholder = T(el.dataset.i18nPh)));
  $("lang_en").classList.toggle("on", LANG === "en");
  $("lang_hi").classList.toggle("on", LANG === "hi");
  ["r", "d"].forEach((p) => { fillStates(p); fillCities(p); });
  fillRanges();
  if (window.PMPlus) PMPlus.setLang(LANG);
  if (!$("p3").classList.contains("hide") && window.PMPlus) PMPlus.mountFacilities($("p3"));
  renderResults();
}
function fillRanges() {
  const fill = (id, vals, unit, def) => {
    const sel = $(id), keep = sel.value || String(def);
    sel.innerHTML = "";
    vals.forEach((v) => sel.append(opt(String(v), v + " " + T(unit))));
    sel.value = keep;
  };
  fill("r_hours", [2, 4, 6, 12, 24, 48, 72], "hours_u", 6);
  fill("r_km", [5, 10, 25, 50, 100, 250], "km_u", 25);
}
function setLang(l) {
  LANG = l;
  if (window.PMPlus) PMPlus.setLang(l);
  try { localStorage.setItem("pm_lang", l); } catch (e) {}
  applyLang();
}

// ---------- state / city ----------
function opt(value, text) {
  const o = document.createElement("option");
  o.value = value; o.textContent = text; return o;
}
function fillStates(p) {
  const sel = $(p + "_state"), keep = sel.value;
  sel.innerHTML = "";
  sel.append(opt("", T("select_state")));
  const groups = { state: document.createElement("optgroup"), ut: document.createElement("optgroup") };
  groups.state.label = LANG === "hi" ? "राज्य" : "States";
  groups.ut.label = LANG === "hi" ? "केंद्र शासित प्रदेश" : "Union Territories";
  STATES.forEach((s) => groups[s.type].append(opt(s.code, s[LANG] || s.en)));
  sel.append(groups.state, groups.ut);
  sel.value = keep;
}
function fillCities(p) {
  const sel = $(p + "_city"), keep = sel.value;
  const code = $(p + "_state").value;
  sel.innerHTML = "";
  sel.append(opt("", T("select_city")));
  (CITY_CACHE[code] || []).forEach((c) => sel.append(opt(c, c)));
  if (code) sel.append(opt("__other__", T("other_city")));
  sel.value = keep;
  $(p + "_city_other_box").classList.toggle("hide", sel.value !== "__other__");
}
async function onStateChange(p) {
  const code = $(p + "_state").value;
  $(p + "_city").value = "";
  if (code && !CITY_CACHE[code]) {
    try {
      const r = await fetch("/api/states/" + code + "/cities");
      CITY_CACHE[code] = (await r.json()).cities || [];
    } catch (e) { CITY_CACHE[code] = []; }
  }
  fillCities(p);
}
function onCityChange(p) {
  $(p + "_city_other_box").classList.toggle("hide", $(p + "_city").value !== "__other__");
}
const getCity = (p) => ($(p + "_city").value === "__other__" ? $(p + "_city_other").value : $(p + "_city").value);

// ---------- UI ----------
function tab(n) {
  $("p1").classList.toggle("hide", n != 1);
  $("p2").classList.toggle("hide", n != 2);
  $("p3").classList.toggle("hide", n != 3);
  $("t1").classList.toggle("on", n == 1);
  $("t2").classList.toggle("on", n == 2);
  $("t3").classList.toggle("on", n == 3);
  lastMatches = null; lastInfo = null;
  const box = $("results");
  if (box._pmTimer) { clearInterval(box._pmTimer); box._pmTimer = null; }
  box.innerHTML = "";
  if (n == 3 && window.PMPlus) PMPlus.mountFacilities($("p3"));
  else if (n == 3) $("p3").textContent = T("net_error");
}
function geo(k) {
  const out = $(k + "_geo");
  if (!navigator.geolocation) { out.textContent = T("loc_fail"); return; }
  navigator.geolocation.getCurrentPosition(
    (p) => {
      loc[k] = { lat: p.coords.latitude, lon: p.coords.longitude }; out.textContent = T("loc_ok");
      if (k === "r" && window.PMPlus) PMPlus.setLocation(p.coords.latitude, p.coords.longitude);
    },
    () => { out.textContent = T("loc_fail"); }
  );
}
function show(id, text, bad) {
  const box = $(id); box.innerHTML = "";
  const d = document.createElement("div");
  d.className = "msg" + (bad ? " err" : ""); d.textContent = text; box.append(d);
}
async function post(url, body) {
  try {
    const r = await fetch(url, { method: "POST", headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ ...body, lang: LANG }) });
    return { ok: r.ok, data: await r.json() };
  } catch (e) { return { ok: false, data: { error: T("net_error") } }; }
}

async function register() {
  const { ok, data } = await post("/api/donors", {
    name: $("d_name").value, phone: $("d_phone").value, email: $("d_email").value, blood_type: $("d_bt").value,
    state: $("d_state").value, city: getCity("d"), last_donation: $("d_last").value,
    blood_test_date: $("d_test").value, has_condition: $("d_cond").value,
    condition_details: $("d_cdet").value, age: $("d_age").value, weight_kg: $("d_wt").value,
    recent_tattoo: $("d_tat").value, recent_surgery: $("d_surg").value,
    on_medication: $("d_med").value, ...loc.d });
  show("d_msg", ok ? data.message : data.error, !ok);
}
async function request_blood() {
  const { ok, data } = await post("/api/requests", {
    patient_name: $("r_name").value, contact_phone: $("r_phone").value, blood_type: $("r_bt").value,
    units: $("r_units").value, hospital: $("r_hosp").value, state: $("r_state").value,
    city: getCity("r"), hours: $("r_hours").value, radius_km: $("r_km").value, ...loc.r });
  if (!ok) { show("r_msg", data.error, true); return; }
  $("r_msg").innerHTML = "";
  lastMatches = data.matches;
  lastInfo = { request_id: data.request_id, secret: data.secret, blood_type: $("r_bt").value };
  if (window.PMPlus && data.request_id) PMPlus.saveRequest(lastInfo);
  renderResults();
}
const stateName = (code) => { const x = STATES.find((s) => s.code === code); return x ? (x[LANG] || x.en) : (code || ""); };
function renderResults() {
  const box = $("results"); box.innerHTML = "";
  if (lastMatches === null) return;
  if (!lastMatches.length) {
    const c = document.createElement("div"); c.className = "card";
    c.textContent = T("res_none"); box.append(c);
    const b = document.createElement("button"); b.className = "go alt";
    b.textContent = T("find_banks"); b.onclick = () => tab(3); c.append(b);
    return;
  }
  // Donor phone / email are NOT in the data any more. Contact is shared only after the donor allows it.
  const donors = lastMatches.map((m) => ({
    id: m.id, name: m.name, blood: m.blood_type, city: m.city, state: stateName(m.state),
    distance_km: m.distance_km, last_donation: "",
    tag: (m.exact_match ? T("exact") : T("compatible")) +
      (m.recently_tested ? " · " + T("tested") : "") + (m.needs_medical_check ? " · " + T("med_check") : ""),
  }));
  if (window.PMPlus && lastInfo) { PMPlus.showDonors(box, lastInfo, donors); return; }
  const c = document.createElement("div"); c.className = "card"; c.textContent = T("net_error"); box.append(c);
}

// ---------- start ----------
(async function init() {
  try { STATES = await (await fetch("/api/states")).json(); } catch (e) { STATES = []; }
  applyLang();
})();
