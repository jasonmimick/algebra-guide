// Shared navigation and interactive widgets. No dependencies.
// Each widget initialises only if its container element is on the page.

// [href, label, Dummit & Foote reference]
const PARTS = [
  ["Start here", [
    ["index.html", "Overview", ""],
    ["00-monoid-vs-group.html", "Monoid vs group", "ch. 0–1"],
    ["01-the-ladder.html", "The one-operation ladder", ""],
  ]],
  ["Part I · Groups", [
    ["10-groups.html", "Groups and examples", "ch. 1"],
    ["11-subgroups.html", "Subgroups and generators", "ch. 2"],
    ["12-quotients.html", "Cosets, quotients, isomorphisms", "ch. 3"],
    ["13-actions.html", "Group actions and Sylow", "ch. 4"],
    ["14-products.html", "Products and classification", "ch. 5–6"],
  ]],
  ["Part II · Rings", [
    ["20-rings.html", "Rings, ideals, quotients", "ch. 7"],
    ["21-domains.html", "Euclidean, PID, UFD, polynomials", "ch. 8–9"],
  ]],
  ["Part III · Linear algebra", [
    ["30-modules.html", "Modules and vector spaces", "ch. 10–12"],
  ]],
  ["Part IV · Fields", [
    ["40-fields.html", "Field extensions, finite fields", "ch. 13"],
    ["41-galois.html", "Galois theory", "ch. 14"],
  ]],
  ["Further", [
    ["50-beyond.html", "Commutative algebra to representations", "ch. 15–19"],
    ["60-categories.html", "Categories and functors", "App. II"],
  ]],
  ["Use it", [
    ["70-applications.html", "Applications in software", ""],
    ["80-reading.html", "Reading list and glossary", ""],
  ]],
  ["The end", [
    ["90-two-sentences.html", "Everything in two sentences", ""],
  ]],
];
const CHAPTERS = PARTS.flatMap(([, items]) => items);

function el(tag, attrs = {}, ...kids) {
  const n = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === "class") n.className = v;
    else if (k === "html") n.innerHTML = v;
    else if (k.startsWith("on")) n.addEventListener(k.slice(2), v);
    else n.setAttribute(k, v);
  }
  for (const k of kids) n.append(k);
  return n;
}
const gcd = (a, b) => (b === 0 ? a : gcd(b, a % b));
const mod = (a, n) => ((a % n) + n) % n;

/* ---------------- navigation ---------------- */
function buildNav() {
  const here = location.pathname.split("/").pop() || "index.html";
  const main = document.querySelector("main");
  const aside = el("nav", { class: "sidebar" },
    el("a", { class: "brand", href: "index.html" }, "Abstract Algebra"),
    el("a", { class: "item", href: "../index.html", style: "margin-top:0.4rem" }, el("span", {}, "← all editions")));
  PARTS.forEach(([title, items]) => {
    aside.append(el("div", { class: "part" }, title));
    items.forEach(([href, label, df]) => {
      const a = el("a", { class: "item" + (href === here ? " current" : ""), href }, el("span", {}, label), el("span", { class: "df" }, df));
      aside.append(a);
    });
  });
  if (main) {
    const layout = el("div", { class: "layout" });
    main.parentNode.insertBefore(layout, main);
    layout.append(aside, main);
  }

  const idx = CHAPTERS.findIndex(([h]) => h === here);
  if (idx >= 0 && main) {
    const pager = el("div", { class: "pager" });
    pager.append(idx > 0 ? el("a", { href: CHAPTERS[idx - 1][0] }, "← " + CHAPTERS[idx - 1][1]) : el("span"));
    pager.append(idx < CHAPTERS.length - 1 ? el("a", { href: CHAPTERS[idx + 1][0] }, CHAPTERS[idx + 1][1] + " →") : el("span"));
    main.append(pager);
  }
}

