// Photos in posts and notes open full screen when tapped, Threads-style.
// Close by tapping anywhere, pressing Esc, or swiping the photo up or down.
(function () {
  var photos = Array.prototype.filter.call(
    document.querySelectorAll(".post-body img, .note-body img"),
    function (img) { return !img.closest("a"); } // linked images keep their link
  );
  if (!photos.length) return;

  var box, shown, caption, closeBtn, lastFocus;

  function build() {
    box = document.createElement("div");
    box.className = "lightbox";
    box.setAttribute("role", "dialog");
    box.setAttribute("aria-modal", "true");
    box.innerHTML =
      '<button class="lightbox-close" type="button" aria-label="Close">' +
      '<svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 6l12 12M18 6L6 18"/></svg></button>' +
      '<figure class="lightbox-figure"><img alt=""><figcaption></figcaption></figure>';
    shown = box.querySelector("img");
    caption = box.querySelector("figcaption");
    closeBtn = box.querySelector(".lightbox-close");

    box.addEventListener("click", close);
    document.addEventListener("keydown", function (e) {
      if (!box.classList.contains("open")) return;
      if (e.key === "Escape") close();
      if (e.key === "Tab") { e.preventDefault(); closeBtn.focus(); } // keep focus in the dialog
    });

    // Swipe the photo up or down to close it
    var startY = null, dy = 0;
    box.addEventListener("touchstart", function (e) {
      if (e.touches.length !== 1) { startY = null; return; }
      startY = e.touches[0].clientY; dy = 0;
      box.classList.add("dragging");
    }, { passive: true });
    box.addEventListener("touchmove", function (e) {
      if (startY === null) return;
      e.preventDefault(); // don't scroll the page underneath
      dy = e.touches[0].clientY - startY;
      shown.style.transform = "translateY(" + dy + "px)";
      box.style.backgroundColor = "rgba(0, 0, 0, " + Math.max(0.3, 1 - Math.abs(dy) / 400) + ")";
    }, { passive: false });
    box.addEventListener("touchend", function () {
      if (startY === null) return;
      startY = null;
      box.classList.remove("dragging");
      if (Math.abs(dy) > 90) {
        shown.style.transform = "translateY(" + (dy > 0 ? "100vh" : "-100vh") + ")";
        close();
      } else {
        shown.style.transform = "";
        box.style.backgroundColor = "";
      }
      dy = 0;
    });

    document.body.appendChild(box);
  }

  function open(img) {
    if (!box) build();
    lastFocus = document.activeElement;
    shown.src = img.currentSrc || img.src;
    shown.alt = img.alt;
    shown.style.transform = "";
    box.style.backgroundColor = "";
    var next = img.nextElementSibling;
    var text = next && next.tagName === "EM" ? next.textContent : "";
    caption.textContent = text;
    caption.hidden = !text;
    box.setAttribute("aria-label", img.alt || "Photo");
    document.documentElement.classList.add("lightbox-active");
    box.style.display = "flex";
    box.offsetWidth; // start the fade from transparent
    box.classList.add("open");
    closeBtn.focus({ preventScroll: true });
  }

  function close() {
    if (!box || !box.classList.contains("open")) return;
    box.classList.remove("open");
    document.documentElement.classList.remove("lightbox-active");
    var done = function () {
      if (box.classList.contains("open")) return;
      box.style.display = "none";
      shown.removeAttribute("src");
    };
    if (window.matchMedia("(prefers-reduced-motion: reduce)").matches) done();
    else setTimeout(done, 220);
    if (lastFocus && lastFocus.focus) lastFocus.focus({ preventScroll: true });
  }

  photos.forEach(function (img) {
    img.classList.add("zoomable");
    img.tabIndex = 0;
    img.setAttribute("role", "button");
    img.setAttribute("aria-haspopup", "dialog");
    img.addEventListener("click", function () { open(img); });
    img.addEventListener("keydown", function (e) {
      if (e.key === "Enter" || e.key === " ") { e.preventDefault(); open(img); }
    });
  });
})();
