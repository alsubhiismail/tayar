// يختار لغة تيار: اللي اختارها المستخدم، وإلا اللي تعود يستخدم تيار بالعربي يبقى عليه، وإلا لغة الجوال
(function () {
  var l = null, old = false;
  try { l = localStorage.getItem("tayar_lang"); old = !!localStorage.getItem("tayar_onboarded"); } catch (e) {}
  if (l !== "ar" && l !== "en") {
    var ls = navigator.languages && navigator.languages.length ? navigator.languages : [navigator.language || "ar"];
    l = old || [].some.call(ls, function (x) { return /^ar/i.test(x); }) ? "ar" : "en";
  }
  var en = window.TAYAR_EN = l === "en", v = "?v=19.0";
  if (en) {
    var d = document.documentElement; d.lang = "en"; d.dir = "ltr";
    var T = { today: "Today", days: "16 days", jig: "Jig", depth: "Depth", seasons: "Seasons", plan: "Plan" };
    document.querySelectorAll("nav.tabs button").forEach(function (b) { b.lastChild.nodeValue = T[b.dataset.tab]; });
    var q = function (s) { return document.querySelector(s); };
    document.title = "Tayyar — sea conditions for anglers";
    q(".logo div").innerHTML = "Tayyar<small>Sea conditions for anglers</small>";
    q("#btnHelp").textContent = "?"; q("#btnHelp").title = "Guide"; q("#btnShare").title = "Share"; q("#btnStar").title = "Favourites";
    q("#btnLang").textContent = "ع"; q("#btnLang").title = "العربية";
    q("#locName").textContent = "Choose your location"; q("#locSub").textContent = "Tap to choose a location";
  }
  (en ? ["spots.js", "names.en.js", "seasons.en.js", "app.en.js"] : ["spots.js", "seasons.js", "app.js"]).forEach(function (f) {
    var s = document.createElement("script"); s.src = f + v; s.async = false; document.body.appendChild(s);
  });
})();
