// Shared behaviour of every catalog page: language choice, copying short names, tabs, style filter, search.
// The pages are complete without it; it only hides, shows and copies.
(function () {
  document.addEventListener("click", function (e) {
    var lang = e.target.closest("[data-lang]");
    if (lang) { try { localStorage.setItem("vfx-catalog-lang", lang.dataset.lang); } catch (err) {} return; }
    var from = e.target.closest("[data-copy]");
    if (!from) return;
    var box = from.closest(".item") || from.parentElement;
    copy(from.dataset.copy, box.querySelector("button[data-copy]") || from);
    tell(from.dataset.copy);
  });

  // shows what was copied and where it goes: it is a sentence for an AI, more than the label on the card
  var toast, away;
  function tell(text) {
    if (!toast) {
      toast = document.createElement("div");
      toast.className = "toast"; toast.setAttribute("role", "status");
      document.body.appendChild(toast);
    }
    var said = document.createElement("b");
    said.textContent = text;
    toast.replaceChildren(said, document.body.dataset.next || "");
    toast.hidden = false;
    clearTimeout(away);
    away = setTimeout(function () { toast.hidden = true; }, 4500);
  }

  function copy(text, button) {
    var before = button.dataset.label || button.textContent;
    button.dataset.label = before;
    function done() {
      button.textContent = document.body.dataset.copied;
      button.classList.add("done");
      setTimeout(function () { button.textContent = before; button.classList.remove("done"); }, 1200);
    }
    function old() {
      var area = document.createElement("textarea");
      area.value = text; area.style.position = "fixed"; area.style.opacity = "0";
      document.body.appendChild(area); area.select();
      try { document.execCommand("copy"); } catch (err) {}
      area.remove(); done();
    }
    if (navigator.clipboard && window.isSecureContext) navigator.clipboard.writeText(text).then(done, old);
    else old();
  }
  window.catalogCopy = copy;

  // the shop bar at the bottom of the window: there whenever no banner with its own buttons is in sight
  var dock = document.querySelector(".dock"), seen = new Set();
  if (dock && window.IntersectionObserver) {
    var watch = new IntersectionObserver(function (list) {
      list.forEach(function (e) { seen[e.isIntersecting ? "add" : "delete"](e.target); });
      dock.hidden = seen.size > 0;
    });
    document.querySelectorAll(".offer .get").forEach(function (g) { watch.observe(g); });
  }

  // front page: a still at its best moment, moving while the pointer or the keyboard is on it
  if (!matchMedia("(prefers-reduced-motion: reduce)").matches) document.querySelectorAll(".kit").forEach(function (kit) {
    var img = kit.querySelector("[data-motion]");
    if (!img) return;
    var still = img.src;
    ["pointerenter", "focusin"].forEach(function (n) { kit.addEventListener(n, function () { img.src = img.dataset.motion; }); });
    ["pointerleave", "focusout"].forEach(function (n) { kit.addEventListener(n, function () { img.src = still; }); });
  });

  var here = document.querySelector(".packs [aria-current]");
  if (here) here.parentElement.scrollLeft = here.offsetLeft - here.parentElement.offsetLeft - 24;

  var controls = document.querySelector("[data-filter]");
  if (!controls) return;
  var state = { tab: "all", group: "all", q: "" };
  var search = controls.querySelector(".search");
  var sections = [].slice.call(document.querySelectorAll(".tier[data-id]"));
  var empty = document.querySelector(".empty");

  function apply() {
    var words = state.q.toLowerCase().split(/\s+/).filter(Boolean), shown = 0;
    var extra = sections.some(function (s) { return s.dataset.extra && s.dataset.id === state.tab; });
    sections.forEach(function (section) {
      if (section.dataset.extra) { section.hidden = section.dataset.id !== state.tab; return; }
      var open = !extra && (state.tab === section.dataset.id || state.tab === "lite" ||
        (state.tab === "all" && (words.length || !section.dataset.aside)));
      var inSection = 0;
      section.querySelectorAll(".grid").forEach(function (grid) {
        var inGrid = 0;
        grid.querySelectorAll(".item").forEach(function (item) {
          var on = open && (state.tab !== "lite" || item.dataset.lite) &&
            (state.group === "all" || item.dataset.group === state.group) &&
            words.every(function (w) { return item.dataset.find.indexOf(w) >= 0; });
          item.hidden = !on;
          if (on) inGrid++;
        });
        grid.hidden = !inGrid;
        var label = grid.previousElementSibling;
        if (label && label.classList.contains("group-label")) {
          label.hidden = !inGrid;
          label.querySelector("i").textContent = inGrid;
        }
        inSection += inGrid;
      });
      section.hidden = !inSection;
      shown += inSection;
    });
    empty.hidden = extra || shown > 0;
    controls.querySelectorAll("[data-tab]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.tab === state.tab); });
    controls.querySelectorAll("[data-group]").forEach(function (b) { b.setAttribute("aria-pressed", b.dataset.group === state.group); });
    return extra || shown > 0;
  }

  controls.addEventListener("click", function (e) {
    var b = e.target.closest("button");
    if (!b) return;
    if (b.dataset.tab) state.tab = b.dataset.tab;
    if (b.dataset.group) {
      state.group = b.dataset.group;
      if (sections.some(function (s) { return s.dataset.extra && s.dataset.id === state.tab; })) state.tab = "all";
    }
    if (!apply() && b.dataset.group && !state.q) { state.tab = "all"; apply(); }
  });
  search.addEventListener("input", function () { state.q = search.value; apply(); });

  // ?tab=parts, ?style=sumi and ?q=wave open the page already filtered
  var query = new URLSearchParams(location.search);
  function pick(attr, value) {
    var hit = [].filter.call(controls.querySelectorAll("[data-" + attr + "]"), function (b) { return b.dataset[attr].toLowerCase() === value.toLowerCase(); })[0];
    if (hit) state[attr] = hit.dataset[attr];
  }
  pick("tab", query.get("tab") || "");
  pick("group", query.get("style") || "");
  if (query.get("q")) { state.q = search.value = query.get("q"); }
  apply();
})();