/* ---------------- the symmetries of a square (D4) ---------------- */
// Matrices act on screen coordinates (y points down), so r90 is clockwise on screen.
const D4 = {
  e:    { m: [1, 0, 0, 1],   name: "do nothing" },
  r90:  { m: [0, -1, 1, 0],  name: "rotate 90° clockwise" },
  r180: { m: [-1, 0, 0, -1], name: "rotate 180°" },
  r270: { m: [0, 1, -1, 0],  name: "rotate 270° clockwise" },
  h:    { m: [-1, 0, 0, 1],  name: "mirror left↔right" },
  v:    { m: [1, 0, 0, -1],  name: "mirror top↔bottom" },
  d:    { m: [0, 1, 1, 0],   name: "mirror across the ↘ diagonal" },
  a:    { m: [0, -1, -1, 0], name: "mirror across the ↗ diagonal" },
};
// m = [m00, m01, m10, m11]; (p*q) means "apply q first, then p".
const matMul = (p, q) => [
  p[0] * q[0] + p[1] * q[2], p[0] * q[1] + p[1] * q[3],
  p[2] * q[0] + p[3] * q[2], p[2] * q[1] + p[3] * q[3],
];
const d4Name = (m) => Object.keys(D4).find((k) => D4[k].m.join() === m.join());
const d4Then = (x, y) => d4Name(matMul(D4[y].m, D4[x].m)); // "x then y"
const cssMatrix = (m) => `matrix(${m[0]}, ${m[2]}, ${m[1]}, ${m[3]}, 0, 0)`;

/* ---------------- permutations of 3 things (S3) ---------------- */
const S3 = { e: [0, 1, 2], "(12)": [1, 0, 2], "(13)": [2, 1, 0], "(23)": [0, 2, 1], "(123)": [1, 2, 0], "(132)": [2, 0, 1] };
const s3Then = (x, y) => {
  const p = S3[x], q = S3[y];
  const r = [0, 1, 2].map((i) => q[p[i]]);
  return Object.keys(S3).find((k) => S3[k].join() === r.join());
};

/* ---------------- structure library for the tester ---------------- */
const RPS_BEATS = { R: "S", P: "R", S: "P" };
const STRUCTURES = {
  sub: {
    label: "Subtraction on {0, 1, 2, 3}",
    els: () => [0, 1, 2, 3], op: (a, b) => a - b,
    note: "0 − 1 = −1, and −1 is not in the set. Fails the very first rule.",
  },
  rps: {
    label: "Rock-paper-scissors: \"winner of\"",
    els: () => ["R", "P", "S"], op: (a, b) => (a === b ? a : RPS_BEATS[a] === b ? a : b),
    note: "Closed, but (R vs P) vs S = S while R vs (P vs S) = R. Grouping changes the answer.",
  },
  lww: {
    label: "\"Keep the later one\" (last write wins) on {x, y, z}",
    els: () => ["x", "y", "z"], op: (a, b) => b,
    note: "Combining two updates keeps the second. Associative, but no element works as 'do nothing' from both sides.",
  },
  max: {
    label: "max on {0, 1, 2, 3}",
    els: () => [0, 1, 2, 3], op: (a, b) => Math.max(a, b),
    note: "0 is the identity. Nothing can be undone: once max(1, 3) = 3, the 1 is gone.",
  },
  or: {
    label: "OR on {0, 1}",
    els: () => [0, 1], op: (a, b) => a | b,
    note: "Like max: order-free, duplicates harmless, nothing undoable.",
  },
  xor: {
    label: "XOR on {0, 1}",
    els: () => [0, 1], op: (a, b) => a ^ b,
    note: "Every element is its own inverse. This is why XOR is used to undo itself in encryption and RAID parity.",
  },
  zadd: {
    label: "Addition mod n (clock arithmetic)", usesN: true,
    els: (n) => [...Array(n).keys()], op: (a, b, n) => (a + b) % n,
    note: "Inverse of a is n − a. Order doesn't matter.",
  },
  zmul: {
    label: "Multiplication mod n, on {0 … n−1}", usesN: true,
    els: (n) => [...Array(n).keys()], op: (a, b, n) => (a * b) % n,
    note: "0 can never be undone, so this is never a group.",
  },
  zmulnz: {
    label: "Multiplication mod n, on {1 … n−1} (zero removed)", usesN: true,
    els: (n) => [...Array(n).keys()].slice(1), op: (a, b, n) => (a * b) % n,
    note: "Try n = 7, then n = 6. For a prime n this is a group; otherwise two nonzero numbers multiply to 0 and closure fails.",
  },
  d4: {
    label: "Symmetries of a square (D4), \"row then column\"",
    els: () => Object.keys(D4), op: d4Then,
    note: "8 elements. Everything can be undone, but rotate-then-mirror ≠ mirror-then-rotate.",
  },
  s3: {
    label: "Shuffles of 3 items (S3), \"row then column\"",
    els: () => Object.keys(S3), op: s3Then,
    note: "The smallest group where order matters. (12) swaps items 1 and 2; (123) cycles them.",
  },
};

