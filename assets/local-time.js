// Rewrite note timestamps in the viewer's own time zone and date format.
// The page is built with Melbourne times, which is what shows without JS.
(function () {
  var date = new Intl.DateTimeFormat(undefined, { day: "numeric", month: "short", year: "numeric" });
  var time = new Intl.DateTimeFormat(undefined, { hour: "numeric", minute: "2-digit" });
  var full = new Intl.DateTimeFormat(undefined, { weekday: "long", day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZoneName: "short" });
  document.querySelectorAll(".note time[datetime]").forEach(function (el) {
    var d = new Date(el.getAttribute("datetime"));
    if (isNaN(d)) return;
    el.textContent = date.format(d) + " · " + time.format(d);
    el.title = full.format(d);
  });
})();
