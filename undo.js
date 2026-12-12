/* Annuler / Rétablir commun à toutes les pages de "Mes apps".
   Principe : on note chaque changement de données fait par toi (clic, saisie, glisser), avec l'ancienne
   et la nouvelle valeur. Annuler remet l'ancienne valeur, puis recharge la page.
   Les écritures faites sans geste de ta part (chargement de la page, synchro avec le serveur) ne sont pas notées.
   L'historique est gardé dans l'onglet (sessionStorage) : il disparaît quand tu fermes l'app. */
(function () {
  "use strict";
  if (window.__undoLoaded) return;
  window.__undoLoaded = true;

  var PAGE = (location.pathname.split("/").pop() || "index.html").replace(".html", "") || "index";
  var HKEY = "__undo_hist_" + PAGE;
  var MAX_STEPS = 50, MAX_CHARS = 2500000, GESTURE_MS = 1500, GROUP_MS = 400;
  // clés qui ne sont pas des données de l'utilisateur : jamais notées
  var SKIP = /session|backup|dirty|_base$|lastsync|nosync|rates|__undo/i;

  var proto = Storage.prototype;
  var nativeSet = proto.setItem, nativeRemove = proto.removeItem, nativeGet = proto.getItem;
  var undoing = false;
  var lastGesture = 0, lastRecord = 0;
  var past = [], future = [];

  try {
    var saved = JSON.parse(sessionStorage.getItem(HKEY) || "null");
    if (saved && Array.isArray(saved.past) && Array.isArray(saved.future)) { past = saved.past; future = saved.future; }
  } catch (e) {}

  function persist() {
    try {
      while (JSON.stringify(past).length + JSON.stringify(future).length > MAX_CHARS && past.length > 1) past.shift();
      sessionStorage.setItem(HKEY, JSON.stringify({ past: past, future: future }));
    } catch (e) {}
  }

  function touch() { lastGesture = Date.now(); }
  ["pointerdown", "pointerup", "keydown", "keyup", "input", "change", "click", "touchstart", "touchend", "drop"].forEach(function (t) {
    document.addEventListener(t, touch, true);
  });

  function record(key, oldV, newV) {
    if (oldV === newV) return;
    var now = Date.now();
    if (past.length && now - lastRecord < GROUP_MS) {
      var step = past[past.length - 1], hit = null;
      for (var i = 0; i < step.length; i++) if (step[i].k === key) { hit = step[i]; break; }
      if (hit) hit.n = newV; else step.push({ k: key, o: oldV, n: newV });
    } else {
      past.push([{ k: key, o: oldV, n: newV }]);
      if (past.length > MAX_STEPS) past.shift();
    }
    lastRecord = now;
    future = [];
    persist(); refresh();
  }

  proto.setItem = function (key, value) {
    if (this !== window.localStorage) return nativeSet.apply(this, arguments);
    if (undoing) return; // pendant un retour en arrière, la page ne peut rien réécrire par-dessus
    var k = String(key), v = String(value);
    var old = nativeGet.call(this, k);
    nativeSet.call(this, k, v);
    if (!SKIP.test(k) && Date.now() - lastGesture < GESTURE_MS) record(k, old, v);
  };
  proto.removeItem = function (key) {
    if (this !== window.localStorage) return nativeRemove.apply(this, arguments);
    if (undoing) return;
    var k = String(key), old = nativeGet.call(this, k);
    nativeRemove.call(this, k);
    if (!SKIP.test(k) && old !== null && Date.now() - lastGesture < GESTURE_MS) record(k, old, null);
  };

  function put(k, v) { if (v === null) nativeRemove.call(localStorage, k); else nativeSet.call(localStorage, k, v); }

  // Après un retour en arrière, la version restaurée doit passer pour la plus récente,
  // sinon la synchro la prendrait pour une vieille copie et remettrait celle du serveur.
  function freshen(keys) {
    var iso = new Date().toISOString();
    keys.forEach(function (k) {
      var raw = nativeGet.call(localStorage, k), o;
      try { o = JSON.parse(raw); } catch (e) { return; }
      if (!o || typeof o !== "object" || Array.isArray(o)) return;
      var touched = false;
      if (typeof o.rev === "string") { o.rev = iso; touched = true; }
      if (o.months && typeof o.months === "object") {
        Object.keys(o.months).forEach(function (m) { if (o.months[m] && typeof o.months[m].rev === "string") { o.months[m].rev = iso; touched = true; } });
      }
      if (touched) nativeSet.call(localStorage, k, JSON.stringify(o));
    });
    for (var i = 0; i < localStorage.length; i++) {
      var name = localStorage.key(i);
      if (/dirty/i.test(name)) nativeSet.call(localStorage, name, "1");
    }
  }

  function apply(step, dir) {
    var keys = [];
    if (dir === "undo") for (var i = step.length - 1; i >= 0; i--) { put(step[i].k, step[i].o); keys.push(step[i].k); }
    else for (var j = 0; j < step.length; j++) { put(step[j].k, step[j].n); keys.push(step[j].k); }
    freshen(keys);
  }

  function go(dir) {
    var from = dir === "undo" ? past : future, to = dir === "undo" ? future : past;
    if (!from.length || undoing) return;
    var step = from.pop();
    to.push(step);
    undoing = true; // à partir d'ici, plus aucune écriture de la page n'est acceptée
    apply(step, dir);
    persist();
    location.reload();
  }

  /* ---------- boutons ---------- */
  var bar, bUndo, bRedo;
  var ICON_UNDO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="M9 14 4 9l5-5"/><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11"/></svg>';
  var ICON_REDO = '<svg viewBox="0 0 24 24" width="20" height="20" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round" stroke-linejoin="round"><path d="m15 14 5-5-5-5"/><path d="M20 9H9.5a5.5 5.5 0 0 0 0 11H13"/></svg>';

  function refresh() {
    if (!bUndo) return;
    bUndo.disabled = !past.length;
    bRedo.disabled = !future.length;
  }
  function mk(label, icon, dir) {
    var b = document.createElement("button");
    b.type = "button"; b.className = "undo-btn"; b.setAttribute("aria-label", label); b.title = label + (dir === "undo" ? " (Cmd+Z)" : " (Cmd+Maj+Z)");
    b.innerHTML = icon;
    b.addEventListener("click", function () { go(dir); });
    return b;
  }
  function build() {
    if (bar || !document.body) return;
    var css = document.createElement("style");
    css.textContent =
      ".undo-bar{position:fixed;left:12px;bottom:calc(12px + env(safe-area-inset-bottom,0px));z-index:50;display:flex;gap:8px}" +
      (PAGE === "tracker" ? "@media(max-width:999px){.undo-bar{bottom:calc(72px + env(safe-area-inset-bottom,0px))}}" : "") +
      ".undo-btn{width:44px;height:44px;border-radius:12px;border:1px solid #2A2740;background:#15141F;color:#5EEAD4;display:flex;align-items:center;justify-content:center;cursor:pointer;box-shadow:0 8px 24px rgba(0,0,0,.35);padding:0;transition:opacity .16s,border-color .16s}" +
      ".undo-btn:hover:not(:disabled){border-color:#6D4AFF}" +
      ".undo-btn:focus-visible{outline:none;border-color:#6D4AFF;box-shadow:0 0 0 3px #6D4AFF40}" +
      ".undo-btn:disabled{opacity:.35;cursor:default}" +
      "@media print{.undo-bar{display:none}}";
    document.head.appendChild(css);
    bar = document.createElement("div"); bar.className = "undo-bar";
    bUndo = mk("Annuler", ICON_UNDO, "undo"); bRedo = mk("Rétablir", ICON_REDO, "redo");
    bar.appendChild(bUndo); bar.appendChild(bRedo);
    document.body.appendChild(bar);
    refresh();
  }
  if (document.readyState === "loading") document.addEventListener("DOMContentLoaded", build); else build();

  /* ---------- clavier : Cmd/Ctrl+Z et Cmd/Ctrl+Maj+Z (ou Ctrl+Y) ---------- */
  document.addEventListener("keydown", function (e) {
    var mod = e.metaKey || e.ctrlKey;
    if (!mod || e.altKey) return;
    var t = e.target, tag = t && t.tagName;
    if (tag === "INPUT" || tag === "TEXTAREA" || tag === "SELECT" || (t && t.isContentEditable)) return; // on laisse l'annulation native du texte
    var key = (e.key || "").toLowerCase();
    if (key === "z" && !e.shiftKey) { e.preventDefault(); go("undo"); }
    else if ((key === "z" && e.shiftKey) || key === "y") { e.preventDefault(); go("redo"); }
  });

  window.AppUndo = { undo: function () { go("undo"); }, redo: function () { go("redo"); }, size: function () { return past.length; } };
})();
