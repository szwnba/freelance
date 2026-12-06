/* Freelance · 谋生路径地图 —— 渲染与交互（原创实现）
   依赖：data.js 提供全局 OCCUPATIONS / SITE_META */

(function () {
  "use strict";

  var NS = "http://www.w3.org/2000/svg";
  var PALETTE = ["#a16207", "#2e7d5b", "#7c3aed", "#1d4ed8", "#c2410c", "#475569", "#0e7490", "#be185d"];
  var MAP_W = 920, MAP_H = 520, PAD_L = 74, PAD_R = 30, PAD_T = 30, PAD_B = 64;
  var Y_MIN = 2500, Y_MAX = 50000;

  var state = { cat: "全部", q: "", view: null, selected: null };

  var catColors = {};
  (function assignColors() {
    var cats = [];
    OCCUPATIONS.forEach(function (o) { if (cats.indexOf(o.category) < 0) cats.push(o.category); });
    cats.forEach(function (c, i) { catColors[c] = PALETTE[i % PALETTE.length]; });
  })();

  // ---------- 工具 ----------

  function $(sel) { return document.querySelector(sel); }

  function el(tag, attrs, parent) {
    var node = document.createElementNS(NS, tag);
    for (var k in attrs) node.setAttribute(k, attrs[k]);
    if (parent) parent.appendChild(node);
    return node;
  }

  function fmtMoney(n) {
    if (n >= 10000) {
      var w = n / 10000;
      return (w % 1 === 0 ? w : w.toFixed(1)) + "万";
    }
    return String(n);
  }

  function incomeText(o) {
    if (o.incomeMin === 0) return "0–" + fmtMoney(o.incomeMax) + "（不稳定）";
    return fmtMoney(o.incomeMin) + "–" + fmtMoney(o.incomeMax);
  }

  // 对数轴：income → y 像素（越高收入越靠上）
  function yPos(income) {
    var clamped = Math.min(Math.max(income, Y_MIN), Y_MAX);
    var t = (Math.log10(clamped) - Math.log10(Y_MIN)) / (Math.log10(Y_MAX) - Math.log10(Y_MIN));
    return PAD_T + (1 - t) * (MAP_H - PAD_T - PAD_B);
  }

  function xPos(difficulty) {
    var t = (difficulty - 0.5) / 4.5;
    return PAD_L + t * (MAP_W - PAD_L - PAD_R);
  }

  // 确定性小偏移，缓解同坐标点重叠
  function jitter(id) {
    var h = 0;
    for (var i = 0; i < id.length; i++) h = (h * 31 + id.charCodeAt(i)) >>> 0;
    return { dx: (h % 7) - 3, dy: ((h >> 3) % 7) - 3 };
  }

  function filtered() {
    return OCCUPATIONS.filter(function (o) {
      if (state.cat !== "全部" && o.category !== state.cat) return false;
      if (state.q) {
        var q = state.q.toLowerCase();
        var hay = (o.name + o.summary + o.fitFor + o.category).toLowerCase();
        if (hay.indexOf(q) < 0) return false;
      }
      return true;
    });
  }

  // ---------- 地图 ----------

  function drawMap() {
    var svg = $("#map-svg");
    svg.innerHTML = "";
    svg.setAttribute("viewBox", "0 0 " + MAP_W + " " + MAP_H);

    // 参考线
    SITE_META.refLines.forEach(function (line) {
      var y = yPos(line.v);
      el("line", { x1: PAD_L, x2: MAP_W - PAD_R, y1: y, y2: y, stroke: "#d8ccb4", "stroke-dasharray": "5 5" }, svg);
      var t = el("text", { x: PAD_L - 8, y: y + 4, "text-anchor": "end", "font-size": 12, fill: "#9a8f79" }, svg);
      t.textContent = line.label + " " + fmtMoney(line.v);
    });

    // 轴
    el("line", { x1: PAD_L, x2: PAD_L, y1: PAD_T, y2: MAP_H - PAD_B, stroke: "#b9ad96", "stroke-width": 1.5 }, svg);
    el("line", { x1: PAD_L, x2: MAP_W - PAD_R, y1: MAP_H - PAD_B, y2: MAP_H - PAD_B, stroke: "#b9ad96", "stroke-width": 1.5 }, svg);

    var xLabel = el("text", { x: (PAD_L + MAP_W - PAD_R) / 2, y: MAP_H - 24, "text-anchor": "middle", "font-size": 14, fill: "#6e7480" }, svg);
    xLabel.textContent = "入行难度（易 → 难）";
    [1, 2, 3, 4, 5].forEach(function (d) {
      var t = el("text", { x: xPos(d), y: MAP_H - PAD_B + 20, "text-anchor": "middle", "font-size": 12, fill: "#9a8f79" }, svg);
      t.textContent = ["很容易", "容易", "中等", "较难", "很难"][d - 1];
    });

    var yLabel = el("text", { x: 18, y: MAP_H / 2, "text-anchor": "middle", "font-size": 14, fill: "#6e7480", transform: "rotate(-90 18 " + MAP_H / 2 + ")" }, svg);
    yLabel.textContent = "月收入估算（对数刻度）";

    // 数据点：同坐标分组，组内按索引散开；标签贪心避让
    var groups = {};
    filtered().forEach(function (o) {
      var key = o.difficulty + "|" + o.incomeMax;
      (groups[key] = groups[key] || []).push(o);
    });

    var placedBoxes = [];
    function boxHit(b, boxes) {
      for (var i = 0; i < boxes.length; i++) {
        var p = boxes[i];
        if (b.x < p.x + p.w && b.x + b.w > p.x && b.y < p.y + p.h && b.y + b.h > p.y) return true;
      }
      return false;
    }

    // 第一遍：算出全部圆点位置，先把所有圆点盒子登记进去
    var dots = [];
    Object.keys(groups).forEach(function (key) {
      var group = groups[key];
      group.forEach(function (o, i) {
        var n = group.length;
        var dx = n > 1 ? ((i % 3) - 1) * 26 : jitter(o.id).dx;
        var dy = n > 1 ? (i - (n - 1) / 2) * 22 : jitter(o.id).dy;
        var x = xPos(o.difficulty) + dx;
        var y = yPos(o.incomeMax) + dy;
        dots.push({ o: o, x: x, y: y });
        placedBoxes.push({ x: x - 9, y: y - 9, w: 18, h: 18 });
      });
    });

    // 第二遍：画圆点，标签做贪心避让（悬停/键盘聚焦时显示被避让的标签）
    dots.forEach(function (d) {
      var o = d.o, x = d.x, y = d.y;
      var g = el("g", { class: "dot", role: "button", tabindex: "0", "aria-label": o.name + "，月收入" + incomeText(o), "data-id": o.id }, svg);
      var title = el("title", {}, g);
      title.textContent = o.name + " · ￥" + incomeText(o) + "/月";
      el("circle", { class: "halo", cx: x, cy: y, r: 14, fill: "none", stroke: "transparent" }, g);
      el("circle", { class: "core", cx: x, cy: y, r: 8, fill: catColors[o.category] || "#666", stroke: "#fffdf7", "stroke-width": 2 }, g);

      var lw = o.name.length * 13 + 10;
      var lb = { x: x - lw / 2, y: y - 32, w: lw, h: 16 };
      var hit = boxHit(lb, placedBoxes);
      var label = el("text", {
        x: x, y: y - 18, "text-anchor": "middle", "font-size": 12,
        fill: "#3c414c", class: hit ? "label label-hidden" : "label",
      }, g);
      label.textContent = o.name;
      if (!hit) placedBoxes.push(lb);

      g.addEventListener("click", function () { openDetail(o.id); });
      g.addEventListener("keydown", function (e) {
        if (e.key === "Enter" || e.key === " ") { e.preventDefault(); openDetail(o.id); }
      });
    });
  }

  // ---------- 列表 ----------

  function drawList() {
    var wrap = $("#cards");
    wrap.innerHTML = "";
    var list = filtered();
    $("#empty").hidden = list.length > 0;

    list.forEach(function (o) {
      var card = document.createElement("button");
      card.className = "card";
      card.type = "button";
      card.setAttribute("data-id", o.id);

      var badges = [];
      if (o.cert) badges.push('<span class="badge warn">需资质/考证</span>');
      if (o.incomeMin === 0) badges.push('<span class="badge warn">收入波动大</span>');
      if (o.startupCost <= 1000) badges.push('<span class="badge">千元内启动</span>');
      if (o.weeksToEntry <= 2) badges.push('<span class="badge">当月可上手</span>');
      if (o.source === "collected") badges.push('<span class="badge">' + o.collected + ' 采集</span>');

      card.innerHTML =
        '<span class="card-top">' +
          '<span class="cat-tag" style="background:' + (catColors[o.category] || "#666") + '">' + o.category + "</span>" +
          "<h3>" + o.name + "</h3>" +
          '<span class="income">￥' + incomeText(o) + "</span>" +
        "</span>" +
        '<span class="sum">' + o.summary + "</span>" +
        '<span class="badges">' + badges.join("") + "</span>";

      card.addEventListener("click", function () { openDetail(o.id); });
      wrap.appendChild(card);
    });
  }

  // ---------- 分类 chips ----------

  function drawChips() {
    var cats = ["全部"];
    OCCUPATIONS.forEach(function (o) { if (cats.indexOf(o.category) < 0) cats.push(o.category); });
    var box = $("#chips");
    box.innerHTML = "";
    cats.forEach(function (c) {
      var b = document.createElement("button");
      b.className = "chip";
      b.type = "button";
      b.textContent = c;
      b.setAttribute("aria-pressed", String(state.cat === c));
      b.addEventListener("click", function () {
        state.cat = c;
        box.querySelectorAll(".chip").forEach(function (x) { x.setAttribute("aria-pressed", "false"); });
        b.setAttribute("aria-pressed", "true");
        rerender();
      });
      box.appendChild(b);
    });
  }

  // ---------- 详情 ----------

  function openDetail(id) {
    var o = null;
    for (var i = 0; i < OCCUPATIONS.length; i++) if (OCCUPATIONS[i].id === id) { o = OCCUPATIONS[i]; break; }
    if (!o) return;
    state.selected = id;

    $("#d-name").textContent = o.name;
    $("#d-cat").textContent = o.category;
    $("#d-cat").style.background = catColors[o.category] || "#666";
    $("#d-income").textContent = "￥" + incomeText(o) + " / 月";
    $("#d-cost").textContent = o.startupCost === 0 ? "几乎为零" : "约 ￥" + fmtMoney(o.startupCost);
    $("#d-weeks").textContent = o.weeksToEntry <= 4 ? "约 " + o.weeksToEntry + " 周" : "约 " + Math.round(o.weeksToEntry / 4.3) + " 个月";
    $("#d-fit").textContent = o.fitFor;
    $("#d-summary").textContent = o.summary;
    $("#d-tips").textContent = o.tips;
    $("#d-cert").hidden = !o.cert;

    var src = $("#d-src");
    if (o.source === "collected" && o.sourceUrl) {
      src.innerHTML = "自动采集于 " + o.collected + ' · <a href="' + o.sourceUrl + '" target="_blank" rel="noopener">来源参考</a>（内容为本站改写）';
    } else {
      src.textContent = "本站整理 · " + o.collected;
    }

    var dlg = $("#detail");
    if (typeof dlg.showModal === "function") dlg.showModal(); else dlg.setAttribute("open", "");

    try { history.replaceState(null, "", "?id=" + encodeURIComponent(id)); } catch (e) {}
  }

  function closeDetail() {
    var dlg = $("#detail");
    if (typeof dlg.close === "function") dlg.close(); else dlg.removeAttribute("open");
    state.selected = null;
    try { history.replaceState(null, "", location.pathname); } catch (e) {}
    markSelected();
  }

  function markSelected() {
    document.querySelectorAll(".dot").forEach(function (g) {
      g.classList.toggle("selected", g.getAttribute("data-id") === state.selected);
    });
  }

  // ---------- 视图切换 ----------

  function setView(v) {
    state.view = v;
    $("#map-view").hidden = v !== "map";
    $("#list-view").hidden = v !== "list";
    $("#btn-map").setAttribute("aria-pressed", String(v === "map"));
    $("#btn-list").setAttribute("aria-pressed", String(v === "list"));
    if (v === "map") { drawMap(); markSelected(); }
    else drawList();
    try { localStorage.setItem("fl-view", v); } catch (e) {}
  }

  function rerender() {
    if (state.view === "map") { drawMap(); markSelected(); }
    else drawList();
    $("#count").textContent = "共 " + filtered().length + " 条（全库 " + OCCUPATIONS.length + " 条）";
  }

  // ---------- 初始化 ----------

  function init() {
    $("#count").textContent = "共 " + OCCUPATIONS.length + " 条";
    $("#updated").textContent = SITE_META.updatedAt;
    $("#schedule").textContent = SITE_META.updateSchedule;
    $("#disclaimer-text").textContent = "免责声明：" + SITE_META.disclaimer;
    $("#disclaimer-footer").textContent = SITE_META.disclaimer;
    document.title = SITE_META.siteName + " · " + SITE_META.tagline;
    drawChips();

    var saved = "map";
    try { saved = localStorage.getItem("fl-view") || "map"; } catch (e) {}
    if (window.innerWidth < 720 && saved === "map") saved = "list";
    setView(saved);

    $("#btn-map").addEventListener("click", function () { setView("map"); });
    $("#btn-list").addEventListener("click", function () { setView("list"); });

    var timer = null;
    $("#search").addEventListener("input", function (e) {
      clearTimeout(timer);
      timer = setTimeout(function () { state.q = e.target.value.trim(); rerender(); }, 200);
    });

    $("#detail-close").addEventListener("click", closeDetail);
    $("#detail").addEventListener("close", function () { state.selected = null; markSelected(); });
    document.addEventListener("keydown", function (e) { if (e.key === "Escape") closeDetail(); });
    $("#detail").addEventListener("click", function (e) { if (e.target === $("#detail")) closeDetail(); });

    // 深链 ?id=
    var m = location.search.match(/[?&]id=([^&]+)/);
    if (m) openDetail(decodeURIComponent(m[1]));
  }

  document.addEventListener("DOMContentLoaded", init);
})();
