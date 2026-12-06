// 支棱网 · 交互式路径地图渲染（原创设计）
(function () {
  const W = 1000, H = 760;
  const LEFT = 80, RIGHT = 960, TOP = 90, BOTTOM = 600;
  const PW = RIGHT - LEFT, PH = BOTTOM - TOP;
  const X0 = 0, X1 = 100, Y0 = 0, Y1 = 40;

  const px = (x) => LEFT + (x - X0) / (X1 - X0) * PW;
  const py = (y) => BOTTOM - (y - Y0) / (Y1 - Y0) * PH;

  // 标签位置：anchor 对齐方向，dx/dy 相对点偏移，leader=true 时画引导线到空白处
  const LBL = {
    waimai:    { anchor: "start", dx: 12, dy: -10 },
    paotui:    { anchor: "end",   dx: -96, dy: 10, leader: true },
    daina:     { anchor: "end",   dx: -112, dy: -14, leader: true },
    jiadian:   { anchor: "end", dx: -162, dy: 9, leader: true },
    baima:     { anchor: "start", dx: 12, dy: 32 },
    waimaoSOHO:{ anchor: "start", dx: 12, dy: -8 },
    kuajing:   { anchor: "end",   dx: -12, dy: -10 },
    b2b:       { anchor: "start", dx: 12, dy: 12 },
    peipao:    { anchor: "start", dx: 12, dy: -10 },
    laoxiaoqu: { anchor: "start", dx: 12, dy: -10 },
    tanzhen:   { anchor: "start", dx: 12, dy: 10 },
    yuesao:    { anchor: "start", dx: 12, dy: 18 },
    piju:      { anchor: "start", dx: 12, dy: -8 },
    feipin:    { anchor: "start", dx: 12, dy: -14 },
    kuaidi:    { anchor: "start", dx: 12, dy: -8 },
    huolala:   { anchor: "end", dx: -88, dy: 2, leader: true },
    wangyue:   { anchor: "end",   dx: -12, dy: 20 },
    diangong:  { anchor: "start", dx: 12, dy: -8 },
    jiazheng:  { anchor: "start", dx: 12, dy: 6 },
    baoan:     { anchor: "start", dx: 12, dy: 8 },
    yanglao:   { anchor: "end",   dx: -12, dy: 24 },
    yeshi:     { anchor: "start", dx: 12, dy: 18 },
    jianzhi:   { anchor: "start", dx: 12, dy: 18 },
    fangbao:   { anchor: "start", dx: 12, dy: -8 },
    zaocan:    { anchor: "start", dx: 12, dy: -8 },
    zimeiti:   { anchor: "start", dx: 12, dy: 10 },
    naicha:    { anchor: "start", dx: 12, dy: -8 }
  };

  function render() {
    const host = document.getElementById("map-host");
    if (!host) return;

    let s = "";
    s += `<svg class="map-svg" viewBox="0 0 ${W} ${H}" preserveAspectRatio="xMidYMid meet" role="img" aria-label="普通中年人赚钱路径全景图">`;
    s += `<defs>
      <marker id="arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="6" markerHeight="6" orient="auto-start-reverse">
        <path d="M0,0 L10,5 L0,10 z" fill="#B4560F"/></marker>
      <filter id="soft" x="-20%" y="-20%" width="140%" height="140%">
        <feDropShadow dx="0" dy="1" stdDeviation="1" flood-color="#1F2421" flood-opacity="0.08"/></filter>
    </defs>`;

    // 区域底色
    const midX = px(50), midY = py(15);
    s += `<rect x="${LEFT}" y="${TOP}" width="${midX-LEFT}" height="${midY-TOP}" fill="${window.QUADRANTS.I.bg}"/>`;
    s += `<rect x="${midX}" y="${TOP}" width="${RIGHT-midX}" height="${midY-TOP}" fill="${window.QUADRANTS.II.bg}"/>`;
    s += `<rect x="${LEFT}" y="${midY}" width="${midX-LEFT}" height="${BOTTOM-midY}" fill="${window.QUADRANTS.III.bg}"/>`;
    s += `<rect x="${midX}" y="${midY}" width="${RIGHT-midX}" height="${BOTTOM-midY}" fill="${window.QUADRANTS.IV.bg}"/>`;

    // 网格
    for (let x = 0; x <= 100; x += 10) {
      const gx = px(x);
      s += `<line class="grid" x1="${gx}" y1="${TOP}" x2="${gx}" y2="${BOTTOM}"/>`;
      s += `<text class="axis-text" x="${gx}" y="${BOTTOM+16}" text-anchor="middle">${x}</text>`;
    }
    for (let y = 0; y <= 40; y += 5) {
      const gy = py(y);
      s += `<line class="grid" x1="${LEFT}" y1="${gy}" x2="${RIGHT}" y2="${gy}"/>`;
      s += `<text class="axis-text" x="${LEFT-8}" y="${gy+3}" text-anchor="end">${y}</text>`;
    }

    // 边框
    s += `<rect x="${LEFT}" y="${TOP}" width="${PW}" height="${PH}" fill="none" stroke="#DDE3DC" stroke-width="1.2"/>`;

    // 分界线
    s += `<line class="line-divider" x1="${midX}" y1="${TOP}" x2="${midX}" y2="${BOTTOM}"/>`;
    s += `<line class="line-divider" x1="${LEFT}" y1="${midY}" x2="${RIGHT}" y2="${midY}"/>`;
    s += `<text class="ref-tag" x="${midX}" y="${TOP-12}" text-anchor="middle">难度 50 分：向左拼体力，向右拼技能与本金</text>`;
    s += `<text class="ref-tag" x="${RIGHT-8}" y="${midY-10}" text-anchor="end">年入 15 万 · 体面生活线</text>`;

    // 区域标题：I 左上、II 右上、III 左下、IV 右下，贴角落对齐，避开数据点
    s += `<text class="q-label" x="${LEFT+10}" y="${TOP+22}" text-anchor="start">${window.QUADRANTS.I.title}</text>`;
    s += `<text class="q-desc" x="${LEFT+10}" y="${TOP+38}" text-anchor="start">${window.QUADRANTS.I.desc}</text>`;
    s += `<text class="q-label" x="${RIGHT-10}" y="${TOP+22}" text-anchor="end">${window.QUADRANTS.II.title}</text>`;
    s += `<text class="q-desc" x="${RIGHT-10}" y="${TOP+38}" text-anchor="end">${window.QUADRANTS.II.desc}</text>`;
    s += `<text class="q-label" x="${LEFT+10}" y="${midY+20}" text-anchor="start">${window.QUADRANTS.III.title}</text>`;
    s += `<text class="q-desc" x="${LEFT+10}" y="${midY+36}" text-anchor="start">${window.QUADRANTS.III.desc}</text>`;
    s += `<text class="q-label" x="${RIGHT-10}" y="${midY+20}" text-anchor="end">${window.QUADRANTS.IV.title}</text>`;
    s += `<text class="q-desc" x="${RIGHT-10}" y="${midY+36}" text-anchor="end">${window.QUADRANTS.IV.desc}</text>`;

    // 轴标题
    s += `<text class="axis-title" x="${(LEFT+RIGHT)/2}" y="${BOTTOM+40}" text-anchor="middle">入行难度 → 越往右，需要的手艺、资源或本金越多</text>`;
    s += `<text class="axis-title" transform="translate(28,${(TOP+BOTTOM)/2}) rotate(-90)" text-anchor="middle">一年净收入（万元） ↑</text>`;

    // 支棱三句话
    const bx = 108, by = 190, bw = 250, bh = 128;
    s += `<rect class="editor-box" x="${bx}" y="${by}" width="${bw}" height="${bh}" filter="url(#soft)"/>`;
    s += `<text class="editor-box-title" x="${bx+12}" y="${by+20}">支棱三句话</text>`;
    s += `<text class="editor-box-text" x="${bx+12}" y="${by+40}">① 先有现金流，再谈翻身。</text>`;
    s += `<text class="editor-box-text" x="${bx+12}" y="${by+57}">② 从拼体力，换到拼手艺。</text>`;
    s += `<text class="editor-box-text" x="${bx+12}" y="${by+74}">③ 看不懂的重资产，不碰。</text>`;
    s += `<text class="editor-box-text" x="${bx+12}" y="${by+95}" fill="#1F5C45" font-weight="700">顺序别反：</text>`;
    s += `<text class="editor-box-text" x="${bx+12}" y="${by+110}" fill="#1F5C45" font-weight="700">先站稳，再往上走。</text>`;

    // 数据点
    window.PATHS.forEach(p => {
      const x = px(p.x), y = py(p.y);
      const color = window.CATEGORIES[p.cat].color;
      const o = LBL[p.id] || { anchor: "start", dx: 10, dy: -10 };
      const lx = x + o.dx, ly = y + o.dy;
      const key = p.id === "yuesao"; // 关键节点

      s += `<a href="detail.html?id=${p.id}" class="dot" data-id="${p.id}">`;
      if (o.leader) {
        s += `<line x1="${x}" y1="${y}" x2="${lx}" y2="${ly}" stroke="#C3CBC2" stroke-width="1"/>`;
      }
      // 透明大点击区
      s += `<circle cx="${x}" cy="${y}" r="16" fill="transparent"/>`;
      if (key) {
        s += `<circle class="outline" cx="${x}" cy="${y}" r="7.5" fill="${color}"/>`;
        s += `<circle cx="${x}" cy="${y}" r="4" fill="#fff"/>`;
      } else {
        s += `<circle class="pulse" cx="${x}" cy="${y}" r="6.5" fill="${color}" stroke="#fff" stroke-width="2"/>`;
      }
      // 标签
      s += `<text class="dot-label" x="${lx}" y="${ly}" text-anchor="${o.anchor}">${p.name}</text>`;
      s += `<text class="dot-income" x="${lx}" y="${ly+13}" text-anchor="${o.anchor}">${p.income}</text>`;
      s += `</a>`;
    });

    // 提醒箭头 → 加盟奶茶
    const naicha = window.PATHS.find(p => p.id === "naicha");
    const nx = px(naicha.x), ny = py(naicha.y);
    s += `<line class="warn-arrow" x1="${nx-10}" y1="${ny+34}" x2="${nx-2}" y2="${ny+10}"/>`;
    s += `<text class="warn-text" x="${nx}" y="${ny+46}" text-anchor="middle">⚠ 提醒：别借钱开店</text>`;

    s += `</svg>`;
    host.innerHTML = s;
    bindTooltip();
  }

  function bindTooltip() {
    const tip = document.getElementById("tooltip");
    if (!tip) return;
    document.querySelectorAll(".dot").forEach(a => {
      a.addEventListener("mouseenter", e => {
        const id = a.dataset.id;
        const p = window.PATHS.find(x => x.id === id);
        if (!p) return;
        tip.innerHTML = `
          <div class="t">${p.name}</div>
          <div class="i">${p.income} · 入行难度 ${p.x}/100</div>
          <div class="q">${window.QUADRANTS[p.quadrant].title} · ${window.CATEGORIES[p.cat].label}</div>
          <div class="cta">点击查看完整拆解 →</div>`;
        tip.style.opacity = 1;
      });
      a.addEventListener("mousemove", e => {
        const pad = 16;
        let left = e.clientX + pad, top = e.clientY + pad;
        const rect = tip.getBoundingClientRect();
        if (left + rect.width > window.innerWidth - 8) left = e.clientX - rect.width - pad;
        if (top + rect.height > window.innerHeight - 8) top = e.clientY - rect.height - pad;
        tip.style.left = left + "px";
        tip.style.top = top + "px";
      });
      a.addEventListener("mouseleave", () => { tip.style.opacity = 0; });
    });
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else { render(); }
})();
