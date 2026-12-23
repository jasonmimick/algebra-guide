// Widgets for the computer-science pages: retries, replica sync, semiring paths.
// Loaded after site.js; uses el from there.

function rng(seed) {
  return () => { seed |= 0; seed = (seed + 0x6d2b79f5) | 0; let t = Math.imul(seed ^ (seed >>> 15), 1 | seed); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function atLeastOnce(events, rand) {
  const out = [];
  events.forEach((e) => { const copies = 1 + Math.floor(rand() * 3); for (let i = 0; i < copies; i++) out.push(e); });
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(rand() * (i + 1)); [out[i], out[j]] = [out[j], out[i]]; }
  return out;
}

/* ---------------- retry / duplicate delivery simulator ---------------- */
const RETRY_SCENARIOS = {
  payments: {
    label: "Payments webhook: duplicates",
    events: [{ id: "pay_1", amount: 50 }, { id: "pay_2", amount: 30 }, { id: "pay_3", amount: 20 }],
    chip: (e) => `${e.id} +${e.amount}`,
    expected: "balance = 100",
    handlers: [
      {
        title: "Add the amount",
        code: "UPDATE accounts\n  SET balance = balance + :amount;",
        run: (msgs) => { let b = 0; msgs.forEach((m) => { b += m.amount; }); return [b === 100, `balance = ${b}`, b === 100 ? "Correct only because nothing was duplicated this time." : `Counted ${b - 100} extra. Adding is not idempotent: applying it twice changes the result again.`]; },
      },
      {
        title: "Insert by natural key, then sum",
        code: "INSERT INTO payments (id, amount)\n  VALUES (:id, :amount)\n  ON CONFLICT (id) DO NOTHING;\n-- balance = SELECT SUM(amount) FROM payments",
        run: (msgs) => { const s = new Map(); msgs.forEach((m) => s.set(m.id, m.amount)); const b = [...s.values()].reduce((a, x) => a + x, 0); return [b === 100, `balance = ${b}`, "Inserting into a set keyed by id is idempotent. Duplicates hit the conflict and do nothing."]; },
      },
      {
        title: "Idempotency key table",
        code: "-- in one transaction:\nINSERT INTO processed (key) VALUES (:id)\n  ON CONFLICT DO NOTHING RETURNING key;\n-- only if a row came back:\nUPDATE accounts SET balance = balance + :amount;",
        run: (msgs) => { const seen = new Set(); let b = 0; msgs.forEach((m) => { if (!seen.has(m.id)) { seen.add(m.id); b += m.amount; } }); return [b === 100, `balance = ${b}`, "Wraps a non-idempotent update in a check that makes the whole handler idempotent. This is how Stripe-style Idempotency-Key headers work."]; },
      },
    ],
  },
  status: {
    label: "Order status events: duplicates and reordering",
    events: [{ id: "evt_1", v: 1, status: "created" }, { id: "evt_2", v: 2, status: "paid" }, { id: "evt_3", v: 3, status: "shipped" }],
    chip: (e) => `v${e.v} ${e.status}`,
    expected: "status = shipped",
    handlers: [
      {
        title: "Overwrite",
        code: "UPDATE orders\n  SET status = :status;",
        run: (msgs) => { const s = msgs[msgs.length - 1].status; return [s === "shipped", `status = ${s}`, s === "shipped" ? "Correct only because the newest event happened to arrive last." : "Each message on its own is idempotent, but the result depends on arrival order. Idempotent is not enough when order can change."]; },
      },
      {
        title: "Overwrite only if newer",
        code: "UPDATE orders\n  SET status = :status, version = :v\n  WHERE version < :v;",
        run: (msgs) => { let v = 0, s = "none"; msgs.forEach((m) => { if (v < m.v) { v = m.v; s = m.status; } }); return [s === "shipped", `status = ${s}`, "This is max by version: idempotent and order-independent (a semilattice). Any delivery order gives the same answer."]; },
      },
      {
        title: "Append to history",
        code: "INSERT INTO order_history (status)\n  VALUES (:status);",
        run: (msgs) => [msgs.length === 3, `${msgs.length} history rows`, msgs.length === 3 ? "Correct only because nothing was duplicated." : `Expected 3 rows. Appending without a key is not idempotent; add a unique key on the event id.`],
      },
    ],
  },
};
function initRetry(box) {
  let seed = 7;
  const sel = el("select");
  Object.entries(RETRY_SCENARIOS).forEach(([k, s]) => sel.append(el("option", { value: k }, s.label)));
  sel.value = box.dataset.scenario || "payments";
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Retry simulator"),
    el("p", {}, "A queue delivers each event at least once, so some arrive two or three times, in shuffled order. Three handlers process the same deliveries. Press the button to deliver again with a different random pattern."),
    el("div", { class: "controls" }, sel, el("button", { class: "primary", onclick: () => { seed++; render(); } }, "Deliver again")), out);
  function render() {
    const S = RETRY_SCENARIOS[sel.value];
    const msgs = atLeastOnce(S.events, rng(seed * 7919));
    const seen = new Set();
    const log = el("div", { class: "log" }, "Delivered: ");
    msgs.forEach((m) => { const dup = seen.has(m.id); seen.add(m.id); log.append(el("span", { class: dup ? "dup" : "" }, S.chip(m) + (dup ? " (dup)" : ""))); });
    const grid = el("div", { class: "sim-grid" });
    S.handlers.forEach((h) => {
      const [ok, res, why] = h.run(msgs);
      grid.append(el("div", { class: "sim-card" },
        el("strong", {}, h.title), el("pre", { style: "margin:0.4rem 0;padding:0.5rem" }, el("code", {}, h.code)),
        el("div", { class: "res " + (ok ? "yes" : "no") }, (ok ? "✓ " : "✗ ") + res),
        el("div", { class: "why" }, why)));
    });
    out.innerHTML = "";
    out.append(log, el("p", { class: "small" }, `${msgs.length} deliveries for ${S.events.length} events. Correct result: ${S.expected}.`), grid);
  }
  sel.addEventListener("change", render);
  render();
}

