// Widgets for version 3 (sophomore edition). Loaded after site.js; uses el.

/* ---------------- splitting the work (associativity) ---------------- */
function initSplit(box) {
  const nums = [7, 3, 9, 4, 6, 2, 8, 5];
  const OPS = {
    sum: { label: "add them up (+)", f: (a, b) => a + b, all: (xs) => xs.reduce((a, b) => a + b) },
    max: { label: "find the biggest (max)", f: Math.max, all: (xs) => Math.max(...xs) },
    sub: { label: "subtract (−), left to right", f: (a, b) => a - b, all: (xs) => xs.reduce((a, b) => a - b) },
    avg: { label: "average", f: null, all: (xs) => xs.reduce((a, b) => a + b) / xs.length },
  };
  const sel = el("select");
  Object.entries(OPS).forEach(([k, o]) => sel.append(el("option", { value: k }, o.label)));
  const friends = el("select", {}, ...[2, 3, 4].map((n) => el("option", { value: String(n) }, `${n} friends`)));
  friends.value = "3";
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Split the pile"),
    el("p", {}, "Eight ballot boxes. Count them yourself, or hand them to friends, let each friend combine their own boxes, then combine the friends' answers. Do you get the same result?"),
    el("div", { class: "controls" }, sel, friends), out);
  const fmt = (x) => (Number.isInteger(x) ? String(x) : x.toFixed(2));
  function render() {
    const op = OPS[sel.value], n = +friends.value;
    const size = Math.ceil(nums.length / n);
    const chunks = [];
    for (let i = 0; i < nums.length; i += size) chunks.push(nums.slice(i, i + size));
    const partial = chunks.map((c) => op.all(c));
    const split = op.f ? partial.reduce(op.f) : partial.reduce((a, b) => a + b) / partial.length;
    const direct = op.all(nums);
    const same = Math.abs(split - direct) < 1e-9;
    const row = el("div", { class: "chips" });
    chunks.forEach((c, i) => row.append(el("span", { class: "chip", style: `background:${hue(i, chunks.length)};color:#111;border-color:transparent` }, `friend ${i + 1}: [${c.join(", ")}] → ${fmt(partial[i])}`)));
    out.innerHTML = "";
    out.append(
      el("p", { html: `You alone, left to right: <strong>${fmt(direct)}</strong>` }), row,
      el("p", { html: `Combine the friends' answers (${partial.map(fmt).join(", ")}): <strong>${fmt(split)}</strong>` }),
      el("div", { class: "verdict", style: same ? "" : "background:var(--bad-soft);color:var(--bad)" }, same
        ? "Same answer. Splitting the work is safe for this operation."
        : sel.value === "avg"
          ? "Different answer. An average of averages is wrong when the piles have different sizes. Fix: have each friend report (total, count) instead, add those up, and divide once at the end."
          : "Different answer. Where you put the brackets changes the result, so you can't split the work."));
  }
  sel.addEventListener("change", render); friends.addEventListener("change", render);
  render();
}

/* ---------------- double-clicking Pay (idempotence) ---------------- */
function initDoubleClick(box) {
  let clicks = 0;
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "The Pay button"),
    el("p", {}, "Your order #1042 costs $20. The page is slow, so you click Pay again. And again. Two servers receive the same clicks."),
    el("div", { class: "controls" },
      el("button", { class: "primary", onclick: () => { clicks++; render(); } }, "Click Pay ($20)"),
      el("button", { onclick: () => { clicks = 0; render(); } }, "Start over")), out);
  function render() {
    const a = 20 * clicks, b = clicks ? 20 : 0;
    const plain = box.dataset.plain === "1";
    const card = (title, code, total) => el("div", { class: "sim-card" },
      el("strong", {}, title), plain ? el("p", { class: "small" }, title.includes("A") ? "Treats every click as a new payment." : "Remembers that order 1042 is already paid.") : el("pre", { style: "margin:0.4rem 0;padding:0.5rem" }, el("code", {}, code)),
      el("div", { class: "res " + (total === b ? "yes" : "no") }, `charged $${total}`));
    out.innerHTML = "";
    out.append(el("p", {}, `Clicks so far: ${clicks}. You meant to pay ${clicks ? "$20" : "nothing yet"}.`),
      el("div", { class: "sim-grid" },
        card("Server A: \"add a charge\"", "charges.append(20)\n\n-- SQL:\nINSERT INTO charges (amount)\nVALUES (20);", a),
        card("Server B: \"order 1042 is paid\"", "charges[1042] = 20\n\n-- SQL:\nINSERT INTO charges (order_id, amount)\nVALUES (1042, 20)\nON CONFLICT (order_id) DO NOTHING;", b)),
      el("p", { class: "small" }, clicks > 1
        ? "Server A does something new on every click. Server B describes a fact (\"order 1042 is paid\"), and stating a fact twice doesn't change it."
        : "Click Pay a few more times."));
  }
  render();
}

