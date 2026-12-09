/* PulseMatch Plus - works on the main page (injected) and on /plus (standalone). */
(function () {
  if (window.__pmPlus) return;
  window.__pmPlus = true;

  var API = "/plus/api/";
  var BLOODS = ["A+", "A-", "B+", "B-", "AB+", "AB-", "O+", "O-"];
  var HOURS = [2, 4, 6, 12, 24, 48, 72];
  var KMS = [5, 10, 25, 50, 100, 250];

  var S = {
    en: {
      tab: "\uD83C\uDFE5 Hospitals & Blood Banks",
      fTitle: "Hospitals & blood banks near you",
      fSub: "Find where blood is available and how far it is.",
      blood: "Blood type", anyBlood: "Any blood type", range: "Search range", city: "City", allCities: "All cities",
      useLoc: "\uD83D\uDCCD Use my location", locOn: "Location saved", locFail: "Could not get your location. Choose a city instead.",
      find: "Find hospitals & blood banks", hospital: "Hospital", bank: "Blood bank", verified: "Verified", unverified: "Not verified - call first",
      open24: "Open 24x7", away: "km away", noDist: "Tap \u201CUse my location\u201D to see distance", call: "Call", dirs: "Directions",
      stockUnknown: "Stock not listed - call to confirm", stockHas: "Blood available:", none: "Nothing found. Try a bigger range or another city.",
      fNote: "Distance is in a straight line. Always call to confirm stock before you travel.", loading: "Loading...",
      hoursQ: "Blood needed within", hoursU: "hours", kmQ: "Search donors within", kmU: "km", extraLead: "Urgency and range",
      reqTitle: "I need blood", reqSub: "Tell us how soon you need it. Compatible donors will appear below.",
      pName: "Patient name", pPhone: "Your phone", state: "State", note: "Hospital / note (optional)", send: "Find compatible donors",
      donTitle: "Compatible donors", donEmpty: "No compatible donors found yet. Try a bigger range.", lastDon: "Last donation",
      ask: "Ask donor to share contact", asked: "Request sent. Waiting for the donor to allow.", allowed: "Donor allowed contact",
      declined: "Donor declined", refresh: "Check for replies", sameArea: "Same area", reqSaved: "Request saved.",
      consentNote: "A donor\u2019s phone and email stay hidden until the donor allows it.", phone: "Phone", email: "Email",
      inboxTitle: "Donor: requests for you", inboxSub: "Enter the phone and email you registered with to see who needs your blood.",
      emailL: "Registered email", check: "Show my requests", noReq: "No requests for you right now.",
      allow: "Allow contact", decline: "Decline", needs: "needs", within: "within", hrs: "hours", near: "near",
      yourAns: "Your answer", thanks: "Thank you. Your answer is saved.", respTitle: "Someone needs your blood",
      respSub: "If you allow, the patient can see your phone number and email. If you decline, nothing is shared.",
      badLink: "This link is not valid or has expired.", tabs: ["Hospitals & Blood Banks", "I need blood", "Donor inbox"], home: "Back to PulseMatch",
      sub: "Find compatible blood donors fast", err: "Something went wrong. Please try again."
    },
    hi: {
      tab: "\uD83C\uDFE5 \u0905\u0938\u094D\u092A\u0924\u093E\u0932 \u0914\u0930 \u092C\u094D\u0932\u0921 \u092C\u0948\u0902\u0915",
      fTitle: "\u0906\u092A\u0915\u0947 \u092A\u093E\u0938 \u0915\u0947 \u0905\u0938\u094D\u092A\u0924\u093E\u0932 \u0914\u0930 \u092C\u094D\u0932\u0921 \u092C\u0948\u0902\u0915",
      fSub: "\u0926\u0947\u0916\u0947\u0902 \u0915\u093F \u0916\u0942\u0928 \u0915\u0939\u093E\u0901 \u092E\u093F\u0932\u0947\u0917\u093E \u0914\u0930 \u0915\u093F\u0924\u0928\u0940 \u0926\u0942\u0930 \u0939\u0948\u0964",
      blood: "\u092C\u094D\u0932\u0921 \u0917\u094D\u0930\u0941\u092A", anyBlood: "\u0915\u094B\u0908 \u092D\u0940 \u092C\u094D\u0932\u0921 \u0917\u094D\u0930\u0941\u092A", range: "\u0916\u094B\u091C \u0915\u0940 \u0926\u0942\u0930\u0940", city: "\u0936\u0939\u0930", allCities: "\u0938\u092D\u0940 \u0936\u0939\u0930",
      useLoc: "\uD83D\uDCCD \u092E\u0947\u0930\u0940 \u0932\u094B\u0915\u0947\u0936\u0928 \u0932\u0947\u0902", locOn: "\u0932\u094B\u0915\u0947\u0936\u0928 \u0938\u0947\u0935 \u0939\u0941\u0908", locFail: "\u0932\u094B\u0915\u0947\u0936\u0928 \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u0940\u0964 \u0936\u0939\u0930 \u091A\u0941\u0928\u0947\u0902\u0964",
      find: "\u0905\u0938\u094D\u092A\u0924\u093E\u0932 \u0914\u0930 \u092C\u094D\u0932\u0921 \u092C\u0948\u0902\u0915 \u0916\u094B\u091C\u0947\u0902", hospital: "\u0905\u0938\u094D\u092A\u0924\u093E\u0932", bank: "\u092C\u094D\u0932\u0921 \u092C\u0948\u0902\u0915", verified: "\u0938\u0924\u094D\u092F\u093E\u092A\u093F\u0924", unverified: "\u0938\u0924\u094D\u092F\u093E\u092A\u093F\u0924 \u0928\u0939\u0940\u0902 - \u092A\u0939\u0932\u0947 \u0915\u0949\u0932 \u0915\u0930\u0947\u0902",
      open24: "24x7 \u0916\u0941\u0932\u093E", away: "\u0915\u093F\u092E\u0940 \u0926\u0942\u0930", noDist: "\u0926\u0942\u0930\u0940 \u0926\u0947\u0916\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u201C\u092E\u0947\u0930\u0940 \u0932\u094B\u0915\u0947\u0936\u0928 \u0932\u0947\u0902\u201D \u0926\u092C\u093E\u090F\u0901", call: "\u0915\u0949\u0932 \u0915\u0930\u0947\u0902", dirs: "\u0930\u093E\u0938\u094D\u0924\u093E",
      stockUnknown: "\u0938\u094D\u091F\u0949\u0915 \u0928\u0939\u0940\u0902 \u0932\u093F\u0916\u093E - \u0915\u0949\u0932 \u0915\u0930\u0915\u0947 \u092A\u0915\u094D\u0915\u093E \u0915\u0930\u0947\u0902", stockHas: "\u0909\u092A\u0932\u092C\u094D\u0927 \u0916\u0942\u0928:", none: "\u0915\u0941\u091B \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E\u0964 \u0926\u0942\u0930\u0940 \u092C\u0922\u093C\u093E\u090F\u0901 \u092F\u093E \u0926\u0942\u0938\u0930\u093E \u0936\u0939\u0930 \u091A\u0941\u0928\u0947\u0902\u0964",
      fNote: "\u0926\u0942\u0930\u0940 \u0938\u0940\u0927\u0940 \u0930\u0947\u0916\u093E \u092E\u0947\u0902 \u0939\u0948\u0964 \u091C\u093E\u0928\u0947 \u0938\u0947 \u092A\u0939\u0932\u0947 \u0915\u0949\u0932 \u0915\u0930\u0915\u0947 \u0938\u094D\u091F\u0949\u0915 \u092A\u0915\u094D\u0915\u093E \u0915\u0930\u0947\u0902\u0964", loading: "\u0932\u094B\u0921 \u0939\u094B \u0930\u0939\u093E \u0939\u0948...",
      hoursQ: "\u0916\u0942\u0928 \u0915\u093F\u0924\u0928\u0947 \u0918\u0902\u091F\u0947 \u092E\u0947\u0902 \u091A\u093E\u0939\u093F\u090F", hoursU: "\u0918\u0902\u091F\u0947", kmQ: "\u0921\u094B\u0928\u0930 \u0915\u093F\u0924\u0928\u0947 \u0915\u093F\u092E\u0940 \u0915\u0947 \u0905\u0902\u0926\u0930", kmU: "\u0915\u093F\u092E\u0940", extraLead: "\u091C\u0932\u094D\u0926\u0940 \u0914\u0930 \u0926\u0942\u0930\u0940",
      reqTitle: "\u092E\u0941\u091D\u0947 \u0916\u0942\u0928 \u091A\u093E\u0939\u093F\u090F", reqSub: "\u092C\u0924\u093E\u090F\u0901 \u0915\u093F \u0915\u093F\u0924\u0928\u0940 \u091C\u0932\u094D\u0926\u0940 \u091A\u093E\u0939\u093F\u090F\u0964 \u092E\u0947\u0932 \u0916\u093E\u0928\u0947 \u0935\u093E\u0932\u0947 \u0921\u094B\u0928\u0930 \u0928\u0940\u091A\u0947 \u0926\u093F\u0916\u0947\u0902\u0917\u0947\u0964",
      pName: "\u092E\u0930\u0940\u091C\u093C \u0915\u093E \u0928\u093E\u092E", pPhone: "\u0906\u092A\u0915\u093E \u092B\u094B\u0928", state: "\u0930\u093E\u091C\u094D\u092F", note: "\u0905\u0938\u094D\u092A\u0924\u093E\u0932 / \u0928\u094B\u091F (\u0935\u0948\u0915\u0932\u094D\u092A\u093F\u0915)", send: "\u092E\u0947\u0932 \u0916\u093E\u0928\u0947 \u0935\u093E\u0932\u0947 \u0921\u094B\u0928\u0930 \u0916\u094B\u091C\u0947\u0902",
      donTitle: "\u092E\u0947\u0932 \u0916\u093E\u0928\u0947 \u0935\u093E\u0932\u0947 \u0921\u094B\u0928\u0930", donEmpty: "\u0905\u092D\u0940 \u0915\u094B\u0908 \u0921\u094B\u0928\u0930 \u0928\u0939\u0940\u0902 \u092E\u093F\u0932\u093E\u0964 \u0926\u0942\u0930\u0940 \u092C\u0922\u093C\u093E\u090F\u0901\u0964", lastDon: "\u0906\u0916\u093C\u093F\u0930\u0940 \u0926\u093E\u0928",
      ask: "\u0921\u094B\u0928\u0930 \u0938\u0947 \u0938\u0902\u092A\u0930\u094D\u0915 \u0915\u0940 \u0905\u0928\u0941\u092E\u0924\u093F \u092E\u093E\u0901\u0917\u0947\u0902", asked: "\u0905\u0928\u0941\u0930\u094B\u0927 \u092D\u0947\u091C \u0926\u093F\u092F\u093E\u0964 \u0921\u094B\u0928\u0930 \u0915\u0947 \u091C\u0935\u093E\u092C \u0915\u093E \u0907\u0902\u0924\u091C\u093C\u093E\u0930\u0964", allowed: "\u0921\u094B\u0928\u0930 \u0928\u0947 \u0905\u0928\u0941\u092E\u0924\u093F \u0926\u0940", declined: "\u0921\u094B\u0928\u0930 \u0928\u0947 \u092E\u0928\u093E \u0915\u093F\u092F\u093E", refresh: "\u091C\u0935\u093E\u092C \u0926\u0947\u0916\u0947\u0902", sameArea: "\u0938\u0902\u092C\u0902\u0927\u093F\u0924 \u0907\u0932\u093E\u0915\u093E", reqSaved: "\u0905\u0928\u0941\u0930\u094B\u0927 \u0938\u0947\u0935 \u0939\u0941\u0906\u0964",
      consentNote: "\u0921\u094B\u0928\u0930 \u0915\u093E \u092B\u094B\u0928 \u0914\u0930 \u0908\u092E\u0947\u0932 \u0924\u092D\u0940 \u0926\u093F\u0916\u0947\u0902\u0917\u0947 \u091C\u092C \u0921\u094B\u0928\u0930 \u0905\u0928\u0941\u092E\u0924\u093F \u0926\u0947\u0964", phone: "\u092B\u094B\u0928", email: "\u0908\u092E\u0947\u0932",
      inboxTitle: "\u0921\u094B\u0928\u0930: \u0906\u092A\u0915\u0947 \u0932\u093F\u090F \u0905\u0928\u0941\u0930\u094B\u0927", inboxSub: "\u0930\u091C\u093F\u0938\u094D\u091F\u0930 \u0915\u093F\u092F\u093E \u0939\u0941\u0906 \u092B\u094B\u0928 \u0914\u0930 \u0908\u092E\u0947\u0932 \u0921\u093E\u0932\u0947\u0902\u0964",
      emailL: "\u0930\u091C\u093F\u0938\u094D\u091F\u0930\u094D\u0921 \u0908\u092E\u0947\u0932", check: "\u092E\u0947\u0930\u0947 \u0905\u0928\u0941\u0930\u094B\u0927 \u0926\u0947\u0916\u0947\u0902", noReq: "\u0905\u092D\u0940 \u0906\u092A\u0915\u0947 \u0932\u093F\u090F \u0915\u094B\u0908 \u0905\u0928\u0941\u0930\u094B\u0927 \u0928\u0939\u0940\u0902\u0964",
      allow: "\u0905\u0928\u0941\u092E\u0924\u093F \u0926\u0947\u0902", decline: "\u092E\u0928\u093E \u0915\u0930\u0947\u0902", needs: "\u0915\u094B \u091A\u093E\u0939\u093F\u090F", within: "\u0915\u0947 \u0905\u0902\u0926\u0930", hrs: "\u0918\u0902\u091F\u0947", near: "\u0915\u0947 \u092A\u093E\u0938",
      yourAns: "\u0906\u092A\u0915\u093E \u091C\u0935\u093E\u092C", thanks: "\u0927\u0928\u094D\u092F\u0935\u093E\u0926\u0964 \u0906\u092A\u0915\u093E \u091C\u0935\u093E\u092C \u0938\u0947\u0935 \u0939\u094B \u0917\u092F\u093E\u0964", respTitle: "\u0915\u093F\u0938\u0940 \u0915\u094B \u0906\u092A\u0915\u0947 \u0916\u0942\u0928 \u0915\u0940 \u091C\u093C\u0930\u0942\u0930\u0924 \u0939\u0948",
      respSub: "\u0905\u0928\u0941\u092E\u0924\u093F \u0926\u0947\u0928\u0947 \u092A\u0930 \u092E\u0930\u0940\u091C\u093C \u0906\u092A\u0915\u093E \u092B\u094B\u0928 \u0914\u0930 \u0908\u092E\u0947\u0932 \u0926\u0947\u0916 \u0938\u0915\u0947\u0917\u093E\u0964 \u092E\u0928\u093E \u0915\u0930\u0928\u0947 \u092A\u0930 \u0915\u0941\u091B \u0928\u0939\u0940\u0902 \u0926\u093F\u0916\u0947\u0917\u093E\u0964",
      badLink: "\u092F\u0939 \u0932\u093F\u0902\u0915 \u0938\u0939\u0940 \u0928\u0939\u0940\u0902 \u0939\u0948 \u092F\u093E \u0916\u0924\u094D\u092E \u0939\u094B \u091A\u0941\u0915\u093E \u0939\u0948\u0964", tabs: ["\u0905\u0938\u094D\u092A\u0924\u093E\u0932 \u0914\u0930 \u092C\u094D\u0932\u0921 \u092C\u0948\u0902\u0915", "\u092E\u0941\u091D\u0947 \u0916\u0942\u0928 \u091A\u093E\u0939\u093F\u090F", "\u0921\u094B\u0928\u0930 \u0907\u0928\u092C\u0949\u0915\u094D\u0938"], home: "PulseMatch \u092A\u0930 \u0935\u093E\u092A\u0938",
      sub: "\u0938\u0939\u0940 \u092C\u094D\u0932\u0921 \u0921\u094B\u0928\u0930 \u091C\u0932\u094D\u0926\u0940 \u0922\u0942\u0902\u0922\u0947\u0902", err: "\u0915\u0941\u091B \u0917\u0932\u0924 \u0939\u0941\u0906\u0964 \u092B\u093F\u0930 \u0915\u094B\u0936\u093F\u0936 \u0915\u0930\u0947\u0902\u0964"
    }
  };

  S.en.kind = "Show"; S.en.allKinds = "Hospitals & blood banks"; S.en.onlyHosp = "Hospitals only"; S.en.onlyBank = "Blood banks only";
  S.en.osm = "Map data - call to confirm"; S.en.useLocHint = "Tap \u201CUse my location\u201D to see places and distance near you.";
  S.hi.kind = "\u0926\u093F\u0916\u093E\u090F\u0901"; S.hi.allKinds = "\u0905\u0938\u094D\u092A\u0924\u093E\u0932 \u0914\u0930 \u092C\u094D\u0932\u0921 \u092C\u0948\u0902\u0915"; S.hi.onlyHosp = "\u0938\u093F\u0930\u094D\u092B\u093C \u0905\u0938\u094D\u092A\u0924\u093E\u0932"; S.hi.onlyBank = "\u0938\u093F\u0930\u094D\u092B\u093C \u092C\u094D\u0932\u0921 \u092C\u0948\u0902\u0915";
  S.hi.osm = "\u092E\u0948\u092A \u0921\u0947\u091F\u093E - \u0915\u0949\u0932 \u0915\u0930\u0915\u0947 \u092A\u0915\u094D\u0915\u093E \u0915\u0930\u0947\u0902"; S.hi.useLocHint = "\u0905\u092A\u0928\u0947 \u092A\u093E\u0938 \u0915\u0940 \u091C\u0917\u0939 \u0914\u0930 \u0926\u0942\u0930\u0940 \u0926\u0947\u0916\u0928\u0947 \u0915\u0947 \u0932\u093F\u090F \u201C\u092E\u0947\u0930\u0940 \u0932\u094B\u0915\u0947\u0936\u0928 \u0932\u0947\u0902\u201D \u0926\u092C\u093E\u090F\u0901\u0964";

  var DEVA = /[\u0900-\u097F]/;
  var forcedLang = null;
  function lang() {
    if (forcedLang) return forcedLang;
    try { var l = localStorage.getItem("pm_lang"); if (l === "hi" || l === "en") return l; } catch (e) {}
    var txt = (document.body && document.body.innerText || "").slice(0, 700).replace(/\u0939\u093F\u0928\u094D\u0926\u0940|\u0939\u093F\u0902\u0926\u0940/g, "");
    return DEVA.test(txt) ? "hi" : "en";
  }
  function t(k) { var d = S[lang()] || S.en; return d[k] != null ? d[k] : S.en[k]; }

  function h(tag, props) {
    var e = document.createElement(tag);
    props = props || {};
    for (var k in props) {
      if (k === "text") e.textContent = props[k];
      else if (k === "class") e.className = props[k];
      else if (k.indexOf("on") === 0) e.addEventListener(k.slice(2), props[k]);
      else if (props[k] !== null && props[k] !== undefined) e.setAttribute(k, props[k]);
    }
    for (var i = 2; i < arguments.length; i++) {
      var c = arguments[i];
      if (c == null) continue;
      e.appendChild(typeof c === "string" ? document.createTextNode(c) : c);
    }
    return e;
  }

  function api(path, body) {
    var opts = body ? { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify(body) } : {};
    return fetch(API + path, opts).then(function (r) { return r.json().catch(function () { return { ok: false, error: t("err") }; }); })
      .catch(function () { return { ok: false, error: t("err") }; });
  }

  function field(label, input, cls) {
    return h("div", { class: "pm-field " + (cls || "") }, h("label", { text: label }), input);
  }
  function select(opts, getLabel) {
    var s = h("select");
    opts.forEach(function (o) { s.appendChild(h("option", { value: o.v != null ? o.v : o, text: o.l != null ? o.l : (getLabel ? getLabel(o) : o) })); });
    return s;
  }
  function msg(box, text, bad) { box.className = "pm-msg " + (bad ? "pm-bad" : "pm-good"); box.textContent = text || ""; }

  // ------------------------------------------------------------ location
  var loc = { lat: null, lon: null };
  function getLocation(done, statusEl) {
    if (!navigator.geolocation) { msg(statusEl, t("locFail"), true); return; }
    navigator.geolocation.getCurrentPosition(function (p) {
      loc.lat = p.coords.latitude; loc.lon = p.coords.longitude;
      msg(statusEl, t("locOn"));
      if (done) done();
    }, function () { msg(statusEl, t("locFail"), true); }, { enableHighAccuracy: false, timeout: 12000, maximumAge: 300000 });
  }

  // ------------------------------------------------------ facilities view
  function facilitiesView() {
    var root = h("div", { class: "pm-card" });
    root.appendChild(h("h3", { class: "pm-title", text: t("fTitle") }));
    root.appendChild(h("p", { class: "pm-sub", text: t("fSub") }));
    var bloodSel = select([{ v: "", l: t("anyBlood") }].concat(BLOODS.map(function (b) { return { v: b, l: b }; })));
    var kmSel = select(KMS.map(function (k) { return { v: k, l: k + " " + t("kmU") }; }));
    kmSel.value = "50";
    var citySel = select([{ v: "", l: t("allCities") }]);
    var kindSel = select([{ v: "", l: t("allKinds") }, { v: "blood_bank", l: t("onlyBank") }, { v: "hospital", l: t("onlyHosp") }]);
    var status = h("div", { class: "pm-msg" });
    var list = h("div", { class: "pm-list" });

    function run() {
      list.textContent = ""; list.appendChild(h("p", { class: "pm-msg", text: t("loading") }));
      var qs = [];
      if (bloodSel.value) qs.push("blood=" + encodeURIComponent(bloodSel.value));
      if (kindSel.value) qs.push("type=" + kindSel.value);
      if (loc.lat != null) { qs.push("lat=" + loc.lat, "lon=" + loc.lon, "radius=" + kmSel.value); }
      else if (citySel.value) qs.push("city=" + encodeURIComponent(citySel.value));
      api("facilities?" + qs.join("&")).then(function (r) {
        list.textContent = "";
        if (!r.ok || !r.items.length) { list.appendChild(h("p", { class: "pm-msg", text: t("none") })); return; }
        r.items.forEach(function (f) { list.appendChild(facilityCard(f)); });
      });
    }
    var locBtn = h("button", { type: "button", class: "pm-btn pm-ghost pm-full", text: t("useLoc"), onclick: function () { getLocation(run, status); } });
    var go = h("button", { type: "button", class: "pm-btn pm-full", text: t("find"), onclick: run });
    root.appendChild(h("div", { class: "pm-row" }, field(t("kind"), kindSel), field(t("blood"), bloodSel)));
    root.appendChild(h("div", { class: "pm-row" }, field(t("range"), kmSel), field(t("city"), citySel)));
    root.appendChild(h("div", { class: "pm-row" }, h("div", { class: "pm-field" }, locBtn), h("div", { class: "pm-field" }, go)));
    root.appendChild(status);
    root.appendChild(list);
    root.appendChild(h("p", { class: "pm-note", text: t("fNote") }));
    api("cities").then(function (cs) {
      (cs || []).forEach(function (c) { citySel.appendChild(h("option", { value: c.city, text: c.city + (c.state ? ", " + c.state : "") })); });
    });
    if (loc.lat != null) msg(status, t("locOn")); else msg(status, t("useLocHint"));
    run();
    return root;
  }

  function facilityCard(f) {
    var chips = h("div", { class: "pm-chips" },
      h("span", { class: "pm-chip", text: f.type === "blood_bank" ? t("bank") : t("hospital") }),
      h("span", { class: "pm-chip " + (f.verified ? "pm-ok" : "pm-warn"), text: f.verified ? t("verified") : t("unverified") }));
    if (f.open_24x7) chips.appendChild(h("span", { class: "pm-chip", text: t("open24") }));
    if (f.source === "osm") chips.appendChild(h("span", { class: "pm-chip", text: t("osm") }));
    var card = h("div", { class: "pm-item" }, h("h4", { text: f.name }));
    card.appendChild(chips);
    card.appendChild(h("div", { class: "pm-meta", text: [f.address, f.city, f.state].filter(Boolean).join(", ") }));
    if (f.distance_km != null) card.appendChild(h("div", { class: "pm-meta" }, h("span", { class: "pm-dist", text: f.distance_km + " " + t("away") })));
    else card.appendChild(h("div", { class: "pm-meta", text: t("noDist") }));
    card.appendChild(h("div", { class: "pm-meta", text: f.blood_known ? t("stockHas") + " " + f.blood.join(", ") : t("stockUnknown") }));
    var acts = h("div", { class: "pm-actions" });
    if (f.phone) acts.appendChild(h("a", { class: "pm-btn pm-small", href: "tel:" + f.phone.replace(/[^\d+]/g, ""), text: t("call") + " " + f.phone }));
    if (f.lat != null) acts.appendChild(h("a", { class: "pm-btn pm-small pm-ghost", target: "_blank", rel: "noopener", href: "https://www.google.com/maps/dir/?api=1&destination=" + f.lat + "," + f.lon, text: t("dirs") }));
    card.appendChild(acts);
    return card;
  }

  // ------------------------------------------- extra fields (hours + km)
  function extras() {
    var hoursSel = select(HOURS.map(function (x) { return { v: x, l: x + " " + t("hoursU") }; })); hoursSel.value = "6";
    var kmSel = select(KMS.map(function (k) { return { v: k, l: k + " " + t("kmU") }; })); kmSel.value = "25";
    var status = h("div", { class: "pm-msg" });
    var locBtn = h("button", { type: "button", class: "pm-btn pm-ghost pm-small", text: t("useLoc"), onclick: function () { getLocation(null, status); } });
    var node = h("div", { class: "pm-extras pm-wrap" },
      h("p", { class: "pm-lead", text: t("extraLead") }),
      h("div", { class: "pm-row" }, field(t("hoursQ"), hoursSel), field(t("kmQ"), kmSel)),
      locBtn, status);
    return { node: node, get: function () { return { hours: +hoursSel.value, radius_km: +kmSel.value, lat: loc.lat, lon: loc.lon }; } };
  }

  // ------------------------------------------------ donor results + consent
  var store = {
    get: function () { try { return JSON.parse(localStorage.getItem("pm_req") || "null"); } catch (e) { return null; } },
    set: function (v) { try { localStorage.setItem("pm_req", JSON.stringify(v)); } catch (e) {} }
  };

  function donorResults(box, info, donors) {
    box.textContent = "";
    var wrap = h("div", { class: "pm-wrap" });
    var card = h("div", { class: "pm-card" }, h("h3", { class: "pm-title", text: t("donTitle") + " (" + info.blood_type + ")" }),
      h("p", { class: "pm-sub", text: t("consentNote") }));
    var list = h("div", { class: "pm-list" });
    var refreshBtn = h("button", { type: "button", class: "pm-btn pm-ghost pm-small", text: t("refresh") });
    var cards = {};
    if (!donors.length) list.appendChild(h("p", { class: "pm-msg", text: t("donEmpty") }));
    donors.forEach(function (d) {
      var chips = h("div", { class: "pm-chips" }, h("span", { class: "pm-chip pm-blood", text: d.blood }),
        h("span", { class: "pm-chip", text: [d.city, d.state].filter(Boolean).join(", ") || t("sameArea") }));
      if (d.distance_km != null) chips.appendChild(h("span", { class: "pm-chip", text: d.distance_km + " " + t("away") }));
      var area = h("div", { class: "pm-contact-area" });
      var btn = h("button", { type: "button", class: "pm-btn pm-small", text: t("ask") });
      btn.addEventListener("click", function () {
        btn.disabled = true;
        api("contact-request", { request_id: info.request_id, secret: info.secret, donor_id: d.id }).then(function (r) {
          if (!r.ok) { btn.disabled = false; area.textContent = ""; area.appendChild(h("div", { class: "pm-msg pm-bad", text: r.error || t("err") })); return; }
          paint(d.id, r.status || "pending");
        });
      });
      var item = h("div", { class: "pm-item" }, h("h4", { text: d.name }), chips);
      if (d.tag) item.appendChild(h("div", { class: "pm-meta", text: d.tag }));
      if (d.last_donation) item.appendChild(h("div", { class: "pm-meta", text: t("lastDon") + ": " + d.last_donation }));
      item.appendChild(h("div", { class: "pm-actions" }, btn));
      item.appendChild(area);
      cards[d.id] = { btn: btn, area: area };
      list.appendChild(item);
    });
    function paint(id, status, c) {
      var o = cards[id]; if (!o) return;
      o.area.textContent = "";
      if (status === "pending") { o.btn.style.display = "none"; o.area.appendChild(h("div", { class: "pm-msg", text: t("asked") })); }
      else if (status === "declined") { o.btn.style.display = "none"; o.area.appendChild(h("div", { class: "pm-msg pm-bad", text: t("declined") })); }
      else if (status === "allowed") {
        o.btn.style.display = "none";
        var box = h("div", { class: "pm-contact" }, h("strong", { text: t("allowed") }));
        if (c && c.phone) box.appendChild(h("div", null, t("phone") + ": ", h("a", { href: "tel:" + c.phone, text: c.phone })));
        if (c && c.email) box.appendChild(h("div", null, t("email") + ": ", h("a", { href: "mailto:" + c.email, text: c.email })));
        o.area.appendChild(box);
      }
    }
    function refresh() {
      api("contact-status", { request_id: info.request_id, secret: info.secret }).then(function (r) {
        if (r.ok) r.items.forEach(function (x) { paint(x.donor_id, x.status, x); });
      });
    }
    refreshBtn.addEventListener("click", refresh);
    card.appendChild(list);
    card.appendChild(h("div", { class: "pm-actions" }, refreshBtn));
    wrap.appendChild(card);
    box.appendChild(wrap);
    refresh();
    if (box._pmTimer) clearInterval(box._pmTimer);
    var timer = box._pmTimer = setInterval(function () { if (!document.body.contains(box)) clearInterval(timer); else refresh(); }, 20000);
  }

  function submitRequest(data, box, statusEl, btn) {
    if (btn) btn.disabled = true;
    return api("request", data).then(function (r) {
      if (btn) btn.disabled = false;
      if (!r.ok) { if (statusEl) msg(statusEl, r.error || t("err"), true); return; }
      if (statusEl) msg(statusEl, t("reqSaved"));
      var info = { request_id: r.request_id, secret: r.secret, blood_type: data.blood_type };
      store.set(info);
      donorResults(box, info, r.donors || []);
    });
  }

  // ------------------------------------------- standalone "I need blood" form
  function requestView() {
    var root = h("div");
    var card = h("div", { class: "pm-card" }, h("h3", { class: "pm-title", text: t("reqTitle") }), h("p", { class: "pm-sub", text: t("reqSub") }));
    var name = h("input", { type: "text", autocomplete: "name" });
    var phone = h("input", { type: "tel", autocomplete: "tel", inputmode: "tel" });
    var bt = select(BLOODS);
    var state = h("input", { type: "text" });
    var city = h("input", { type: "text" });
    var note = h("input", { type: "text" });
    var ex = extras();
    var status = h("div", { class: "pm-msg" });
    var results = h("div");
    var go = h("button", { type: "button", class: "pm-btn pm-full", text: t("send") });
    go.addEventListener("click", function () {
      var e = ex.get();
      submitRequest({ patient_name: name.value, patient_phone: phone.value, blood_type: bt.value, state: state.value, city: city.value, note: note.value,
        hours: e.hours, radius_km: e.radius_km, lat: e.lat, lon: e.lon }, results, status, go);
    });
    card.appendChild(h("div", { class: "pm-row" }, field(t("pName"), name), field(t("pPhone"), phone)));
    card.appendChild(h("div", { class: "pm-row" }, field(t("blood"), bt), field(t("state"), state), field(t("city"), city)));
    card.appendChild(ex.node);
    card.appendChild(h("div", { class: "pm-row" }, field(t("note"), note)));
    card.appendChild(go); card.appendChild(status);
    root.appendChild(card); root.appendChild(results);
    var saved = store.get();
    if (saved && saved.request_id) {
      api("donors?request_id=" + saved.request_id + "&secret=" + encodeURIComponent(saved.secret)).then(function (r) {
        if (r.ok) donorResults(results, saved, r.donors || []);
      });
    }
    return root;
  }

  // ------------------------------------------------------------ donor inbox
  function respondButtons(item, area) {
    area.textContent = "";
    if (item.status !== "pending") {
      area.appendChild(h("div", { class: "pm-msg " + (item.status === "allowed" ? "pm-good" : "pm-bad"), text: item.status === "allowed" ? t("allowed") : t("declined") }));
      return;
    }
    function send(action) {
      api("respond", { token: item.token, action: action }).then(function (r) {
        area.textContent = "";
        area.appendChild(h("div", { class: "pm-msg " + (r.ok ? "pm-good" : "pm-bad"), text: r.ok ? t("thanks") : (r.error || t("err")) }));
      });
    }
    area.appendChild(h("div", { class: "pm-actions" },
      h("button", { type: "button", class: "pm-btn pm-small", text: t("allow"), onclick: function () { send("allow"); } }),
      h("button", { type: "button", class: "pm-btn pm-small pm-ghost", text: t("decline"), onclick: function () { send("decline"); } })));
  }

  function requestSummary(item) {
    var place = item.city || item.state || "-";
    if (lang() === "hi") return place + " \u0915\u0947 \u092A\u093E\u0938 " + item.hours + " \u0918\u0902\u091F\u0947 \u0915\u0947 \u0905\u0902\u0926\u0930 " + item.blood_type + " \u091A\u093E\u0939\u093F\u090F";
    return item.blood_type + " needed within " + item.hours + " hours near " + place;
  }

  function inboxView() {
    var card = h("div", { class: "pm-card" }, h("h3", { class: "pm-title", text: t("inboxTitle") }), h("p", { class: "pm-sub", text: t("inboxSub") }));
    var phone = h("input", { type: "tel", inputmode: "tel", autocomplete: "tel" });
    var email = h("input", { type: "email", autocomplete: "email" });
    var status = h("div", { class: "pm-msg" });
    var list = h("div", { class: "pm-list" });
    var go = h("button", { type: "button", class: "pm-btn pm-full", text: t("check") });
    go.addEventListener("click", function () {
      list.textContent = ""; status.textContent = "";
      api("inbox", { phone: phone.value, email: email.value }).then(function (r) {
        if (!r.ok) { msg(status, r.error || t("err"), true); return; }
        if (!r.items.length) { msg(status, t("noReq")); return; }
        r.items.forEach(function (it) {
          var area = h("div");
          list.appendChild(h("div", { class: "pm-item" }, h("h4", { text: requestSummary(it) }),
            it.patient_name ? h("div", { class: "pm-meta", text: it.patient_name + (it.note ? " - " + it.note : "") }) : null, area));
          respondButtons(it, area);
        });
      });
    });
    card.appendChild(h("div", { class: "pm-row" }, field(t("pPhone"), phone), field(t("emailL"), email)));
    card.appendChild(go); card.appendChild(status); card.appendChild(list);
    return card;
  }

  function respondPage(token) {
    var card = h("div", { class: "pm-card" }, h("h3", { class: "pm-title", text: t("respTitle") }));
    var area = h("div");
    card.appendChild(area);
    api("respond-info?token=" + encodeURIComponent(token)).then(function (r) {
      if (!r.ok) { area.appendChild(h("p", { class: "pm-msg pm-bad", text: t("badLink") })); return; }
      area.appendChild(h("p", { class: "pm-sub", text: t("respSub") }));
      area.appendChild(h("div", { class: "pm-item" }, h("h4", { text: requestSummary(r.item) }),
        r.item.patient_name ? h("div", { class: "pm-meta", text: r.item.patient_name + (r.item.note ? " - " + r.item.note : "") }) : null));
      var ans = h("div", { class: "pm-contact-area" });
      area.appendChild(ans);
      respondButtons(r.item, ans);
    });
    return card;
  }

  // ====================================================== standalone page
  function mountStandalone() {
    var main = document.getElementById("pm-main");
    var tabsBox = document.getElementById("pm-tabs");
    var langBox = document.getElementById("pm-lang");
    var sub = document.getElementById("pm-subtitle");
    var home = document.getElementById("pm-home");
    var active = 0;
    var qtab = (location.search.match(/[?&]tab=([a-z]+)/) || [])[1];
    if (qtab === "blood") active = 1; else if (qtab === "inbox") active = 2;
    var respondTok = (location.pathname.match(/\/plus\/respond\/([^\/?#]+)/) || [])[1];

    function render() {
      document.documentElement.lang = lang();
      sub.textContent = t("sub"); home.textContent = t("home");
      langBox.textContent = "";
      [["en", "English"], ["hi", "\u0939\u093F\u0928\u094D\u0926\u0940"]].forEach(function (p) {
        langBox.appendChild(h("button", { type: "button", class: lang() === p[0] ? "pm-on" : "", text: p[1], onclick: function () {
          forcedLang = p[0]; try { localStorage.setItem("pm_lang", p[0]); } catch (e) {} render(); } }));
      });
      main.textContent = "";
      if (respondTok) { tabsBox.style.display = "none"; main.appendChild(respondPage(respondTok)); return; }
      tabsBox.textContent = "";
      t("tabs").forEach(function (label, i) {
        tabsBox.appendChild(h("button", { type: "button", class: "pm-tabbtn" + (i === active ? " pm-on" : ""), text: label, onclick: function () { active = i; render(); } }));
      });
      main.appendChild([facilitiesView, requestView, inboxView][active]());
    }
    render();
  }

  // ====================================================== main-page inject
  function lightness(el) {
    var m = (getComputedStyle(el).backgroundColor || "").match(/\d+(\.\d+)?/g);
    return m ? (+m[0]) + (+m[1]) + (+m[2]) : 765;
  }
  function deepestMatch(re) {
    var all = [].slice.call(document.querySelectorAll("button,a,[role=tab],[role=button],div,span,li"));
    var hits = all.filter(function (e) { var x = (e.textContent || "").trim(); return x && x.length < 45 && re.test(x); });
    return hits.filter(function (e) { return !hits.some(function (o) { return o !== e && e.contains(o); }); })[0];
  }

  function mountMain() {
    var needTab = deepestMatch(/need blood|blood needed|\u0916\u0942\u0928 \u091A\u093E\u0939\u093F\u090F|\u0930\u0915\u094D\u0924 \u091A\u093E\u0939\u093F\u090F/i);
    var donTab = deepestMatch(/want to donate|\u0926\u093E\u0928 \u0915\u0930\u0928\u093E|\u0926\u093E\u0928 \u0915\u0930\u0928\u0947/i);
    var panel = null, hidden = [], ourTab = null;

    function floating() {
      var b = h("button", { type: "button", class: "pm-btn pm-floating", text: t("tab") });
      b.addEventListener("click", function () { location.href = "/plus"; });
      document.body.appendChild(b);
    }

    if (needTab && donTab && needTab !== donTab && needTab.parentElement) {
      try {
        var bar = needTab.parentElement;
        while (bar && !bar.contains(donTab)) bar = bar.parentElement;
        var tabsParent = needTab.parentElement; // where the two tab buttons live
        var inactiveTpl = lightness(needTab) >= lightness(donTab) ? needTab : donTab;
        var activeTpl = inactiveTpl === needTab ? donTab : needTab;
        var inactive = { cls: inactiveTpl.className, style: inactiveTpl.getAttribute("style") };
        var activeLook = { cls: activeTpl.className, style: activeTpl.getAttribute("style") };
        ourTab = inactiveTpl.cloneNode(false);
        ourTab.removeAttribute("id"); ourTab.removeAttribute("onclick"); ourTab.removeAttribute("href"); ourTab.removeAttribute("data-tab");
        ourTab.textContent = t("tab");
        ourTab.className = inactive.cls + " pm-tab-extra";
        if (ourTab.tagName === "BUTTON") ourTab.setAttribute("type", "button");
        if (getComputedStyle(tabsParent).display === "flex") tabsParent.style.flexWrap = "wrap";
        tabsParent.appendChild(ourTab);

        var anchor = tabsParent;
        while (anchor.parentElement && anchor.parentElement !== document.body && !anchor.nextElementSibling) anchor = anchor.parentElement;
        panel = h("div", { class: "pm-wrap", id: "pm-main-panel", style: "display:none" });
        anchor.parentElement.insertBefore(panel, anchor.nextElementSibling);

        var look = function (el, o) { el.className = o.cls + (el === ourTab ? " pm-tab-extra" : ""); if (o.style == null) el.removeAttribute("style"); else el.setAttribute("style", o.style); if (el === ourTab) { el.style.flex = "1 1 100%"; } };
        var open = function () {
          hidden = [];
          var n = anchor.nextElementSibling;
          for (; n; n = n.nextElementSibling) {
            if (n === panel || /^(SCRIPT|STYLE|LINK|FOOTER)$/.test(n.tagName)) continue;
            n.setAttribute("data-pm-d", n.style.display || ""); n.style.display = "none"; hidden.push(n);
          }
          look(needTab, inactive); look(donTab, inactive); look(ourTab, activeLook);
          panel.textContent = ""; panel.appendChild(facilitiesView()); panel.style.display = "block";
        };
        var close = function () {
          hidden.forEach(function (n) { n.style.display = n.getAttribute("data-pm-d") || ""; n.removeAttribute("data-pm-d"); });
          hidden = []; panel.style.display = "none"; look(ourTab, inactive);
        };
        ourTab.addEventListener("click", function (e) { e.preventDefault(); open(); });
        document.addEventListener("click", function (e) {
          if (panel.style.display !== "none" && (needTab.contains(e.target) || donTab.contains(e.target))) close();
        }, true);
      } catch (e) { console.warn("PulseMatch Plus: tab fallback", e); if (!ourTab) floating(); }
    } else {
      floating();
    }

    // ---- extra fields inside the existing "I need blood" form
    function findNeedHost() {
      var sels = [].slice.call(document.querySelectorAll("select")).filter(function (s) {
        return [].some.call(s.options, function (o) { return /^(A|B|AB|O)\s*[+-]$/.test(o.text.trim()) || /^(A|B|AB|O)\s*[+-]$/.test(o.value.trim()); });
      });
      var cands = sels.map(function (s) { return s.closest("form") || s.parentElement.parentElement; });
      return cands.filter(function (c) { return c && !/last donation|weight|tattoo|\u0905\u0902\u0924\u093F\u092E \u0926\u093E\u0928|\u0906\u0916\u093C\u093F\u0930\u0940 \u0926\u093E\u0928/i.test(c.textContent); })[0] || null;
    }
    function labelFor(f) {
      var txt = "";
      if (f.id) { var l = document.querySelector('label[for="' + f.id + '"]'); if (l) txt = l.textContent; }
      if (!txt && f.closest("label")) txt = f.closest("label").textContent;
      if (!txt && f.previousElementSibling && f.previousElementSibling.tagName === "LABEL") txt = f.previousElementSibling.textContent;
      return (txt + " " + (f.name || "") + " " + (f.id || "") + " " + (f.placeholder || "")).toLowerCase();
    }
    function selText(s) { return s.options[s.selectedIndex] ? s.options[s.selectedIndex].text.trim() : ""; }
    function readForm(host) {
      var d = { patient_name: "", patient_phone: "", blood_type: "", state: "", city: "", note: "" };
      [].forEach.call(host.querySelectorAll("input,select,textarea"), function (f) {
        if (f.closest(".pm-extras") || f.type === "hidden" || f.type === "submit") return;
        var k = labelFor(f);
        if (f.tagName === "SELECT") {
          var v = selText(f);
          if (/^(A|B|AB|O)\s*[+-]$/.test(v)) d.blood_type = v.replace(/\s+/g, "");
          else if (/state|\u0930\u093E\u091C\u094D\u092F/.test(k)) d.state = /select/i.test(v) ? "" : v;
          else if (/city|district|\u0936\u0939\u0930|\u091C\u093C\u093F\u0932\u093E/.test(k)) d.city = /select/i.test(v) ? "" : v;
        } else if (/phone|mobile|\u092B\u094B\u0928|\u092E\u094B\u092C\u093E\u0907\u0932/.test(k)) d.patient_phone = f.value;
        else if (/name|\u0928\u093E\u092E/.test(k) && !/hospital|\u0905\u0938\u094D\u092A\u0924\u093E\u0932/.test(k)) d.patient_name = f.value;
        else if (/hospital|note|\u0905\u0938\u094D\u092A\u0924\u093E\u0932/.test(k)) d.note = f.value;
      });
      return d;
    }
    function mountExtras() {
      var host = findNeedHost();
      if (!host || host.querySelector(".pm-extras")) return;
      var ex = extras();
      var btns = host.querySelectorAll("button[type=submit],input[type=submit],button:not([type])");
      var submit = btns.length ? btns[btns.length - 1] : null;
      if (submit && submit.parentElement) submit.parentElement.insertBefore(ex.node, submit); else host.appendChild(ex.node);
      var resBox = h("div", { id: "pm-need-results" });
      host.parentElement.insertBefore(resBox, host.nextElementSibling);
      var fire = function () {
        var d = readForm(host);
        if (!d.blood_type) return;
        var e = ex.get();
        d.hours = e.hours; d.radius_km = e.radius_km; d.lat = e.lat; d.lon = e.lon;
        submitRequest(d, resBox, null, null);
      };
      if (host.tagName === "FORM") host.addEventListener("submit", fire, true);
      else if (submit) submit.addEventListener("click", fire, true);
    }
    try { mountExtras(); } catch (e) { console.warn("PulseMatch Plus: extras skipped", e); }

    // language switch: rebuild our labels
    document.addEventListener("click", function (e) {
      var b = e.target.closest && e.target.closest("button,a,div,span");
      if (!b) return;
      var x = (b.textContent || "").trim();
      if (x === "English" || x === "\u0939\u093F\u0928\u094D\u0926\u0940") {
        forcedLang = x === "English" ? "en" : "hi";
        try { localStorage.setItem("pm_lang", forcedLang); } catch (er) {}
        if (ourTab) ourTab.textContent = t("tab");
        var ex = document.querySelector(".pm-extras");
        if (ex) { var host = ex.parentElement, fresh = null; ex.remove(); mountExtras(); }
        if (panel && panel.style.display !== "none") { panel.textContent = ""; panel.appendChild(facilitiesView()); }
      }
    }, false);
  }

  // Used by the main page (templates/index.html), which now has the third tab built in.
  window.PMPlus = {
    t: t,
    setLang: function (l) { if (l === "en" || l === "hi") forcedLang = l; },
    setLocation: function (la, lo) { loc.lat = la; loc.lon = lo; },
    mountFacilities: function (el) { el.textContent = ""; el.appendChild(facilitiesView()); },
    showDonors: function (box, info, donors) { donorResults(box, info, donors); },
    resumeRequest: function () { return store.get(); },
    saveRequest: function (info) { store.set(info); }
  };

  function boot() {
    if (document.getElementById("pm-main")) mountStandalone();
    else if (document.body.hasAttribute("data-pm-native")) return;
    else mountMain();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", boot); else boot();
})();
