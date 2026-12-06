/* Tiny dependency-free SVG charts for the Neer-Urja app: line, bar, scatter+line and heatmap. */
(function (root) {
  'use strict';
  const NS = 'http://www.w3.org/2000/svg';
  const el = (tag, attrs, parent) => { const e = document.createElementNS(NS, tag); for (const k in attrs) e.setAttribute(k, attrs[k]); if (parent) parent.appendChild(e); return e; };
  const fmt = v => Math.abs(v) >= 1e5 ? (v / 1e5).toFixed(1) + 'L' : Math.abs(v) >= 1000 ? (v / 1000).toFixed(v >= 1e4 ? 0 : 1) + 'k' : (Math.round(v * 100) / 100).toString();
  function niceMax(m) { if (m <= 0) return 1; const p = Math.pow(10, Math.floor(Math.log10(m))), n = m / p; return (n <= 1 ? 1 : n <= 2 ? 2 : n <= 2.5 ? 2.5 : n <= 5 ? 5 : 10) * p; }

  function frame(host, o) {
    host.innerHTML = '';
    const W = o.width || host.clientWidth || 640, H = o.height || 260, m = Object.assign({ l: 48, r: 14, t: 14, b: 34 }, o.margin || {});
    const svg = el('svg', { viewBox: `0 0 ${W} ${H}`, width: '100%', role: 'img', 'aria-label': o.title || 'chart', class: 'chart' }, host);
    return { svg, W, H, m, iw: W - m.l - m.r, ih: H - m.t - m.b };
  }
  function axes(f, ymin, ymax, o) {
    const { svg, m, iw, ih } = f, g = el('g', {}, svg);
    for (let i = 0; i <= 4; i++) {
      const v = ymin + (ymax - ymin) * i / 4, y = m.t + ih - ih * i / 4;
      el('line', { x1: m.l, x2: m.l + iw, y1: y, y2: y, class: 'grid' }, g);
      el('text', { x: m.l - 6, y: y + 4, 'text-anchor': 'end', class: 'tick' }, g).textContent = (o.yfmt || fmt)(v);
    }
    if (o.ylabel) { const t = el('text', { x: 12, y: m.t + ih / 2, transform: `rotate(-90 12 ${m.t + ih / 2})`, 'text-anchor': 'middle', class: 'axlabel' }, g); t.textContent = o.ylabel; }
    return g;
  }
  function legend(host, series) {
    const d = document.createElement('div'); d.className = 'legend';
    series.forEach(s => { if (s.noLegend) return; const i = document.createElement('span'); i.innerHTML = `<i style="background:${s.color};${s.dash ? 'opacity:.6' : ''}"></i>${s.name}`; d.appendChild(i); });
    host.appendChild(d);
  }

  // series: [{name, color, values:[...], dash?, width?}], labels: x labels; bands: [{from,to,color,label}] in index units.
  function line(host, o) {
    const f = frame(host, o), n = o.labels.length;
    const all = o.series.flatMap(s => s.values.filter(Number.isFinite));
    const ymin = o.ymin != null ? o.ymin : Math.min(0, ...all), ymax = o.ymax || niceMax(Math.max(...all) * 1.05);
    const x = i => f.m.l + (n === 1 ? f.iw / 2 : f.iw * i / (n - 1)), y = v => f.m.t + f.ih - f.ih * (v - ymin) / (ymax - ymin);
    (o.bands || []).forEach(b => { const r = el('rect', { x: x(b.from), y: f.m.t, width: Math.max(1, x(b.to) - x(b.from)), height: f.ih, fill: b.color, class: 'band' }, f.svg); if (b.label) el('text', { x: x(b.from) + 4, y: f.m.t + 12, class: 'bandlabel' }, f.svg).textContent = b.label; });
    axes(f, ymin, ymax, o);
    const step = Math.ceil(n / (o.maxTicks || 12));
    o.labels.forEach((lb, i) => { if (i % step) return; el('text', { x: x(i), y: f.H - f.m.b + 16, 'text-anchor': 'middle', class: 'tick' }, f.svg).textContent = lb; });
    if (o.hline != null) el('line', { x1: f.m.l, x2: f.m.l + f.iw, y1: y(o.hline), y2: y(o.hline), class: 'hline' }, f.svg);
    o.series.forEach(s => {
      const pts = s.values.map((v, i) => Number.isFinite(v) ? `${x(i)},${y(v)}` : null).filter(Boolean).join(' ');
      el('polyline', { points: pts, fill: 'none', stroke: s.color, 'stroke-width': s.width || 2.2, 'stroke-dasharray': s.dash ? '5 4' : '', 'stroke-linejoin': 'round' }, f.svg);
      if (s.dots) s.values.forEach((v, i) => { if (Number.isFinite(v)) { const c = el('circle', { cx: x(i), cy: y(v), r: 3, fill: s.dotColors ? s.dotColors[i] : s.color }, f.svg); el('title', {}, c).textContent = `${o.labels[i]}: ${fmt(v)}`; } });
    });
    legend(host, o.series);
  }

  // groups: labels; series: [{name,color,values}]
  function bar(host, o) {
    const f = frame(host, o), n = o.labels.length, k = o.series.length;
    const all = o.series.flatMap(s => s.values), ymax = o.ymax || niceMax(Math.max(...all) * 1.08), ymin = Math.min(0, ...all);
    axes(f, ymin, ymax, o);
    const gw = f.iw / n, bw = Math.min(42, gw * 0.8 / k), y = v => f.m.t + f.ih - f.ih * (v - ymin) / (ymax - ymin);
    if (o.hline != null) el('line', { x1: f.m.l, x2: f.m.l + f.iw, y1: y(o.hline), y2: y(o.hline), class: 'hline' }, f.svg);
    o.labels.forEach((lb, i) => {
      const cx = f.m.l + gw * i + gw / 2;
      o.series.forEach((s, j) => {
        const v = s.values[i], x0 = cx - (k * bw) / 2 + j * bw, y0 = y(Math.max(0, v)), h = Math.abs(y(v) - y(0));
        const r = el('rect', { x: x0, y: y0, width: bw - 2, height: Math.max(0.5, h), fill: s.colors ? s.colors[i] : s.color, rx: 2 }, f.svg);
        el('title', {}, r).textContent = `${s.name} · ${lb}: ${fmt(v)}`;
        if (o.valueLabels) el('text', { x: x0 + (bw - 2) / 2, y: y0 - 4, 'text-anchor': 'middle', class: 'vlabel' }, f.svg).textContent = (o.yfmt || fmt)(v);
      });
      const t = el('text', { x: cx, y: f.H - f.m.b + 15, 'text-anchor': 'middle', class: 'tick' }, f.svg); t.textContent = lb;
    });
    if (k > 1 || o.legend) legend(host, o.series);
  }

  // points: [{x,y,color?}], fit: {a,b} -> y = a + b x
  function scatter(host, o) {
    const f = frame(host, o), xs = o.points.map(p => p.x), ys = o.points.map(p => p.y);
    const xmax = niceMax(Math.max(...xs) * 1.05), ymax = niceMax(Math.max(...ys) * 1.1), x = v => f.m.l + f.iw * v / xmax, y = v => f.m.t + f.ih - f.ih * v / ymax;
    axes(f, 0, ymax, o);
    for (let i = 0; i <= 4; i++) el('text', { x: x(xmax * i / 4), y: f.H - f.m.b + 16, 'text-anchor': 'middle', class: 'tick' }, f.svg).textContent = fmt(xmax * i / 4);
    if (o.xlabel) el('text', { x: f.m.l + f.iw / 2, y: f.H - 4, 'text-anchor': 'middle', class: 'axlabel' }, f.svg).textContent = o.xlabel;
    if (o.fit) el('line', { x1: x(0), y1: y(Math.max(0, o.fit.a)), x2: x(xmax), y2: y(Math.max(0, o.fit.a + o.fit.b * xmax)), stroke: o.fitColor || '#c2410c', 'stroke-width': 2 }, f.svg);
    o.points.forEach(p => { const c = el('circle', { cx: x(p.x), cy: y(p.y), r: 4, fill: p.color || '#0e7490', 'fill-opacity': 0.85 }, f.svg); el('title', {}, c).textContent = p.label || ''; });
  }

  // cells[r][c] = {v, label, color}
  function heatmap(host, o) {
    const f = frame(host, Object.assign({ margin: { l: 64, b: 44, t: 10, r: 10 } }, o)), R = o.rows.length, C = o.cols.length;
    const cw = f.iw / C, ch = f.ih / R;
    o.cells.forEach((row, r) => row.forEach((c, k) => {
      const rect = el('rect', { x: f.m.l + k * cw, y: f.m.t + r * ch, width: cw - 2, height: ch - 2, fill: c.color, rx: 3 }, f.svg);
      el('title', {}, rect).textContent = c.title || '';
      if (c.label) el('text', { x: f.m.l + k * cw + cw / 2 - 1, y: f.m.t + r * ch + ch / 2 + 4, 'text-anchor': 'middle', class: 'cell' }, f.svg).textContent = c.label;
    }));
    o.rows.forEach((lb, r) => el('text', { x: f.m.l - 6, y: f.m.t + r * ch + ch / 2 + 4, 'text-anchor': 'end', class: 'tick' }, f.svg).textContent = lb);
    o.cols.forEach((lb, k) => el('text', { x: f.m.l + k * cw + cw / 2, y: f.H - f.m.b + 15, 'text-anchor': 'middle', class: 'tick' }, f.svg).textContent = lb);
    if (o.xlabel) el('text', { x: f.m.l + f.iw / 2, y: f.H - 6, 'text-anchor': 'middle', class: 'axlabel' }, f.svg).textContent = o.xlabel;
    if (o.ylabel) el('text', { x: 12, y: f.m.t + f.ih / 2, transform: `rotate(-90 12 ${f.m.t + f.ih / 2})`, 'text-anchor': 'middle', class: 'axlabel' }, f.svg).textContent = o.ylabel;
  }

  root.NUCharts = { line, bar, scatter, heatmap, fmt };
})(window);
