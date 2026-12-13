/* BEACON cookie choice for visitors in Europe (EEA, UK, Switzerland).
   Everyone else is measured by default, as the privacy policy says. The page's
   head script sets the consent defaults; this file shows the banner and records the choice. */
(function () {
  var KEY = "beacon-consent";
  try { var saved = localStorage.getItem(KEY); if (saved === "granted" || saved === "denied") return; } catch (e) {}

  var tz = "";
  try { tz = Intl.DateTimeFormat().resolvedOptions().timeZone || ""; } catch (e) {}
  var EU = /^(Europe\/(Amsterdam|Athens|Berlin|Bratislava|Brussels|Bucharest|Budapest|Busingen|Copenhagen|Dublin|Guernsey|Helsinki|Isle_of_Man|Jersey|Lisbon|Ljubljana|London|Luxembourg|Madrid|Malta|Nicosia|Oslo|Paris|Prague|Riga|Rome|Sofia|Stockholm|Tallinn|Vaduz|Vienna|Vilnius|Zagreb|Zurich)|Atlantic\/(Reykjavik|Canary|Madeira|Azores))$/;
  if (!EU.test(tz)) return;

  var css = document.createElement("style");
  css.id = "beacon-consent-css";
  css.textContent =
    ".bcn{position:fixed;left:16px;right:16px;bottom:16px;z-index:2147482000;max-width:560px;margin:0 auto;padding:20px 22px;border-radius:22px;background:#fff;color:#0c2a5c;font:500 .9rem/1.5 Montserrat,system-ui,-apple-system,'Segoe UI',sans-serif;box-shadow:0 0 0 1px rgba(0,74,173,.14),0 22px 60px rgba(0,48,111,.28);opacity:0;transform:translateY(16px);transition:opacity .35s ease,transform .35s cubic-bezier(.23,1,.32,1)}" +
    ".bcn.on{opacity:1;transform:none}" +
    ".bcn p{margin:0 0 14px;color:#43598a}" +
    ".bcn a{color:#004aad;font-weight:700}" +
    ".bcn-row{display:flex;gap:10px;flex-wrap:wrap}" +
    ".bcn button{flex:1 1 140px;min-height:44px;border-radius:999px;border:0;font:700 .9rem Montserrat,system-ui,sans-serif;cursor:pointer;transition:transform .16s ease}" +
    ".bcn button:active{transform:scale(.97)}" +
    ".bcn .y{background:#ff751f;color:#fff}" +
    ".bcn .n{background:#eef4fd;color:#004aad}" +
    "@media (prefers-reduced-motion:reduce){.bcn{transition:none}}";
  document.head.appendChild(css);

  var box = document.createElement("div");
  box.className = "bcn";
  box.setAttribute("role", "dialog");
  box.setAttribute("aria-label", "Cookie choice");
  box.innerHTML =
    "<p>We use Google Analytics cookies to see which pages help visitors, so we can improve the site. They stay off unless you accept. " +
    "<a href=\"/privacy.html\">Privacy Policy</a></p>" +
    "<div class=\"bcn-row\"><button type=\"button\" class=\"n\">Decline</button><button type=\"button\" class=\"y\">Accept</button></div>";

  function choose(v) {
    try { localStorage.setItem(KEY, v); } catch (e) {}
    if (window.gtag) window.gtag("consent", "update", { analytics_storage: v });
    box.classList.remove("on");
    setTimeout(function () { box.remove(); }, 400);
  }
  box.querySelector(".y").addEventListener("click", function () { choose("granted"); });
  box.querySelector(".n").addEventListener("click", function () { choose("denied"); });

  function show() { document.body.appendChild(box); requestAnimationFrame(function () { requestAnimationFrame(function () { box.classList.add("on"); }); }); }
  if (document.body) show(); else document.addEventListener("DOMContentLoaded", show);
})();
