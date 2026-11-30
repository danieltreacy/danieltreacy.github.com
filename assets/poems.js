// Masonry for the poem wall: cards go left to right, each into the shortest
// column, so the newest poems sit across the top. Without JS, CSS columns
// lay the cards out top to bottom instead.
(function () {
  var wall = document.querySelector(".poem-wall");
  if (!wall) return;
  var cards = Array.prototype.slice.call(wall.querySelectorAll(".poem-card"));
  if (!cards.length) return;

  var MIN_COLUMN = 300; // px; keep in step with the CSS columns width
  var current = 0;

  function columnCount() {
    var gap = parseFloat(getComputedStyle(wall).columnGap) || 24;
    return Math.max(1, Math.floor((wall.clientWidth + gap) / (MIN_COLUMN + gap)));
  }

  function layout() {
    var n = columnCount();
    if (n === current) return;
    current = n;
    wall.classList.add("is-masonry");
    wall.style.setProperty("--cols", n);
    var cols = [];
    for (var i = 0; i < n; i++) {
      var col = document.createElement("div");
      col.className = "poem-column";
      cols.push(col);
    }
    wall.textContent = "";
    cols.forEach(function (c) { wall.appendChild(c); });
    cards.forEach(function (card) {
      var shortest = cols.reduce(function (a, b) { return b.offsetHeight < a.offsetHeight ? b : a; });
      shortest.appendChild(card);
    });
  }

  var ready = document.fonts && document.fonts.ready ? document.fonts.ready : Promise.resolve();
  ready.then(layout);
  var timer;
  window.addEventListener("resize", function () {
    clearTimeout(timer);
    timer = setTimeout(layout, 120);
  });
})();