/* ---------------- two phones syncing likes (commutative + idempotent merge) ---------------- */
function initTwoPhones(box) {
  let a, b, clicks;
  const reset = () => { a = { add: 0, mine: [0, 0] }; b = { add: 0, mine: [0, 0] }; clicks = 0; };
  reset();
  const out = el("div");
  const like = (who) => () => { const p = who === 0 ? a : b; p.add++; p.mine[who]++; clicks++; render(); };
  const sync = () => {
    const add = a.add + b.add;
    const mine = [Math.max(a.mine[0], b.mine[0]), Math.max(a.mine[1], b.mine[1])];
    a = { add, mine: mine.slice() }; b = { add, mine: mine.slice() };
    render();
  };
  box.append(el("div", { class: "wtitle" }, "Two phones, one like counter"),
    el("p", {}, "You and a friend are both offline, liking the same post. When the phones reconnect they sync. Try: like on each phone, sync, then press sync again (networks often send the same message twice)."),
    el("div", { class: "controls" },
      el("button", { onclick: like(0) }, "👍 on your phone"), el("button", { onclick: like(1) }, "👍 on friend's phone"),
      el("button", { class: "primary", onclick: sync }, "sync"), el("button", { onclick: () => { reset(); render(); } }, "start over")), out);
  function render() {
    const t = el("table");
    t.append(el("tr", {}, el("th", {}, "How the phones merge"), el("th", {}, "your phone"), el("th", {}, "friend's phone")));
    const row = (label, why, va, vb) => t.append(el("tr", {}, el("td", {}, label, el("div", { class: "why" }, why)),
      el("td", { class: "mono " + (va === clicks ? "yes" : "no") }, String(va)), el("td", { class: "mono " + (vb === clicks ? "yes" : "no") }, String(vb))));
    row("Rule 1: add the other phone's number to yours", "Syncing twice adds the same likes twice.", a.add, b.add);
    row("Rule 2: remember who liked from where; keep the bigger count for each phone; show the total", "Syncing twice changes nothing, and the order of syncs doesn't matter.", a.mine[0] + a.mine[1], b.mine[0] + b.mine[1]);
    out.innerHTML = "";
    out.append(el("p", { html: `Real number of likes: <strong>${clicks}</strong>` }), t);
  }
  render();
}

/* ---------------- Diffie–Hellman with small numbers ---------------- */
function initDH(box) {
  const p = 23, g = 5;
  const pw = (base, e) => { let r = 1; for (let i = 0; i < e; i++) r = (r * base) % p; return r; };
  const aIn = el("input", { type: "range", min: "1", max: "22", value: "6" });
  const bIn = el("input", { type: "range", min: "1", max: "22", value: "15" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Agree on a secret while everyone listens"),
    el("p", {}, `Public rules everyone knows: work mod ${p}, start from ${g}. Move the sliders to choose each person's private number.`),
    el("div", { class: "controls" }, el("label", {}, "Alice's private number ", aIn), el("label", {}, "Bob's private number ", bIn)), out);
  function render() {
    const a = +aIn.value, b = +bIn.value, A = pw(g, a), B = pw(g, b);
    const sA = pw(B, a), sB = pw(A, b);
    const t = el("table");
    t.append(el("tr", {}, el("th", {}, ""), el("th", {}, "Alice"), el("th", {}, "Bob"), el("th", {}, "Eve (listening)")));
    t.append(el("tr", {}, el("td", {}, "private number"), el("td", { class: "mono" }, String(a)), el("td", { class: "mono" }, String(b)), el("td", {}, "doesn't know")));
    t.append(el("tr", {}, el("td", {}, "sends out loud"), el("td", { class: "mono" }, `${g}^${a} mod ${p} = ${A}`), el("td", { class: "mono" }, `${g}^${b} mod ${p} = ${B}`), el("td", { class: "mono" }, `hears ${A} and ${B}`)));
    t.append(el("tr", {}, el("td", {}, "computes the secret"), el("td", { class: "mono yes" }, `${B}^${a} mod ${p} = ${sA}`), el("td", { class: "mono yes" }, `${A}^${b} mod ${p} = ${sB}`), el("td", {}, "has to work out a private number first")));
    const powers = el("div", { class: "chips" });
    for (let e = 1; e < p; e++) powers.append(el("span", { class: "chip", style: e === a ? "background:var(--accent);color:var(--bg)" : "" }, `${g}^${e}→${pw(g, e)}`));
    out.innerHTML = "";
    out.append(t, el("div", { class: "verdict" }, `Both get ${sA}. They never sent it.`),
      el("p", { class: "small" }, `Why it works: (${g}^a)^b = (${g}^b)^a = ${g}^(ab). Why Eve is stuck: the powers of ${g} mod ${p} jump around with no pattern (below). To find Alice's number from ${A}, Eve has to try them one by one. With ${p} that's 22 tries. Real systems use numbers with over 600 digits, where trying them all would take longer than the age of the universe.`),
      powers);
  }
  aIn.addEventListener("input", render); bIn.addEventListener("input", render);
  render();
}

window.V3_WIDGETS = { split: initSplit, doubleclick: initDoubleClick, twophones: initTwoPhones, dh: initDH };
