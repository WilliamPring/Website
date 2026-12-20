// Light/dark toggle + a small easter egg. Loaded in <head> without defer so the saved
// theme is applied before first paint (no flash). No inline script: the CSP is script-src 'self'.
(function () {
  var root = document.documentElement;
  var KEY = "theme";
  var saved = null;
  try { saved = localStorage.getItem(KEY); } catch (e) {}
  if (saved === "light" || saved === "dark") root.setAttribute("data-theme", saved);

  var media = window.matchMedia("(prefers-color-scheme: dark)");
  function current() {
    return root.getAttribute("data-theme") || (media.matches ? "dark" : "light");
  }

  function label(btn) {
    var next = current() === "dark" ? "light" : "dark";
    btn.textContent = next === "dark" ? "☾" : "☀";
    btn.setAttribute("aria-label", "Switch to " + next + " mode");
    btn.title = "Switch to " + next + " mode";
  }

  document.addEventListener("DOMContentLoaded", function () {
    var btn = document.createElement("button");
    btn.type = "button";
    btn.className = "theme-toggle";
    label(btn);
    btn.addEventListener("click", function () {
      var next = current() === "dark" ? "light" : "dark";
      root.setAttribute("data-theme", next);
      try { localStorage.setItem(KEY, next); } catch (e) {}
      label(btn);
    });
    media.addEventListener("change", function () { label(btn); });
    document.body.appendChild(btn);

    // Easter egg 1: the Konami code (↑ ↑ ↓ ↓ ← → ← → b a) switches to a Linux console look.
    // Same code again, or Esc, puts it back.
    var code = ["ArrowUp", "ArrowUp", "ArrowDown", "ArrowDown", "ArrowLeft", "ArrowRight",
                "ArrowLeft", "ArrowRight", "b", "a"];
    var pos = 0;
    function tty(on) {
      root.classList.toggle("tty", on);
      if (on) console.log("[    0.000000] Linux version 6.x (william@arch) — welcome to tty1");
    }
    document.addEventListener("keydown", function (e) {
      if (e.key === "Escape" && root.classList.contains("tty")) { tty(false); pos = 0; return; }
      var k = e.key.length === 1 ? e.key.toLowerCase() : e.key;
      pos = k === code[pos] ? pos + 1 : (k === code[0] ? 1 : 0);
      if (pos === code.length) { tty(!root.classList.contains("tty")); pos = 0; }
    });
  });

  // Easter egg 2: a note for whoever opens the dev tools.
  console.log(
    "%cHi, you opened the console.%c\n" +
    "This site is plain HTML and one stylesheet, no framework. The source is on GitHub: " +
    "https://github.com/WilliamPring/Website\n" +
    "If you're curious enough to be here, say hi: contact@williampring.ca\n" +
    "(Psst: ↑ ↑ ↓ ↓ ← → ← → b a)",
    "font-weight:bold;font-size:14px", "");
})();
