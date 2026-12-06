(function () {
  "use strict";

  var BUILDINGS = [
    { id: "12", name: "1/2 Корпус", short: "1/2", addr: "ул. Профессора Попова, 5к1", color: "#d9f3df", nums: ["1", "2"] },
    { id: "3", name: "3 Корпус", short: "3", addr: "ул. Инструментальная, 2", color: "#f3e1f5", nums: ["3"] },
    { id: "4", name: "4 Корпус", short: "4", addr: "ул. Инструментальная, 4", color: "#fde3dc", nums: ["4"] },
    { id: "5", name: "5 Корпус", short: "5", addr: "ул. Профессора Попова, 5", color: "#fbf1c9", nums: ["5"] },
    { id: "7", name: "7 Корпус", short: "7", addr: "ул. Профессора Попова, 5", color: "#dde8fb", nums: ["7"] },
    { id: "6", name: "6 Корпус", short: "6", addr: "ул. Профессора Попова, 37Б", color: "#e7eaee", nums: ["6"], noplan: true }
  ];

  var POI = {
    "1-1": ["Библиотека, отдел библиографии (1113)", "Деканат ФЭА (1162, вход с Аптекарского пр.)", "Буфет (вход с Аптекарского пр.)", "Каф. ТОЭ (1105)", "Каф. ИИСТ (1127)"],
    "1-2": ["Библиотека: читальные залы (1201, 1247, 1249)", "Отдел учебной литературы (1248)", "Музей А.С. Попова (1252)", "Каф. АПУ (1204)", "Каф. ИС (1210)", "Туалеты"],
    "2-1": ["Каф. ВТ (2121)", "Каф. ИБ (2112)"],
    "2-2": ["Деканат ФРТ (2201)", "Деканат ФКТИ (2224)", "Каф. РС (2206-2208)", "Каф. РЭС (2211-2213)", "Каф. ТОР (2223)"],
    "2-3": ["Военно-учётный стол (2329)", "Каф. ТВ (2308)"],
    "2-4": ["Туалеты"],
    "3-1": ["Каф. физики (3111)", "Компьютерный класс открытого доступа (3138)", "Юридический отдел (3133)", "Буфет", "Между 1 и 2 этажом: касса, бухгалтерия, стипендии (3227а), контрактный отдел (3224)"],
    "3-2": ["Ректорат", "Диспетчерская (3235)", "Учебно-организационный отдел (3248)", "Каф. ВМ-1 (3239)", "Музей ЛЭТИ", "Между 2 и 3 этажом: актовый зал"],
    "3-3": ["Профком студентов (3304)", "Каф. иностранных языков (3319)", "Каф. ВМ-2 (3312)", "Отдел академической мобильности (3309)"],
    "3-4": ["Каф. МОЭВМ (3401-3414)", "Отдел по работе с иностранными учащимися (3423а)"],
    "4-2": ["Студенческая канцелярия (4204-4206)", "Женский туалет"],
    "4-4": ["Мужской туалет"],
    "5-1": ["Каф. БЖД (5140)", "Каф. ЭУТ (5109)"],
    "5-2": ["Деканат ФЭМ (5228)", "Отдел по социальной работе (5207)", "Магазин и ксерокс", "Проход в столовую", "Туалеты"],
    "5-3": ["Деканат ГФ (5328)", "Деканат ФЭЛ (5373)", "Деканат ФИБС (5364)", "Каф. ИКГП (5325)", "Каф. философии (5329)"],
    "5-4": ["Каф. СО (5401)", "Каф. ФЭТ (5458)"],
    "5-5": ["Библиотека социально-экономической литературы (5512)", "Каф. экономической теории (5502-5504)"],
    "5-6": ["Каф. БТС (5659-5660)"],
    "6-3": ["Лаборатория «Современные электротехнологии» (6316-6318)"]
  };

  var PLANS = window.PLANS || {};
  var ROOMS = {};
  Object.keys(PLANS).forEach(function (b) {
    Object.keys(PLANS[b]).forEach(function (f) {
      PLANS[b][f].rooms.forEach(function (r) { ROOMS[r[0]] = { b: b, f: f, x: r[1], y: r[2] }; });
    });
  });

  function byId(id) { for (var i = 0; i < BUILDINGS.length; i++) if (BUILDINGS[i].id === id) return BUILDINGS[i]; return null; }
  function buildingOfNum(d) { for (var i = 0; i < BUILDINGS.length; i++) if (BUILDINGS[i].nums.indexOf(d) >= 0) return BUILDINGS[i]; return null; }
  function floorsOf(b) { return PLANS[b.id] ? Object.keys(PLANS[b.id]).sort() : []; }

  var tg = window.Telegram && window.Telegram.WebApp;
  function tgCall(fn) { try { fn(); } catch (e) { } }
  if (tg) {
    tgCall(function () { tg.ready(); });
    tgCall(function () { tg.expand(); });
    tgCall(function () { tg.setHeaderColor("#ffffff"); });
    tgCall(function () { tg.setBackgroundColor("#ffffff"); });
    tgCall(function () { tg.disableVerticalSwipes(); });
    tgCall(function () { tg.BackButton.onClick(goHome); });
  }
  function haptic(kind) { if (tg) tgCall(function () { tg.HapticFeedback.notificationOccurred(kind); }); }

  var $ = function (id) { return document.getElementById(id); };
  var SVGNS = "http://www.w3.org/2000/svg";
  var home = $("home"), bld = $("building"), stage = $("stage"), svg = $("plan"), planG = $("plan-g"), pinG = $("pin-g");
  var floorsEl = $("floors"), info = $("info"), q = $("q"), go = $("go");
  var empty = $("empty"), loading = $("loading"), toastEl = $("toast");

  var cur = { b: null, f: null };
  var view = { s: 1, x: 0, y: 0, fit: 1, w: 1, h: 1 };
  var baked = { s: 1, x: 0, y: 0 };
  var pinAt = null, focus = null, loadSeq = 0;
  var cache = {};

  function el(name, attrs, parent) {
    var e = document.createElementNS(SVGNS, name);
    Object.keys(attrs || {}).forEach(function (k) { e.setAttribute(k, attrs[k]); });
    if (parent) parent.appendChild(e);
    return e;
  }

  function renderCampus() {
    var C = window.CAMPUS;
    var root = $("campus");
    if (!C) return;
    root.setAttribute("viewBox", "-10 -10 " + (C.w + 20) + " " + (C.h + 30));
    var defs = el("defs", {}, root);
    var f = el("filter", { id: "sh", x: "-20%", y: "-20%", width: "140%", height: "160%" }, defs);
    el("feDropShadow", { dx: "0", dy: "10", stdDeviation: "8", "flood-color": "#02346f", "flood-opacity": "0.16" }, f);
    ["12", "3", "4", "5", "7"].forEach(function (id) {
      var b = byId(id), shape = C.b[id];
      if (!b || !shape) return;
      var g = el("g", { "class": "bld", role: "button", "aria-label": b.name }, root);
      el("path", { d: shape.d, transform: "translate(0 9)", fill: "#e4e9f0", stroke: "#cdd5df", "stroke-width": "1", "fill-rule": "evenodd", filter: "url(#sh)" }, g);
      for (var k = 1; k < 9; k += 2) el("path", { d: shape.d, transform: "translate(0 " + k + ")", fill: "#eef2f6", "fill-rule": "evenodd" }, g);
      el("path", { "class": "top", d: shape.d, fill: b.color, stroke: "#02346f", "stroke-opacity": "0.55", "stroke-width": "1.2", "stroke-linejoin": "round", "fill-rule": "evenodd" }, g);
      var tag = el("g", { "class": "tag", transform: "translate(" + shape.cx + " " + (shape.cy - 4) + ")" }, g);
      el("circle", { r: b.short.length > 1 ? 34 : 27 }, tag);
      var t = el("text", {}, tag);
      t.textContent = b.short;
      g.addEventListener("click", function () { openBuilding(id, floorsOf(b)[0] || "1"); });
    });
  }
  function renderLegend() {
    var lg = $("legend");
    BUILDINGS.forEach(function (b) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.innerHTML = "<i></i><span><b></b><small></small></span>";
      btn.querySelector("i").style.background = b.color;
      btn.querySelector("b").textContent = b.short + " корпус";
      btn.querySelector("small").textContent = b.noplan ? b.addr + ", схемы пока нет" : b.addr;
      btn.addEventListener("click", function () { openBuilding(b.id, floorsOf(b)[0] || "1"); });
      lg.appendChild(btn);
    });
  }
  renderCampus();
  renderLegend();

  function goHome() {
    bld.classList.remove("active");
    home.classList.add("active");
    hidePin();
    info.innerHTML = "";
    if (tg) tgCall(function () { tg.BackButton.hide(); });
  }
  $("back").addEventListener("click", goHome);

  function openBuilding(id, floor, room) {
    var b = byId(id);
    if (!b) return;
    cur.b = b;
    $("bld-name").textContent = b.name;
    $("bld-addr").textContent = b.addr;
    home.classList.remove("active");
    bld.classList.add("active");
    if (tg) tgCall(function () { tg.BackButton.show(); });
    renderFloors(b, floor);
    showFloor(floor, room);
  }

  function renderFloors(b, active) {
    floorsEl.innerHTML = "";
    var fl = floorsOf(b);
    floorsEl.style.display = fl.length ? "" : "none";
    fl.slice().reverse().forEach(function (f) {
      var btn = document.createElement("button");
      btn.type = "button";
      btn.textContent = f;
      btn.dataset.f = f;
      if (f === active) btn.className = "on";
      btn.addEventListener("click", function () { hidePin(); showFloor(f); });
      floorsEl.appendChild(btn);
    });
  }

  function loadPlan(key) {
    if (cache[key]) return Promise.resolve(cache[key]);
    return fetch("plans/" + key + ".svg").then(function (r) {
      if (!r.ok) throw new Error(r.status);
      return r.text();
    }).then(function (text) {
      var doc = new DOMParser().parseFromString(text, "image/svg+xml");
      cache[key] = doc.documentElement;
      return cache[key];
    });
  }

  function showFloor(f, room) {
    cur.f = f;
    Array.prototype.forEach.call(floorsEl.children, function (btn) { btn.className = btn.dataset.f === f ? "on" : ""; });
    var p = PLANS[cur.b.id] && PLANS[cur.b.id][f];
    renderInfo(cur.b, f, room);
    planG.innerHTML = "";
    if (!p) {
      svg.style.display = "none";
      loading.classList.add("hidden");
      empty.classList.remove("hidden");
      empty.textContent = cur.b.noplan
        ? "Схемы этого корпуса пока нет. Адрес: " + cur.b.addr
        : "Схемы " + f + " этажа пока нет.";
      return;
    }
    empty.classList.add("hidden");
    svg.style.display = "";
    view.w = p.w; view.h = p.h;
    if (room && room.x != null) {
      placePin(room.x, room.y, room.n);
    }
    fitView();
    if (room && room.x != null) {
      focus = { x: room.x, y: room.y, s: Math.min(Math.max(view.fit * 2.4, 1), 3) };
      focusOn(focus.x, focus.y, focus.s);
    } else {
      focus = null;
    }
    var seq = ++loadSeq;
    loading.classList.remove("hidden");
    loadPlan("b" + cur.b.id + "_f" + f).then(function (root) {
      if (seq !== loadSeq) return;
      loading.classList.add("hidden");
      planG.innerHTML = "";
      Array.prototype.forEach.call(root.childNodes, function (n) { planG.appendChild(document.importNode(n, true)); });
    }).catch(function () {
      if (seq !== loadSeq) return;
      loading.classList.add("hidden");
      toast("Не получилось загрузить схему, проверь интернет");
    });
  }

  function renderInfo(b, f, room) {
    var html = "";
    if (room) {
      html += "<div><b>Аудитория " + esc(room.n) + "</b>: " + esc(b.short) + " корпус, " + esc(f) + " этаж";
      html += room.x == null ? ". На схеме не подписана, ищи на этом этаже." : ".";
      html += "</div>";
    }
    var keys = b.id === "12" ? ["1-" + f, "2-" + f] : [b.id + "-" + f];
    var items = [];
    keys.forEach(function (k) { (POI[k] || []).forEach(function (t) { items.push(t); }); });
    if (items.length) {
      html += '<div class="chips">' + items.map(function (t) { return '<span class="chip">' + esc(t) + "</span>"; }).join("") + "</div>";
    }
    info.innerHTML = html;
  }

  function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" }[c]; }); }

  function stageBox() { return stage.getBoundingClientRect(); }
  var bakeTimer = null;
  function bake() {
    var r = stageBox();
    if (!r.width || !r.height) return;
    svg.setAttribute("viewBox", (-view.x / view.s) + " " + (-view.y / view.s) + " " + (r.width / view.s) + " " + (r.height / view.s));
    svg.style.transform = "";
    svg.classList.remove("moving");
    baked = { s: view.s, x: view.x, y: view.y };
    drawPin();
  }
  function apply(now) {
    if (now) { clearTimeout(bakeTimer); bake(); return; }
    var k = view.s / baked.s;
    svg.classList.add("moving");
    svg.style.transform = "translate(" + (view.x - baked.x * k) + "px," + (view.y - baked.y * k) + "px) scale(" + k + ")";
    clearTimeout(bakeTimer);
    bakeTimer = setTimeout(bake, 140);
  }
  function fitView() {
    var r = stageBox();
    var top = 92, bottom = 10, side = 62;
    var aw = Math.max(r.width - side - 12, 50), ah = Math.max(r.height - top - bottom, 50);
    view.fit = Math.min(aw / view.w, ah / view.h);
    view.s = view.fit;
    view.x = 12 + (aw - view.w * view.s) / 2;
    view.y = top + (ah - view.h * view.s) / 2;
    apply(true);
  }
  function clampScale(s) { return Math.min(Math.max(s, view.fit * 0.7), Math.max(view.fit * 14, 6)); }
  function zoomAt(cx, cy, k, now) {
    var ns = clampScale(view.s * k);
    k = ns / view.s;
    view.x = cx - (cx - view.x) * k;
    view.y = cy - (cy - view.y) * k;
    view.s = ns;
    apply(now);
  }
  function focusOn(x, y, s) {
    var r = stageBox();
    view.s = clampScale(s);
    view.x = r.width / 2 - 25 - x * view.s;
    view.y = r.height / 2 - y * view.s;
    apply(true);
  }
  $("zin").addEventListener("click", function () { var r = stageBox(); zoomAt(r.width / 2, r.height / 2, 1.6, true); });
  $("zout").addEventListener("click", function () { var r = stageBox(); zoomAt(r.width / 2, r.height / 2, 1 / 1.6, true); });

  var pts = {}, last = null, lastTap = 0;
  function local(e) { var r = stageBox(); return { x: e.clientX - r.left, y: e.clientY - r.top }; }
  function pair() {
    var k = Object.keys(pts);
    if (k.length < 2) return null;
    var a = pts[k[0]], b = pts[k[1]];
    return { cx: (a.x + b.x) / 2, cy: (a.y + b.y) / 2, d: Math.hypot(a.x - b.x, a.y - b.y) || 1 };
  }
  stage.addEventListener("pointerdown", function (e) {
    focus = null;
    stage.setPointerCapture(e.pointerId);
    pts[e.pointerId] = local(e);
    last = pair() || { cx: pts[e.pointerId].x, cy: pts[e.pointerId].y, d: 0 };
    stage.classList.add("dragging");
    var now = Date.now();
    if (Object.keys(pts).length === 1 && now - lastTap < 300) zoomAt(pts[e.pointerId].x, pts[e.pointerId].y, 2, true);
    lastTap = now;
  });
  stage.addEventListener("pointermove", function (e) {
    if (!pts[e.pointerId]) return;
    pts[e.pointerId] = local(e);
    var p = pair();
    if (p) {
      if (last && last.d) {
        view.x += p.cx - last.cx; view.y += p.cy - last.cy;
        zoomAt(p.cx, p.cy, p.d / last.d);
      }
      last = p;
    } else {
      var c = pts[e.pointerId];
      if (last) { view.x += c.x - last.cx; view.y += c.y - last.cy; apply(); }
      last = { cx: c.x, cy: c.y, d: 0 };
    }
  });
  function up(e) {
    delete pts[e.pointerId];
    var k = Object.keys(pts);
    last = pair() || (k.length ? { cx: pts[k[0]].x, cy: pts[k[0]].y, d: 0 } : null);
    if (!k.length) stage.classList.remove("dragging");
  }
  stage.addEventListener("pointerup", up);
  stage.addEventListener("pointercancel", up);
  stage.addEventListener("wheel", function (e) {
    e.preventDefault();
    var c = local(e);
    zoomAt(c.x, c.y, Math.exp(-e.deltaY * 0.0015));
  }, { passive: false });
  window.addEventListener("resize", function () {
    if (!bld.classList.contains("active") || !cur.f) return;
    fitView();
    if (focus) focusOn(focus.x, focus.y, focus.s);
  });

  function placePin(x, y, label) { pinAt = { x: x, y: y, label: label }; drawPin(); }
  function hidePin() { pinAt = null; pinG.innerHTML = ""; }
  function drawPin() {
    pinG.innerHTML = "";
    if (!pinAt) return;
    var g = el("g", { transform: "translate(" + pinAt.x + " " + pinAt.y + ") scale(" + (1 / baked.s) + ")" }, pinG);
    el("circle", { "class": "pin-ring", r: 15 }, g);
    var w = 14 + pinAt.label.length * 9;
    el("rect", { "class": "pin-bubble", x: -w / 2, y: -50, width: w, height: 26, rx: 9 }, g);
    el("path", { "class": "pin-bubble", d: "M-6 -24.5 L0 -18 L6 -24.5 Z" }, g);
    var t = el("text", { "class": "pin-text", x: 0, y: -37 }, g);
    t.textContent = pinAt.label;
  }

  function normalize(s) {
    return String(s || "").trim().replace(/\s+/g, "").replace(/[\u2013\u2014]/g, "-").replace(/^(ауд\.?|аудитория|к\.?)/i, "");
  }
  function toast(text) {
    toastEl.textContent = text;
    toastEl.classList.add("show");
    clearTimeout(toast.t);
    toast.t = setTimeout(function () { toastEl.classList.remove("show"); }, 3200);
  }
  function findRoom(raw) {
    var n = normalize(raw);
    var m = n.match(/^(\d)(\d)(\d{2})(-\d{1,2}|[а-яa-z])?$/i);
    if (!m) { toast("Введи номер из 4 цифр, например 3418"); haptic("error"); return false; }
    var b = buildingOfNum(m[1]);
    if (!b) { toast("Корпуса " + m[1] + " в ЛЭТИ нет. Первая цифра номера = корпус"); haptic("error"); return false; }
    var f = m[2];
    var hit = ROOMS[n] || ROOMS[m[1] + m[2] + m[3]];
    if (!hit) {
      var base = m[1] + m[2] + m[3];
      Object.keys(ROOMS).some(function (k) { if (k.indexOf(base + "-") === 0) { hit = ROOMS[k]; n = k; return true; } return false; });
    }
    hidePin();
    if (hit) {
      openBuilding(hit.b, hit.f, { n: n, x: hit.x, y: hit.y });
      haptic("success");
    } else {
      var fl = floorsOf(b);
      openBuilding(b.id, fl.indexOf(f) >= 0 ? f : (fl[0] || f), { n: n });
      if (fl.indexOf(f) < 0 && !b.noplan) toast("Схемы " + f + " этажа нет, показываю ближайшую");
      else if (!b.noplan) toast("Аудитория " + n + " не подписана на схеме. Она на " + f + " этаже");
      haptic("warning");
    }
    q.blur();
    return true;
  }
  q.addEventListener("input", function () { go.disabled = !normalize(q.value); });
  $("search").addEventListener("submit", function (e) { e.preventDefault(); findRoom(q.value); });

  function startRoom() {
    var m = (location.hash + "&" + location.search).match(/room=([0-9a-zа-я-]+)/i);
    if (m) return decodeURIComponent(m[1]);
    var sp = tg && tg.initDataUnsafe && tg.initDataUnsafe.start_param;
    if (sp && /^room_/.test(sp)) return sp.slice(5);
    return null;
  }
  var r0 = startRoom();
  if (r0) { q.value = r0; go.disabled = false; setTimeout(function () { findRoom(r0); }, 60); }
})();
