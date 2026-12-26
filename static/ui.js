// Small interface helpers: icons, charts, tooltips, counters. No outside libraries.
(function (LL) {
  const NS = "http://www.w3.org/2000/svg";
  const ICONS = {
    lens: "M10.5 4a6.5 6.5 0 1 0 0 13a6.5 6.5 0 0 0 0-13zM15.5 15.5L20 20M10.5 7.5c2 2.400 2.500 3.500 2.500 4.500a2.500 2.500 0 0 1-5 0c0-1 .5-2.100 2.500-4.500z",
    sun: "M12 8a4 4 0 1 0 0 8a4 4 0 0 0 0-8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.500 1.500M17.500 17.500L19 19M5 19l1.500-1.500M17.500 6.500L19 5",
    moon: "M20 14.500A8 8 0 0 1 9.500 4a8 8 0 1 0 10.500 10.500z",
    monitor: "M4 5h16v11H4zM9 20h6M12 16v4", grid: "M4 4h6v6H4zM14 4h6v6h-6zM4 14h6v6H4zM14 14h6v6h-6z",
    repeat: "M4 11V9a3 3 0 0 1 3-3h12l-3-3M20 13v2a3 3 0 0 1-3 3H5l3 3", chart: "M4 20V4M4 20h16M8 16v-4M12 16V8M16 16v-6",
    wallet: "M4 7h15v12H4zM4 7l11-3v3M15 13h1", shield: "M12 3l8 3v6c0 4.500-3.500 7.500-8 9c-4.500-1.500-8-4.500-8-9V6zM9 12l2 2l4-4",
    gear: "M4 7h10M18 7h2M4 17h2M10 17h10M16 5v4M8 15v4", trash: "M5 7h14M10 7V4h4v3M7 7l1 13h8l1-13", menu: "M4 7h16M4 12h16M4 17h16",
    upload: "M12 16V5M7 10l5-5l5 5M5 19h14", check: "M5 12.500l4.500 4.500L19 7", play: "M8 5l11 7l-11 7z",
    spark: "M12 3l2 7l7 2l-7 2l-2 7l-2-7l-7-2l7-2z", info: "M12 3a9 9 0 1 0 0 18a9 9 0 0 0 0-18zM12 11v6M12 7.500v.5",
  };
  const still = () => matchMedia("(prefers-reduced-motion: reduce)").matches;

  // textContent only: text from the statement can never run as code.
  function el(tag, text, cls) {
    const node = document.createElement(tag);
    if (text !== undefined) node.textContent = text;
    if (cls) node.className = cls;
    return node;
  }
  function svg(tag, attrs = {}) {
    const node = document.createElementNS(NS, tag);
    Object.entries(attrs).forEach(([k, v]) => node.setAttribute(k, v));
    return node;
  }
  const paintIcons = () => document.querySelectorAll("[data-icon]").forEach((i) => i.replaceChildren(svg("path", { d: ICONS[i.dataset.icon] })));

  const rupees = (n) => "₹" + Number(n).toLocaleString("en-IN", { maximumFractionDigits: 2 });
  const whole = (n) => rupees(Math.round(n));
  const day = (s) => new Date(s + "T00:00").toLocaleDateString("en-IN", { day: "numeric", month: "short", year: "numeric" });

  function tip(node, text) {
    const box = document.getElementById("tooltip");
    const show = (x, y) => {
      box.textContent = text;
      box.hidden = false;
      box.style.left = Math.max(8, Math.min(x + 12, innerWidth - box.offsetWidth - 8)) + "px";
      box.style.top = Math.max(8, y - box.offsetHeight - 10) + "px";
    };
    node.setAttribute("tabindex", "0");
    node.setAttribute("aria-label", text);
    node.addEventListener("pointermove", (e) => show(e.clientX, e.clientY));
    node.addEventListener("focus", () => { const r = node.getBoundingClientRect(); show(r.left, r.top); });
    ["pointerleave", "blur"].forEach((t) => node.addEventListener(t, () => (box.hidden = true)));
  }

  function count(node, value, format) {
    cancelAnimationFrame(node.frame);
    const from = node.value || 0, start = performance.now();
    node.value = value;
    if (still() || document.hidden || from === value) { node.textContent = format(value); return; }
    const step = (now) => {
      const t = Math.min(1, (now - start) / 600);
      node.textContent = format(from + (value - from) * (1 - (1 - t) ** 3));
      if (t < 1) node.frame = requestAnimationFrame(step);
    };
    node.frame = requestAnimationFrame(step);
  }

  // Column chart. pairs = [[label, value]]
  function columns(box, pairs) {
    const max = Math.max(...pairs.map((p) => p[1]), 1), chart = el("div", undefined, "columns");
    pairs.slice(-12).forEach(([label, value]) => {
      const col = el("div", undefined, "col"), track = el("div", undefined, "track"), bar = el("i");
      bar.style.height = (100 * value) / max + "%";
      tip(col, `${label}: ${rupees(value)}`);
      track.append(bar);
      col.append(el("b", "₹" + Intl.NumberFormat("en-IN", { notation: "compact", maximumFractionDigits: 1 }).format(value)), track, el("span", label.split(" ")[0].slice(0, 3)));
      chart.append(col);
    });
    box.replaceChildren(chart);
  }

  function bars(box, pairs, empty) {
    if (!pairs.length) return box.replaceChildren(el("p", empty, "muted"));
    const max = Math.max(...pairs.map((p) => p[1]), 1);
    box.replaceChildren(...pairs.map(([name, value]) => {
      const row = el("div", undefined, "bar"), head = el("div"), track = el("div", undefined, "rail"), line = el("i");
      head.append(el("span", name), el("b", whole(value)));
      line.style.width = (100 * value) / max + "%";
      track.append(line);
      row.append(head, track);
      tip(row, `${name}: ${rupees(value)}`);
      return row;
    }));
  }

  // Donut with the five largest categories; the rest are grouped.
  function donut(box, pairs) {
    const parts = pairs.slice(0, 5), rest = pairs.slice(5).reduce((s, p) => s + p[1], 0);
    if (rest) parts.push(["Everything else", rest]);
    const total = parts.reduce((s, p) => s + p[1], 0) || 1;
    const chart = svg("svg", { viewBox: "0 0 42 42", class: "ring", role: "group", "aria-label": "Spending by category" });
    const legend = el("ul", undefined, "legend");
    let done = 0;
    parts.forEach(([name, value], i) => {
      const share = (100 * value) / total;
      const arc = svg("circle", { cx: 21, cy: 21, r: 15.915, class: "arc c" + i, "stroke-dasharray": `${Math.max(share - 0.6, 0.1)} ${100 - Math.max(share - 0.6, 0.1)}`, "stroke-dashoffset": 25 - done });
      done += share;
      tip(arc, `${name}: ${rupees(value)} (${Math.round(share)}%)`);
      chart.append(arc);
      const item = el("li");
      item.append(el("i", undefined, "c" + i), el("span", name), el("b", Math.round(share) + "%"));
      legend.append(item);
    });
    const wrap = el("div", undefined, "donut");
    wrap.append(chart, legend);
    box.replaceChildren(wrap);
  }

  Object.assign(LL, { ui: { el, paintIcons, rupees, whole, day, tip, count, columns, bars, donut } });
})((globalThis.LL = globalThis.LL || {}));
