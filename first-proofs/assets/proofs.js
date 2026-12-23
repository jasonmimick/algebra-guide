// Widgets for the first-proofs edition. Loaded after site.js; uses el and gcd from there.

/* ---------------- does checking examples prove a claim? ---------------- */
function initClaim(box) {
  const isPrime = (m) => { if (m < 2) return false; for (let d = 2; d * d <= m; d++) if (m % d === 0) return false; return true; };
  const smallest = (m) => { for (let d = 2; d * d <= m; d++) if (m % d === 0) return d; return m; };
  const nIn = el("input", { type: "range", min: "0", max: "45", value: "10" });
  const nv = el("strong");
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Is n² + n + 41 always prime?"),
    el("p", {}, "Drag the slider to check more and more values of n. Green means the answer is a prime number."),
    el("div", { class: "controls" }, el("label", {}, "check n = 0 up to ", nIn), nv), out);
  function render() {
    const top = +nIn.value;
    nv.textContent = top;
    const log = el("div", { class: "log" });
    let firstBad = -1;
    for (let n = 0; n <= top; n++) {
      const v = n * n + n + 41, p = isPrime(v);
      if (!p && firstBad < 0) firstBad = n;
      log.append(el("span", { style: p ? "background:var(--good-soft)" : "background:var(--bad-soft);font-weight:700" }, `${n}→${v}`));
    }
    out.innerHTML = "";
    out.append(log);
    if (firstBad < 0) {
      out.append(el("p", {}, `All ${top + 1} values so far are prime. Is that enough to be sure it works for every n?`));
    } else {
      const v = firstBad * firstBad + firstBad + 41, d = smallest(v);
      out.append(el("p", { html: `<strong>Counterexample at n = ${firstBad}:</strong> ${v} = ${d} × ${v / d}, which is not prime. The first ${firstBad} checks all passed, and the claim is still false.` }));
    }
  }
  nIn.addEventListener("input", render);
  render();
}

/* ---------------- put the steps of a proof in order ---------------- */
function initSteps(box) {
  const correct = box.dataset.steps.split("|").map((s) => s.trim());
  // A fixed shuffle (reverse, then swap pairs) so the page looks the same on every visit.
  let order = correct.map((_, i) => i).reverse();
  for (let i = 0; i + 1 < order.length; i += 2) [order[i], order[i + 1]] = [order[i + 1], order[i]];
  if (order.every((v, i) => v === i)) order = order.reverse();
  const list = el("ol", { class: "steps-list" });
  const msg = el("p");
  let checked = false;
  const move = (i, d) => { const j = i + d; if (j < 0 || j >= order.length) return; [order[i], order[j]] = [order[j], order[i]]; checked = false; render(); };
  box.append(el("div", { class: "wtitle" }, box.dataset.title || "Put the proof in order"),
    el("p", {}, "The steps of the proof above are mixed up. Use the arrows to put them back in an order where each step follows from the ones before it, then press Check."),
    list,
    el("div", { class: "controls" },
      el("button", { class: "primary", onclick: () => { checked = true; render(); } }, "Check"),
      el("button", { onclick: () => { order = correct.map((_, i) => i); checked = true; render(); } }, "Show me")),
    msg);
  function render() {
    list.innerHTML = "";
    order.forEach((k, i) => {
      list.append(el("li", { class: checked ? (k === i ? "ok" : "no") : "" },
        el("button", { onclick: () => move(i, -1), "aria-label": "move up" }, "↑"),
        el("button", { onclick: () => move(i, 1), "aria-label": "move down" }, "↓"),
        el("span", { class: "txt", html: correct[k] })));
    });
    const right = order.filter((k, i) => k === i).length;
    msg.innerHTML = !checked ? "" : right === order.length
      ? "<strong>All in order.</strong> Each step uses only the facts above it."
      : `${right} of ${order.length} steps are in the right place. Ask of each step: which earlier line does this come from?`;
  }
  render();
}

