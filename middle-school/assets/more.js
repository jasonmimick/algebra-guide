// Widgets for the high-school, middle-school and older-adults editions.

/* ---------------- Caesar cipher (clock arithmetic mod 26) ---------------- */
function initCaesar(box) {
  const A = "ABCDEFGHIJKLMNOPQRSTUVWXYZ";
  const shift = (s, k) => s.toUpperCase().replace(/[A-Z]/g, (c) => A[(A.indexOf(c) + k + 26) % 26]);
  const txt = el("input", { type: "text", value: box.dataset.text || "MEET ME AT NOON", style: "width:16rem;font-family:var(--mono)" });
  const k = el("input", { type: "range", min: "0", max: "25", value: "3" });
  const kv = el("strong");
  const out = el("div");
  let showAll = false;
  box.append(el("div", { class: "wtitle" }, "Caesar's secret code"),
    el("p", {}, "Move every letter forward by the same number of places. After Z, wrap around to A, like a clock with 26 hours."),
    el("div", { class: "controls" }, el("label", {}, "message ", txt), el("label", {}, "shift ", k), kv,
      el("button", { onclick: () => { showAll = !showAll; render(); } }, "try to crack it")), out);
  function render() {
    const key = +k.value, plain = txt.value, secret = shift(plain, key);
    kv.textContent = key;
    const map = el("div", { class: "log" });
    for (let i = 0; i < 26; i++) map.append(el("span", {}, `${A[i]}→${A[(i + key) % 26]}`));
    out.innerHTML = "";
    out.append(map,
      el("p", { html: `Secret message: <strong class="mono">${secret}</strong>` }),
      el("p", { html: `To read it, shift by <strong>${(26 - key) % 26}</strong> (that is, back by ${key}): <span class="mono">${shift(secret, 26 - key)}</span>. Shifting forward ${key} and then forward ${(26 - key) % 26} adds up to 26, a full trip round the clock, which is the same as doing nothing.` }));
    if (showAll) {
      const list = el("div", { class: "log" });
      for (let g = 1; g < 26; g++) list.append(el("div", { style: g === key ? "font-weight:700;color:var(--good)" : "" }, `shift back ${String(g).padStart(2)}: ${shift(secret, -g)}`));
      out.append(el("p", {}, "An eavesdropper just tries all 25 possible shifts. One of them makes sense:"), list,
        el("p", { class: "small" }, "That's why real codes use a clock with far more than 26 positions: too many to try one by one."));
    }
  }
  txt.addEventListener("input", render); k.addEventListener("input", render);
  render();
}

/* ---------------- day of the week (mod 7) ---------------- */
function initWeekday(box) {
  const D = ["Sunday", "Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday"];
  const today = el("select");
  D.forEach((d, i) => today.append(el("option", { value: String(i) }, d)));
  today.value = String(new Date().getDay());
  const n = el("input", { type: "number", min: "0", max: "100000", value: "100", style: "width:7rem;font-size:1.1rem" });
  const out = el("div");
  box.append(el("div", { class: "wtitle" }, "What day will it be?"),
    el("p", {}, "Pick today's day and how many days from now."),
    el("div", { class: "controls" }, el("label", {}, "Today is ", today), el("label", {}, "Days from now: ", n),
      el("button", { onclick: () => { n.value = 7; render(); } }, "a week"),
      el("button", { onclick: () => { n.value = 365; render(); } }, "a year (365 days)"),
      el("button", { onclick: () => { n.value = 1000; render(); } }, "1,000 days")), out);
  function render() {
    const t = +today.value, days = Math.max(0, parseInt(n.value, 10) || 0);
    const weeks = Math.floor(days / 7), left = days % 7;
    out.innerHTML = "";
    out.append(el("div", { class: "verdict", style: "font-size:1.2rem" }, `${days} days from ${D[t]} is a ${D[(t + left) % 7]}.`),
      el("p", { html: `How: ${days} days is <strong>${weeks} whole weeks</strong> and <strong>${left} day${left === 1 ? "" : "s"} left over</strong>. Whole weeks never change the day, so only the ${left} left over count: ${D[t]} + ${left} = ${D[(t + left) % 7]}.` }),
      days === 365 ? el("p", { class: "small" }, "365 = 52 weeks + 1 day. That is why your birthday moves forward one weekday each year, or two when a 29 February comes in between.") : "");
  }
  today.addEventListener("change", render); n.addEventListener("input", render);
  render();
}

window.MORE_WIDGETS = { caesar: initCaesar, weekday: initWeekday };
