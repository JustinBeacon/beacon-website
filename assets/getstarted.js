/* BEACON "Get started" popup: five questions, then an optional role question, then a thank-you.
   Open it from anywhere with a [data-get-started] element or any link to /get-started/.
   Submissions go to justin@beaconuae.com through Web3Forms. */
(function () {
  "use strict";
  var KEY = "1695917b-8bd3-4cd7-bb47-bcdc350c26ae";   // Web3Forms access key for justin@beaconuae.com (safe to be public)
  var WA = "https://wa.me/971547775023";
  var BUTTON_TEXT = "Start my UAE company";

  var INDUSTRIES = ["Trading & Export", "Consulting & Services", "E-commerce & Retail", "Tech & IT", "Real Estate & Construction", "Food & Hospitality", "Healthcare & Wellness", "Something else"];
  var COMMON = ["United Arab Emirates", "India", "Pakistan", "United Kingdom", "United States", "Russia", "Egypt", "Bangladesh", "Philippines", "Nigeria", "Turkey", "Germany", "France", "Hungary"];
  var COUNTRIES = ("Afghanistan,Albania,Algeria,Andorra,Angola,Antigua and Barbuda,Argentina,Armenia,Australia,Austria,Azerbaijan,Bahamas,Bahrain,Bangladesh,Barbados,Belarus,Belgium,Belize,Benin,Bhutan,Bolivia,Bosnia and Herzegovina,Botswana,Brazil,Brunei,Bulgaria,Burkina Faso,Burundi,Cambodia,Cameroon,Canada,Cape Verde,Central African Republic,Chad,Chile,China,Colombia,Comoros,Congo,Costa Rica,Croatia,Cuba,Cyprus,Czech Republic,Denmark,Djibouti,Dominica,Dominican Republic,DR Congo,Ecuador,Egypt,El Salvador,Equatorial Guinea,Eritrea,Estonia,Eswatini,Ethiopia,Fiji,Finland,France,Gabon,Gambia,Georgia,Germany,Ghana,Greece,Grenada,Guatemala,Guinea,Guinea-Bissau,Guyana,Haiti,Honduras,Hong Kong,Hungary,Iceland,India,Indonesia,Iran,Iraq,Ireland,Israel,Italy,Ivory Coast,Jamaica,Japan,Jordan,Kazakhstan,Kenya,Kiribati,Kosovo,Kuwait,Kyrgyzstan,Laos,Latvia,Lebanon,Lesotho,Liberia,Libya,Liechtenstein,Lithuania,Luxembourg,Madagascar,Malawi,Malaysia,Maldives,Mali,Malta,Marshall Islands,Mauritania,Mauritius,Mexico,Micronesia,Moldova,Monaco,Mongolia,Montenegro,Morocco,Mozambique,Myanmar,Namibia,Nauru,Nepal,Netherlands,New Zealand,Nicaragua,Niger,Nigeria,North Korea,North Macedonia,Norway,Oman,Pakistan,Palau,Palestine,Panama,Papua New Guinea,Paraguay,Peru,Philippines,Poland,Portugal,Qatar,Romania,Russia,Rwanda,Saint Kitts and Nevis,Saint Lucia,Saint Vincent and the Grenadines,Samoa,San Marino,Sao Tome and Principe,Saudi Arabia,Senegal,Serbia,Seychelles,Sierra Leone,Singapore,Slovakia,Slovenia,Solomon Islands,Somalia,South Africa,South Korea,South Sudan,Spain,Sri Lanka,Sudan,Suriname,Sweden,Switzerland,Syria,Taiwan,Tajikistan,Tanzania,Thailand,Timor-Leste,Togo,Tonga,Trinidad and Tobago,Tunisia,Turkey,Turkmenistan,Tuvalu,Uganda,Ukraine,United Arab Emirates,United Kingdom,United States,Uruguay,Uzbekistan,Vanuatu,Vatican City,Venezuela,Vietnam,Yemen,Zambia,Zimbabwe").split(",");

  var STEPS = [
    { id: "name", q: "What should we call you?", type: "name" },
    { id: "industry", q: "What industry are you in?", type: "choice", opts: INDUSTRIES },
    { id: "country", q: "Which country are you from?", type: "country" },
    { id: "phone", q: "Which number is best to reach you on?", type: "phone" },
    { id: "email", q: "What is your email?", type: "email" },
    { id: "designation", q: "What is your role?", type: "designation" }   // dummy question, asked after the lead is sent and not collected
  ];



  /* a page can set window.BEACON_GS = { steps, button, subject(ans), from, loc, afterPreset } before this loads */
  var CFG = window.BEACON_GS || {};
  if (CFG.steps) STEPS = CFG.steps;
  if (CFG.button) BUTTON_TEXT = CFG.button;

  var root, panel, qEl, sEl, bodyEl, progEl, countEl, ans = {}, idx = 0, lastFocus = null, built = false, done = false, sending = false, leadSent = false;
  var reduced = window.matchMedia && window.matchMedia("(prefers-reduced-motion: reduce)").matches;

  function esc(s) { return String(s).replace(/[&<>"']/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]; }); }
  function track(name, p) { try { if (window.gtag) window.gtag("event", name, p || {}); } catch (e) {} }

  function loadCss() {
    if (document.getElementById("gsm-css")) return;
    var l = document.createElement("link"); l.id = "gsm-css"; l.rel = "stylesheet"; l.href = "/assets/getstarted.css?v=8"; document.head.appendChild(l);
  }

  function build() {
    if (built) return; built = true; loadCss();
    root = document.createElement("div"); root.className = "gsm"; root.id = "gsm"; root.setAttribute("aria-hidden", "true");
    root.innerHTML =
      '<div class="gsm-backdrop" data-gsm-close></div>' +
      '<div class="gsm-panel" role="dialog" aria-modal="true" aria-labelledby="gsm-q" tabindex="-1">' +
        '<div class="gsm-head">' +
          '<button type="button" class="gsm-x" data-gsm-close aria-label="Close"><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round"><path d="M3 3l10 10M13 3L3 13"/></svg></button>' +
          '<div class="gsm-top"><div class="gsm-prog" aria-hidden="true">' + STEPS.map(function () { return "<i></i>"; }).join("") + '</div><span class="gsm-count" id="gsm-count"></span></div>' +
          '<div id="gsm-hd"><h2 class="gsm-q" id="gsm-q" tabindex="-1"></h2><p class="gsm-s" id="gsm-s"></p></div>' +
        '</div>' +
        '<div class="gsm-body" id="gsm-body"></div>' +
      '</div>';
    document.body.appendChild(root);
    panel = root.querySelector(".gsm-panel"); qEl = root.querySelector("#gsm-q"); sEl = root.querySelector("#gsm-s");
    bodyEl = root.querySelector("#gsm-body"); progEl = root.querySelector(".gsm-prog"); countEl = root.querySelector("#gsm-count");

    root.addEventListener("click", function (e) {
      if (e.target.closest("[data-gsm-close]")) { close(); return; }
      var opt = e.target.closest(".gsm-opt");
      if (opt) { choose(opt); return; }
      if (e.target.closest("[data-gsm-skip]")) { thanks(); return; }
      if (e.target.closest(".gsm-back")) { go(idx - 1, true); return; }
      var nx = e.target.closest("[data-gsm-next]");
      if (nx) { next(); return; }
    });
    root.addEventListener("submit", function (e) { e.preventDefault(); next(); });
    root.addEventListener("keydown", function (e) {
      if (e.key === "Escape") { e.stopPropagation(); close(); return; }
      if (e.key !== "Tab") return;
      var f = Array.prototype.slice.call(panel.querySelectorAll('button, [href], input, select, [tabindex]:not([tabindex="-1"])')).filter(function (x) { return !x.disabled && x.offsetParent !== null; });
      if (!f.length) return;
      var first = f[0], last = f[f.length - 1];
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) { e.preventDefault(); last.focus(); }
      else if (!e.shiftKey && document.activeElement === last) { e.preventDefault(); first.focus(); }
    });
  }

  function field(id, label, type, ac, extra) {
    return '<div class="gsm-field"><label for="gsm-' + id + '">' + label + '</label><input id="gsm-' + id + '" name="' + id + '" type="' + type + '" autocomplete="' + ac + '" ' + (extra || "") + ' value="' + esc(ans[id] || "") + '" required><span class="gsm-msg"></span></div>';
  }

  function render(dir) {
    var st = STEPS[idx], h = "";
    qEl.textContent = st.q; sEl.textContent = "";
    countEl.textContent = "Step " + (idx + 1) + " of " + STEPS.length;
    Array.prototype.forEach.call(progEl.children, function (el, i) { el.classList.toggle("on", i <= idx); });
    if (st.type === "choice") {
      h = '<div class="gsm-opts' + (st.one ? " one" : "") + '">' + st.opts.map(function (o) {
        return '<button type="button" class="gsm-opt' + (ans[st.id] === o ? " is-sel" : "") + '" data-v="' + esc(o) + '" aria-pressed="' + (ans[st.id] === o ? "true" : "false") + '">' + esc(o) + '</button>';
      }).join("") + '</div>';
    } else if (st.type === "country") {
      var sel = ans.country || "";
      h = '<form novalidate><div class="gsm-field"><label for="gsm-country">Country</label><select id="gsm-country" name="country" required><option value=""' + (sel ? "" : " selected") + ' disabled>Choose your country</option>' +
        '<optgroup label="Most common">' + COMMON.map(function (c) { return '<option' + (sel === c ? " selected" : "") + '>' + esc(c) + '</option>'; }).join("") + '</optgroup>' +
        '<optgroup label="All countries">' + COUNTRIES.map(function (c) { return '<option' + (sel === c ? " selected" : "") + '>' + esc(c) + '</option>'; }).join("") + '</optgroup></select><span class="gsm-msg"></span></div>' +
        '<button type="submit" class="gsm-next">Continue</button>' + backRow() + '</form>';
    } else if (st.type === "name") {
      h = '<form novalidate>' + field("name", "Your name", "text", "name", 'maxlength="120"') +
        '<button type="submit" class="gsm-next">Continue</button>' + backRow() + '</form>';
    } else if (st.type === "phone") {
      h = '<form novalidate>' + field("phone", "Phone or WhatsApp", "tel", "tel", 'inputmode="tel" maxlength="40" placeholder="+971 50 123 4567"') +
        '<button type="submit" class="gsm-next">Continue</button>' + backRow() + '</form>';
    } else if (st.type === "designation") {
      h = '<form novalidate>' + field("designation", "Your role, for example Founder or Director", "text", "organization-title", 'maxlength="120"') +
        '<button type="submit" class="gsm-next">Finish</button>' +
        '<div class="gsm-foot"><button type="button" class="gsm-back" data-gsm-skip>Skip</button></div></form>';
    } else if (st.type === "email") {
      h = '<form novalidate><input type="checkbox" name="botcheck" class="gsm-trap" tabindex="-1" autocomplete="off" aria-hidden="true">' +
        field("email", "Email", "email", "email", 'inputmode="email" maxlength="160"') +
        '<button type="submit" class="gsm-next" id="gsm-send"><span>' + esc(BUTTON_TEXT) + '</span><svg viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M3 8h10M9 4l4 4-4 4"/></svg></button>' +
        '<p class="gsm-error" id="gsm-error" role="alert">Something went wrong and your details were not sent. Please message us on <a href="' + WA + '" target="_blank" rel="noopener">WhatsApp</a> or call +971 54 777 5023.</p>' +
        backRow() + '<p class="gsm-note">Straight to our advisors. No spam. See our <a href="/privacy.html" target="_blank" rel="noopener">Privacy Policy</a>.</p></form>';
    }
    bodyEl.innerHTML = '<div class="gsm-step' + (dir === "back" ? " back" : "") + '">' + h + '</div>';
    bodyEl.scrollTop = 0;
    var first = bodyEl.querySelector("input:not(.gsm-trap), select");
    (first || qEl).focus({ preventScroll: true });   // choice screens focus the question, so no option is ringed until someone tabs in
    track("get_started_step", { step: idx + 1, step_name: st.id });
  }
  function backRow() { return idx ? '<div class="gsm-foot"><button type="button" class="gsm-back"><svg width="14" height="14" viewBox="0 0 16 16" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true"><path d="M13 8H3M7 4 3 8l4 4"/></svg>Back</button></div>' : ""; }

  function go(i, back) { if (i < 0) return; if (i >= STEPS.length) { thanks(); return; } idx = i; render(back ? "back" : "fwd"); }

  function choose(btn) {
    var st = STEPS[idx]; ans[st.id] = btn.getAttribute("data-v");
    Array.prototype.forEach.call(bodyEl.querySelectorAll(".gsm-opt"), function (b) { var on = b === btn; b.classList.toggle("is-sel", on); b.setAttribute("aria-pressed", on ? "true" : "false"); });
    setTimeout(function () { if (STEPS[idx] === st) go(idx + 1); }, reduced ? 0 : 170);
  }

  function badField(el) {
    var v = (el.value || "").trim();
    if (el.type === "email") return !/^[^@\s]+@[^@\s]+\.[^@\s]{2,}$/.test(v) ? "Please enter a valid email address." : "";
    if (el.type === "tel") return v.replace(/[^0-9]/g, "").length < 7 ? "Please enter a number we can reach you on." : "";
    if (el.tagName === "SELECT") return !v ? "Please choose your country." : "";
    return v.length < 2 ? "This one is needed." : "";
  }

  function next() {
    var st = STEPS[idx]; if (st.type === "choice" || sending) return;
    if (st.type === "designation") { thanks(); return; }   // the role is a dummy question: never sent, never stored
    var form = bodyEl.querySelector("form"), firstBad = null;
    Array.prototype.forEach.call(form.querySelectorAll(".gsm-field"), function (f) {
      var el = f.querySelector("input,select"), m = badField(el);
      f.classList.toggle("err", !!m); f.querySelector(".gsm-msg").textContent = m; el.setAttribute("aria-invalid", m ? "true" : "false");
      if (m && !firstBad) firstBad = el; else if (!m) ans[el.name] = el.value.trim();
    });
    if (firstBad) { firstBad.focus(); return; }
    if (st.type === "email") { submit(form); return; }
    go(idx + 1);
  }

  function submit(form) {
    if (form.botcheck && form.botcheck.checked) return;
    var err = bodyEl.querySelector("#gsm-error"), btn = bodyEl.querySelector("#gsm-send"), label = btn.querySelector("span").textContent;
    err.classList.remove("on");
    var d = { access_key: KEY, subject: "New BEACON lead: " + ans.name + " (" + ans.industry + ")", from_name: "BEACON website", name: ans.name, email: ans.email, phone: ans.phone, industry: ans.industry, country: ans.country, page: location.href, referrer: document.referrer || "direct", botcheck: "" };
    if (CFG.subject) { d.subject = CFG.subject(ans); if (CFG.from) d.from_name = CFG.from; Object.keys(ans).forEach(function (k) { if (!(k in d) && k !== "designation") d[k] = ans[k]; }); }
    sending = true; btn.disabled = true; btn.querySelector("span").textContent = "Sending...";
    var fail = function () { sending = false; btn.disabled = false; btn.querySelector("span").textContent = label; err.classList.add("on"); };
    if (!KEY || KEY.indexOf("REPLACE") === 0) { fail(); return; }
    fetch("https://api.web3forms.com/submit", { method: "POST", headers: { "Content-Type": "application/json", Accept: "application/json" }, body: JSON.stringify(d) })
      .then(function (r) { return r.json().then(function (j) { return r.ok && j && j.success; }); })
      .then(function (ok) { if (!ok) { fail(); return; } sending = false; track("lead_form_submit", { industry: ans.industry, country: ans.country, link_location: CFG.loc || "get-started-popup" }); leadSent = true; go(idx + 1); })
      .catch(fail);
  }

  function thanks() {
    done = true;
    Array.prototype.forEach.call(progEl.children, function (el) { el.classList.add("on"); });
    countEl.textContent = "Done";
    var first = (ans.name || "").split(" ")[0];
    root.querySelector("#gsm-hd").innerHTML = '<div class="gsm-tick" aria-hidden="true"><svg viewBox="0 0 28 28" fill="none"><path d="M6 14.5 11.5 20 22 8.5" stroke="#fff" stroke-width="3" stroke-linecap="round" stroke-linejoin="round"/></svg></div><h2 class="gsm-q" id="gsm-q" tabindex="-1">Thank you, ' + esc(first) + '.</h2><p class="gsm-s" id="gsm-s">One of our advisors will contact you shortly.</p>';
    qEl = root.querySelector("#gsm-q");
    bodyEl.innerHTML = '<div class="gsm-step"><div class="gsm-done-row"><button type="button" class="gsm-next" data-gsm-close>Done</button><a class="gsm-next ghost" href="/guides/" style="text-decoration:none">Read our guides while you wait</a></div></div>';
    qEl.focus({ preventScroll: true });
  }

  function reset() {
    ans = {}; idx = 0; done = false; sending = false; leadSent = false;
    var hd = root.querySelector("#gsm-hd"); hd.innerHTML = '<h2 class="gsm-q" id="gsm-q" tabindex="-1"></h2><p class="gsm-s" id="gsm-s"></p>';
    qEl = root.querySelector("#gsm-q"); sEl = root.querySelector("#gsm-s");
  }

  function open(opener, where, preset) {
    build();
    if (done) reset();
    if (preset) { reset(); Object.keys(preset).forEach(function (k) { ans[k] = preset[k]; }); idx = CFG.afterPreset || 0; }
    lastFocus = opener || document.activeElement;
    var sw = window.innerWidth - document.documentElement.clientWidth;
    document.documentElement.classList.add("gsm-lock"); if (sw > 0) document.documentElement.style.paddingRight = sw + "px";
    root.classList.remove("is-out"); root.classList.add("is-open"); root.setAttribute("aria-hidden", "false");
    render("fwd");
    requestAnimationFrame(function () { requestAnimationFrame(function () { root.classList.add("is-in"); }); });
    track("get_started_open", { link_location: where || (document.body && document.body.getAttribute("data-page")) || location.pathname });
  }

  function close() {
    if (!root || !root.classList.contains("is-open")) return;
    if (leadSent) done = true;   // lead already went out: the next open starts fresh
    root.classList.add("is-out"); root.classList.remove("is-in");
    setTimeout(function () {
      root.classList.remove("is-open", "is-out"); root.setAttribute("aria-hidden", "true");
      document.documentElement.classList.remove("gsm-lock"); document.documentElement.style.paddingRight = "";
      if (lastFocus && lastFocus.focus) { try { lastFocus.focus({ preventScroll: true }); } catch (e) {} }
    }, reduced ? 0 : 160);
  }

  document.addEventListener("click", function (e) {
    if (e.defaultPrevented || e.button || e.metaKey || e.ctrlKey || e.shiftKey || e.altKey) return;
    var t = e.target.closest && e.target.closest("[data-get-started], a[href$='get-started/'], a[href$='get-started']");
    if (!t) return;
    e.preventDefault(); open(t, t.getAttribute("data-loc") || "");
  });

  window.BeaconGetStarted = { open: open, close: close };
  if (/\/get-started\/?$/.test(location.pathname)) {
    var go0 = function () { open(null, "direct"); };
    if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", go0); else go0();
  }
})();
