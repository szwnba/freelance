// 支棱网 · 详情页渲染
(function () {
  function render() {
    const params = new URLSearchParams(location.search);
    const id = params.get("id");
    const p = window.PATHS.find(x => x.id === id);
    const host = document.getElementById("detail-host");
    if (!host) return;

    if (!p) {
      host.innerHTML = `<div class="detail-wrap" style="text-align:center;padding:80px 20px">
        <h2>没找到这条路径</h2>
        <p style="margin-top:12px"><a href="index.html" style="color:#B23A48;font-weight:700">← 返回全景图</a></p>
      </div>`;
      return;
    }

    const idx = window.PATHS.findIndex(x => x.id === id);
    const prev = idx > 0 ? window.PATHS[idx - 1] : null;
    const next = idx < window.PATHS.length - 1 ? window.PATHS[idx + 1] : null;
    const cat = window.CATEGORIES[p.cat];
    const q = window.QUADRANTS[p.quadrant];
    const d = p.detail;

    const sec = (icon, title, body, warn) => `
      <div class="detail-section${warn ? " warn" : ""}">
        <h3><span class="ico">${icon}</span>${title}</h3>
        <p>${body}</p>
      </div>`;

    let html = `<div class="detail-wrap">`;
    html += `<a class="back-link" href="index.html#map">← 返回全景图</a>`;

    html += `<div class="detail-header">
      <div class="crumbs">${q.title} · ${cat.label}</div>
      <h1>${p.name}</h1>
      <div>
        <span class="income">${p.income}</span>
        <span class="meta">入行难度 ${p.x}/100　|　坐标：难度 ${p.x}，年收入潜力 ${p.y} 万</span>
      </div>
      <div class="tagline">${d.tagline}</div>
    </div>`;

    html += sec("1", "适合谁", d.suitable);
    html += sec("2", "怎么入行", d.start);
    html += sec("3", "真实收入", d.income);
    html += sec("!", "风险提醒", d.risk, true);
    html += sec("→", "第一步：今天就能做的", d.firstStep);

    // 相关：同象限其他路径
    const same = window.PATHS.filter(x => x.quadrant === p.quadrant && x.id !== p.id).slice(0, 6);
    html += `<div class="detail-section">
      <h3><span class="ico">·</span>${q.title}里还可以看</h3>
      <p style="display:flex;flex-wrap:wrap;gap:8px">`;
    same.forEach(s => {
      html += `<a href="detail.html?id=${s.id}" style="background:#F4EFE6;border:1px solid #D9CFBE;border-radius:20px;padding:5px 14px;font-size:13px;color:#5A5650">${s.name}</a>`;
    });
    html += `</p></div>`;

    html += `<div class="detail-nav">`;
    if (prev) {
      html += `<a href="detail.html?id=${prev.id}"><span class="dir">← 上一条</span><span class="tt">${prev.name}</span></a>`;
    } else {
      html += `<span></span>`;
    }
    if (next) {
      html += `<a class="next" href="detail.html?id=${next.id}"><span class="dir">下一条 →</span><span class="tt">${next.name}</span></a>`;
    }
    html += `</div>`;

    html += `<div style="text-align:center;margin:30px 0"><a class="btn" href="index.html#map" style="display:inline-block;background:#B23A48;color:#fff;padding:12px 30px;border-radius:30px;font-weight:700;text-decoration:none">回到全景图</a></div>`;
    html += `</div>`;

    host.innerHTML = html;
    document.title = `${p.name} · 支棱网`;
  }

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", render);
  } else { render(); }
})();
