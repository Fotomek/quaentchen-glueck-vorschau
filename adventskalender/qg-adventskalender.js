/* Quäntchen Glück e. V. – Adventskalender-Widget
   Kein Framework, keine Tracker, keine CDNs im Standardbetrieb.
   Einbindung: CSS + JS laden, Ziel-div mit id="qg-adventskalender" oder data-qg-adventskalender. */
(function (global) {
  "use strict";

  var KLEE_D = "M0 0C-30-18-33-48-16-53C-7-56 0-49 0-42C0-49 7-56 16-53C33-48 30-18 0 0Z";
  var STORAGE = {
    open: "qg-advent-opened-",
    wishes: "qg-advent-wishes",
    approved: "qg-advent-wishes-approved"
  };

  function kleeSvg(cls) {
    var paths = [45, 135, 225, 315].map(function (r) {
      return '<path d="' + KLEE_D + '" transform="rotate(' + r + ')"/>';
    }).join("");
    return (
      '<svg class="' + (cls || "qg-advent__klee") + '" viewBox="-60 -60 120 120" aria-hidden="true" focusable="false">' +
      '<g fill="currentColor" stroke="#fff" stroke-width="3">' + paths + "</g></svg>"
    );
  }

  function qs() {
    var q = new URLSearchParams(global.location.search);
    return {
      test: q.get("qgtest") === "1",
      wish: q.get("qgwish") === "1",
      tree: q.get("qgtree") === "1",
      demo: q.get("qgdemo") === "all"
    };
  }

  function berlinNow(date) {
    var fmt = new Intl.DateTimeFormat("en-CA", {
      timeZone: "Europe/Berlin",
      year: "numeric",
      month: "2-digit",
      day: "2-digit"
    });
    var raw = fmt.format(date || new Date());
    var p = raw.split("-");
    return { year: +p[0], month: +p[1], day: +p[2] };
  }

  function readList(key) {
    try {
      var raw = global.localStorage.getItem(key);
      var arr = raw ? JSON.parse(raw) : [];
      return Array.isArray(arr) ? arr : [];
    } catch (e) {
      return [];
    }
  }

  function writeList(key, arr) {
    try {
      global.localStorage.setItem(key, JSON.stringify(arr));
    } catch (e) { /* privater Modus */ }
  }

  function uid() {
    return "w-" + Date.now().toString(36) + "-" + Math.random().toString(36).slice(2, 8);
  }

  function el(html) {
    var d = document.createElement("div");
    d.innerHTML = html.trim();
    return d.firstChild;
  }

  function escapeHtml(s) {
    return String(s == null ? "" : s)
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;");
  }

  function isOpenable(now, year, day, test) {
    if (test) return true;
    if (now.year > year) return true;
    if (now.year < year) return false;
    if (now.month < 12) return false;
    return now.day >= day;
  }

  function mergeConfig(json, flags) {
    var wishes = Object.assign({ enabled: false, endpoint: "", maxLength: 200 }, json.wishes || {});
    var tree = Object.assign({ enabled: false }, json.tree || {});
    if (flags.demo || flags.wish) wishes.enabled = true;
    if (flags.demo || flags.tree) tree.enabled = true;
    return {
      year: json.year || nowYearFallback(),
      title: json.title || "Adventskalender",
      lead: json.lead || "",
      placeholderNote: json.placeholderNote || "",
      wishes: wishes,
      tree: tree,
      doors: (json.doors || []).slice().sort(function (a, b) { return a.day - b.day; })
    };
  }

  function nowYearFallback() {
    return berlinNow().year;
  }

  function loadJson(url) {
    return fetch(url, { credentials: "same-origin" }).then(function (res) {
      if (!res.ok) throw new Error("inhalte.json nicht geladen (" + res.status + ")");
      return res.json();
    });
  }

  function scriptDir() {
    var s = document.currentScript;
    if (!s) {
      var all = document.querySelectorAll("script[src*='qg-adventskalender']");
      s = all[all.length - 1];
    }
    if (!s || !s.src) return "./";
    return s.src.replace(/[^\/]+$/, "");
  }

  /* ---------- Kalender-UI ---------- */

  function renderCalendar(root, state) {
    var cfg = state.cfg;
    var flags = state.flags;
    var now = state.now;
    var year = cfg.year;
    var opened = state.opened;

    var status = "";
    if (flags.test) {
      status = "Testmodus ist an. Alle Türchen lassen sich öffnen (?qgtest=1).";
    } else if (now.year === year && now.month === 12) {
      status = "Heute ist der " + now.day + ". Dezember. Du kannst die Türchen bis einschließlich heute öffnen.";
    } else if (now.year === year && now.month < 12) {
      status = "Der Kalender öffnet am 1. Dezember (Zeitzone Europe/Berlin).";
    } else if (now.year > year) {
      status = "Dieser Kalender gehört zu " + year + ". Alle Türchen sind zum Nachlesen offen.";
    }

    var doors = "";
    for (var i = 1; i <= 24; i++) {
      var openable = isOpenable(now, year, i, flags.test);
      var isOpen = opened.indexOf(i) !== -1;
      var cls = "qg-advent__tuer";
      var label;
      if (!openable) {
        cls += " is-gesperrt";
        label = "Türchen " + i + ", öffnet am " + i + ". Dezember " + year;
      } else if (isOpen) {
        cls += " is-offen";
        label = "Türchen " + i + ", geöffnet. Inhalt noch einmal ansehen.";
      } else {
        label = "Türchen " + i + " öffnen";
      }
      doors +=
        '<li>' +
          '<button type="button" class="' + cls + '" data-tag="' + i + '"' +
            (openable ? "" : " aria-disabled=\"true\"") +
            ' aria-label="' + escapeHtml(label) + '">' +
            kleeSvg() +
            '<span class="qg-advent__zahl">' + i + "</span>" +
          "</button>" +
        "</li>";
    }

    root.innerHTML =
      '<div class="qg-advent">' +
        '<header class="qg-advent__kopf">' +
          '<p class="qg-advent__eyebrow">Gemeinsam statt einsam</p>' +
          '<h1 class="qg-advent__titel">Advents<span class="qg-advent__akzent">kalender</span></h1>' +
          (cfg.lead ? '<p class="qg-advent__lead">' + escapeHtml(cfg.lead) + "</p>" : "") +
          (cfg.placeholderNote ? '<p class="qg-advent__hinweis">' + escapeHtml(cfg.placeholderNote) + "</p>" : "") +
          (status ? '<p class="qg-advent__status" role="status">' + escapeHtml(status) + "</p>" : "") +
        "</header>" +
        '<ul class="qg-advent__raster" aria-label="24 Adventstürchen">' + doors + "</ul>" +
        '<div class="qg-advent__dialog" hidden>' +
          '<button type="button" class="qg-advent__dialog-bg" data-close tabindex="-1" aria-label="Schließen"></button>' +
          '<div class="qg-advent__dialog-karte" role="dialog" aria-modal="true" aria-labelledby="qg-advent-dialog-titel" tabindex="-1"></div>' +
        "</div>" +
        (cfg.wishes.enabled ? wishSection(cfg) : "") +
        (cfg.tree.enabled ? treeSection() : "") +
      "</div>";

    bindCalendar(root, state);
    if (cfg.wishes.enabled) bindWishes(root, state);
    if (cfg.tree.enabled) renderTree(root, state);
  }

  function findDoor(cfg, day) {
    for (var i = 0; i < cfg.doors.length; i++) {
      if (Number(cfg.doors[i].day) === day) return cfg.doors[i];
    }
    return { day: day, title: "Türchen " + day, text: "Für dieses Türchen liegt noch kein Text vor.", example: true };
  }

  function openDialog(root, state, html, firstSelector) {
    var wrap = root.querySelector(".qg-advent__dialog");
    var karte = wrap.querySelector(".qg-advent__dialog-karte");
    karte.innerHTML = html;
    wrap.hidden = false;
    state.lastFocus = document.activeElement;
    var focusEl = firstSelector ? karte.querySelector(firstSelector) : karte.querySelector("button, [href], input, textarea");
    (focusEl || karte).focus();
    function onKey(ev) {
      if (ev.key === "Escape") {
        ev.preventDefault();
        closeDialog(root, state);
      } else if (ev.key === "Tab") {
        trapFocus(ev, karte);
      }
    }
    state.dialogKey = onKey;
    document.addEventListener("keydown", onKey);
  }

  function trapFocus(ev, karte) {
    var nodes = karte.querySelectorAll('button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])');
    var list = [];
    for (var i = 0; i < nodes.length; i++) {
      if (!nodes[i].disabled && nodes[i].offsetParent !== null) list.push(nodes[i]);
    }
    if (!list.length) return;
    var first = list[0];
    var last = list[list.length - 1];
    if (ev.shiftKey && document.activeElement === first) {
      ev.preventDefault();
      last.focus();
    } else if (!ev.shiftKey && document.activeElement === last) {
      ev.preventDefault();
      first.focus();
    }
  }

  function closeDialog(root, state) {
    var wrap = root.querySelector(".qg-advent__dialog");
    if (!wrap || wrap.hidden) return;
    wrap.hidden = true;
    wrap.querySelector(".qg-advent__dialog-karte").innerHTML = "";
    if (state.dialogKey) document.removeEventListener("keydown", state.dialogKey);
    state.dialogKey = null;
    if (state.lastFocus && typeof state.lastFocus.focus === "function") state.lastFocus.focus();
  }

  function contentHtml(door, day) {
    var badge = door.example
      ? '<p><span class="qg-advent__badge-beispiel">Beispieltext</span></p>'
      : "";
    return (
      kleeSvg("qg-advent__dialog-klee") +
      '<h2 id="qg-advent-dialog-titel"><span class="qg-advent__akzent">Türchen ' + day + "</span><br>" + escapeHtml(door.title || "") + "</h2>" +
      badge +
      "<p>" + escapeHtml(door.text || "") + "</p>" +
      '<div class="qg-advent__dialog-actions">' +
        '<button type="button" class="qg-advent__btn qg-advent__btn--rand" data-close>Schließen</button>' +
      "</div>"
    );
  }

  function markOpened(state, day) {
    if (state.opened.indexOf(day) === -1) {
      state.opened.push(day);
      writeList(STORAGE.open + state.cfg.year, state.opened);
    }
  }


  function bindCalendar(root, state) {
    root.querySelector(".qg-advent__raster").addEventListener("click", function (ev) {
      var btn = ev.target.closest(".qg-advent__tuer");
      if (!btn) return;
      var day = +btn.getAttribute("data-tag");
      var openable = isOpenable(state.now, state.cfg.year, day, state.flags.test);
      if (!openable) {
        openDialog(root, state,
          kleeSvg("qg-advent__dialog-klee") +
          '<h2 id="qg-advent-dialog-titel">Noch nicht so weit</h2>' +
          "<p>Dieses Türchen öffnet sich am " + day + ". Dezember " + state.cfg.year + " (Europe/Berlin).</p>" +
          '<div class="qg-advent__dialog-actions"><button type="button" class="qg-advent__btn qg-advent__btn--rand" data-close>Schließen</button></div>',
          "[data-close]"
        );
        return;
      }
      btn.classList.add("is-oeffnet");
      var door = findDoor(state.cfg, day);
      markOpened(state, day);
      btn.classList.add("is-offen");
      openDialog(root, state, contentHtml(door, day), "[data-close]");
    });

    root.querySelector(".qg-advent__dialog").addEventListener("click", function (ev) {
      if (ev.target.closest("[data-close]")) {
        closeDialog(root, state);
      }
    });
  }

  /* ---------- Wunsch-Glas ---------- */

  function wishSection(cfg) {
    var max = cfg.wishes.maxLength || 200;
    return (
      '<section class="qg-advent__glas-block" id="wunschglas" aria-labelledby="qg-glas-titel">' +
        '<h2 id="qg-glas-titel">Wunsch-<span class="qg-advent__akzent">Glas</span></h2>' +
        '<p class="qg-advent__lead" style="margin-inline:auto;text-align:center">Schreib einen kurzen Wunsch. Er fällt ins Glas und kann später, nach Freigabe, an die Tanne gehängt werden. Speicherung läuft im Test über dieses Gerät, nicht über einen Live-Server.</p>' +
        '<form class="qg-advent__form" novalidate>' +
          '<input class="qg-advent__honig" type="text" name="website" tabindex="-1" autocomplete="off" aria-hidden="true">' +
          '<p><label for="qg-wunsch-text">Dein Wunsch (höchstens ' + max + " Zeichen)</label>" +
          '<textarea id="qg-wunsch-text" name="wunsch" required maxlength="' + max + '" rows="4"></textarea>' +
          '<span class="qg-advent__zeichen"><span data-count>0</span>/' + max + "</span></p>" +
          '<p><label for="qg-wunsch-name">Vorname (freiwillige Angabe)</label>' +
          '<input id="qg-wunsch-name" name="vorname" maxlength="80" autocomplete="given-name"></p>' +
          '<p><label for="qg-wunsch-ig">Instagram-Name (freiwillige Angabe)</label>' +
          '<input id="qg-wunsch-ig" name="instagram" maxlength="80" autocomplete="off"></p>' +
          '<p class="qg-advent__check"><input id="qg-wunsch-ok" name="einwilligung" type="checkbox" required>' +
          '<label for="qg-wunsch-ok">Ich willige ein, dass mein Wunsch (und falls angegeben Vorname oder Instagram-Name) im Wunsch-Glas und nach Freigabe an der virtuellen Tanne sowie in einem möglichen Instagram-Bild des Vereins veröffentlicht werden darf. Ich kann die Einwilligung jederzeit widerrufen.</label></p>' +
          '<p><button type="submit" class="qg-advent__btn">Wunsch ins Glas legen</button></p>' +
          '<p class="qg-advent__status" data-wish-status role="status"></p>' +
        "</form>" +
        '<div class="qg-advent__glas-buehne" aria-hidden="true">' +
          glassSvg() +
          '<div class="qg-advent__glas-fuellung" data-fuellung></div>' +
        "</div>" +
      "</section>"
    );
  }

  function glassSvg() {
    return (
      '<svg class="qg-advent__glas-svg" viewBox="0 0 200 260" role="img" aria-label="Wunsch-Glas">' +
        '<ellipse cx="100" cy="28" rx="54" ry="12" fill="none" stroke="#074F37" stroke-width="4"/>' +
        '<path d="M56 32 L48 210 Q48 236 100 236 Q152 236 152 210 L144 32" fill="rgba(238,246,220,.55)" stroke="#074F37" stroke-width="4" stroke-linejoin="round"/>' +
        '<ellipse cx="100" cy="236" rx="52" ry="10" fill="#074F37" opacity=".15"/>' +
        '<path d="M70 70 Q90 90 80 130" fill="none" stroke="#fff" stroke-width="3" opacity=".5"/>' +
      "</svg>"
    );
  }

  function bindWishes(root, state) {
    var form = root.querySelector(".qg-advent__form");
    if (!form) return;
    var ta = form.querySelector("#qg-wunsch-text");
    var count = form.querySelector("[data-count]");
    var status = form.querySelector("[data-wish-status]");
    var fill = root.querySelector("[data-fuellung]");
    function refreshFill() {
      var list = readList(STORAGE.wishes);
      if (fill) {
        fill.innerHTML = list.map(function () {
          return kleeSvg("qg-advent__mini-klee qg-advent__klee");
        }).join("");
      }
    }
    refreshFill();
    ta.addEventListener("input", function () {
      count.textContent = String(ta.value.length);
    });
    form.addEventListener("submit", function (ev) {
      ev.preventDefault();
      var honey = form.querySelector("[name=website]");
      if (honey && honey.value) return;
      if (!form.querySelector("#qg-wunsch-ok").checked) {
        status.textContent = "Bitte die Einwilligung zur Veröffentlichung ankreuzen.";
        return;
      }
      var text = (ta.value || "").trim();
      var max = state.cfg.wishes.maxLength || 200;
      if (!text) {
        status.textContent = "Bitte schreib zuerst deinen Wunsch.";
        return;
      }
      if (text.length > max) {
        status.textContent = "Bitte kürzer fassen, höchstens " + max + " Zeichen.";
        return;
      }
      var item = {
        id: uid(),
        text: text,
        vorname: (form.querySelector("#qg-wunsch-name").value || "").trim(),
        instagram: (form.querySelector("#qg-wunsch-ig").value || "").trim(),
        consent: true,
        created: new Date().toISOString(),
        status: "neu"
      };
      var stage = root.querySelector(".qg-advent__glas-buehne");
      var flake = el('<span class="qg-advent__fallend">' + kleeSvg() + "</span>");
      stage.appendChild(flake);
      function finish() {
        if (flake.parentNode) flake.parentNode.removeChild(flake);
        var list = readList(STORAGE.wishes);
        list.push(item);
        writeList(STORAGE.wishes, list);
        postWish(state, item);
        refreshFill();
        form.reset();
        count.textContent = "0";
        status.textContent = "Dein Wunsch liegt im Glas. Danke dir.";
      }
      var reduce = global.matchMedia && global.matchMedia("(prefers-reduced-motion: reduce)").matches;
      if (reduce) finish();
      else setTimeout(finish, 900);
    });
  }

  function postWish(state, item) {
    var url = state.cfg.wishes.endpoint;
    if (!url) return;
    fetch(url, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(item)
    }).catch(function () { /* Mock bleibt lokal */ });
  }

  /* ---------- Tanne ---------- */

  function treeSection() {
    return (
      '<section class="qg-advent__tanne-block" id="tanne" aria-labelledby="qg-tanne-titel">' +
        '<h2 id="qg-tanne-titel">Wunsch-<span class="qg-advent__akzent">Tanne</span></h2>' +
        '<p class="qg-advent__lead" style="margin-inline:auto;text-align:center">An der Tanne hängen nur gezogene und freigegebene Wünsche als Kleeblätter. Antippen zeigt den Wunsch. Im Bestand gab es kein Tannen-Motiv, deshalb ist die Tanne eine einfache Form in den Vereinsfarben.</p>' +
        '<div class="qg-advent__tanne-buehne">' +
          treeSvg() +
          '<div data-anhaenger></div>' +
        "</div>" +
        '<p class="qg-advent__leer" data-tanne-leer hidden>Noch hängt kein freigegebener Wunsch an der Tanne.</p>' +
      "</section>"
    );
  }

  function treeSvg() {
    return (
      '<svg class="qg-advent__tanne-svg" viewBox="0 0 300 380" role="img" aria-label="Weihnachtstanne">' +
        '<polygon points="150,12 250,130 50,130" fill="#074F37"/>' +
        '<polygon points="150,70 270,210 30,210" fill="#0A4A30"/>' +
        '<polygon points="150,140 286,310 14,310" fill="#043525"/>' +
        '<rect x="132" y="308" width="36" height="48" rx="4" fill="#3A4A42"/>' +
        '<circle cx="150" cy="28" r="8" fill="#92CB0D"/>' +
      "</svg>"
    );
  }

  var TREE_SLOTS = [
    [150, 80], [120, 120], [180, 125],
    [100, 170], [150, 155], [200, 175],
    [80, 230], [125, 215], [175, 225], [225, 240],
    [70, 285], [120, 275], [170, 280], [220, 290]
  ];

  function renderTree(root, state) {
    var host = root.querySelector("[data-anhaenger]");
    var empty = root.querySelector("[data-tanne-leer]");
    if (!host) return;
    var approved = readList(STORAGE.approved);
    host.innerHTML = "";
    if (!approved.length) {
      if (empty) empty.hidden = false;
      return;
    }
    if (empty) empty.hidden = true;
    approved.forEach(function (w, i) {
      var slot = TREE_SLOTS[i % TREE_SLOTS.length];
      var jitterX = (i * 13) % 7 - 3;
      var btn = el(
        '<button type="button" class="qg-advent__anhaenger" style="left:' + (slot[0] + jitterX) + "%;top:" + (slot[1] / 380 * 100) + '%">' +
          kleeSvg() +
          '<span class="qg-advent__sr">' + escapeHtml(wishLabel(w)) + "</span>" +
          '<span class="qg-advent__tooltip" hidden></span>' +
        "</button>"
      );
      /* left is in viewBox 0-300, convert to % of buehne */
      btn.style.left = ((slot[0] + jitterX) / 300 * 100) + "%";
      btn.style.top = (slot[1] / 380 * 100) + "%";
      var tip = btn.querySelector(".qg-advent__tooltip");
      tip.innerHTML = escapeHtml(wishLabel(w));
      btn.addEventListener("click", function () {
        var open = !tip.hidden;
        host.querySelectorAll(".qg-advent__tooltip").forEach(function (t) { t.hidden = true; });
        tip.hidden = open;
      });
      btn.addEventListener("blur", function () { tip.hidden = true; });
      host.appendChild(btn);
    });
  }

  function wishLabel(w) {
    var who = w.vorname || w.instagram || "";
    return who ? (w.text + " — " + who) : w.text;
  }

  /* ---------- Admin / Export ---------- */

  function renderAdmin(root, state) {
    root.innerHTML =
      '<div class="qg-advent qg-advent-admin">' +
        '<div class="qg-advent-admin__warn">' +
          "<p><strong>Nur zur Vorbereitung, nicht live.</strong> Ein echtes Passwort oder Token ist hier bewusst nicht eingebaut. Vor einem echten Einsatz braucht diese Seite einen serverseitigen Schutz (Passwort oder Token nur auf dem Server prüfen). Dieser Platzhalter ersetzt das nicht.</p>" +
        "</div>" +
        '<header class="qg-advent__kopf">' +
          '<p class="qg-advent__eyebrow">Nur fürs Team</p>' +
          '<h1 class="qg-advent__titel">Ziehung und <span class="qg-advent__akzent">Tanne</span></h1>' +
          '<p class="qg-advent__lead">Zähle das Glas, zieh einen Wunsch, prüfe ihn und hänge ihn erst nach Freigabe an die Tanne. Danach kannst du ein Bild für Instagram herunterladen. Es wird nichts veröffentlicht.</p>' +
        "</header>" +
        '<p class="qg-advent__status" data-admin-status role="status"></p>' +
        '<p class="qg-advent__dialog-actions" style="justify-content:flex-start">' +
          '<button type="button" class="qg-advent__btn" data-draw>Zufällig ziehen</button>' +
          '<button type="button" class="qg-advent__btn qg-advent__btn--hell" data-seed>Beispielwünsche laden (Test)</button>' +
        "</p>" +
        '<div data-draw-result></div>' +
        '<h2 class="qg-advent__titel" style="font-size:1.3rem;text-align:left;margin:1.5rem 0 .6rem">Glas</h2>' +
        '<div data-wish-table></div>' +
        '<h2 class="qg-advent__titel" style="font-size:1.3rem;text-align:left;margin:1.5rem 0 .6rem">An der Tanne</h2>' +
        '<div data-approved-table></div>' +
        '<div class="qg-advent-admin__export">' +
          '<button type="button" class="qg-advent__btn qg-advent__btn--hell" data-export="1080x1350">Bild 1080×1350 laden</button>' +
          '<button type="button" class="qg-advent__btn qg-advent__btn--hell" data-export="1080x1920">Bild 1080×1920 laden</button>' +
          '<button type="button" class="qg-advent__btn qg-advent__btn--rand" data-caption>Caption-Text kopieren</button>' +
        "</div>" +
        '<p class="qg-advent__status" data-export-status></p>' +
      "</div>";
    refreshAdmin(root, state);
    root.addEventListener("click", function (ev) {
      if (ev.target.closest("[data-draw]")) drawWish(root, state);
      if (ev.target.closest("[data-seed]")) seedWishes(root, state);
      var ex = ev.target.closest("[data-export]");
      if (ex) exportPng(root, state, ex.getAttribute("data-export"));
      if (ev.target.closest("[data-caption]")) copyCaption(root, state);
      var ap = ev.target.closest("[data-approve]");
      if (ap) setWishStatus(root, state, ap.getAttribute("data-approve"), "freigegeben");
      var rm = ev.target.closest("[data-reject]");
      if (rm) setWishStatus(root, state, rm.getAttribute("data-reject"), "abgelehnt");
      var hang = ev.target.closest("[data-hang]");
      if (hang) hangWish(root, state, hang.getAttribute("data-hang"));
    });
  }

  function seedWishes(root, state) {
    var list = readList(STORAGE.wishes);
    if (list.length >= 3) {
      root.querySelector("[data-admin-status]").textContent = "Es liegen schon Wünsche im Glas (" + list.length + ").";
      refreshAdmin(root, state);
      return;
    }
    var samples = [
      { text: "Ich wünsche mir, dass niemand festtage allein verbringen muss.", vorname: "Mira", instagram: "", example: true },
      { text: "Ein ruhiger Abend mit meiner Familie und ein wenig Hoffnung für das neue Jahr.", vorname: "Jonas", instagram: "", example: true },
      { text: "Dass kranke Kinder und ihre Eltern ein Stück Geborgenheit finden.", vorname: "", instagram: "beispiel.qg", example: true }
    ];
    samples.forEach(function (s) {
      list.push({
        id: uid(),
        text: s.text,
        vorname: s.vorname,
        instagram: s.instagram,
        consent: true,
        created: new Date().toISOString(),
        status: "neu",
        example: true
      });
    });
    writeList(STORAGE.wishes, list);
    root.querySelector("[data-admin-status]").textContent = "Drei Beispielwünsche liegen im Glas. Sie sind als Beispiel markiert.";
    refreshAdmin(root, state);
  }

  function refreshAdmin(root, state) {
    var list = readList(STORAGE.wishes);
    var approved = readList(STORAGE.approved);
    var status = root.querySelector("[data-admin-status]");
    if (status && !status.textContent) {
      status.textContent = "Im Glas: " + list.length + " Wunsch" + (list.length === 1 ? "" : "wünsche") + ". An der Tanne: " + approved.length + ".";
    } else if (status) {
      status.textContent = "Im Glas: " + list.length + ". An der Tanne: " + approved.length + ".";
    }
    root.querySelector("[data-wish-table]").innerHTML = wishTable(list, false);
    root.querySelector("[data-approved-table]").innerHTML = wishTable(approved, true);
  }

  function wishTable(list, approved) {
    if (!list.length) return '<p class="qg-advent__leer">Keine Einträge.</p>';
    var rows = list.map(function (w) {
      var actions = approved
        ? ""
        : '<button type="button" class="qg-advent__btn qg-advent__btn--hell" data-approve="' + escapeHtml(w.id) + '">Freigeben</button> ' +
          '<button type="button" class="qg-advent__btn" data-hang="' + escapeHtml(w.id) + '">Freigeben und aufhängen</button> ' +
          '<button type="button" class="qg-advent__btn qg-advent__btn--rand" data-reject="' + escapeHtml(w.id) + '">Ablehnen</button>';
      return "<tr>" +
        "<td>" + escapeHtml(w.text) + (w.example ? ' <span class="qg-advent__badge-beispiel">Beispieltext</span>' : "") + "</td>" +
        "<td>" + escapeHtml(w.vorname || "—") + "</td>" +
        "<td>" + escapeHtml(w.instagram || "—") + "</td>" +
        "<td>" + escapeHtml(w.status || "") + "</td>" +
        "<td>" + actions + "</td>" +
        "</tr>";
    }).join("");
    return '<table><thead><tr><th>Wunsch</th><th>Vorname</th><th>Instagram</th><th>Status</th><th></th></tr></thead><tbody>' + rows + "</tbody></table>";
  }

  function setWishStatus(root, state, id, status) {
    var list = readList(STORAGE.wishes).map(function (w) {
      if (w.id === id) w.status = status;
      return w;
    });
    writeList(STORAGE.wishes, list);
    refreshAdmin(root, state);
  }

  function hangWish(root, state, id) {
    var list = readList(STORAGE.wishes);
    var found = null;
    list = list.map(function (w) {
      if (w.id === id) {
        w.status = "freigegeben";
        found = w;
      }
      return w;
    });
    writeList(STORAGE.wishes, list);
    if (found) {
      var approved = readList(STORAGE.approved);
      if (!approved.some(function (w) { return w.id === id; })) {
        approved.push(found);
        writeList(STORAGE.approved, approved);
      }
    }
    refreshAdmin(root, state);
  }

  function drawWish(root, state) {
    var pool = readList(STORAGE.wishes).filter(function (w) {
      return w.status !== "abgelehnt" && w.status !== "gezogen";
    });
    var box = root.querySelector("[data-draw-result]");
    if (!pool.length) {
      box.innerHTML = "<p>Im Glas liegt kein Wunsch, der gezogen werden kann.</p>";
      return;
    }
    var pick = pool[Math.floor(Math.random() * pool.length)];
    var list = readList(STORAGE.wishes).map(function (w) {
      if (w.id === pick.id) w.status = "gezogen";
      return w;
    });
    writeList(STORAGE.wishes, list);
    box.innerHTML =
      '<div class="qg-advent__dialog-karte" style="position:static;box-shadow:none;margin:1rem 0">' +
        kleeSvg("qg-advent__dialog-klee") +
        "<h2>Gezogen</h2>" +
        "<p>" + escapeHtml(pick.text) + "</p>" +
        "<p>" + escapeHtml([pick.vorname, pick.instagram].filter(Boolean).join(" · ") || "ohne Namensangabe") + "</p>" +
        '<div class="qg-advent__dialog-actions">' +
          '<button type="button" class="qg-advent__btn qg-advent__btn--hell" data-hang="' + escapeHtml(pick.id) + '">Freigeben und an die Tanne hängen</button>' +
          '<button type="button" class="qg-advent__btn qg-advent__btn--rand" data-reject="' + escapeHtml(pick.id) + '">Ablehnen</button>' +
        "</div>" +
      "</div>";
    refreshAdmin(root, state);
  }

  function captionText(approved) {
    var lines = [
      "Ein Quäntchen Glück für den Advent. 🍀",
      "Heute hängen freigegebene Wünsche an unserer virtuellen Tanne.",
      ""
    ];
    approved.forEach(function (w, i) {
      lines.push((i + 1) + ". " + wishLabel(w));
    });
    if (!approved.length) lines.push("(Noch keine freigegebenen Wünsche – Beispielvorschau.)");
    lines.push("", "Gemeinsam statt einsam.", "#QuäntchenGlück #Advent");
    return lines.join("\n");
  }

  function copyCaption(root, state) {
    var text = captionText(readList(STORAGE.approved));
    if (navigator.clipboard && navigator.clipboard.writeText) {
      navigator.clipboard.writeText(text).then(function () {
        root.querySelector("[data-export-status]").textContent = "Caption-Text liegt in der Zwischenablage.";
      }).catch(function () { showCaptionFallback(root, text); });
    } else showCaptionFallback(root, text);
  }

  function showCaptionFallback(root, text) {
    var area = root.querySelector("[data-export-status]");
    area.innerHTML = "Bitte selbst kopieren:<br><textarea rows=\"8\" style=\"width:100%\">" + escapeHtml(text) + "</textarea>";
  }

  function exportPng(root, state, size) {
    var parts = size.split("x");
    var w = +parts[0];
    var h = +parts[1];
    var approved = readList(STORAGE.approved);
    var canvas = document.createElement("canvas");
    canvas.width = w;
    canvas.height = h;
    var ctx = canvas.getContext("2d");
    var logo = new Image();
    logo.onload = function () { drawExport(ctx, w, h, approved, logo); downloadCanvas(canvas, "qg-tanne-" + w + "x" + h + ".png", root); };
    logo.onerror = function () { drawExport(ctx, w, h, approved, null); downloadCanvas(canvas, "qg-tanne-" + w + "x" + h + ".png", root); };
    logo.src = state.base + "assets/img/quaentchen-glueck-logo-manuel.svg";
  }

  function drawExport(ctx, w, h, approved, logo) {
    ctx.fillStyle = "#FCFCF7";
    ctx.fillRect(0, 0, w, h);
    /* Tanne */
    var cx = w / 2;
    var top = Math.round(h * 0.18);
    var bottom = Math.round(h * 0.78);
    function tri(y1, y2, half, color) {
      ctx.fillStyle = color;
      ctx.beginPath();
      ctx.moveTo(cx, y1);
      ctx.lineTo(cx + half, y2);
      ctx.lineTo(cx - half, y2);
      ctx.closePath();
      ctx.fill();
    }
    tri(top, top + (bottom - top) * 0.38, w * 0.18, "#074F37");
    tri(top + (bottom - top) * 0.18, top + (bottom - top) * 0.62, w * 0.24, "#0A4A30");
    tri(top + (bottom - top) * 0.40, bottom, w * 0.30, "#043525");
    ctx.fillStyle = "#3A4A42";
    ctx.fillRect(cx - w * 0.035, bottom, w * 0.07, h * 0.06);
    /* Kleeblätter */
    var slots = approved.length ? approved : [{ text: "Beispielwunsch für die Vorschau", vorname: "", example: true }];
    slots.slice(0, 12).forEach(function (item, i) {
      var col = (i % 3) - 1;
      var row = Math.floor(i / 3);
      var x = cx + col * (w * 0.16);
      var y = top + 80 + row * ((bottom - top - 80) / 5);
      drawKlee(ctx, x, y, Math.min(54, w * 0.05), "#92CB0D");
    });
    if (logo) {
      var lw = Math.round(w * 0.28);
      var lh = lw * 0.88;
      ctx.drawImage(logo, (w - lw) / 2, 36, lw, lh);
    }
    ctx.fillStyle = "#074F37";
    ctx.textAlign = "center";
    ctx.font = "700 " + Math.round(w * 0.045) + 'px "Asap Logo","Poppins",sans-serif';
    ctx.fillText("Wünsche an der Tanne", cx, h * 0.90);
    ctx.fillStyle = "#3F7A05";
    ctx.font = "400 " + Math.round(w * 0.04) + 'px "Dancing Script",cursive';
    ctx.fillText("Gemeinsam statt einsam", cx, h * 0.945);
  }

  function drawKlee(ctx, x, y, r, color) {
    ctx.save();
    ctx.translate(x, y);
    ctx.fillStyle = color;
    ctx.strokeStyle = "#fff";
    ctx.lineWidth = Math.max(2, r / 12);
    for (var i = 0; i < 4; i++) {
      ctx.save();
      ctx.rotate((45 + i * 90) * Math.PI / 180);
      ctx.scale(r / 53, r / 53);
      ctx.beginPath();
      ctx.moveTo(0, 0);
      ctx.bezierCurveTo(-30, -18, -33, -48, -16, -53);
      ctx.bezierCurveTo(-7, -56, 0, -49, 0, -42);
      ctx.bezierCurveTo(0, -49, 7, -56, 16, -53);
      ctx.bezierCurveTo(33, -48, 30, -18, 0, 0);
      ctx.closePath();
      ctx.fill();
      ctx.stroke();
      ctx.restore();
    }
    ctx.restore();
  }

  function downloadCanvas(canvas, name, root) {
    canvas.toBlob(function (blob) {
      if (!blob) {
        root.querySelector("[data-export-status]").textContent = "Bild konnte nicht erzeugt werden.";
        return;
      }
      var a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = name;
      document.body.appendChild(a);
      a.click();
      setTimeout(function () {
        URL.revokeObjectURL(a.href);
        a.remove();
      }, 800);
      root.querySelector("[data-export-status]").textContent = name + " wurde erzeugt und heruntergeladen. Es wird nicht gepostet.";
    }, "image/png");
  }

  /* ---------- Start ---------- */

  function resolveBase(options) {
    if (options && options.base) return options.base.endsWith("/") ? options.base : options.base + "/";
    return scriptDir();
  }

  function init(root, options) {
    if (typeof root === "string") root = document.querySelector(root);
    if (!root) return Promise.reject(new Error("Kein Ziel-Element"));
    options = options || {};
    var flags = qs();
    var base = resolveBase(options);
    var src = options.inhalte || root.getAttribute("data-inhalte") || (base + "inhalte.json");
    var mode = options.mode || root.getAttribute("data-qg-mode") || "kalender";

    return loadJson(src).catch(function () {
      return { year: berlinNow().year, title: "Adventskalender", lead: "", doors: [], wishes: { enabled: false }, tree: { enabled: false } };
    }).then(function (json) {
      var cfg = mergeConfig(Object.assign({}, json, options.config || {}), flags);
      var state = {
        root: root,
        cfg: cfg,
        flags: flags,
        now: berlinNow(),
        opened: readList(STORAGE.open + cfg.year),
        base: base,
        mode: mode
      };
      if (mode === "admin") renderAdmin(root, state);
      else {
        renderCalendar(root, state);
      }
      return state;
    });
  }

  function autoInit() {
    var nodes = document.querySelectorAll("#qg-adventskalender, [data-qg-adventskalender]");
    for (var i = 0; i < nodes.length; i++) {
      if (!nodes[i].getAttribute("data-qg-ready")) {
        nodes[i].setAttribute("data-qg-ready", "1");
        init(nodes[i]);
      }
    }
  }

  global.QGAdvent = {
    init: init,
    kleeSvg: kleeSvg,
    berlinNow: berlinNow,
    renderExport: function (w, h, approved, logoSrc) {
      return new Promise(function (resolve, reject) {
        var canvas = document.createElement("canvas");
        canvas.width = w; canvas.height = h;
        var ctx = canvas.getContext("2d");
        var logo = new Image();
        logo.onload = function () { drawExport(ctx, w, h, approved || [], logo); resolve(canvas.toDataURL("image/png")); };
        logo.onerror = function () { drawExport(ctx, w, h, approved || [], null); resolve(canvas.toDataURL("image/png")); };
        logo.src = logoSrc || "assets/img/quaentchen-glueck-logo-manuel.svg";
      });
    }
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", autoInit);
  } else {
    autoInit();
  }
})(window);
