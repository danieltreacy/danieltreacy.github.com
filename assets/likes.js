// Like buttons for notes. Counts come from the likes Worker (site.likes_api).
// Each browser can like a note once; that's remembered in localStorage.
(function () {
  var api = document.currentScript.getAttribute("data-api").replace(/\/$/, "");
  var buttons = Array.prototype.slice.call(document.querySelectorAll(".like[data-note]"));
  if (!api || !buttons.length) return;

  var STORE = "liked-notes";

  function likedSet() {
    try { return JSON.parse(localStorage.getItem(STORE)) || {}; } catch (e) { return {}; }
  }
  function remember(id) {
    try {
      var liked = likedSet();
      liked[id] = 1;
      localStorage.setItem(STORE, JSON.stringify(liked));
    } catch (e) {}
  }

  function render(btn, count, liked) {
    btn.querySelector(".like-count").textContent = count > 0 ? count : "";
    btn.setAttribute("aria-pressed", liked ? "true" : "false");
    btn.setAttribute("aria-label", (liked ? "You liked this note" : "Like this note") +
      (count > 0 ? " (" + count + (count === 1 ? " like)" : " likes)") : ""));
    btn.dataset.count = count;
  }

  var ids = buttons.map(function (b) { return b.dataset.note; });
  fetch(api + "/likes?ids=" + encodeURIComponent(ids.join(",")))
    .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
    .then(function (counts) {
      var liked = likedSet();
      buttons.forEach(function (btn) {
        var id = btn.dataset.note;
        render(btn, counts[id] || 0, !!liked[id]);
        btn.hidden = false;
        btn.addEventListener("click", function () { like(btn); });
      });
    })
    .catch(function () { /* Worker unreachable: leave the buttons hidden */ });

  function like(btn) {
    var id = btn.dataset.note;
    if (likedSet()[id]) return;
    var before = Number(btn.dataset.count) || 0;
    remember(id);
    render(btn, before + 1, true);
    btn.classList.remove("pop");
    void btn.offsetWidth; // restart the animation
    btn.classList.add("pop");

    fetch(api + "/likes/" + encodeURIComponent(id), { method: "POST" })
      .then(function (r) { if (!r.ok) throw new Error(r.status); return r.json(); })
      .then(function (data) { render(btn, data.count, true); })
      .catch(function () {
        // Didn't stick: undo, so they can try again
        try {
          var liked = likedSet();
          delete liked[id];
          localStorage.setItem(STORE, JSON.stringify(liked));
        } catch (e) {}
        render(btn, before, false);
      });
  }
})();