function analyze(els, op) {
  const key = (x) => String(x);
  const inSet = new Set(els.map(key));
  const table = els.map((a) => els.map((b) => op(a, b)));
  const r = { table };
  // closure
  for (let i = 0; i < els.length; i++)
    for (let j = 0; j < els.length; j++)
      if (!inSet.has(key(table[i][j]))) {
        r.closed = false;
        r.closeWhy = `${els[i]} · ${els[j]} = ${table[i][j]}, which is not in the set.`;
        return r;
      }
  r.closed = true;
  const idx = new Map(els.map((x, i) => [key(x), i]));
  const T = (a, b) => table[idx.get(key(a))][idx.get(key(b))];
  // associativity
  r.assoc = true;
  outer: for (const a of els) for (const b of els) for (const c of els) {
    const left = T(T(a, b), c), right = T(a, T(b, c));
    if (key(left) !== key(right)) {
      r.assoc = false;
      r.assocWhy = `(${a}·${b})·${c} = ${left}, but ${a}·(${b}·${c}) = ${right}.`;
      break outer;
    }
  }
  // identity
  r.identity = els.find((e) => els.every((x) => key(T(e, x)) === key(x) && key(T(x, e)) === key(x)));
  r.hasIdentity = r.identity !== undefined;
  if (!r.hasIdentity) r.idWhy = "No element leaves every other element unchanged from both sides.";
  // inverses
  if (r.hasIdentity) {
    const e = key(r.identity);
    r.noInverse = els.filter((a) => !els.some((b) => key(T(a, b)) === e && key(T(b, a)) === e));
    r.inverses = r.noInverse.length === 0;
    if (!r.inverses) r.invWhy = `No undo for: ${r.noInverse.join(", ")}.`;
  } else {
    r.inverses = false;
    r.invWhy = "Needs an identity first.";
  }
  // commutativity
  r.comm = true;
  outer2: for (const a of els) for (const b of els)
    if (key(T(a, b)) !== key(T(b, a))) {
      r.comm = false;
      r.commWhy = `${a}·${b} = ${T(a, b)}, but ${b}·${a} = ${T(b, a)}.`;
      break outer2;
    }
  // idempotence
  const notIdem = els.find((a) => key(T(a, a)) !== key(a));
  r.idem = notIdem === undefined;
  if (!r.idem) r.idemWhy = `${notIdem}·${notIdem} = ${T(notIdem, notIdem)}, not ${notIdem}.`;
  return r;
}

function cayleyTable(els, table, opts = {}) {
  const t = el("table", { class: "cayley" });
  const head = el("tr", {}, el("th", {}, opts.corner || "·"));
  els.forEach((b) => head.append(el("th", {}, String(b))));
  t.append(head);
  els.forEach((a, i) => {
    const row = el("tr", {}, el("th", {}, String(a)));
    els.forEach((b, j) => {
      const v = table[i][j];
      const td = el("td", {}, String(v));
      const cls = opts.cellClass && opts.cellClass(a, b, v);
      if (cls) td.className = cls;
      td.title = `${a} · ${b} = ${v}`;
      row.append(td);
    });
    t.append(row);
  });
  return t;
}