/* ---------------- replica sync (CRDT counter) ---------------- */
function initReplicas(box) {
  const names = ["A", "B", "C"];
  let st, clicks;
  const reset = () => { st = names.map(() => ({ add: 0, max: 0, gc: [0, 0, 0] })); clicks = 0; };
  reset();
  const out = el("div");
  const inc = (r) => () => { st[r].add++; st[r].max++; st[r].gc[r]++; clicks++; render(); };
  const sync = (x, y) => () => {
    const a = st[x], b = st[y];
    const add = a.add + b.add, max = Math.max(a.max, b.max), gc = a.gc.map((v, i) => Math.max(v, b.gc[i]));
    st[x] = { add, max, gc: gc.slice() }; st[y] = { add, max, gc: gc.slice() };
    render();
  };
  box.append(el("div", { class: "wtitle" }, "Three devices, one like counter"),
    el("p", {}, "Each device counts likes offline, then devices sync in pairs. Three merge rules run side by side. Click likes on different devices, sync in any order, and sync the same pair twice to simulate a repeated message."),
    el("div", { class: "controls" },
      ...names.map((n, i) => el("button", { onclick: inc(i) }, `+1 like on ${n}`)),
      el("button", { onclick: sync(0, 1) }, "sync A↔B"), el("button", { onclick: sync(1, 2) }, "sync B↔C"), el("button", { onclick: sync(0, 2) }, "sync A↔C"),
      el("button", { onclick: () => { reset(); render(); } }, "reset")), out);
  function render() {
    const rows = [
      ["Integer, merge = add the other's value", (s) => s.add, "Commutative and associative, but not idempotent: syncing the same pair twice counts the same likes again."],
      ["Integer, merge = max", (s) => s.max, "Idempotent, commutative and associative, but it merges the wrong state: two devices that each counted 1 like merge to 1, not 2."],
      ["Per-device counts, merge = max of each count (G-counter)", (s) => s.gc.reduce((a, b) => a + b, 0), "Max of each device's own count is idempotent, commutative and associative, and loses nothing. Value = sum of the counts."],
    ];
    const t = el("table");
    t.append(el("tr", {}, el("th", {}, "Merge rule"), ...names.map((n) => el("th", {}, `device ${n}`)), el("th", {}, "")));
    rows.forEach(([label, val, why]) => {
      const vals = st.map(val);
      const allRight = vals.every((v) => v === clicks);
      t.append(el("tr", {}, el("td", {}, label, el("div", { class: "why" }, why)), ...vals.map((v) => el("td", { class: "mono " + (v === clicks ? "yes" : "no") }, String(v))), el("td", {}, allRight ? "✓" : "")));
    });
    out.innerHTML = "";
    out.append(el("p", { html: `True number of likes clicked: <strong>${clicks}</strong>. G-counter state on each device: ${st.map((s, i) => `${names[i]} [${s.gc.join(", ")}]`).join(" · ")}` }), t,
      el("p", { class: "small" }, "Try: +1 on A, +1 on B, sync A↔B, then sync A↔B again. The add rule overcounts, the max rule undercounts, and the G-counter is right on every device."));
  }
  render();
}

