// Finite group library and the widgets built on it.
// Loaded after site.js; uses el, cayleyTable, D4, d4Then, S3, s3Then, gcd from there.
// Convention for symmetry and permutation groups: a·b means "do a, then b".

/* ---------------- builders ---------------- */
function buildGroup(name, labels, mulLabel) {
  const n = labels.length;
  const idx = new Map(labels.map((l, i) => [l, i]));
  const t = labels.map((a) => labels.map((b) => idx.get(mulLabel(a, b))));
  const e = labels.findIndex((_, i) => t[i].every((v, j) => v === j));
  const inv = labels.map((_, i) => t[i].indexOf(e));
  const order = labels.map((_, i) => { let k = 1, x = i; while (x !== e) { x = t[x][i]; k++; } return k; });
  return { name, n, labels, t, e, inv, order };
}
function groupFromTable(name, labels, t) {
  const e = labels.findIndex((_, i) => t[i].every((v, j) => v === j));
  const inv = labels.map((_, i) => t[i].indexOf(e));
  const order = labels.map((_, i) => { let k = 1, x = i; while (x !== e) { x = t[x][i]; k++; } return k; });
  return { name, n: labels.length, labels, t, e, inv, order };
}
const cyclic = (n) => buildGroup(`Z${n}`, [...Array(n).keys()].map(String), (a, b) => String((+a + +b) % n));
function product(m, n) {
  const labels = [];
  for (let a = 0; a < m; a++) for (let b = 0; b < n; b++) labels.push(`(${a},${b})`);
  const parse = (s) => s.slice(1, -1).split(",").map(Number);
  return buildGroup(`Z${m}×Z${n}`, labels, (x, y) => {
    const [a, b] = parse(x), [c, d] = parse(y);
    return `(${(a + c) % m},${(b + d) % n})`;
  });
}
function allPerms(n) {
  if (n === 1) return [[0]];
  const out = [];
  allPerms(n - 1).forEach((p) => { for (let i = 0; i <= p.length; i++) out.push([...p.slice(0, i), n - 1, ...p.slice(i)]); });
  return out;
}
function cycleNotation(p) {
  const seen = [], parts = [];
  for (let i = 0; i < p.length; i++) {
    if (seen[i] || p[i] === i) continue;
    const c = [];
    let x = i;
    while (!seen[x]) { seen[x] = true; c.push(x + 1); x = p[x]; }
    parts.push("(" + c.join("") + ")");
  }
  return parts.join("") || "e";
}
const isEven = (p) => { let inv = 0; for (let i = 0; i < p.length; i++) for (let j = i + 1; j < p.length; j++) if (p[i] > p[j]) inv++; return inv % 2 === 0; };
function permGroup(name, n, evenOnly) {
  let perms = allPerms(n);
  if (evenOnly) perms = perms.filter(isEven);
  perms.sort((a, b) => (cycleNotation(a) === "e" ? -1 : cycleNotation(b) === "e" ? 1 : 0));
  const byLabel = new Map(perms.map((p) => [cycleNotation(p), p]));
  return buildGroup(name, perms.map(cycleNotation), (x, y) => {
    const a = byLabel.get(x), b = byLabel.get(y);
    return cycleNotation(a.map((_, i) => b[a[i]]));
  });
}
const Q8U = {
  1: { 1: [1, "1"], i: [1, "i"], j: [1, "j"], k: [1, "k"] },
  i: { 1: [1, "i"], i: [-1, "1"], j: [1, "k"], k: [-1, "j"] },
  j: { 1: [1, "j"], i: [-1, "k"], j: [-1, "1"], k: [1, "i"] },
  k: { 1: [1, "k"], i: [1, "j"], j: [-1, "i"], k: [-1, "1"] },
};
function q8() {
  const labels = ["1", "-1", "i", "-i", "j", "-j", "k", "-k"];
  const parse = (s) => (s[0] === "-" ? [-1, s.slice(1)] : [1, s]);
  return buildGroup("Q8", labels, (x, y) => {
    const [s1, u1] = parse(x), [s2, u2] = parse(y);
    const [s3, u3] = Q8U[u1][u2];
    return (s1 * s2 * s3 < 0 ? "-" : "") + u3;
  });
}
const GROUP_PRESETS = {
  Z4: ["Z4 · cyclic, 4 elements", () => cyclic(4)],
  Z6: ["Z6 · cyclic, 6 elements", () => cyclic(6)],
  Z8: ["Z8 · cyclic, 8 elements", () => cyclic(8)],
  Z12: ["Z12 · cyclic, 12 elements", () => cyclic(12)],
  V4: ["Z2×Z2 · Klein four-group", () => product(2, 2)],
  Z2Z4: ["Z2×Z4 · 8 elements", () => product(2, 4)],
  S3: ["S3 · shuffles of 3 items", () => buildGroup("S3", Object.keys(S3), s3Then)],
  D4: ["D4 · symmetries of a square", () => buildGroup("D4", Object.keys(D4), d4Then)],
  Q8: ["Q8 · quaternion group", q8],
  A4: ["A4 · even shuffles of 4 items", () => permGroup("A4", 4, true)],
  S4: ["S4 · shuffles of 4 items (24)", () => permGroup("S4", 4, false)],
};
const groupCache = {};
const getGroup = (k) => (groupCache[k] ||= GROUP_PRESETS[k][1]());