function initTester(box) {
  const pick = box.dataset.structures ? box.dataset.structures.split(",") : Object.keys(STRUCTURES);
  const sel = el("select");
  pick.forEach((k) => sel.append(el("option", { value: k }, STRUCTURES[k].label)));
  if (box.dataset.start) sel.value = box.dataset.start;
  const nIn = el("input", { type: "number", min: "2", max: "13", value: box.dataset.n || "6", style: "width:4.5rem" });
  const nLabel = el("label", {}, "n = ", nIn);
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, box.dataset.title || "Structure tester"),
    el("div", { class: "controls" }, sel, nLabel), out);

  function render() {
    const s = STRUCTURES[sel.value];
    const n = Math.max(2, Math.min(13, parseInt(nIn.value, 10) || 6));
    nLabel.style.display = s.usesN ? "" : "none";
    const els = s.els(n);
    const op = (a, b) => s.op(a, b, n);
    const r = analyze(els, op);
    out.innerHTML = "";
    out.append(el("p", { class: "why" }, s.note));

    const idKey = r.hasIdentity ? String(r.identity) : null;
    const inSet = new Set(els.map(String));
    out.append(cayleyTable(els, r.table, {
      cellClass: (a, b, v) => (!inSet.has(String(v)) ? "badcell" : idKey !== null && String(v) === idKey ? "goodcell" : ""),
    }));
    out.append(el("p", { class: "small" },
      r.closed ? (r.hasIdentity ? `Green cells are where a pair combines to the identity (${idKey}): each green cell is an undo.` : "") :
        "Red cells fall outside the set."));

    const mark = (ok) => el("span", { class: ok ? "yes" : "no" }, ok ? "✓ " : "✗ ");
    const props = el("ul", { class: "props" });
    const add = (ok, label, why) => props.append(el("li", {}, mark(ok), label, ok || !why ? "" : el("div", { class: "why" }, why)));
    add(r.closed, "Closed", r.closeWhy);
    if (r.closed) {
      add(r.assoc, "Associative", r.assocWhy);
      add(r.hasIdentity, r.hasIdentity ? `Identity (${r.identity})` : "Identity", r.idWhy);
      add(r.inverses, "Inverses", r.invWhy);
      add(r.comm, "Commutative", r.commWhy);
      add(r.idem, "Idempotent (a·a = a)", r.idemWhy);
    }
    out.append(props);

    const levels = ["Magma", "Semigroup", "Monoid", "Group", "Abelian group"];
    const passed = [r.closed, r.closed && r.assoc, r.closed && r.assoc && r.hasIdentity,
      r.closed && r.assoc && r.hasIdentity && r.inverses,
      r.closed && r.assoc && r.hasIdentity && r.inverses && r.comm];
    let top = -1;
    for (let i = 0; i < passed.length; i++) if (passed[i]) top = i; else break;
    const bar = el("div", { class: "ladder-bar" });
    levels.forEach((l, i) => bar.append(el("span", { class: i <= top ? "on" : "" }, l)));
    out.append(bar);
    let verdict = top < 0 ? "Not closed, so not even a magma." : `Highest level reached: ${levels[top]}.`;
    const extras = [];
    if (r.closed && r.assoc && r.comm && r.idem) extras.push("semilattice (order-free and duplicates are harmless)");
    else if (top === 2 && r.comm) extras.push("commutative monoid");
    if (extras.length) verdict += " Also a " + extras.join(", ") + ".";
    out.append(el("div", { class: "verdict" }, verdict));
  }
  sel.addEventListener("change", render);
  nIn.addEventListener("input", render);
  render();
}

/* ---------------- square widget ---------------- */
function makeSquare() {
  const sq = el("div", { class: "square" }, "F");
  sq.append(el("span", { class: "corner" }, "●"));
  return sq;
}
function initSquare(box) {
  let state = "e";
  const hist = [];
  const sq = makeSquare();
  const histEl = el("div", { class: "history" });
  const net = el("div");
  const render = () => {
    sq.style.transform = cssMatrix(D4[state].m);
    histEl.textContent = hist.length ? "Moves: " + hist.join(" then ") : "Moves: none yet";
    net.innerHTML = `Net effect is a single symmetry: <strong>${state}</strong> (${D4[state].name})`;
  };
  const doMove = (k) => { hist.push(k); state = d4Then(state, k); render(); };
  const undo = () => {
    const inv = Object.keys(D4).find((k) => d4Then(state, k) === "e");
    hist.push(inv + " (undo)");
    state = "e"; render();
  };
  box.append(
    el("div", { class: "wtitle" }, "Symmetries of a square"),
    el("p", {}, "Apply moves in any order. However many you do, the result is always one of only 8 symmetries (closure), and there is always one move that undoes it (inverse)."),
    el("div", { class: "controls" },
      el("button", { onclick: () => doMove("r90") }, "Rotate 90° ↻"),
      el("button", { onclick: () => doMove("h") }, "Mirror ↔"),
      el("button", { onclick: () => doMove("v") }, "Mirror ↕"),
      el("button", { onclick: undo, class: "primary" }, "Undo everything in one move"),
      el("button", { onclick: () => { hist.length = 0; state = "e"; render(); } }, "Reset")),
    el("div", { class: "square-stage" }, sq, el("div", {}, net, histEl)));
  render();

  // order matters comparison
  const a = makeSquare(), b = makeSquare();
  a.style.transform = cssMatrix(D4[d4Then("r90", "h")].m);
  b.style.transform = cssMatrix(D4[d4Then("h", "r90")].m);
  box.append(el("p", { style: "margin-top:1rem" }, "Order matters. Left: rotate 90° then mirror ↔. Right: mirror ↔ then rotate 90°. Same two moves, different results, so D4 is a group but not an abelian one."),
    el("div", { class: "square-stage" },
      el("div", {}, a, el("div", { class: "small" }, `r90 then h = ${d4Then("r90", "h")}`)),
      el("div", {}, b, el("div", { class: "small" }, `h then r90 = ${d4Then("h", "r90")}`))));
}