/* ---------------- semiring path algebra ---------------- */
const INF = Infinity;
const SEMIRINGS = {
  shortest: { label: "(min, +): shortest distance", plus: Math.min, times: (a, b) => a + b, zero: INF, one: 0, w: (x) => x, fmt: (v) => (v === INF ? "∞" : String(v)), meaning: "Edge numbers are distances. ⊕ = min picks the better route, ⊗ = + adds up a route's legs." },
  widest: { label: "(max, min): widest path (bottleneck bandwidth)", plus: Math.max, times: Math.min, zero: 0, one: INF, w: (x) => x, fmt: (v) => (v === INF ? "∞" : v === 0 ? "·" : String(v)), meaning: "Edge numbers are capacities. A route carries as much as its narrowest leg (min); ⊕ = max picks the best route." },
  reach: { label: "(OR, AND): can you get there at all?", plus: (a, b) => a || b, times: (a, b) => a && b, zero: false, one: true, w: () => true, fmt: (v) => (v ? "✓" : "·"), meaning: "An edge exists or it doesn't. A route works if every leg works (AND); a destination is reachable if any route works (OR)." },
  count: { label: "(+, ×): how many different routes", plus: (a, b) => a + b, times: (a, b) => a * b, zero: 0, one: 1, w: () => 1, fmt: (v) => (v === 0 ? "·" : String(v)), meaning: "Each edge counts as 1 way. Routes in sequence multiply, alternative routes add." },
};
const GRAPH = {
  nodes: [["A", 50, 120], ["B", 180, 40], ["C", 180, 200], ["D", 310, 120], ["E", 430, 200]],
  edges: [[0, 1, 4], [0, 2, 2], [2, 1, 1], [1, 3, 3], [2, 3, 6], [3, 4, 2], [2, 4, 9]],
};
function graphSVG() {
  const ns = "http://www.w3.org/2000/svg";
  const svg = document.createElementNS(ns, "svg");
  svg.setAttribute("viewBox", "0 0 480 240"); svg.setAttribute("width", "100%"); svg.style.maxWidth = "480px";
  svg.innerHTML = `<defs><marker id="arr" viewBox="0 0 10 10" refX="10" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="var(--muted)"/></marker></defs>`;
  GRAPH.edges.forEach(([a, b, w]) => {
    const [, x1, y1] = GRAPH.nodes[a], [, x2, y2] = GRAPH.nodes[b];
    const dx = x2 - x1, dy = y2 - y1, L = Math.hypot(dx, dy), r = 18;
    const sx = x1 + (dx * r) / L, sy = y1 + (dy * r) / L, ex = x2 - (dx * r) / L, ey = y2 - (dy * r) / L;
    svg.innerHTML += `<line x1="${sx}" y1="${sy}" x2="${ex}" y2="${ey}" stroke="var(--muted)" stroke-width="1.6" marker-end="url(#arr)"/>` +
      `<text x="${(x1 + x2) / 2 + (dy / L) * 12}" y="${(y1 + y2) / 2 - (dx / L) * 12 + 4}" text-anchor="middle" font-size="13" font-weight="700" fill="var(--accent)">${w}</text>`;
  });
  GRAPH.nodes.forEach(([n, x, y]) => {
    svg.innerHTML += `<circle cx="${x}" cy="${y}" r="17" fill="var(--panel)" stroke="var(--fg)" stroke-width="2"/><text x="${x}" y="${y + 5}" text-anchor="middle" font-size="14" font-weight="700" fill="var(--fg)">${n}</text>`;
  });
  return svg;
}
function initSemiring(box) {
  const sel = el("select");
  Object.entries(SEMIRINGS).forEach(([k, s]) => sel.append(el("option", { value: k }, s.label)));
  const k = el("input", { type: "range", min: "1", max: "4", value: "4" });
  const kv = el("strong");
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "One algorithm, four problems"),
    el("p", {}, "The code below the graph never changes: it multiplies the edge matrix by itself and adds up the results, M = I ⊕ A ⊕ A² ⊕ … ⊕ Aᵏ. Only the meaning of ⊕ and ⊗ changes."),
    el("div", { style: "text-align:center" }, graphSVG()),
    el("div", { class: "controls" }, sel, el("label", {}, "up to k hops: ", k), kv), out);
  const n = GRAPH.nodes.length;
  function render() {
    const S = SEMIRINGS[sel.value], K = +k.value;
    kv.textContent = K;
    const A = [...Array(n)].map(() => Array(n).fill(S.zero));
    GRAPH.edges.forEach(([a, b, w]) => { A[a][b] = S.w(w); });
    const I = [...Array(n)].map((_, i) => [...Array(n)].map((_, j) => (i === j ? S.one : S.zero)));
    const mul = (X, Y) => X.map((_, i) => Y.map((_, j) => { let acc = S.zero; for (let m = 0; m < n; m++) acc = S.plus(acc, S.times(X[i][m], Y[m][j])); return acc; }));
    let P = I, R = I.map((r) => r.slice());
    for (let s = 1; s <= K; s++) { P = mul(P, A); R = R.map((row, i) => row.map((v, j) => S.plus(v, P[i][j]))); }
    const t = el("table", { class: "cayley" });
    t.append(el("tr", {}, el("th", {}, "from ╲ to"), ...GRAPH.nodes.map(([nm]) => el("th", {}, nm))));
    R.forEach((row, i) => t.append(el("tr", {}, el("th", {}, GRAPH.nodes[i][0]), ...row.map((v, j) => el("td", { class: i === 0 && j === n - 1 ? "hl" : "" }, S.fmt(v))))));
    out.innerHTML = "";
    out.append(el("p", { class: "small" }, S.meaning), t,
      el("p", { class: "small" }, `Highlighted: A to E using at most ${K} hops. The same few lines of code computed every row.`),
      el("pre", {}, el("code", {}, "def closure(A, plus, times, zero, one, k):\n    n = len(A)\n    I = [[one if i == j else zero for j in range(n)] for i in range(n)]\n    P, R = I, I\n    for _ in range(k):\n        P = [[reduce(plus, (times(P[i][m], A[m][j]) for m in range(n)), zero)\n              for j in range(n)] for i in range(n)]\n        R = [[plus(R[i][j], P[i][j]) for j in range(n)] for i in range(n)]\n    return R")));
  }
  sel.addEventListener("change", render); k.addEventListener("input", render);
  render();
}

window.CS_WIDGETS = { retry: initRetry, replicas: initReplicas, semiring: initSemiring };