/* ---------------- multiplying by a on a clock of size n ---------------- */
function initPigeon(box) {
  const nIn = el("input", { type: "number", min: "2", max: "30", value: box.dataset.n || "7", style: "width:4rem" });
  const aIn = el("input", { type: "number", min: "1", max: "29", value: box.dataset.a || "3", style: "width:4rem" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Multiply every hour by a"),
    el("p", {}, "On a clock with n hours (0 to n−1), multiply each nonzero hour by a and see where it lands. Does a times something land on 1?"),
    el("div", { class: "controls" }, el("label", {}, "clock size n = ", nIn), el("label", {}, "a = ", aIn),
      ...[[7, 3], [11, 4], [12, 5], [12, 4], [10, 6]].map(([n, a]) => el("button", { onclick: () => { nIn.value = n; aIn.value = a; render(); } }, `n=${n}, a=${a}`))), out);
  function render() {
    const n = Math.max(2, Math.min(30, parseInt(nIn.value, 10) || 7));
    const a = ((parseInt(aIn.value, 10) || 1) % n + n) % n;
    const t = el("table", { class: "cayley" });
    const r1 = el("tr", {}, el("th", {}, "x"));
    const r2 = el("tr", {}, el("th", {}, `${a}·x mod ${n}`));
    const seen = new Map();
    let repeat = false;
    for (let x = 1; x < n; x++) {
      const v = (a * x) % n;
      if (seen.has(v)) repeat = true;
      seen.set(v, (seen.get(v) || 0) + 1);
    }
    for (let x = 1; x < n; x++) {
      const v = (a * x) % n;
      r1.append(el("td", {}, String(x)));
      r2.append(el("td", { style: v === 1 ? "background:var(--good-soft);font-weight:700" : v === 0 ? "background:var(--bad-soft)" : seen.get(v) > 1 ? "background:var(--warn-soft)" : "" }, String(v)));
    }
    t.append(r1, r2);
    const inv = [...Array(n).keys()].find((x) => x > 0 && (a * x) % n === 1);
    out.innerHTML = "";
    out.append(el("div", { style: "overflow-x:auto" }, t));
    let text;
    if (a === 0) text = "a = 0 sends everything to 0, so nothing lands on 1.";
    else if (!repeat) text = `All ${n - 1} answers are different, so they fill up all ${n - 1} nonzero hours, and one of them must be 1: ${a} × ${inv} = 1 on this clock. So ${inv} is "1/${a}" here.`;
    else text = `Some answers repeat (yellow) or hit 0 (red). With repeats, the ${n - 1} answers can't cover all ${n - 1} hours, and here 1 is missed. ${a} and ${n} share the factor ${gcd(a, n)}.`;
    out.append(el("p", {}, text));
  }
  nIn.addEventListener("input", render); aIn.addEventListener("input", render);
  render();
}

/* ---------------- trying to write √2 as a fraction ---------------- */
function initRoot2(box) {
  const BEST = [[1, 1], [3, 2], [7, 5], [17, 12], [41, 29], [99, 70], [239, 169], [577, 408], [1393, 985]];
  let bi = 0;
  const pIn = el("input", { type: "number", min: "1", max: "100000", value: "7", style: "width:6rem" });
  const qIn = el("input", { type: "number", min: "1", max: "100000", value: "5", style: "width:6rem" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "Hunting for a fraction equal to √2"),
    el("p", {}, "If p/q = √2, then squaring gives p² = 2q². Try any p and q and see how close p² and 2q² get."),
    el("div", { class: "controls" }, el("label", {}, "p = ", pIn), el("label", {}, "q = ", qIn),
      el("button", { onclick: () => { bi = (bi + 1) % BEST.length; [pIn.value, qIn.value] = BEST[bi]; render(); } }, "next best fraction")), out);
  function render() {
    const p = Math.max(1, parseInt(pIn.value, 10) || 1), q = Math.max(1, parseInt(qIn.value, 10) || 1);
    const p2 = p * p, q2 = 2 * q * q;
    out.innerHTML = "";
    out.append(el("p", { html: `p/q = ${(p / q).toFixed(9)} &nbsp; and &nbsp; √2 = ${Math.SQRT2.toFixed(9)}` }),
      el("p", { html: `p² = <strong>${p2}</strong>, &nbsp; 2q² = <strong>${q2}</strong>, &nbsp; difference = <strong>${p2 - q2}</strong>` }),
      el("p", { class: "small" }, Math.abs(p2 - q2) === 1
        ? "Off by exactly 1. The best fractions get closer and closer to √2, but p² and 2q² never become equal. The proof below shows why they never can."
        : "Not equal. Press \"next best fraction\" to see the closest tries."));
  }
  pIn.addEventListener("input", render); qIn.addEventListener("input", render);
  render();
}

/* ---------------- 1 + 3 + 5 + ... as a square of dots ---------------- */
function initOdds(box) {
  const nIn = el("input", { type: "range", min: "1", max: "12", value: "4" });
  const out = el("div");
  const COLORS = ["var(--accent)", "#d9822b", "var(--good)", "#9b59b6"];
  box.append(el("div", { class: "wtitle" }, "Adding odd numbers"),
    el("p", {}, "Each new odd number is an L-shaped layer wrapped around the square you already have."),
    el("div", { class: "controls" }, el("label", {}, "number of layers n ", nIn)), out);
  function render() {
    const n = +nIn.value;
    const grid = el("div", { class: "dots", style: `grid-template-columns:repeat(${n}, 14px)` });
    for (let i = 0; i < n; i++) for (let j = 0; j < n; j++) grid.append(el("span", { style: `background:${COLORS[Math.max(i, j) % COLORS.length]}` }));
    const odds = [...Array(n).keys()].map((k) => 2 * k + 1);
    out.innerHTML = "";
    out.append(grid, el("p", { html: `${odds.join(" + ")} = <strong>${n * n}</strong> = ${n}²` }),
      el("p", { class: "small" }, n < 12 ? `The next layer has ${2 * n + 1} dots: ${n} along the top, ${n} down the side, and 1 in the corner. It turns a ${n}×${n} square into a ${n + 1}×${n + 1} square.` : "Twelve layers, twelve squares. The proof below covers every n at once."));
  }
  nIn.addEventListener("input", render);
  render();
}

window.MORE_WIDGETS = { claim: initClaim, steps: initSteps, pigeon: initPigeon, root2: initRoot2, odds: initOdds };