/* ---------------- prefix sums: group vs monoid ---------------- */
function initPrefix(box) {
  const data = [4, 1, 7, 3, 8, 2, 6, 5];
  const n = data.length;
  const pre = [0], pmax = [-Infinity];
  data.forEach((x, i) => { pre.push(pre[i] + x); pmax.push(Math.max(pmax[i], x)); });
  const from = el("input", { type: "range", min: "1", max: String(n), value: "3" });
  const to = el("input", { type: "range", min: "1", max: String(n), value: "6" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Why inverses matter: range queries"),
    el("p", {}, "We store one running total per position, then answer \"what is the sum (or max) of positions i to j?\" from the stored totals alone, without rescanning."),
    el("div", { class: "controls" }, el("label", {}, "from i ", from), el("label", {}, "to j ", to)), out);
  const render = () => {
    let i = +from.value, j = +to.value;
    if (i > j) [i, j] = [j, i];
    const t = el("table", { class: "cayley" });
    const r0 = el("tr", {}, el("th", {}, "position"));
    const r1 = el("tr", {}, el("th", {}, "value"));
    const r2 = el("tr", {}, el("th", {}, "running sum"));
    const r3 = el("tr", {}, el("th", {}, "running max"));
    for (let k = 1; k <= n; k++) {
      const inR = k >= i && k <= j;
      r0.append(el("th", {}, String(k)));
      r1.append(el("td", { class: inR ? "hl" : "" }, String(data[k - 1])));
      r2.append(el("td", { class: k === j || k === i - 1 ? "goodcell" : "" }, String(pre[k])));
      r3.append(el("td", { class: k === j || k === i - 1 ? "badcell" : "" }, String(pmax[k])));
    }
    t.append(r0, r1, r2, r3);
    const slice = data.slice(i - 1, j);
    const trueMax = Math.max(...slice);
    out.innerHTML = "";
    out.append(t,
      el("p", { html: `<span class="yes">Sum (a group, + has inverses):</span> sum(${i}…${j}) = running[${j}] − running[${i - 1}] = ${pre[j]} − ${pre[i - 1]} = <strong>${pre[j] - pre[i - 1]}</strong>. Correct, using subtraction, the inverse of +.` }),
      el("p", { html: `<span class="no">Max (a monoid, no inverses):</span> the true max of positions ${i}…${j} is <strong>${trueMax}</strong>. The stored values are running max[${j}] = ${pmax[j]} and running max[${i - 1}] = ${pmax[i - 1] === -Infinity ? "−∞" : pmax[i - 1]}. There is no \"un-max\" to remove positions 1…${i - 1} from the answer. ${pmax[j] === trueMax ? "Here it happens to match, but only by luck: move the sliders to see it fail." : "So the stored values cannot give the answer."}` }));
  };
  from.addEventListener("input", render);
  to.addEventListener("input", render);
  render();
}

/* ---------------- Z12 cyclic subgroups (generators) ---------------- */
const NOTES = ["C", "C♯", "D", "E♭", "E", "F", "F♯", "G", "A♭", "A", "B♭", "B"];
function clockSVG(size, highlight, path, labels = NOTES) {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", `0 0 ${size} ${size}`);
  svg.setAttribute("width", size); svg.setAttribute("height", size);
  const c = size / 2, R = size / 2 - 26;
  const pos = (i, r = R) => [c + r * Math.sin((i * Math.PI) / 6), c - r * Math.cos((i * Math.PI) / 6)];
  const circ = document.createElementNS(ns, "circle");
  Object.entries({ cx: c, cy: c, r: R, fill: "none", stroke: "var(--rule)", "stroke-width": 2 }).forEach(([k, v]) => circ.setAttribute(k, v));
  svg.append(circ);
  if (path && path.length > 1) {
    const pl = document.createElementNS(ns, "polygon");
    pl.setAttribute("points", path.map((i) => pos(i).join(",")).join(" "));
    Object.entries({ fill: "var(--accent-soft)", stroke: "var(--accent)", "stroke-width": 2, "stroke-linejoin": "round" }).forEach(([k, v]) => pl.setAttribute(k, v));
    svg.append(pl);
  }
  for (let i = 0; i < 12; i++) {
    const [x, y] = pos(i);
    const on = highlight.has(i);
    const dot = document.createElementNS(ns, "circle");
    Object.entries({ cx: x, cy: y, r: 15, fill: on ? "var(--accent)" : "var(--panel)", stroke: on ? "var(--accent)" : "var(--rule)", "stroke-width": 2 }).forEach(([k, v]) => dot.setAttribute(k, v));
    svg.append(dot);
    const t = document.createElementNS(ns, "text");
    Object.entries({ x, y: y + 4, "text-anchor": "middle", "font-size": 11, "font-weight": 600, fill: on ? "var(--bg)" : "var(--fg)" }).forEach(([k, v]) => t.setAttribute(k, v));
    t.textContent = labels[i];
    svg.append(t);
  }
  return svg;
}
function initGenerators(box) {
  const k = el("input", { type: "range", min: "1", max: "11", value: "7" });
  const kv = el("strong");
  const out = el("div", { class: "flex2" });
  box.append(el("div", { class: "wtitle" }, "Generators and subgroups in Z12"),
    el("p", {}, "Start at 0 and keep adding the same step k (mod 12). Which positions do you visit before returning to 0?"),
    el("div", { class: "controls" }, el("label", {}, "step k = ", k), kv), out);
  const render = () => {
    const step = +k.value;
    kv.textContent = "";
    const path = [];
    let x = 0;
    do { path.push(x); x = (x + step) % 12; } while (x !== 0);
    const labels = [...Array(12).keys()].map(String);
    out.innerHTML = "";
    out.append(clockSVG(240, new Set(path), path, labels),
      el("div", { style: "max-width:340px" },
        el("p", { html: `Visited: <strong>{${[...path].sort((a, b) => a - b).join(", ")}}</strong>` }),
        el("p", { html: `That is <strong>${path.length}</strong> of 12 positions. The count is always 12 ÷ gcd(k, 12) = 12 ÷ ${gcd(step, 12)}.` }),
        el("p", { html: path.length === 12
          ? `k = ${step} shares no factor with 12, so it <strong>generates</strong> the whole group. In music, k = 7 (a fifth) visits all 12 keys: the circle of fifths.`
          : `The visited positions form a <strong>subgroup</strong>: a smaller group inside Z12, closed under + and containing 0 and all inverses. Its size (${path.length}) divides 12, as Lagrange's theorem says it must.` })));
  };
  k.addEventListener("input", render);
  render();
}

/* ---------------- Z_n multiplication: when is it a field? ---------------- */
function initField(box) {
  const nIn = el("input", { type: "number", min: "2", max: "15", value: "12", style: "width:4.5rem" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Clock arithmetic: when is it a field?"),
    el("p", {}, "The multiplication table of the numbers 0 … n−1, mod n. Green: a product equal to 1, meaning both numbers have a multiplicative inverse. Red: two nonzero numbers whose product is 0 (zero divisors)."),
    el("div", { class: "controls" }, el("label", {}, "n = ", nIn),
      ...[5, 6, 7, 8, 11, 12].map((v) => el("button", { onclick: () => { nIn.value = v; render(); } }, String(v)))), out);
  function render() {
    const n = Math.max(2, Math.min(15, parseInt(nIn.value, 10) || 12));
    const els = [...Array(n).keys()];
    const table = els.map((a) => els.map((b) => (a * b) % n));
    const units = els.filter((a) => els.some((b) => (a * b) % n === 1));
    const zd = els.filter((a) => a !== 0 && els.some((b) => b !== 0 && (a * b) % n === 0));
    out.innerHTML = "";
    out.append(cayleyTable(els, table, {
      corner: "×",
      cellClass: (a, b, v) => (a === 0 || b === 0 ? "zero" : v === 1 ? "goodcell" : v === 0 ? "badcell" : ""),
    }));
    const isField = units.length === n - 1;
    out.append(
      el("p", { html: `Have an inverse (units): <strong>{${units.join(", ")}}</strong>` }),
      el("p", { html: `Zero divisors: <strong>${zd.length ? "{" + zd.join(", ") + "}" : "none"}</strong>` }),
      el("div", { class: "verdict" }, isField
        ? `n = ${n} is prime: every nonzero number can be divided by. This is a field, written Z${n} or GF(${n}).`
        : `n = ${n} is not prime: ${zd[0]} × ${els.find((b) => b !== 0 && (zd[0] * b) % n === 0)} = 0 even though neither is 0. A commutative ring, not a field.`));
  }
  nIn.addEventListener("input", render);
  render();
}

/* ---------------- category composer ---------------- */
const CAT = {
  objects: ["Partner", "FHIR R4", "FHIR R5", "Summary"],
  arrows: {
    "id_Partner": ["Partner", "Partner", "do nothing"],
    "id_R4": ["FHIR R4", "FHIR R4", "do nothing"],
    "id_R5": ["FHIR R5", "FHIR R5", "do nothing"],
    "id_Summary": ["Summary", "Summary", "do nothing"],
    "convert": ["Partner", "FHIR R4", "partner format to FHIR R4"],
    "upgrade": ["FHIR R4", "FHIR R5", "R4 to R5"],
    "downgrade": ["FHIR R5", "FHIR R4", "R5 to R4"],
    "summarize": ["FHIR R4", "Summary", "R4 record to a one-page summary"],
  },
};
function initCategory(box) {
  const s1 = el("select"), s2 = el("select");
  Object.keys(CAT.arrows).forEach((k) => {
    const [a, b] = CAT.arrows[k];
    s1.append(el("option", { value: k }, `${k} : ${a} → ${b}`));
    s2.append(el("option", { value: k }, `${k} : ${a} → ${b}`));
  });
  s1.value = "convert"; s2.value = "upgrade";
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Composing arrows"),
    el("p", {}, "Pick a first arrow and a second arrow. They compose only if the first one ends where the second one starts."),
    el("div", { class: "controls" }, el("span", {}, "first"), s1, el("span", {}, "then"), s2), out);
  const render = () => {
    const [a1, b1] = CAT.arrows[s1.value], [a2, b2] = CAT.arrows[s2.value];
    out.innerHTML = "";
    if (b1 !== a2) {
      out.append(el("div", { class: "verdict", style: "background:var(--bad-soft);color:var(--bad)" },
        `Cannot compose: ${s1.value} ends at ${b1}, but ${s2.value} starts at ${a2}. In a monoid every pair composes; in a category only matching ones do.`));
      return;
    }
    let msg = `${s1.value} then ${s2.value} : ${a1} → ${b2}`;
    if (s1.value.startsWith("id_")) msg += `. Composing with an identity changes nothing: this is just ${s2.value}.`;
    else if (s2.value.startsWith("id_")) msg += `. Composing with an identity changes nothing: this is just ${s1.value}.`;
    else if ((s1.value === "upgrade" && s2.value === "downgrade") || (s1.value === "downgrade" && s2.value === "upgrade"))
      msg += `. If the conversion loses nothing, this equals id (do nothing): upgrade and downgrade are inverse arrows. That is a testable property.`;
    else msg += ". A new arrow, made from two others.";
    out.append(el("div", { class: "verdict" }, msg));
  };
  s1.addEventListener("change", render); s2.addEventListener("change", render);
  render();
}

/* ---------------- chord transposition / inversion (D12 on Z12) ---------------- */
function triadName(set) {
  const s = [...set];
  if (s.length !== 3) return "";
  for (let r = 0; r < 12; r++) {
    const has = (xs) => xs.every((x) => set.has(mod(r + x, 12)));
    if (has([0, 4, 7])) return `${NOTES[r]} major`;
    if (has([0, 3, 7])) return `${NOTES[r]} minor`;
  }
  return "";
}
function initChord(box) {
  let chord = new Set([0, 4, 7]);
  const hist = [];
  const stage = el("div", { class: "flex2" });
  const T = (k) => () => { chord = new Set([...chord].map((x) => mod(x + k, 12))); hist.push(`T${k >= 0 ? "+" : ""}${k}`); render(); };
  const I = () => { chord = new Set([...chord].map((x) => mod(-x, 12))); hist.push("I"); render(); };
  box.append(el("div", { class: "wtitle" }, "The 12 keys as a group"),
    el("p", {}, "Notes are positions on a 12-hour clock. Transposing (T) adds a number mod 12. Inverting (I) mirrors every note around C. The chord starts as C major."),
    el("div", { class: "controls" },
      el("button", { onclick: T(1) }, "T+1 (up a semitone)"),
      el("button", { onclick: T(-1) }, "T−1"),
      el("button", { onclick: T(7) }, "T+7 (up a fifth)"),
      el("button", { onclick: I }, "I (mirror)"),
      el("button", { onclick: () => { chord = new Set([0, 4, 7]); hist.length = 0; render(); } }, "Reset to C major")),
    stage);
  function render() {
    stage.innerHTML = "";
    const name = triadName(chord);
    stage.append(clockSVG(250, chord),
      el("div", { style: "max-width:330px" },
        el("p", { html: `Notes: <strong>${[...chord].sort((a, b) => a - b).map((i) => NOTES[i]).join(", ")}</strong>` }),
        el("p", { html: `Chord: <strong>${name}</strong>` }),
        el("p", { class: "history" }, hist.length ? "Moves: " + hist.join(" then ") : "Moves: none yet"),
        el("p", { class: "small" }, "Mirroring turns every major chord into a minor chord and back. T and I together form a group of 24 moves (the dihedral group D12). As with the square, order matters: T+1 then I is not the same as I then T+1.")));
  }
  render();
}

/* ---------------- Burnside counting ---------------- */
function initBurnside(box) {
  const colorsSel = el("select", {}, el("option", { value: "2" }, "2 colours"), el("option", { value: "3" }, "3 colours"));
  const groupSel = el("select", {}, el("option", { value: "c4" }, "rotations only (4 moves)"), el("option", { value: "d4" }, "rotations and mirrors (8 moves)"));
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Counting with symmetry (Burnside's lemma)"),
    el("p", {}, "Colour the 4 cells of a 2×2 tile. How many genuinely different tiles are there, if two tiles count as the same when one can be rotated (or mirrored) into the other?"),
    el("div", { class: "controls" }, colorsSel, groupSel), out);
  // cells: 0 1 / 2 3 ; permutations as index maps
  const PERMS = {
    e: [0, 1, 2, 3], r90: [2, 0, 3, 1], r180: [3, 2, 1, 0], r270: [1, 3, 0, 2],
    h: [1, 0, 3, 2], v: [2, 3, 0, 1], d: [0, 2, 1, 3], a: [3, 1, 2, 0],
  };
  const PALETTE = ["var(--panel)", "var(--accent)", "#d9822b"];
  const tile = (c) => {
    const g = el("div", { style: "display:inline-grid;grid-template-columns:14px 14px;gap:1px;border:1px solid var(--fg);margin:2px" });
    c.forEach((x) => g.append(el("div", { style: `width:14px;height:14px;background:${PALETTE[x]}` })));
    return g;
  };
  function render() {
    const k = +colorsSel.value;
    const moves = groupSel.value === "c4" ? ["e", "r90", "r180", "r270"] : Object.keys(PERMS);
    const all = [];
    for (let i = 0; i < k ** 4; i++) all.push([0, 1, 2, 3].map((j) => Math.floor(i / k ** j) % k));
    const keyOf = (c) => c.join("");
    const apply = (p, c) => p.map((src) => c[src]);
    const seen = new Set(), orbits = [];
    all.forEach((c) => {
      if (seen.has(keyOf(c))) return;
      const orb = new Map();
      moves.forEach((m) => { const d = apply(PERMS[m], c); orb.set(keyOf(d), d); });
      orb.forEach((_, kk) => seen.add(kk));
      orbits.push([...orb.values()]);
    });
    const fixed = moves.map((m) => [m, all.filter((c) => keyOf(apply(PERMS[m], c)) === keyOf(c)).length]);
    const total = fixed.reduce((s, [, f]) => s + f, 0);
    out.innerHTML = "";
    out.append(el("p", { html: `All colourings: <strong>${all.length}</strong>. Grouped into orbits (sets of tiles that are the same up to symmetry), there are <strong>${orbits.length}</strong> distinct tiles.` }));
    const grid = el("div", { style: "display:flex;flex-wrap:wrap;gap:0.5rem;margin:0.5rem 0" });
    orbits.forEach((o) => {
      const g = el("div", { style: "border:1px solid var(--rule);border-radius:6px;padding:3px" });
      o.forEach((c) => g.append(tile(c)));
      grid.append(g);
    });
    out.append(grid);
    out.append(el("p", { html: `Burnside's shortcut, without listing anything: average how many colourings each move leaves unchanged. ${fixed.map(([m, f]) => `${m}: ${f}`).join(", ")}. Total ${total} ÷ ${moves.length} moves = <strong>${total / moves.length}</strong>.` }));
  }
  colorsSel.addEventListener("change", render); groupSel.addEventListener("change", render);
  render();
}

/* ---------------- boot ---------------- */
document.addEventListener("DOMContentLoaded", () => {
  buildNav();
  const inits = { tester: initTester, square: initSquare, prefix: initPrefix, generators: initGenerators,
    field: initField, category: initCategory, chord: initChord, burnside: initBurnside,
    ...(window.EXTRA_WIDGETS || {}) };
  document.querySelectorAll("[data-widget]").forEach((box) => {
    box.classList.add("widget");
    inits[box.dataset.widget](box);
  });
});