/* ---------------- subgroup machinery (bitmasks, n ≤ 24) ---------------- */
const bits = (m) => { const out = []; for (let i = 0; m >> i; i++) if ((m >> i) & 1) out.push(i); return out; };
const popcount = (m) => bits(m).length;
function closure(G, mask) {
  let m = mask | (1 << G.e);
  for (;;) {
    let nm = m;
    const b = bits(m);
    for (const i of b) for (const j of b) nm |= 1 << G.t[i][j];
    if (nm === m) return m;
    m = nm;
  }
}
function allSubgroups(G) {
  const found = new Map();
  const queue = [1 << G.e];
  found.set(1 << G.e, true);
  while (queue.length) {
    const H = queue.shift();
    for (let g = 0; g < G.n; g++) {
      if ((H >> g) & 1) continue;
      const K = closure(G, H | (1 << g));
      if (!found.has(K)) { found.set(K, true); queue.push(K); }
    }
  }
  return [...found.keys()].sort((a, b) => popcount(a) - popcount(b));
}
function isNormal(G, H) {
  const hs = bits(H);
  for (let g = 0; g < G.n; g++) for (const h of hs) if (!((H >> G.t[G.t[g][h]][G.inv[g]]) & 1)) return false;
  return true;
}
function subgroupLabel(G, H) {
  const full = (1 << G.n) - 1;
  if (H === (1 << G.e)) return "{e}";
  if (H === full) return "G";
  const b = bits(H);
  for (const g of b) if (closure(G, 1 << g) === H) return `⟨${G.labels[g]}⟩`;
  for (const g of b) for (const h of b) if (g < h && closure(G, (1 << g) | (1 << h)) === H) return `⟨${G.labels[g]}, ${G.labels[h]}⟩`;
  return `order ${b.length}`;
}
function isAbelian(G) { for (let i = 0; i < G.n; i++) for (let j = 0; j < G.n; j++) if (G.t[i][j] !== G.t[j][i]) return false; return true; }
function describe(G) {
  const n = G.n, ab = isAbelian(G), maxO = Math.max(...G.order);
  const inv2 = G.order.filter((o) => o === 2).length;
  const isPrime = (k) => k > 1 && [...Array(k).keys()].slice(2).every((d) => k % d);
  if (n === 1) return "the trivial group";
  if (maxO === n) return `cyclic of order ${n}, isomorphic to Z${n}`;
  if (isPrime(n)) return `Z${n}`;
  if (n === 4) return "isomorphic to Z2×Z2 (Klein four-group)";
  if (n === 6) return ab ? "Z6" : "isomorphic to S3";
  if (n === 8) {
    if (ab) return maxO === 4 ? "isomorphic to Z2×Z4" : "isomorphic to Z2×Z2×Z2";
    return inv2 === 5 ? "isomorphic to D4" : "isomorphic to Q8";
  }
  return `${ab ? "abelian" : "non-abelian"}, order ${n}`;
}

/* ---------------- shared UI helpers ---------------- */
const hue = (i, n) => `hsl(${Math.round((360 * i) / n)}, 65%, 72%)`;
function groupSelect(defaultKey, keys) {
  const sel = el("select");
  (keys || Object.keys(GROUP_PRESETS)).forEach((k) => sel.append(el("option", { value: k }, GROUP_PRESETS[k][0])));
  sel.value = defaultKey;
  return sel;
}
const chip = (text, bg) => el("span", { class: "chip", style: bg ? `background:${bg};color:#111;border-color:transparent` : "" }, text);

/* ---------------- widget: coloured Cayley table ---------------- */
function initCayley(box) {
  const sel = groupSelect(box.dataset.group || "D4");
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Cayley table explorer"),
    el("p", {}, "Row a, column b shows a·b. Each element has its own colour. In every group, each row and each column contains every element exactly once (a Latin square): that is what having inverses forces."),
    el("div", { class: "controls" }, sel), out);
  const render = () => {
    const G = getGroup(sel.value);
    out.innerHTML = "";
    out.append(el("div", { style: "overflow-x:auto" }, cayleyTable(G.labels, G.t.map((r) => r.map((j) => G.labels[j])), {
      cellClass: () => "",
    })));
    out.querySelectorAll("td").forEach((td) => {
      const i = G.labels.indexOf(td.textContent);
      td.style.background = hue(i, G.n); td.style.color = "#111";
    });
    const center = G.labels.filter((_, i) => G.t[i].every((v, j) => v === G.t[j][i]));
    const orders = el("div", { class: "chips" });
    G.labels.forEach((l, i) => orders.append(chip(`|${l}| = ${G.order[i]}`, hue(i, G.n))));
    out.append(el("p", { html: `<strong>${G.n}</strong> elements · ${isAbelian(G) ? "abelian" : "non-abelian"} · ${describe(G)}` }),
      el("p", { class: "small" }, "Order of each element (how many times you apply it before getting back to the identity):"), orders,
      el("p", { html: `Center Z(G), the elements that commute with everything: <strong>{${center.join(", ")}}</strong>` }));
  };
  sel.addEventListener("change", render);
  render();
}

