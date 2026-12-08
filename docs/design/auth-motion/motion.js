/* Variant switcher, replay and C's pointer depth. Needs common.js and d.js loaded first. */
var NOTES = {
  a: "A · Settle. The form is still. One quiet arrival in about a second beside it: the rings draw, the headline and the card lift into place, the track-record strip tucks out from under the card. Then everything is still.",
  b: "B · Shows its work. The form is still; the card beside it assembles like a finished call: confidence meters fill, the reasoning writes in line by line, then the result 20 trading days later slides out.",
  c: "C · Living field. Nothing makes an entrance. The background curves drift and the rings breathe very slowly, and the research card shifts a few pixels with the pointer. The form never moves. It pauses when the tab is hidden or a field is focused.",
};
var V = NOTES[P.get("v")] ? P.get("v") : "a";
function pauseIfTyping() {
  var typing = document.activeElement && document.activeElement.matches("input");
  document.documentElement.classList.toggle("paused", document.hidden || !!typing);
}
function render() {
  document.documentElement.dataset.v = V;
  document.getElementById("app").innerHTML = dBg() + '<div class="page"><header class="top">' + BRAND + themeToggle() + "</header>" +
    '<main class="main"><section class="left"><div><h2 class="hero">' + COPY.promise + '</h2><p class="lede">' + COPY.partner + "</p></div>" +
    '<div class="stack">' + researchCard() + '<div class="strip"><span>Checked 20 trading days later</span><span><b>+3.1%</b> \u00b7 illustrative</span></div></div></section>' +
    '<section class="right">' + formCard(true) + "</section></main>" +
    '<footer class="legal">' + COPY.advisory + "</footer></div>" +
    '<p class="mnote">' + NOTES[V] + "</p>" +
    '<nav class="mbar" aria-label="Motion direction">' + ["a", "b", "c"].map((k) => '<button type="button" data-k="' + k + '" aria-pressed="' + (k === V) + '">' + k.toUpperCase() + "</button>").join("") +
    '<span class="sep"></span><button type="button" data-k="replay">Replay</button><button type="button" data-k="theme">' + (document.documentElement.dataset.theme === "dark" ? "Light" : "Dark") + "</button></nav>";
  pauseIfTyping();
  document.querySelectorAll("form").forEach((f) => f.addEventListener("submit", (e) => e.preventDefault()));
}
document.addEventListener("click", (e) => {
  var b = e.target.closest("[data-k], .tt");
  if (!b) return;
  var k = b.dataset.k;
  if (b.classList.contains("tt") || k === "theme") document.documentElement.dataset.theme = document.documentElement.dataset.theme === "dark" ? "light" : "dark";
  else if (k !== "replay") V = k;
  render();
});
/* C only: the research card follows the pointer by at most 6px; the form and the background never do. Off while a field has focus. */
document.addEventListener("pointermove", (e) => {
  if (V !== "c" || matchMedia("(prefers-reduced-motion: reduce)").matches || document.activeElement.matches("input")) return;
  var x = e.clientX / innerWidth - 0.5, y = e.clientY / innerHeight - 0.5;
  var s = document.querySelector(".stack");
  if (s) s.style.transform = "translate(" + (x * -6).toFixed(1) + "px," + (y * -6).toFixed(1) + "px)";
});
document.addEventListener("focusin", pauseIfTyping);
document.addEventListener("focusout", () => setTimeout(pauseIfTyping));
document.addEventListener("visibilitychange", pauseIfTyping);
render();
pauseIfTyping();
