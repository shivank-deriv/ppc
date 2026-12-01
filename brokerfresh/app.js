/* BrokerFresh — scoring engine and pages. No build step, no dependencies. */
(function () {
  "use strict";
  const D = window.BF;
  const C = D.country;
  const TODAY = new Date();
  const TEST = Object.fromEntries(D.tests.map((t) => [t.id, t]));
  const CAT = Object.fromEntries(D.categories.map((c) => [c.id, c]));
  const PROFILE_IDS = Object.keys(D.profiles);

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const gbp0 = new Intl.NumberFormat("en-GB", { style: "currency", currency: C.currency, maximumFractionDigits: 0 });
  const gbp2 = new Intl.NumberFormat("en-GB", { style: "currency", currency: C.currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (n) => (n == null ? "–" : Math.abs(n) < 100 && n % 1 !== 0 ? gbp2.format(n) : gbp0.format(n));
  const money0 = (n) => gbp0.format(Math.round(n));
  const pct = (n) => (n == null ? "–" : `${n}%`);
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parseDate = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const fmtDate = (s) => { const d = parseDate(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const daysSince = (s) => Math.floor((TODAY - parseDate(s)) / 86400000);
  function fnv(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const store = {
    get(k) { try { const v = localStorage.getItem("bf:" + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem("bf:" + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  /* ---------- scoring engine ---------- */
  const PROTECTED = new Set(["P01", "S01", "S02", "S03", "S04", "W01", "W02", "W06", "W07", "H02", "H04", "O05", "P02"]);

  function computeFailures(b) {
    const failed = new Set(b.mustFail || []);
    (b.triggers || []).forEach((tr) => D.triggers[tr.type].tests.forEach((id) => failed.add(id)));
    D.categories.forEach((cat) => {
      const want = (b.fails && b.fails[cat.id]) || 0;
      let have = [...failed].filter((id) => TEST[id].cat === cat.id).length;
      const pool = D.tests
        .filter((t) => t.cat === cat.id && !failed.has(t.id) && !PROTECTED.has(t.id))
        .sort((a, z) => fnv(b.id + a.id) - fnv(b.id + z.id));
      while (have < want && pool.length) { failed.add(pool.shift().id); have++; }
    });
    return failed;
  }

  function evaluate(b) {
    const failed = computeFailures(b);
    const passed = D.tests.filter((t) => !failed.has(t.id)).length;
    const testScore = Math.round((passed / D.tests.length) * 100);
    const inv = b.reviews.verified >= 50 ? Math.round((b.reviews.yes / b.reviews.verified) * 100) : null;
    const age = daysSince(b.testedOn);
    const expired = age > 365;
    const gateFails = D.tests.filter((t) => t.gate && failed.has(t.id));
    const triggers = b.triggers || [];
    let verdict, reason;
    if (expired) { verdict = "unrated"; reason = `Last tested ${fmtDate(b.testedOn)}, more than 12 months ago`; }
    else if (triggers.length) { verdict = "rotten"; reason = D.triggers[triggers[0].type].t; }
    else if (gateFails.length) { verdict = "rotten"; reason = `Failed the safety gate: ${gateFails[0].t}`; }
    else if (testScore < 60) { verdict = "rotten"; reason = `Test Score ${testScore}%, under the 60% line`; }
    else if (testScore >= 80 && inv != null && inv >= 70 && b.reviews.verified >= 200) { verdict = "top"; reason = "Top Pick: 80%+ on tests and 70%+ of 200+ verified customers recommend it"; }
    else { verdict = "fresh"; reason = `Test Score ${testScore}% and passes the safety gate`; }

    const byCat = {};
    D.categories.forEach((c) => {
      const tests = D.tests.filter((t) => t.cat === c.id);
      byCat[c.id] = { total: tests.length, passed: tests.filter((t) => !failed.has(t.id)).length };
    });

    const fit = {};
    PROFILE_IDS.forEach((pid) => { fit[pid] = fitFor(b, pid, failed, verdict); });

    const split = inv != null && Math.abs(testScore - inv) >= 25;
    return { failed, testScore, inv, verdict, reason, expired, byCat, fit, split, triggers };
  }

  function fitFor(b, pid, failed, verdict) {
    const p = D.profiles[pid];
    let num = 0, den = 0;
    D.tests.forEach((t) => {
      if (t.trader) return;
      const w = p.weights[t.cat];
      den += w;
      if (!failed.has(t.id)) num += w;
    });
    const score = Math.round((num / den) * 100);
    if (verdict === "unrated") return { score: null, verdict: "unrated", reason: "Not rated" };
    if (verdict === "rotten") return { score, verdict: "rotten", reason: "Rotten overall" };
    if (p.excludeLeveraged && b.leveraged) return { score, verdict: "rotten", reason: "Sells leveraged products such as CFDs in the same app" };
    const miss = p.required.find((r) => failed.has(r.test));
    if (miss) return { score, verdict: "rotten", reason: miss.reason };
    if (score < 60) return { score, verdict: "rotten", reason: `Fit score ${score}%, under 60%` };
    return { score, verdict: "fresh", reason: `Fit score ${score}%` };
  }

  const BROKERS = D.brokers.map((b) => Object.assign({}, b, { ev: evaluate(b) }));
  const BY_ID = Object.fromEntries(BROKERS.map((b) => [b.id, b]));
  const rated = () => BROKERS.filter((b) => b.ev.verdict !== "unrated");
  const isFresh = (b) => b.ev.verdict === "fresh" || b.ev.verdict === "top";

  function rankFor(pid) {
    return BROKERS.filter((b) => b.ev.fit[pid].verdict === "fresh")
      .sort((a, z) => z.ev.fit[pid].score - a.ev.fit[pid].score || a.name.localeCompare(z.name));
  }

  /* ---------- cost model ---------- */
  const DEFAULT_SCENARIO = { balance: 10000, monthly: 100, trades: 4, buy: "funds" };
  const BUY_LABEL = { funds: "Index funds", uk: "UK shares and ETFs", us: "US shares" };

  function yearlyCost(f, s) {
    const avg = s.balance + s.monthly * 6;
    let platform = (avg * f.pct) / 100;
    if (f.cap != null) platform = Math.min(platform, f.cap);
    platform = Math.max(platform, f.min || 0);
    const account = (f.flat || 0) * 12;
    const per = s.buy === "funds" ? (f.fund == null ? f.trade : f.fund) : s.buy === "us" ? f.usTrade : f.trade;
    const regular = s.monthly > 0 ? 12 * (f.regular == null ? per : f.regular) : 0;
    const dealing = s.trades * per;
    const fx = s.buy === "us" ? ((s.monthly * 12 + s.trades * 1000) * f.fx) / 100 : 0;
    const inactivity = s.monthly === 0 && s.trades === 0 ? f.inactivity || 0 : 0;
    const total = platform + account + regular + dealing + fx + inactivity;
    return { total, parts: { "Platform fee": platform, "Account fee": account, "Monthly plan purchases": regular, "Other trades": dealing, "Currency conversion": fx, "Inactivity fee": inactivity } };
  }

  function scenario() {
    const a = store.get("answers");
    if (!a) return Object.assign({}, DEFAULT_SCENARIO);
    return { balance: a.balance, monthly: a.monthly, trades: 2, buy: "funds" };
  }

  /* ---------- verdict marks (our own leaf, not anyone else's mark) ---------- */
  const LEAF = "M16 3.5C9 8.5 7.5 18 16 28.5C24.5 18 23 8.5 16 3.5Z";
  function mark(v, size) {
    const s = size || 28;
    if (v === "rotten") {
      return `<svg class="mark" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><g transform="rotate(148 16 16)"><path d="${LEAF}" fill="var(--rotten)"/><path d="M16 9v15" stroke="var(--surface)" stroke-width="1.6" stroke-linecap="round" fill="none"/></g><circle cx="12.5" cy="18" r="1.7" fill="var(--rotten-ink)"/><circle cx="18.6" cy="14.2" r="1.2" fill="var(--rotten-ink)"/></svg>`;
    }
    if (v === "unrated") {
      return `<svg class="mark" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><path d="${LEAF}" fill="none" stroke="var(--unrated)" stroke-width="1.8" stroke-dasharray="3 2.4"/></svg>`;
    }
    const fill = v === "top" ? "var(--gold)" : "var(--fresh)";
    const ring = v === "top" ? `<circle cx="16" cy="16" r="14.6" fill="none" stroke="var(--gold)" stroke-width="1.4"/>` : "";
    return `<svg class="mark" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true">${ring}<path d="${v === "top" ? "M16 6C10.5 10 9.3 17.5 16 25.8C22.7 17.5 21.5 10 16 6Z" : LEAF}" fill="${fill}"/><path d="${v === "top" ? "M16 11v11" : "M16 9v16"}" stroke="var(--surface)" stroke-width="1.6" stroke-linecap="round" fill="none"/></svg>`;
  }
  const WORD = { top: "Top Pick", fresh: "Fresh", rotten: "Rotten", unrated: "Not rated" };
  const chip = (v, txt) => `<span class="vchip v-${v}">${mark(v, 18)}<span>${esc(txt || WORD[v])}</span></span>`;

  /* ---------- shared pieces ---------- */
  function scoreBlock(b, compact) {
    const e = b.ev;
    const inv = e.inv == null
      ? `<span class="num muted">–</span><span class="sub">${b.reviews.verified} verified reviews. We show a score from 50.</span>`
      : `<span class="num">${e.inv}%</span><span class="sub">of ${b.reviews.verified.toLocaleString("en-GB")} verified customers recommend it</span>`;
    const test = e.verdict === "unrated"
      ? `<span class="num muted">–</span><span class="sub">Test expired. Retest pending.</span>`
      : `<span class="num">${e.testScore}%</span><span class="sub">of our 100 tests passed</span>`;
    return `<div class="scores${compact ? " compact" : ""}">
      <div class="score"><span class="lbl">Test Score</span>${test}</div>
      <div class="score"><span class="lbl">Investor Score</span>${inv}</div>
    </div>`;
  }

  function paidLine(b) {
    if (b.paid) return `<p class="paid">We earn a commission if you open this account. It does not affect the score.</p>`;
    return `<p class="paid">We earn nothing from this broker.</p>`;
  }

  function cta(b, label) {
    if (b.ev.verdict === "rotten") return `<a class="btn ghost" href="#best-${PROFILE_IDS[1]}">See Fresh alternatives</a>`;
    if (b.ev.verdict === "unrated") return `<a class="btn ghost" href="#best-${PROFILE_IDS[1]}">See brokers we have tested recently</a>`;
    return `<button class="btn" data-open="${b.id}">${esc(label || `Open an account with ${b.name}`)}</button>`;
  }

  function brokerRow(b, opts) {
    const o = opts || {};
    const e = b.ev;
    const s = o.scenario || scenario();
    const cost = yearlyCost(b.fees, s).total;
    const fit = o.pid ? e.fit[o.pid] : null;
    return `<a class="row" href="#broker-${b.id}">
      ${o.rank ? `<span class="rank">${o.rank}</span>` : ""}
      <span class="row-mark">${mark(e.verdict, 34)}</span>
      <span class="row-main"><span class="row-name">${esc(b.name)}</span><span class="row-sub">${esc(b.oneLiner)}</span></span>
      <span class="row-stats">
        <span><b>${fit ? pct(fit.score) : e.verdict === "unrated" ? "–" : pct(e.testScore)}</b><small>${fit ? "Fit score" : "Test"}</small></span>
        <span><b>${pct(e.inv)}</b><small>Investors</small></span>
        <span><b>${money0(cost)}</b><small>per year</small></span>
      </span>
      <span class="row-tag">${b.paid ? "Pays us" : "Pays us nothing"}</span>
    </a>`;
  }

  function calcInputs(prefix, s) {
    return `<div class="calc-inputs" data-calc="${prefix}">
      <label>Starting balance<span class="in"><i>£</i><input id="${prefix}-balance" type="number" min="0" step="500" value="${s.balance}" inputmode="numeric"></span></label>
      <label>Added each month<span class="in"><i>£</i><input id="${prefix}-monthly" type="number" min="0" step="25" value="${s.monthly}" inputmode="numeric"></span></label>
      <label>Other trades a year<span class="in"><input id="${prefix}-trades" type="number" min="0" step="1" value="${s.trades}" inputmode="numeric"></span></label>
      <label>What you buy<span class="in"><select id="${prefix}-buy">${Object.entries(BUY_LABEL).map(([k, v]) => `<option value="${k}"${s.buy === k ? " selected" : ""}>${v}</option>`).join("")}</select></span></label>
    </div>`;
  }
  function readCalc(prefix) {
    const n = (id) => Math.max(0, Number(document.getElementById(`${prefix}-${id}`).value) || 0);
    return { balance: n("balance"), monthly: n("monthly"), trades: n("trades"), buy: document.getElementById(`${prefix}-buy`).value };
  }

  /* ---------- pages ---------- */
  const pages = {};

  pages.home = function () {
    const lt = rankFor("long-term").slice(0, 3);
    const top = rankFor("first-timer")[0];
    const changes = D.changes.slice(0, 3).map((c) => {
      const b = BY_ID[c.id];
      return `<a class="change" href="#broker-${b.id}">
        <span class="change-flow">${mark(c.from, 22)}<span class="arrow" aria-hidden="true">→</span>${mark(c.to, 30)}</span>
        <span class="change-body"><span class="change-name">${esc(b.name)} is now ${WORD[c.to]}</span><span class="change-why">${esc(c.why)}</span><span class="change-date">${fmtDate(c.d)}</span></span>
      </a>`;
    }).join("");
    return `
    <section class="hero">
      <div class="wrap hero-grid">
        <div class="hero-copy">
          <p class="eyebrow">${C.name} · ${rated().length} brokers tested with our own money</p>
          <h1>Is your broker <em class="f">Fresh</em> or <em class="r">Rotten</em>?</h1>
          <p class="lede">We open a real account at every broker, fund it, withdraw from it, and run 100 pass/fail tests. Each one gets a verdict you can read in a second. Then we tell you which one fits how you invest.</p>
          <div class="hero-actions">
            <a class="btn big" href="#match">Find my broker in 60 seconds</a>
            <div class="search">
              <label for="q" class="vh">Check a broker by name</label>
              <input id="q" type="search" placeholder="Check a broker by name" autocomplete="off">
              <div class="search-results" id="q-results" hidden></div>
            </div>
          </div>
        </div>
        <div class="specimen">
          ${specimen(top)}
        </div>
      </div>
    </section>

    <section class="wrap band">
      <div class="band-head"><h2>Recent verdict changes</h2><a href="#corrections">Full change log</a></div>
      <div class="changes">${changes}</div>
    </section>

    <section class="wrap band">
      <div class="band-head"><h2>Fresh for long-term investors</h2><a href="#best-long-term">See the full list</a></div>
      <p class="band-note">Ranked by Fit score for someone adding money every month. Costs at ${money0(DEFAULT_SCENARIO.balance)} plus ${money0(DEFAULT_SCENARIO.monthly)} a month.</p>
      <div class="rows">${lt.map((b, i) => brokerRow(b, { rank: i + 1, pid: "long-term", scenario: DEFAULT_SCENARIO })).join("")}</div>
    </section>

    <section class="wrap band">
      <h2>How to read a verdict</h2>
      <div class="legend">
        <div>${mark("top", 40)}<h3>Top Pick</h3><p>80% or more of our tests passed, and at least 70% of 200 or more verified customers would recommend it.</p></div>
        <div>${mark("fresh", 40)}<h3>Fresh</h3><p>60% or more of our tests passed, and it clears the safety gate. Good enough to stop researching.</p></div>
        <div>${mark("rotten", 40)}<h3>Rotten</h3><p>Under 60%, or one of seven automatic triggers, such as a blocked withdrawal or a hidden fee. Always shown with the reason.</p></div>
        <div>${mark("unrated", 40)}<h3>Not rated</h3><p>Not tested yet, or our last test is over 12 months old. We would rather show nothing than an old score.</p></div>
      </div>
    </section>

    <section class="wrap band money-strip">
      <div>
        <h2>How we make money</h2>
        <p>Some brokers pay us when you open an account. That money never touches a score. Rotten brokers get no link from us at all, and ${D.money.clicksToUnpaid}% of the people we sent to a broker last quarter went to one that pays us nothing.</p>
      </div>
      <a class="btn ghost" href="#money">Read the rules we keep</a>
    </section>`;
  };

  function specimen(b) {
    const e = b.ev;
    return `<a class="spec-card" href="#broker-${b.id}">
      <span class="spec-label">Today's start-here pick for first-timers</span>
      <span class="spec-top">${mark(e.verdict, 56)}<span><span class="spec-v v-${e.verdict}">${WORD[e.verdict]}</span><span class="spec-name">${esc(b.name)}</span></span></span>
      <span class="spec-line">${esc(b.oneLiner)}</span>
      ${scoreBlock(b, true)}
      <span class="spec-foot">Last tested ${fmtDate(b.testedOn)} · ${b.paid ? "Pays us a commission" : "Pays us nothing"}</span>
    </a>`;
  }

  /* --- match quiz --- */
  const Q = [
    { key: "country", q: "Where do you live?", hint: "Brokers are regulated country by country. We only show verdicts for brokers that will accept you.",
      opts: [{ v: "UK", t: C.name }, { v: "other", t: "Somewhere else" }] },
    { key: "goal", q: "What do you want to do?", hint: "This sets which tests matter most for you.",
      opts: [{ v: "first-timer", t: D.profiles["first-timer"].ask }, { v: "long-term", t: D.profiles["long-term"].ask }, { v: "trader", t: "Trade actively", off: "Not covered yet. We only publish verdicts we have tested for." }] },
    { key: "start", q: "How much are you starting with?", hint: "A rough figure is fine. It changes which fees hurt most.",
      opts: [{ v: 500, t: "Under £1,000" }, { v: 5000, t: "£1,000 to £10,000" }, { v: 25000, t: "£10,000 to £50,000" }, { v: 75000, t: "Over £50,000" }] },
    { key: "monthly", q: "How much will you add each month?", hint: "Monthly investing is where small fees compound the most.",
      opts: [{ v: 0, t: "Nothing regular" }, { v: 50, t: "About £50" }, { v: 200, t: "About £200" }, { v: 500, t: "£500 or more" }] },
    { key: "own", q: "What do you have today?", hint: "If you already have a broker, we check whether switching is worth it.",
      opts: [{ v: "nothing", t: "Nothing invested yet" }, { v: "cash", t: "Cash savings only" }, { v: "broker", t: "Investments at another broker" }] }
  ];
  let quiz = { step: 0, a: {} };

  pages.match = function () {
    const step = quiz.step;
    const item = Q[step];
    const chosen = quiz.a[item.key];
    let extra = "";
    if (item.key === "country" && chosen === "other") {
      extra = `<div class="note warn"><b>We don't cover your country yet.</b> We only publish verdicts where an analyst living there has tested each broker. Rather than guess, we'd point you to your national regulator's register to check any broker is authorised before you open an account.</div>`;
    }
    if (item.key === "own" && chosen === "broker") {
      extra = `<label class="field">Which broker?<select id="cur-broker"><option value="">Choose your broker</option>${BROKERS.map((b) => `<option value="${b.id}"${quiz.a.current === b.id ? " selected" : ""}>${esc(b.name)}</option>`).join("")}<option value="other"${quiz.a.current === "other" ? " selected" : ""}>A broker not listed here</option></select></label>`;
    }
    const canNext = chosen != null && !(item.key === "country" && chosen === "other") && !(item.key === "own" && chosen === "broker" && !quiz.a.current);
    return `<section class="wrap quiz">
      <div class="quiz-progress" aria-label="Question ${step + 1} of ${Q.length}">${Q.map((_, i) => `<span class="${i < step ? "done" : i === step ? "now" : ""}"></span>`).join("")}</div>
      <p class="eyebrow">Question ${step + 1} of ${Q.length}</p>
      <h1 class="quiz-q">${esc(item.q)}</h1>
      <p class="quiz-hint">${esc(item.hint)}</p>
      <div class="opts" role="radiogroup" aria-label="${esc(item.q)}">
        ${item.opts.map((o) => `<button class="opt${chosen === o.v ? " on" : ""}" role="radio" aria-checked="${chosen === o.v}" ${o.off ? "disabled" : ""} data-ans="${item.key}" data-val="${esc(JSON.stringify(o.v))}">
          <span class="opt-t">${esc(o.t)}</span>${o.off ? `<span class="opt-off">${esc(o.off)}</span>` : ""}
        </button>`).join("")}
      </div>
      ${extra}
      <div class="quiz-nav">
        ${step > 0 ? `<button class="btn ghost" data-quiz="back">Back</button>` : `<a class="btn ghost" href="#home">Cancel</a>`}
        <button class="btn" data-quiz="next" ${canNext ? "" : "disabled"}>${step === Q.length - 1 ? "Show my match" : "Next"}</button>
      </div>
    </section>`;
  };

  pages.result = function () {
    let a = store.get("answers") || quiz.done;
    const sampleAnswers = !a;
    if (!a) a = { goal: "long-term", balance: 5000, monthly: 200, own: "cash" };
    const pid = a.goal;
    const P = D.profiles[pid];
    const s = { balance: a.balance, monthly: a.monthly, trades: 2, buy: "funds" };
    const ranked = rankFor(pid);
    const picks = ranked.slice(0, 3);
    const pickIds = new Set(picks.map((b) => b.id));

    const why = (b) => {
      const e = b.ev;
      const cats = D.categories.slice().sort((x, y) => P.weights[y.id] * (e.byCat[y.id].passed / e.byCat[y.id].total) - P.weights[x.id] * (e.byCat[x.id].passed / e.byCat[x.id].total)).slice(0, 2);
      const lines = cats.map((c) => `Passed ${e.byCat[c.id].passed} of ${e.byCat[c.id].total} ${c.name.toLowerCase()} tests`);
      if (!b.paid) lines.push("Pays us nothing. It is here on score alone.");
      return lines;
    };

    const cards = picks.map((b, i) => {
      const e = b.ev, cost = yearlyCost(b.fees, s).total;
      return `<article class="pick${i === 0 ? " first" : ""}">
        ${i === 0 ? `<span class="pick-flag">Start here</span>` : `<span class="pick-flag alt">Alternative ${i}</span>`}
        <div class="pick-head">${mark(e.verdict, i === 0 ? 52 : 40)}<div><span class="pick-v v-fresh">Fresh for ${esc(P.phrase)}</span><h2>${esc(b.name)}</h2></div></div>
        <p class="pick-line">${esc(b.oneLiner)}</p>
        <dl class="pick-facts">
          <div><dt>Your yearly cost</dt><dd>${money0(cost)}</dd></div>
          <div><dt>Fit score</dt><dd>${e.fit[pid].score}%</dd></div>
          <div><dt>Investors</dt><dd>${pct(e.inv)}</dd></div>
        </dl>
        <ul class="ticks">${why(b).map((l) => `<li>${esc(l)}</li>`).join("")}</ul>
        <div class="pick-actions">${cta(b, "Open an account")}<a href="#broker-${b.id}">Read the full verdict</a></div>
        ${paidLine(b)}
      </article>`;
    }).join("");

    let switching = "";
    if (a.own === "broker" && a.current && BY_ID[a.current]) {
      const cur = BY_ID[a.current];
      const curCost = yearlyCost(cur.fees, s).total;
      const best = picks[0];
      const save = curCost - yearlyCost(best.fees, s).total;
      const curBad = cur.ev.verdict === "rotten";
      let verdictText;
      if (pickIds.has(cur.id)) verdictText = `<b>Stay where you are.</b> ${esc(cur.name)} is one of your three picks.`;
      else if (curBad) verdictText = `<b>Move.</b> ${esc(cur.name)} is Rotten: ${esc(cur.ev.reason.toLowerCase())}.`;
      else if (save < 50) verdictText = `<b>Stay where you are.</b> Switching to ${esc(best.name)} would save about ${money0(Math.max(save, 0))} a year. That is not worth the paperwork.`;
      else verdictText = `<b>Switching is worth it.</b> ${esc(best.name)} would cost you about ${money0(save)} a year less, or roughly ${money0(save * 10)} over 10 years before growth.`;
      const out = cur.fees.transferOut == null ? "Transfers out are refused, which is why it is Rotten." : cur.fees.transferOut === 0 ? "It charges nothing to transfer out." : `It charges ${money(cur.fees.transferOut)} per holding to transfer out. Many new brokers refund this: ask before you start.`;
      switching = `<section class="band switch">
        <h2>Should you switch from ${esc(cur.name)}?</h2>
        <div class="switch-grid">
          <div class="switch-now">${chip(cur.ev.verdict)}<span class="switch-cost">${money0(curCost)}<small> a year now</small></span></div>
          <p>${verdictText} ${esc(out)}</p>
        </div>
      </section>`;
    }

    const left = BROKERS.filter((b) => !pickIds.has(b.id)).map((b) => {
      const f = b.ev.fit[pid];
      let r;
      if (b.ev.verdict === "unrated") r = "Not rated: our last test is over 12 months old";
      else if (b.ev.verdict === "rotten") r = `Rotten: ${b.ev.reason}`;
      else if (f.verdict === "rotten") r = `Not right for ${P.phrase}: ${f.reason}`;
      else r = `Fresh for you, but scored lower (${f.score}% fit)`;
      return `<li><a href="#broker-${b.id}">${mark(b.ev.verdict, 20)}<span>${esc(b.name)}</span></a><span>${esc(r)}</span></li>`;
    }).join("");

    const summary = [P.ask, `Starting with ${money0(a.balance)}`, a.monthly ? `Adding ${money0(a.monthly)} a month` : "No regular amount"];
    return `<section class="wrap result">
      <p class="eyebrow">${sampleAnswers ? "Example match. Take the quiz for your own." : "Your match"}</p>
      <h1>Three brokers, one to start with</h1>
      <div class="answers">${summary.map((t) => `<span>${esc(t)}</span>`).join("")}<a href="#match" data-quiz="restart">Change answers</a></div>
      <div class="picks">${cards}</div>
      ${switching}
      <section class="band">
        <h2>After you open the account</h2>
        ${afterList()}
      </section>
      <section class="band">
        <h2>Left out, and why</h2>
        <ul class="leftout">${left}</ul>
      </section>
      <p class="fine">Yearly costs assume ${money0(s.balance)} invested in index funds, ${money0(s.monthly)} added monthly and 2 other trades a year. Fund managers' own charges are the same everywhere and not included.</p>
    </section>`;
  };

  function afterList() {
    return `<ol class="after">
      <li><b>Fund it.</b> Move your starting amount in by bank transfer.</li>
      <li><b>Set up the monthly transfer.</b> Same day each month, straight after payday.</li>
      <li><b>Pick one global index fund.</b> One low-cost fund is enough for most people.</li>
      <li><b>Use your ${esc(C.taxAccount)} first.</b> Gains inside it are tax-free.</li>
      <li><b>Stop checking.</b> Look once a year. Daily checking leads to bad trades.</li>
    </ol>`;
  }

  /* --- broker page --- */
  pages.broker = function (id) {
    const b = BY_ID[id];
    if (!b) return notFound();
    const e = b.ev;
    const s = scenario();
    const cost = yearlyCost(b.fees, s);

    const rottenBox = e.triggers.length ? `<section class="band trigger">
      <h2>Why it is Rotten</h2>
      ${e.triggers.map((tr) => `<div class="trig"><span class="trig-n">Trigger ${D.triggers[tr.type].n}</span><h3>${esc(D.triggers[tr.type].t)}</h3><p>${esc(tr.evidence)}</p><p class="fine">Evidence logged ${fmtDate(tr.d)}. Reviewed by a second analyst and cleared by our lawyers before publication.</p></div>`).join("")}
    </section>` : e.verdict === "rotten" ? `<section class="band trigger"><h2>Why it is Rotten</h2><p>${esc(e.reason)}. No single trigger fired: it simply failed too many of our tests. The full list is below.</p></section>` : "";

    const unratedBox = e.verdict === "unrated" ? `<div class="note">Our last full test of ${esc(b.name)} was on ${fmtDate(b.testedOn)}. Scores expire after 12 months because brokers change fees and terms. A retest is booked. Until then we show no verdict.</div>` : "";

    const fits = PROFILE_IDS.map((pid) => {
      const f = e.fit[pid], P = D.profiles[pid];
      const v = f.verdict;
      return `<div class="fit">${mark(v, 26)}<div><b>${v === "unrated" ? "Not rated" : `${WORD[v]} for ${esc(P.phrase)}`}</b><span>${v === "unrated" ? "" : v === "fresh" ? `Fit score ${f.score}%` : esc(f.reason)}</span></div></div>`;
    }).join("");

    const cats = D.categories.map((c) => {
      const tests = D.tests.filter((t) => t.cat === c.id);
      const fails = tests.filter((t) => e.failed.has(t.id));
      const passes = tests.filter((t) => !e.failed.has(t.id));
      return `<details class="cat"${fails.length ? " open" : ""}>
        <summary><span class="cat-name">${esc(c.name)}</span><span class="cat-bar" aria-hidden="true"><span style="width:${(passes.length / tests.length) * 100}%"></span></span><span class="cat-count">${passes.length}/${tests.length}</span></summary>
        <div class="cat-body">
          ${fails.length ? `<ul class="tl fail">${fails.map((t) => `<li><span class="tid">${t.id}</span>${esc(t.t)}</li>`).join("")}</ul>` : `<p class="fine">No failures in this category.</p>`}
          <ul class="tl pass">${passes.map((t) => `<li><span class="tid">${t.id}</span>${esc(t.t)}</li>`).join("")}</ul>
        </div>
      </details>`;
    }).join("");

    const traps = b.feeTraps.length ? `<div class="traps"><h3>Fee traps</h3><ul>${b.feeTraps.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : "";

    const reviews = b.reviewsList.length ? b.reviewsList.map((r) => `<blockquote class="review"><span class="rev-head">${r.rec ? `<span class="rec yes">Recommends</span>` : `<span class="rec no">Does not recommend</span>`}<span>Verified customer for ${r.months} months · ${fmtDate(r.d)}</span></span><p>${esc(r.t)}</p></blockquote>`).join("") : `<p class="fine">No verified reviews yet.</p>`;

    const history = D.changes.filter((c) => c.id === b.id).map((c) => `<li>${fmtDate(c.d)}: ${WORD[c.from]} to ${WORD[c.to]}. ${esc(c.why)}</li>`).join("");

    return `<section class="broker">
      <div class="wrap broker-head">
        <a class="crumb" href="#best-long-term">All brokers</a>
        <div class="bh-grid">
          <div class="bh-main">
            <div class="bh-title">${mark(e.verdict, 64)}<div><span class="bh-v v-${e.verdict}">${WORD[e.verdict]}</span><h1>${esc(b.name)}</h1></div></div>
            <p class="bh-line">${esc(b.oneLiner)}</p>
            <div class="fits">${fits}</div>
          </div>
          <aside class="bh-side">
            ${scoreBlock(b)}
            <div class="yc"><span class="lbl">Your yearly cost</span><span class="yc-n">${money0(cost.total)}</span><span class="sub">${money0(s.balance)} in ${BUY_LABEL[s.buy].toLowerCase()}, ${money0(s.monthly)} a month. <a href="#bcalc">Change</a></span></div>
            <p class="tested">Last tested ${fmtDate(b.testedOn)}</p>
            ${cta(b)}
            ${paidLine(b)}
          </aside>
        </div>
        ${e.split ? `<div class="note split"><b>Split verdict.</b> Our tests and verified customers disagree by ${Math.abs(e.testScore - e.inv)} points. ${esc(b.splitNote || "")}</div>` : ""}
        ${unratedBox}
      </div>
      <div class="wrap">
        ${rottenBox}
        <div class="two">
          <section class="band"><h2>Who it is for</h2>${b.forWho.length ? `<ul class="ticks">${b.forWho.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="fine">We would not recommend it to anyone right now.</p>`}</section>
          <section class="band"><h2>Who should avoid it</h2>${b.notFor.length ? `<ul class="crosses">${b.notFor.map((t) => `<li>${esc(t)}</li>`).join("")}</ul>` : `<p class="fine">Not assessed until retested.</p>`}</section>
        </div>
        <section class="band" id="bcalc">
          <h2>What it would cost you</h2>
          ${traps}
          ${calcInputs("bc", s)}
          <div id="bc-out">${costBreakdown(b, s)}</div>
        </section>
        <section class="band">
          <h2>What passed and what failed</h2>
          <p class="band-note">${e.verdict === "unrated" ? "Results from our expired test, for reference only." : `${100 - e.failed.size} of 100 passed. Failures are listed first in each category.`} <a href="#methodology">How we test</a></p>
          <div class="cats">${cats}</div>
        </section>
        <section class="band">
          <h2>Verified customer reviews</h2>
          <p class="band-note">${b.reviews.verified.toLocaleString("en-GB")} verified account holders. ${b.reviews.unverified.toLocaleString("en-GB")} unverified comments are kept separately and never counted.</p>
          <div class="reviews">${reviews}</div>
        </section>
        <div class="two">
          <section class="band"><h2>Switching in</h2><p>${esc(b.transferIn)}</p><p>${b.fees.transferOut == null ? "Transfers out: refused." : b.fees.transferOut ? `Transfer-out fee: ${money(b.fees.transferOut)} per holding.` : "Transfer-out fee: none."}</p></section>
          <section class="band"><h2>Regulation</h2><dl class="kv">
            <div><dt>Legal entity</dt><dd>${esc(b.entity)}</dd></div>
            <div><dt>${C.regulator} authorised</dt><dd>${e.failed.has("S01") ? "No" : "Yes"}</dd></div>
            <div><dt>${C.scheme} protection</dt><dd>${e.failed.has("S03") ? "None" : `Up to ${money0(C.schemeLimit)}`}</dd></div>
            <div><dt>Founded</dt><dd>${b.founded}</dd></div>
          </dl></section>
        </div>
        ${b.reply ? `<section class="band"><h2>${esc(b.name)}'s reply</h2><blockquote class="reply">${esc(b.reply)}</blockquote><p class="fine">Brokers can reply in public. They cannot edit, hide or pay to change anything on this page.</p></section>` : ""}
        ${history ? `<section class="band"><h2>Verdict history</h2><ul class="plain">${history}</ul></section>` : ""}
        <p class="fine compare-link"><a href="#compare-${b.id}-${(rankFor("long-term").find((x) => x.id !== b.id) || {}).id}">Compare ${esc(b.name)} with another broker</a></p>
      </div>
    </section>`;
  };

  function costBreakdown(b, s) {
    const c = yearlyCost(b.fees, s);
    const rows = Object.entries(c.parts).filter(([, v]) => v > 0);
    return `<table class="breakdown"><tbody>
      ${rows.map(([k, v]) => `<tr><th scope="row">${k}</th><td>${money(Math.round(v * 100) / 100)}</td></tr>`).join("") || `<tr><th scope="row">Fees</th><td>£0</td></tr>`}
      <tr class="total"><th scope="row">Total a year</th><td>${money0(c.total)}</td></tr>
      <tr><th scope="row">Over 10 years, before growth</th><td>${money0(c.total * 10)}</td></tr>
    </tbody></table>`;
  }

  /* --- lists --- */
  pages.best = function (pid) {
    if (!D.profiles[pid]) pid = "long-term";
    const P = D.profiles[pid];
    const list = rankFor(pid);
    const s = DEFAULT_SCENARIO;
    const out = BROKERS.length - list.length;
    return `<section class="wrap list">
      <p class="eyebrow">${C.name} · ranked by Fit score</p>
      <h1>Best brokers for ${esc(P.phrase)}</h1>
      <div class="tabs" role="tablist">${PROFILE_IDS.map((id) => `<a role="tab" aria-selected="${id === pid}" class="tab${id === pid ? " on" : ""}" href="#best-${id}">${esc(D.profiles[id].name)}</a>`).join("")}<span class="tab off" title="Not covered yet">Active traders (not covered yet)</span></div>
      <p class="band-note">Every broker here is Fresh for ${esc(P.phrase)}. Order is set by score alone. Commission is not an input. Costs at ${money0(s.balance)} plus ${money0(s.monthly)} a month in index funds.</p>
      <div class="rows">${list.map((b, i) => brokerRow(b, { rank: i + 1, pid, scenario: s })).join("")}</div>
      <p class="fine">${out} brokers are not on this list. <a href="#rotten">See which are Rotten and why</a>, or take the <a href="#match">match quiz</a> to see why each was left out for you.</p>
    </section>`;
  };

  /* --- compare --- */
  pages.compare = function (ids) {
    let list = (ids || []).filter((x) => BY_ID[x]).slice(0, 3);
    if (list.length < 2) list = rankFor("long-term").slice(0, 2).map((b) => b.id);
    const bs = list.map((x) => BY_ID[x]);
    const s = scenario();
    const showAll = !!compareAll;
    const yn = (b, id) => (b.ev.failed.has(id) ? "No" : "Yes");
    const rows = [
      ["Verdict", (b) => chip(b.ev.verdict), (b) => b.ev.verdict],
      ["Test Score", (b) => (b.ev.verdict === "unrated" ? "–" : `${b.ev.testScore}%`)],
      ["Investor Score", (b) => pct(b.ev.inv)],
      ...PROFILE_IDS.map((pid) => [`For ${D.profiles[pid].phrase}`, (b) => chip(b.ev.fit[pid].verdict, b.ev.fit[pid].verdict === "fresh" ? `Fresh, ${b.ev.fit[pid].score}%` : WORD[b.ev.fit[pid].verdict]), (b) => b.ev.fit[pid].verdict + b.ev.fit[pid].score]),
      ["Your yearly cost", (b) => `<b>${money0(yearlyCost(b.fees, s).total)}</b>`],
      ["Platform fee", (b) => (b.fees.pct ? `${b.fees.pct}% a year${b.fees.cap ? `, capped at ${money0(b.fees.cap)}` : ""}${b.fees.min ? `, minimum ${money0(b.fees.min)}` : ""}` : b.fees.flat ? `${money(b.fees.flat)} a month` : "None")],
      ["UK share or ETF trade", (b) => money(b.fees.trade)],
      ["Fund trade", (b) => money(b.fees.fund == null ? b.fees.trade : b.fees.fund)],
      ["Monthly plan purchase", (b) => (b.fees.regular == null ? "No monthly plan" : money(b.fees.regular))],
      ["Currency conversion", (b) => `${b.fees.fx}%`],
      ["Transfer-out fee", (b) => (b.fees.transferOut == null ? "Refused" : b.fees.transferOut ? `${money(b.fees.transferOut)} per holding` : "None")],
      [C.taxAccount, (b) => yn(b, "P01")],
      ["SIPP (pension)", (b) => yn(b, "P03")],
      ["Fractional shares", (b) => yn(b, "P06")],
      ["Phone support", (b) => yn(b, "U02")],
      [`${C.scheme} protection`, (b) => (b.ev.failed.has("S03") ? "None" : `Up to ${money0(C.schemeLimit)}`)],
      ...D.categories.map((c) => [`${c.name} tests passed`, (b) => `${b.ev.byCat[c.id].passed}/${b.ev.byCat[c.id].total}`]),
      ["Last tested", (b) => fmtDate(b.testedOn)],
      ["Pays us", (b) => (b.paid ? "Yes" : "No")]
    ];
    const body = rows.map(([label, f, key]) => {
      const vals = bs.map((b) => f(b));
      const keys = bs.map((b) => (key ? key(b) : f(b)));
      const same = keys.every((k) => k === keys[0]);
      if (same && !showAll) return "";
      return `<tr${same ? ' class="same"' : ""}><th scope="row">${esc(label)}</th>${vals.map((v) => `<td>${v}</td>`).join("")}</tr>`;
    }).join("");
    const pickers = [0, 1, 2].map((i) => `<label class="field">Broker ${i + 1}<select data-cmp="${i}"><option value="">${i === 2 ? "Add a third (optional)" : "Choose"}</option>${BROKERS.map((b) => `<option value="${b.id}"${list[i] === b.id ? " selected" : ""}>${esc(b.name)}</option>`).join("")}</select></label>`).join("");
    return `<section class="wrap compare">
      <p class="eyebrow">Compare</p>
      <h1>${bs.map((b) => esc(b.name)).join(" vs ")}</h1>
      <div class="pickers">${pickers}</div>
      <div class="cmp-tools"><label class="toggle"><input type="checkbox" id="cmp-all" ${showAll ? "checked" : ""}> Show rows that are the same</label><span class="fine">Costs at ${money0(s.balance)}, ${money0(s.monthly)} a month, ${BUY_LABEL[s.buy].toLowerCase()}.</span></div>
      <div class="table-scroll"><table class="cmp">
        <thead><tr><th></th>${bs.map((b) => `<th scope="col"><a href="#broker-${b.id}">${mark(b.ev.verdict, 26)}<span>${esc(b.name)}</span></a></th>`).join("")}</tr></thead>
        <tbody>${body}</tbody>
        <tfoot><tr><th></th>${bs.map((b) => `<td>${cta(b, "Open account")}</td>`).join("")}</tr></tfoot>
      </table></div>
    </section>`;
  };
  let compareAll = false;

  /* --- rotten list --- */
  let rottenTab = "rotten";
  pages.rotten = function () {
    const list = BROKERS.filter((b) => b.ev.verdict === "rotten");
    const rows = list.map((b) => {
      const tr = b.ev.triggers[0];
      return `<tr>
        <th scope="row"><a href="#broker-${b.id}">${mark("rotten", 22)}<span>${esc(b.name)}</span></a></th>
        <td>${tr ? `<span class="trig-n">Trigger ${D.triggers[tr.type].n}</span> ` : ""}${esc(b.ev.reason)}</td>
        <td>${tr ? fmtDate(tr.d) : fmtDate(b.testedOn)}</td>
        <td><a href="#broker-${b.id}">Evidence</a></td>
      </tr>`;
    }).join("");
    const flagged = D.flagged.map((f) => `<tr><th scope="row">${esc(f.name)}</th><td>${esc(f.note)}</td><td>${fmtDate(f.d)}</td></tr>`).join("");
    return `<section class="wrap rottenpage">
      <p class="eyebrow">${C.name}</p>
      <h1>The Rotten list</h1>
      <p class="lede">Brokers we tested and would not use, each with the reason and the date of the evidence. We earn nothing from any of them.</p>
      <div class="tabs" role="tablist">
        <button role="tab" class="tab${rottenTab === "rotten" ? " on" : ""}" aria-selected="${rottenTab === "rotten"}" data-rtab="rotten">Rotten brokers (${list.length})</button>
        <button role="tab" class="tab${rottenTab === "flagged" ? " on" : ""}" aria-selected="${rottenTab === "flagged"}" data-rtab="flagged">Regulator warnings (${D.flagged.length})</button>
      </div>
      ${rottenTab === "rotten" ? `<div class="table-scroll"><table class="data"><thead><tr><th>Broker</th><th>Reason</th><th>Evidence date</th><th></th></tr></thead><tbody>${rows}</tbody></table></div>`
        : `<p class="band-note">Firms on the ${esc(C.regulatorLong)} warning list. Most are clones that copy a real broker's name. If someone contacts you first, it is almost always one of these.</p><div class="table-scroll"><table class="data"><thead><tr><th>Name used</th><th>What the regulator says</th><th>Added</th></tr></thead><tbody>${flagged}</tbody></table></div>`}
    </section>`;
  };

  /* --- methodology --- */
  pages.methodology = function () {
    const cats = D.categories.map((c) => {
      const tests = D.tests.filter((t) => t.cat === c.id);
      return `<details class="cat"><summary><span class="cat-name">${esc(c.name)}</span><span class="cat-count">${tests.length} tests · ${tests.length}% of the score</span></summary>
        <div class="cat-body"><ul class="tl">${tests.map((t) => `<li><span class="tid">${t.id}</span>${esc(t.t)}${t.gate ? ' <span class="tag">Safety gate</span>' : ""}${t.trader ? ' <span class="tag">Traders only</span>' : ""}</li>`).join("")}</ul></div></details>`;
    }).join("");
    const weights = `<div class="table-scroll"><table class="data"><thead><tr><th>Category</th><th>Overall</th>${PROFILE_IDS.map((p) => `<th>${esc(D.profiles[p].name)}</th>`).join("")}</tr></thead><tbody>${D.categories.map((c) => `<tr><th scope="row">${esc(c.name)}</th><td>×1</td>${PROFILE_IDS.map((p) => `<td>×${D.profiles[p].weights[c.id]}</td>`).join("")}</tr>`).join("")}</tbody></table></div>`;
    return `<section class="wrap prose">
      <p class="eyebrow">Methodology</p>
      <h1>How we test</h1>
      <p class="lede">An analyst opens a real account at each broker with our money, as an ordinary ${C.name} customer. Over at least 30 days they make a deposit, a buy, a sell, a currency conversion, a support contact on every channel and a withdrawal. Then they run 100 pass/fail tests, and a second analyst checks every failure.</p>
      <h2>The verdicts</h2>
      <div class="table-scroll"><table class="data"><tbody>
        <tr><th scope="row">${chip("top")}</th><td>Test Score 80% or more. Investor Score 70% or more from 200 or more verified reviews. Passes the safety gate. Tested in the last 12 months.</td></tr>
        <tr><th scope="row">${chip("fresh")}</th><td>Test Score 60% or more, and passes the safety gate.</td></tr>
        <tr><th scope="row">${chip("rotten")}</th><td>Test Score under 60%, or any automatic Rotten trigger.</td></tr>
        <tr><th scope="row">${chip("unrated")}</th><td>Not yet tested, or our last test is more than 12 months old.</td></tr>
      </tbody></table></div>
      <p>When the Test Score and Investor Score differ by 25 points or more, the broker page shows a split-verdict note explaining why.</p>
      <h2>Automatic Rotten triggers</h2>
      <p>Any one of these makes a broker Rotten whatever its score. The page then names the trigger and shows the evidence and its date.</p>
      <ol class="triggers">${Object.values(D.triggers).map((t) => `<li>${esc(t.t)}</li>`).join("")}</ol>
      <h2>The 100 tests</h2>
      <p>The number of tests in a category is its weight. Costs and safety make up 45% of the score because they decide most of a customer's outcome.</p>
      <div class="cats">${cats}</div>
      <h2>Fit verdicts</h2>
      <p>The same results, weighted for how you invest. Tests marked "Traders only" carry no weight here. A broker can be Fresh overall and Rotten for one profile, for example a trading app with no monthly plan.</p>
      ${weights}
      <ul class="plain">${PROFILE_IDS.map((p) => `<li><b>${esc(D.profiles[p].name)}:</b> must pass "${esc(TEST[D.profiles[p].required[0].test].t)}" and must not sell leveraged products in the same app.</li>`).join("")}</ul>
      <h2>Verified reviews</h2>
      <ul class="plain">
        <li>Reviewers prove they hold an account with a redacted statement. We keep only a verified flag and delete the document within 30 days.</li>
        <li>Reviewers must have been a customer for at least 90 days.</li>
        <li>The Investor Score counts one answer: would you recommend this broker to a friend? Yes or no.</li>
        <li>Losing money on an investment is not a broker failure and is moderated out. "They would not let me withdraw" stays in.</li>
        <li>A review counts for 24 months. Unverified comments are kept apart and never counted.</li>
      </ul>
      <h2>Keeping it current</h2>
      <p>Each broker is fully retested once a year. A fee change, ownership change, regulatory action, or a 15-point fall in Investor Score over 90 days brings a partial retest within 30 days. After 12 months without a retest, a verdict turns to Not rated on its own.</p>
    </section>`;
  };

  /* --- money --- */
  pages.money = function () {
    const rows = BROKERS.slice().sort((a, z) => a.name.localeCompare(z.name)).map((b) => `<tr><th scope="row"><a href="#broker-${b.id}">${esc(b.name)}</a></th><td>${chip(b.ev.verdict)}</td><td>${b.paid ? "Yes, per funded account" : b.formerlyPaid ? "No. Deal ended when it turned Rotten." : "No"}</td></tr>`).join("");
    return `<section class="wrap prose">
      <p class="eyebrow">Independence</p>
      <h1>How we make money</h1>
      <p class="lede">Some brokers pay us a fee when you open and fund an account through us. Everything below exists to stop that money reaching a score.</p>
      <div class="stat"><span class="stat-n">${D.money.clicksToUnpaid}%</span><span>of the people we sent to a broker in ${esc(D.money.quarter)} went to one that pays us nothing.</span></div>
      <h2>The rules we keep</h2>
      <ol class="rules">
        <li><b>No link to a Rotten broker.</b> When a broker turns Rotten, its button is removed and its affiliate deal ends.</li>
        <li><b>Rank by score only.</b> Commission is not an input to any list, quiz result or sort order. The scoring system cannot read commercial data.</li>
        <li><b>One commission rate where we can.</b> Where a broker pays more than others, we say so.</li>
        <li><b>Every broker page says whether we are paid</b>, next to the button.</li>
        <li><b>Brokers that pay nothing get full coverage.</b> If the best pick for you pays us nothing, it still comes first.</li>
        <li><b>Analysts never meet the partnerships team</b> and never see revenue by broker.</li>
        <li><b>Brokers see nothing early.</b> They get 5 business days to check facts on fees and regulation. Nothing else is negotiable.</li>
        <li><b>Analysts don't review firms they hold shares in.</b></li>
      </ol>
      <h2>Who pays us</h2>
      <div class="table-scroll"><table class="data"><thead><tr><th>Broker</th><th>Verdict</th><th>Pays us</th></tr></thead><tbody>${rows}</tbody></table></div>
      <h2>What we never sell</h2>
      <p>Sponsored placements, featured slots, paid badges and broker display adverts. We also never sell anything you type into the quiz.</p>
    </section>`;
  };

  /* --- corrections --- */
  pages.corrections = function () {
    const ch = D.changes.map((c) => `<tr><td>${fmtDate(c.d)}</td><th scope="row"><a href="#broker-${c.id}">${esc(BY_ID[c.id].name)}</a></th><td>${chip(c.from)} → ${chip(c.to)}</td><td>${esc(c.why)}</td></tr>`).join("");
    const co = D.corrections.map((c) => `<tr><td>${fmtDate(c.d)}</td><th scope="row"><a href="#broker-${c.id}">${esc(BY_ID[c.id].name)}</a></th><td>${esc(c.what)}</td><td>${c.days} business day${c.days > 1 ? "s" : ""}</td></tr>`).join("");
    return `<section class="wrap prose wide">
      <p class="eyebrow">Accountability</p>
      <h1>Changes and corrections</h1>
      <p class="lede">Every verdict change and every mistake we have made, with the reason. We correct errors within 2 business days.</p>
      <h2>Verdict changes</h2>
      <div class="table-scroll"><table class="data"><thead><tr><th>Date</th><th>Broker</th><th>Change</th><th>Why</th></tr></thead><tbody>${ch}</tbody></table></div>
      <h2>Corrections</h2>
      <div class="table-scroll"><table class="data"><thead><tr><th>Date</th><th>Broker</th><th>What we got wrong</th><th>Fixed in</th></tr></thead><tbody>${co}</tbody></table></div>
    </section>`;
  };

  /* --- calculator --- */
  pages.calculator = function () {
    const s = scenario();
    return `<section class="wrap calcpage">
      <p class="eyebrow">Real cost calculator</p>
      <h1>What each broker would charge you</h1>
      <p class="lede">Every fee that applies to how you invest, in pounds a year. Fund managers' own charges are the same everywhere, so they are left out.</p>
      ${calcInputs("cc", s)}
      <div id="cc-out">${costTable(s)}</div>
    </section>`;
  };
  function costTable(s) {
    const list = rated().map((b) => ({ b, c: yearlyCost(b.fees, s).total })).sort((x, y) => x.c - y.c);
    const cheapestFresh = list.find((x) => isFresh(x.b));
    return `<div class="table-scroll"><table class="data costs"><thead><tr><th>Broker</th><th>Verdict</th><th class="r">Per year</th><th class="r">Over 10 years</th><th class="r">Extra vs cheapest Fresh</th></tr></thead><tbody>
      ${list.map(({ b, c }) => `<tr class="${b.ev.verdict === "rotten" ? "dim" : ""}"><th scope="row"><a href="#broker-${b.id}">${esc(b.name)}</a></th><td>${chip(b.ev.verdict)}</td><td class="r">${money0(c)}</td><td class="r">${money0(c * 10)}</td><td class="r">${cheapestFresh && c > cheapestFresh.c ? `+${money0((c - cheapestFresh.c) * 10)}` : "–"}</td></tr>`).join("")}
    </tbody></table></div>
    <p class="fine">10-year figures hold today's balance and fees flat and ignore growth, so real gaps are larger. Rotten brokers are shown for reference. Cheap is no use if you cannot get your money out.</p>`;
  }

  function notFound() {
    return `<section class="wrap prose"><h1>We can't find that page</h1><p><a href="#home">Back to the start</a></p></section>`;
  }

  /* ---------- modal ---------- */
  function openModal(id) {
    const b = BY_ID[id];
    const m = document.getElementById("modal");
    m.innerHTML = `<div class="modal-card" role="dialog" aria-modal="true" aria-labelledby="m-title">
      <button class="modal-x" data-close aria-label="Close">×</button>
      <p class="eyebrow">Sample site</p>
      <h2 id="m-title">This would take you to ${esc(b.name)}</h2>
      <p>${esc(b.name)} is fictional, so there is no sign-up page. On the live site you would go to the broker's own form in a new tab. ${b.paid ? "We would earn a commission once you fund the account." : "We earn nothing from this broker."}</p>
      <h3>Once you've opened it</h3>
      ${afterList()}
      <button class="btn" data-close>Done</button>
    </div>`;
    m.hidden = false;
    m.querySelector(".modal-card .btn").focus();
  }
  function closeModal() { document.getElementById("modal").hidden = true; }

  /* ---------- router ---------- */
  function route() {
    const h = (location.hash || "#home").slice(1) || "home";
    let html, nav = h;
    if (h.startsWith("broker-")) { html = pages.broker(h.slice(7)); nav = "best"; }
    else if (h.startsWith("best-")) { html = pages.best(h.slice(5)); nav = "best"; }
    else if (h.startsWith("compare")) { html = pages.compare(h.split("-").slice(1)); nav = "compare"; }
    else if (h === "match") { html = pages.match(); }
    else if (h === "result") { html = pages.result(); nav = "match"; }
    else if (pages[h] && typeof pages[h] === "function" && !["broker", "best", "compare"].includes(h)) html = pages[h]();
    else html = notFound();
    closeModal();
    const main = document.getElementById("main");
    main.innerHTML = html;
    document.querySelectorAll(".nav a").forEach((a) => a.classList.toggle("on", a.dataset.nav === nav));
    const titles = { home: "BrokerFresh", match: "Find my broker", result: "Your match", rotten: "The Rotten list", methodology: "How we test", money: "How we make money", corrections: "Changes and corrections", calculator: "Real cost calculator" };
    const b = h.startsWith("broker-") && BY_ID[h.slice(7)];
    document.title = b ? `${b.name}: ${WORD[b.ev.verdict]} · BrokerFresh` : (titles[h] ? `${titles[h]} · BrokerFresh` : "BrokerFresh");
    if (!routeKeepScroll) window.scrollTo(0, 0);
    routeKeepScroll = false;
    const q = document.getElementById("q");
    if (q) wireSearch(q);
  }
  let routeKeepScroll = false;
  function rerender() { routeKeepScroll = true; route(); }

  function wireSearch(q) {
    const out = document.getElementById("q-results");
    const show = () => {
      const t = q.value.trim().toLowerCase();
      if (!t) { out.hidden = true; return; }
      const hits = BROKERS.filter((b) => b.name.toLowerCase().includes(t)).slice(0, 6);
      out.innerHTML = hits.length
        ? hits.map((b) => `<a href="#broker-${b.id}">${mark(b.ev.verdict, 22)}<span>${esc(b.name)}</span><small>${WORD[b.ev.verdict]}${b.ev.verdict === "unrated" ? "" : ` · ${b.ev.testScore}%`}</small></a>`).join("")
        : `<p>No broker called "${esc(q.value)}" in our tests yet. If someone contacted you about it, check the <a href="#rotten">regulator warnings</a>.</p>`;
      out.hidden = false;
    };
    q.addEventListener("input", show);
    q.addEventListener("keydown", (ev) => {
      if (ev.key === "Enter") { const a = out.querySelector("a"); if (a) location.hash = a.getAttribute("href"); }
      if (ev.key === "Escape") { q.value = ""; out.hidden = true; }
    });
  }

  /* ---------- events ---------- */
  document.addEventListener("click", (ev) => {
    const t = ev.target.closest("[data-open],[data-close],[data-ans],[data-quiz],[data-rtab]");
    if (!t) { if (ev.target.id === "modal") closeModal(); return; }
    if (t.hasAttribute("data-open")) { ev.preventDefault(); openModal(t.dataset.open); }
    else if (t.hasAttribute("data-close")) closeModal();
    else if (t.hasAttribute("data-ans")) {
      quiz.a[t.dataset.ans] = JSON.parse(t.dataset.val);
      if (t.dataset.ans === "own" && quiz.a.own !== "broker") delete quiz.a.current;
      rerender();
    } else if (t.dataset.quiz === "back") { quiz.step = Math.max(0, quiz.step - 1); rerender(); }
    else if (t.dataset.quiz === "next") {
      if (quiz.step < Q.length - 1) { quiz.step++; route(); }
      else {
        const a = { goal: quiz.a.goal, balance: quiz.a.start, monthly: quiz.a.monthly, own: quiz.a.own, current: quiz.a.current };
        quiz.done = a;
        store.set("answers", a);
        location.hash = "#result";
      }
    } else if (t.dataset.quiz === "restart") { quiz = { step: 0, a: {} }; }
    else if (t.hasAttribute("data-rtab")) { rottenTab = t.dataset.rtab; rerender(); }
  });

  document.addEventListener("change", (ev) => {
    const t = ev.target;
    if (t.id === "cur-broker") { quiz.a.current = t.value || undefined; rerender(); }
    else if (t.matches("[data-cmp]")) {
      const sels = [...document.querySelectorAll("[data-cmp]")].map((s) => s.value).filter(Boolean);
      const uniq = [...new Set(sels)];
      location.hash = `#compare-${uniq.join("-")}`;
    } else if (t.id === "cmp-all") { compareAll = t.checked; rerender(); }
  });

  document.addEventListener("input", (ev) => {
    const box = ev.target.closest("[data-calc]");
    if (!box) return;
    const prefix = box.dataset.calc;
    const s = readCalc(prefix);
    if (prefix === "bc") {
      const id = location.hash.slice(8);
      document.getElementById("bc-out").innerHTML = costBreakdown(BY_ID[id], s);
    } else if (prefix === "cc") {
      document.getElementById("cc-out").innerHTML = costTable(s);
    }
  });

  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeModal(); });
  window.addEventListener("hashchange", route);

  // Expose the engine for tests and for the console.
  window.BrokerFresh = { BROKERS, evaluate, yearlyCost, rankFor };
  route();
})();