/* ---------------- widget: subgroup lattice, cosets, quotient ---------------- */
function hasseSVG(G, subs, selected, onPick) {
  const ns = "http://www.w3.org/2000/svg";
  const sizes = [...new Set(subs.map(popcount))].sort((a, b) => b - a);
  const W = Math.max(520, Math.max(...sizes.map((s) => subs.filter((h) => popcount(h) === s).length)) * 92);
  const rowH = 72, H = sizes.length * rowH + 10;
  const pos = new Map();
  sizes.forEach((s, r) => {
    const row = subs.filter((h) => popcount(h) === s);
    row.forEach((h, i) => pos.set(h, [((i + 1) * W) / (row.length + 1), 30 + r * rowH]));
  });
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${W} ${H}`);
  svg.setAttribute("width", "100%");
  svg.setAttribute("class", "hasse");
  svg.style.maxWidth = W + "px";
  const covers = (a, b) => a !== b && (a & b) === a && !subs.some((m) => m !== a && m !== b && (a & m) === a && (m & b) === m);
  subs.forEach((a) => subs.forEach((b) => {
    if (!covers(a, b)) return;
    const [x1, y1] = pos.get(a), [x2, y2] = pos.get(b);
    const ln = document.createElementNS(ns, "line");
    Object.entries({ x1, y1, x2, y2, stroke: "var(--rule)", "stroke-width": 1.5 }).forEach(([k, v]) => ln.setAttribute(k, v));
    svg.append(ln);
  }));
  subs.forEach((h) => {
    const [x, y] = pos.get(h);
    const g = document.createElementNS(ns, "g");
    g.style.cursor = "pointer";
    const label = subgroupLabel(G, h);
    const w = Math.max(44, label.length * 7 + 16);
    const rect = document.createElementNS(ns, "rect");
    const normal = isNormal(G, h);
    Object.entries({ x: x - w / 2, y: y - 13, width: w, height: 26, rx: 6,
      fill: h === selected ? "var(--accent)" : normal ? "var(--accent-soft)" : "var(--panel)",
      stroke: h === selected ? "var(--accent)" : normal ? "var(--accent)" : "var(--rule)", "stroke-width": 1.5 }).forEach(([k, v]) => rect.setAttribute(k, v));
    const t = document.createElementNS(ns, "text");
    Object.entries({ x, y: y + 4, "text-anchor": "middle", fill: h === selected ? "var(--bg)" : "var(--fg)" }).forEach(([k, v]) => t.setAttribute(k, v));
    t.textContent = label;
    const ord = document.createElementNS(ns, "text");
    Object.entries({ x: x + w / 2 + 4, y: y - 8, fill: "var(--muted)", "font-size": 9 }).forEach(([k, v]) => ord.setAttribute(k, v));
    ord.textContent = popcount(h);
    const title = document.createElementNS(ns, "title");
    title.textContent = `{${bits(h).map((i) => G.labels[i]).join(", ")}}${normal ? " · normal" : ""}`;
    g.append(rect, t, ord, title);
    g.addEventListener("click", () => onPick(h));
    svg.append(g);
  });
  return svg;
}
function initSubgroups(box) {
  const mode = box.dataset.mode || "full";
  const sel = groupSelect(box.dataset.group || "D4", ["Z4", "Z6", "Z8", "Z12", "V4", "Z2Z4", "S3", "D4", "Q8", "A4", "S4"]);
  const out = el("div");
  let selected = null;
  box.append(el("div", { class: "wtitle" }, mode === "lattice" ? "Subgroup lattice" : "Subgroups, cosets and quotient groups"),
    el("p", {}, mode === "lattice"
      ? "Every subgroup of the chosen group, arranged by size (shown at the top right of each box). A line means the lower subgroup sits directly inside the upper one. Hover a box to see its elements; click one to select it. Shaded boxes are normal subgroups."
      : "Click a subgroup H in the lattice. Below it you will see how H slices the group into cosets, whether left and right cosets agree (H is normal), and, if they do, the quotient group G/H."),
    el("div", { class: "controls" }, sel), out);
  const render = () => {
    const G = getGroup(sel.value);
    const subs = allSubgroups(G);
    if (selected === null || !subs.includes(selected)) selected = subs.find((h) => popcount(h) > 1 && popcount(h) < G.n) ?? subs[0];
    out.innerHTML = "";
    out.append(el("div", { style: "overflow-x:auto" }, hasseSVG(G, subs, selected, (h) => { selected = h; render(); })));
    const H = selected, hs = bits(H), k = hs.length, normal = isNormal(G, H);
    out.append(el("p", { html: `G = ${G.name} has <strong>${subs.length}</strong> subgroups. Selected H = ${subgroupLabel(G, H)} = {${hs.map((i) => G.labels[i]).join(", ")}}, order ${k}, ${normal ? "<span class='yes'>normal</span>" : "<span class='no'>not normal</span>"}.` }));
    if (mode === "lattice") return;

    const cosetsOf = (side) => {
      const seen = new Set(), list = [];
      for (let g = 0; g < G.n; g++) {
        let m = 0;
        hs.forEach((h) => { m |= 1 << (side === "left" ? G.t[g][h] : G.t[h][g]); });
        if (!seen.has(m)) { seen.add(m); list.push([g, m]); }
      }
      return list;
    };
    const left = cosetsOf("left"), right = cosetsOf("right");
    const colourOf = new Map(left.map(([, m], i) => [m, hue(i, left.length)]));
    const show = (list, side) => {
      const row = el("div", { class: "chips" });
      list.forEach(([g, m]) => row.append(chip(`${side === "left" ? G.labels[g] + "H" : "H" + G.labels[g]} = {${bits(m).map((i) => G.labels[i]).join(", ")}}`, colourOf.get(m) || "var(--bad-soft)")));
      return row;
    };
    out.append(el("h3", {}, `Left cosets gH: ${left.length} of them (index [G : H] = ${G.n} ÷ ${k} = ${G.n / k})`), show(left, "left"),
      el("h3", {}, "Right cosets Hg"), show(right, "right"),
      el("p", { class: "small" }, normal
        ? "Every right coset matches a left coset (same colour), so H is normal."
        : "Red right cosets match no left coset: left and right slicings differ, so H is not normal, and there is no quotient group."));
    if (!normal) return;
    const reps = left.map(([g]) => g), masks = left.map(([, m]) => m);
    const labels = reps.map((g, i) => (masks[i] === H ? "H" : `${G.labels[g]}H`));
    const qt = reps.map((a) => reps.map((b) => masks.findIndex((m) => (m >> G.t[a][b]) & 1)));
    const Q = groupFromTable("G/H", labels, qt);
    out.append(el("h3", {}, `Quotient group G/H: ${labels.length} elements, ${describe(Q)}`),
      cayleyTable(labels, qt.map((r) => r.map((j) => labels[j])), { cellClass: () => "" }));
    out.lastChild.querySelectorAll("td").forEach((td) => { const i = labels.indexOf(td.textContent); td.style.background = hue(i, labels.length); td.style.color = "#111"; });
  };
  sel.addEventListener("change", () => { selected = null; render(); });
  render();
}

/* ---------------- widget: conjugacy classes and class equation ---------------- */
function initClasses(box) {
  const sel = groupSelect(box.dataset.group || "D4", ["Z6", "V4", "S3", "D4", "Q8", "A4", "S4"]);
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Conjugacy classes and the class equation"),
    el("p", {}, "G acts on itself by conjugation: g sends x to g·x·g⁻¹. The orbits are called conjugacy classes. Elements in one class 'look the same' from inside the group."),
    el("div", { class: "controls" }, sel), out);
  const render = () => {
    const G = getGroup(sel.value);
    const seen = new Set(), classes = [];
    for (let x = 0; x < G.n; x++) {
      if (seen.has(x)) continue;
      const cl = new Set();
      for (let g = 0; g < G.n; g++) cl.add(G.t[G.t[g][x]][G.inv[g]]);
      cl.forEach((c) => seen.add(c));
      classes.push([...cl]);
    }
    const central = classes.filter((c) => c.length === 1);
    const big = classes.filter((c) => c.length > 1);
    const chipsRow = el("div", { class: "chips" });
    classes.forEach((c, i) => chipsRow.append(chip(`{${c.map((j) => G.labels[j]).join(", ")}}`, hue(i, classes.length))));
    out.innerHTML = "";
    out.append(chipsRow,
      el("p", { html: `<strong>${classes.length}</strong> classes. Center Z(G) = the size-1 classes = {${central.map((c) => G.labels[c[0]]).join(", ")}}.` }),
      el("div", { class: "verdict" }, `Class equation: ${G.n} = ${central.length}${big.length ? " + " + big.map((c) => c.length).join(" + ") : ""}`),
      el("p", { class: "small" }, "Every class size divides |G| (it is the index of a centralizer). For a p-group this forces the center to be nontrivial."));
  };
  sel.addEventListener("change", render);
  render();
}

/* ---------------- widget: abelian groups of order n ---------------- */
function factorize(n) { const f = []; for (let p = 2; p * p <= n; p++) { let k = 0; while (n % p === 0) { n /= p; k++; } if (k) f.push([p, k]); } if (n > 1) f.push([n, 1]); return f; }
function partitions(k, max = k) { if (k === 0) return [[]]; const out = []; for (let i = Math.min(k, max); i >= 1; i--) partitions(k - i, i).forEach((p) => out.push([i, ...p])); return out; }
function initAbelian(box) {
  const nIn = el("input", { type: "number", min: "2", max: "100000", value: "72", style: "width:6rem" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Every abelian group of order n"),
    el("p", {}, "The fundamental theorem: a finite abelian group is a product of cyclic groups, in exactly one way of each listed form. Enter n to list them all."),
    el("div", { class: "controls" }, el("label", {}, "n = ", nIn), ...[8, 12, 16, 36, 72, 360].map((v) => el("button", { onclick: () => { nIn.value = v; render(); } }, String(v)))), out);
  function render() {
    const n = Math.max(2, Math.min(100000, parseInt(nIn.value, 10) || 72));
    const f = factorize(n);
    let combos = [[]];
    f.forEach(([p, k]) => { combos = combos.flatMap((c) => partitions(k).map((part) => [...c, [p, part]])); });
    const t = el("table");
    t.append(el("tr", {}, el("th", {}, "#"), el("th", {}, "Elementary divisors (prime powers)"), el("th", {}, "Invariant factors (each divides the next)")));
    combos.forEach((c, i) => {
      const ed = c.flatMap(([p, part]) => part.map((a) => `Z${p ** a}`)).join(" × ");
      const len = Math.max(...c.map(([, part]) => part.length));
      const inv = [];
      for (let j = 0; j < len; j++) inv.push(c.reduce((acc, [p, part]) => acc * (part[j] ? p ** part[j] : 1), 1));
      t.append(el("tr", {}, el("td", {}, String(i + 1)), el("td", { class: "mono" }, ed), el("td", { class: "mono" }, inv.reverse().map((d) => `Z${d}`).join(" × "))));
    });
    out.innerHTML = "";
    out.append(el("p", { html: `${n} = ${f.map(([p, k]) => (k > 1 ? `${p}<sup>${k}</sup>` : p)).join(" · ")}. Number of abelian groups of this order, up to isomorphism: <strong>${combos.length}</strong> (the product of the partition counts of the exponents).` }), t);
  }
  nIn.addEventListener("input", render);
  render();
}

/* ---------------- widget: Chinese remainder theorem ---------------- */
function initCRT(box) {
  const mIn = el("input", { type: "number", min: "2", max: "12", value: "3", style: "width:4rem" });
  const nIn = el("input", { type: "number", min: "2", max: "12", value: "4", style: "width:4rem" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Chinese remainder theorem"),
    el("p", {}, "Place each number x from 0 to mn−1 in the cell (x mod m, x mod n). When gcd(m, n) = 1, every cell gets exactly one number: knowing the two remainders tells you x. That is the isomorphism Z_mn ≅ Z_m × Z_n."),
    el("div", { class: "controls" }, el("label", {}, "m = ", mIn), el("label", {}, "n = ", nIn),
      el("button", { onclick: () => { mIn.value = 3; nIn.value = 4; render(); } }, "3, 4"),
      el("button", { onclick: () => { mIn.value = 4; nIn.value = 6; render(); } }, "4, 6"),
      el("button", { onclick: () => { mIn.value = 5; nIn.value = 7; render(); } }, "5, 7")), out);
  function render() {
    const m = Math.max(2, Math.min(12, +mIn.value || 3)), n = Math.max(2, Math.min(12, +nIn.value || 4));
    const cells = [...Array(m)].map(() => [...Array(n)].map(() => []));
    for (let x = 0; x < m * n; x++) cells[x % m][x % n].push(x);
    const t = el("table", { class: "cayley" });
    const head = el("tr", {}, el("th", {}, "mod m ╲ mod n"));
    for (let j = 0; j < n; j++) head.append(el("th", {}, String(j)));
    t.append(head);
    for (let i = 0; i < m; i++) {
      const r = el("tr", {}, el("th", {}, String(i)));
      for (let j = 0; j < n; j++) r.append(el("td", { class: cells[i][j].length === 1 ? "goodcell" : cells[i][j].length ? "badcell" : "zero" }, cells[i][j].join(",") || "·"));
      t.append(r);
    }
    const g = gcd(m, n);
    out.innerHTML = "";
    out.append(t, el("div", { class: "verdict" }, g === 1
      ? `gcd(${m}, ${n}) = 1: one number per cell. Z${m * n} ≅ Z${m} × Z${n}.`
      : `gcd(${m}, ${n}) = ${g}: some cells hold ${g} numbers and others are empty. Z${m * n} is not Z${m} × Z${n} (the product has no element of order ${m * n}).`));
  }
  mIn.addEventListener("input", render); nIn.addEventListener("input", render);
  render();
}

/* ---------------- widget: extended Euclidean algorithm ---------------- */
function initEuclid(box) {
  const aIn = el("input", { type: "number", value: "240", style: "width:6rem" });
  const bIn = el("input", { type: "number", value: "46", style: "width:6rem" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "The Euclidean algorithm, with Bézout coefficients"),
    el("p", {}, "Divide, keep the remainder, repeat. The last nonzero remainder is gcd(a, b). Tracking two extra columns writes the gcd as s·a + t·b, which is how inverses mod n are computed in practice (and in RSA)."),
    el("div", { class: "controls" }, el("label", {}, "a = ", aIn), el("label", {}, "b = ", bIn)), out);
  function render() {
    let a = Math.abs(parseInt(aIn.value, 10) || 0), b = Math.abs(parseInt(bIn.value, 10) || 0);
    const rows = [[a, 1, 0, ""], [b, 0, 1, ""]];
    while (rows[rows.length - 1][0] !== 0 && rows.length < 60) {
      const [r0, s0, t0] = rows[rows.length - 2], [r1, s1, t1] = rows[rows.length - 1];
      const q = Math.floor(r0 / r1);
      rows.push([r0 - q * r1, s0 - q * s1, t0 - q * t1, q]);
    }
    const t = el("table");
    t.append(el("tr", {}, el("th", {}, "step"), el("th", {}, "quotient q"), el("th", {}, "remainder r"), el("th", {}, "s"), el("th", {}, "t"), el("th", {}, "check: s·a + t·b")));
    rows.forEach(([r, s, tt, q], i) => t.append(el("tr", {}, el("td", {}, String(i)), el("td", {}, String(q)), el("td", { class: "mono" }, String(r)), el("td", { class: "mono" }, String(s)), el("td", { class: "mono" }, String(tt)), el("td", { class: "mono" }, `${s}·${a} + ${tt}·${b} = ${s * a + tt * b}`))));
    const last = rows[rows.length - 2];
    out.innerHTML = "";
    out.append(t, el("div", { class: "verdict" }, `gcd(${a}, ${b}) = ${last[0]} = (${last[1]})·${a} + (${last[2]})·${b}` +
      (last[0] === 1 ? `. So ${b} has an inverse mod ${a}: it is ${((last[2] % a) + a) % a}.` : "")));
  }
  aIn.addEventListener("input", render); bIn.addEventListener("input", render);
  render();
}

/* ---------------- widget: finite fields GF(2^k) ---------------- */
const SUP = { 0: "⁰", 1: "¹", 2: "²", 3: "³", 4: "⁴", 5: "⁵", 6: "⁶", 7: "⁷", 8: "⁸", 9: "⁹" };
function polyLabel(v) {
  if (v === 0) return "0";
  const terms = [];
  for (let i = 5; i >= 0; i--) if ((v >> i) & 1) terms.push(i === 0 ? "1" : i === 1 ? "x" : "x" + SUP[i]);
  return terms.join("+");
}
const GF_PRESETS = { 4: [2, 0b111], 8: [3, 0b1011], 16: [4, 0b10011] };
function gfMul(a, b, k, poly) {
  let r = 0;
  while (b) { if (b & 1) r ^= a; b >>= 1; a <<= 1; if (a & (1 << k)) a ^= poly; }
  return r;
}
function initGF(box) {
  const sel = el("select", {}, el("option", { value: "4" }, "GF(4), modulus x²+x+1"), el("option", { value: "8" }, "GF(8), modulus x³+x+1"), el("option", { value: "16" }, "GF(16), modulus x⁴+x+1"));
  sel.value = box.dataset.q || "8";
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Building a finite field by hand"),
    el("p", {}, "Elements are polynomials with coefficients 0 or 1, of degree less than k. Add by adding coefficients mod 2 (that is XOR). Multiply as polynomials, then take the remainder after dividing by an irreducible polynomial of degree k. The result is a field with 2ᵏ elements."),
    el("div", { class: "controls" }, sel), out);
  function render() {
    const q = +sel.value, [k, poly] = GF_PRESETS[q];
    const els = [...Array(q).keys()];
    const lab = (v) => (q === 16 ? v.toString(2).padStart(4, "0") : polyLabel(v));
    const mt = els.map((a) => els.map((b) => lab(gfMul(a, b, k, poly))));
    const pw = [];
    let x = 1;
    for (let i = 0; i < q - 1; i++) { pw.push([i, x]); x = gfMul(x, 2, k, poly); }
    out.innerHTML = "";
    const powers = el("div", { class: "chips" });
    pw.forEach(([i, v]) => powers.append(chip(`x${i < 10 ? SUP[i] : "^" + i} = ${polyLabel(v)}`, hue(i, q - 1))));
    out.append(el("h3", {}, "Powers of x"), powers,
      el("p", { class: "small" }, `x reaches all ${q - 1} nonzero elements before returning to 1. The nonzero elements of every finite field form a cyclic group under ×, so multiplication can be done by adding exponents mod ${q - 1} (log tables). AES uses exactly this with GF(256).`),
      el("h3", {}, "Multiplication table" + (q === 16 ? " (elements as 4-bit coefficient strings, x³x²x¹x⁰)" : "")),
      el("div", { style: "overflow-x:auto" }, cayleyTable(els.map(lab), mt, { corner: "×", cellClass: (a, b, v) => (v === (q === 16 ? "0001" : "1") ? "goodcell" : v.replace(/0/g, "") === "" ? "zero" : "") })),
      el("p", { class: "small" }, "Green cells are products equal to 1: every nonzero row has exactly one, so every nonzero element has an inverse. Compare with Z mod 12 in Part II, where many rows have none."));
  }
  sel.addEventListener("change", render);
  render();
}

/* ---------------- widget: Sylow counting ---------------- */
function initSylow(box) {
  const nIn = el("input", { type: "number", min: "2", max: "100000", value: "15", style: "width:6rem" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Sylow counting"),
    el("p", {}, "For each prime p dividing |G| = pᵃ·m (p not dividing m), the number n_p of Sylow p-subgroups must divide m and leave remainder 1 when divided by p. If the only option is n_p = 1, that subgroup is normal, so no group of this order is simple."),
    el("div", { class: "controls" }, el("label", {}, "|G| = ", nIn), ...[15, 12, 30, 56, 60, 72, 105].map((v) => el("button", { onclick: () => { nIn.value = v; render(); } }, String(v)))), out);
  function render() {
    const n = Math.max(2, Math.min(100000, parseInt(nIn.value, 10) || 15));
    const t = el("table");
    t.append(el("tr", {}, el("th", {}, "p"), el("th", {}, "Sylow subgroup order pᵃ"), el("th", {}, "m"), el("th", {}, "allowed n_p"), el("th", {}, "")));
    let forcedNormal = [];
    factorize(n).forEach(([p, a]) => {
      const pa = p ** a, m = n / pa;
      const opts = [...Array(m).keys()].map((d) => d + 1).filter((d) => m % d === 0 && d % p === 1 % p);
      if (opts.length === 1) forcedNormal.push(p);
      t.append(el("tr", {}, el("td", {}, String(p)), el("td", {}, String(pa)), el("td", {}, String(m)), el("td", { class: "mono" }, opts.join(", ")),
        el("td", { class: opts.length === 1 ? "yes" : "" }, opts.length === 1 ? "forced: normal" : "")));
    });
    out.innerHTML = "";
    out.append(t, el("div", { class: "verdict" }, forcedNormal.length
      ? `Every group of order ${n} has a normal Sylow ${forcedNormal.join("- and ")}-subgroup, so none is simple${factorize(n).length > 1 || factorize(n)[0][1] > 1 ? "" : " (it is cyclic of prime order)"}.`
      : `Counting alone does not rule out a simple group of order ${n}. ${n === 60 ? "Indeed A5 is simple, with n₂ = 5, n₃ = 10, n₅ = 6." : "Further arguments (counting elements, actions on Sylow subgroups) are needed."}`));
  }
  nIn.addEventListener("input", render);
  render();
}

/* ---------------- widget: Smith normal form (structure of a finitely presented abelian group) ---------------- */
function smithDiagonal(A) {
  A = A.map((r) => r.slice());
  const m = A.length, n = A[0].length, diag = [];
  const swapRows = (i, j) => { [A[i], A[j]] = [A[j], A[i]]; };
  const swapCols = (i, j) => A.forEach((r) => { [r[i], r[j]] = [r[j], r[i]]; });
  for (let t = 0; t < Math.min(m, n); t++) {
    for (let guard = 0; guard < 500; guard++) {
      let best = null;
      for (let i = t; i < m; i++) for (let j = t; j < n; j++) if (A[i][j] !== 0 && (!best || Math.abs(A[i][j]) < Math.abs(A[best[0]][best[1]]))) best = [i, j];
      if (!best) return diag;
      swapRows(t, best[0]); swapCols(t, best[1]);
      const p = A[t][t];
      let clean = true;
      for (let i = t + 1; i < m; i++) { const q = Math.floor(A[i][t] / p); for (let j = t; j < n; j++) A[i][j] -= q * A[t][j]; if (A[i][t]) clean = false; }
      for (let j = t + 1; j < n; j++) { const q = Math.floor(A[t][j] / p); for (let i = t; i < m; i++) A[i][j] -= q * A[i][t]; if (A[t][j]) clean = false; }
      if (!clean) continue;
      let bad = null;
      for (let i = t + 1; i < m && !bad; i++) for (let j = t + 1; j < n; j++) if (A[i][j] % p !== 0) { bad = i; break; }
      if (bad !== null) { for (let j = t; j < n; j++) A[t][j] += A[bad][j]; continue; }
      diag.push(Math.abs(p));
      break;
    }
  }
  return diag;
}
function initSNF(box) {
  const ta = el("textarea", { rows: "4", style: "width:16rem;font-family:var(--mono);font-size:0.85rem" });
  ta.value = box.dataset.matrix || "2 4 4\n-6 6 12\n10 -4 -16";
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Smith normal form: what group do these relations define?"),
    el("p", {}, "Take generators x₁ … xₙ of a free abelian group Zⁿ. Each row is a relation, e.g. \"2 4 4\" means 2x₁ + 4x₂ + 4x₃ = 0. Integer row and column operations reduce the matrix to a diagonal d₁ | d₂ | …, and the group is Z/d₁ × Z/d₂ × … × Z^(free part). This is the structure theorem for modules over a PID, run on Z."),
    el("div", { class: "controls" }, ta,
      el("div", {},
        el("button", { onclick: () => { ta.value = "2 4 4\n-6 6 12\n10 -4 -16"; render(); } }, "Example A"), " ",
        el("button", { onclick: () => { ta.value = "2 0\n0 3"; render(); } }, "Z2×Z3"), " ",
        el("button", { onclick: () => { ta.value = "4 6"; render(); } }, "one relation, two generators"))), out);
  function render() {
    const rows = ta.value.trim().split("\n").map((r) => r.trim().split(/[\s,]+/).map((x) => parseInt(x, 10)));
    out.innerHTML = "";
    if (!rows.length || rows.some((r) => r.length !== rows[0].length || r.some(isNaN))) { out.append(el("p", { class: "no" }, "Enter a rectangular matrix of integers, one row per line.")); return; }
    const n = rows[0].length, d = smithDiagonal(rows);
    const torsion = d.filter((x) => x > 1), free = n - d.length;
    const parts = [...torsion.map((x) => `Z${x}`), ...(free ? [free === 1 ? "Z" : `Z^${free}`] : [])];
    out.append(el("p", { html: `Diagonal entries: <strong>${d.join(", ") || "none"}</strong> (each divides the next). Rank of the relations: ${d.length}; generators: ${n}.` }),
      el("div", { class: "verdict" }, `Z^${n} / (relations) ≅ ${parts.join(" × ") || "the trivial group"}`));
  }
  ta.addEventListener("input", render);
  render();
}

/* ---------------- widget: Galois correspondence diagrams ---------------- */
const GALOIS = {
  biquad: {
    title: "ℚ(√2, √3) over ℚ: Galois group Z2 × Z2",
    w: 280, h: 200,
    nodes: [
      ["top", 140, 25, "{1}", "ℚ(√2, √3)"],
      ["a", 50, 100, "⟨σ⟩", "ℚ(√3)"],
      ["b", 140, 100, "⟨τ⟩", "ℚ(√2)"],
      ["c", 230, 100, "⟨στ⟩", "ℚ(√6)"],
      ["bot", 140, 175, "G", "ℚ"],
    ],
    edges: [["top", "a"], ["top", "b"], ["top", "c"], ["a", "bot"], ["b", "bot"], ["c", "bot"]],
    note: "σ flips the sign of √2 and fixes √3; τ flips √3 and fixes √2. Each subgroup matches the set of numbers it leaves unchanged. All subgroups are normal (the group is abelian), so every intermediate field is Galois over ℚ.",
  },
  cubic: {
    title: "Splitting field of x³ − 2 over ℚ: Galois group S3",
    w: 380, h: 210,
    nodes: [
      ["top", 170, 22, "{1}", "ℚ(∛2, ω)"],
      ["t1", 50, 95, "⟨τ⟩", "ℚ(∛2)"],
      ["t2", 140, 95, "⟨τσ⟩", "ℚ(ω∛2)"],
      ["t3", 230, 95, "⟨τσ²⟩", "ℚ(ω²∛2)"],
      ["s", 320, 135, "⟨σ⟩", "ℚ(ω)"],
      ["bot", 170, 188, "S3", "ℚ"],
    ],
    edges: [["top", "t1"], ["top", "t2"], ["top", "t3"], ["top", "s"], ["t1", "bot"], ["t2", "bot"], ["t3", "bot"], ["s", "bot"]],
    note: "σ sends ∛2 to ω∛2 and fixes ω (order 3); τ is complex conjugation (order 2); products are composed right to left, as in D&F. The three order-2 subgroups are not normal, and their fields (degree 3) are not Galois over ℚ: each contains one real or complex cube root of 2 but not the other two. ⟨σ⟩ is normal, and ℚ(ω) is Galois over ℚ.",
  },
};
function initGalois(box) {
  const P = GALOIS[box.dataset.preset || "biquad"];
  const ns = "http://www.w3.org/2000/svg";
  const draw = (labelIdx, heading) => {
    const svg = document.createElementNS(ns, "svg");
    svg.setAttribute("viewBox", `0 0 ${P.w} ${P.h}`);
    svg.setAttribute("width", P.w);
    const pos = Object.fromEntries(P.nodes.map((n) => [n[0], n]));
    P.edges.forEach(([a, b]) => {
      const ln = document.createElementNS(ns, "line");
      Object.entries({ x1: pos[a][1], y1: pos[a][2], x2: pos[b][1], y2: pos[b][2], stroke: "var(--rule)", "stroke-width": 1.5 }).forEach(([k, v]) => ln.setAttribute(k, v));
      svg.append(ln);
    });
    P.nodes.forEach((n) => {
      const g = document.createElementNS(ns, "g");
      g.dataset.id = n[0];
      const label = n[labelIdx];
      const w = Math.max(40, label.length * 7.5 + 14);
      const rect = document.createElementNS(ns, "rect");
      Object.entries({ x: n[1] - w / 2, y: n[2] - 13, width: w, height: 26, rx: 6, fill: "var(--panel)", stroke: "var(--accent)", "stroke-width": 1.5 }).forEach(([k, v]) => rect.setAttribute(k, v));
      const t = document.createElementNS(ns, "text");
      Object.entries({ x: n[1], y: n[2] + 4, "text-anchor": "middle", "font-size": 12, fill: "var(--fg)" }).forEach(([k, v]) => t.setAttribute(k, v));
      t.textContent = label;
      g.append(rect, t);
      g.style.cursor = "pointer";
      svg.append(g);
    });
    return el("div", {}, el("div", { class: "small", style: "text-align:center;font-weight:600" }, heading), svg);
  };
  const left = draw(3, "Subgroups of the Galois group"), right = draw(4, "Intermediate fields");
  const highlight = (id) => [left, right].forEach((side) => side.querySelectorAll("g").forEach((g) => {
    g.querySelector("rect").setAttribute("fill", g.dataset.id === id ? "var(--accent-soft)" : "var(--panel)");
  }));
  [left, right].forEach((side) => side.querySelectorAll("g").forEach((g) => {
    g.addEventListener("mouseenter", () => highlight(g.dataset.id));
    g.addEventListener("click", () => highlight(g.dataset.id));
  }));
  box.append(el("div", { class: "wtitle" }, P.title),
    el("p", {}, "Hover or tap a box to see its partner. The subgroup diagram is the field diagram upside down: big subgroups fix small fields."),
    el("div", { class: "flex2", style: "justify-content:center" }, left, right),
    el("p", { class: "small" }, P.note));
}

window.EXTRA_WIDGETS = { galois: initGalois, cayley: initCayley, subgroups: initSubgroups, classes: initClasses, abelian: initAbelian, crt: initCRT, euclid: initEuclid, gf: initGF, sylow: initSylow, snf: initSNF };
