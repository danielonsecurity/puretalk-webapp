// Theme before first paint (no flash): saved choice, else the system's. A file, so a page's
// security policy needn't allow inline scripts.
(function () {
  var t = "system";
  try { t = localStorage.getItem("pt-theme") || "system"; } catch (e) {}
  var dark = t === "dark" || (t === "system" && window.matchMedia && matchMedia("(prefers-color-scheme: dark)").matches);
  if (dark) document.documentElement.classList.add("dark");
})();
