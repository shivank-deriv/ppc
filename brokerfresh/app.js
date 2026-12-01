/* BrokerFresh v2. One question, one answer, one number, one button. */
(function () {
  "use strict";
  const D = window.BF;
  const C = D.country;
  const COPY = D.copy || {};
  const TODAY = new Date();
  const TEST = Object.fromEntries(D.tests.map((t) => [t.id, t]));
  const PROFILE_IDS = Object.keys(D.profiles);

  /* ---------- helpers ---------- */
  const esc = (s) => String(s == null ? "" : s).replace(/[&<>"']/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));
  const gbp0 = new Intl.NumberFormat("en-GB", { style: "currency", currency: C.currency, maximumFractionDigits: 0 });
  const gbp2 = new Intl.NumberFormat("en-GB", { style: "currency", currency: C.currency, minimumFractionDigits: 2, maximumFractionDigits: 2 });
  const money = (n) => (n == null ? "–" : n % 1 !== 0 && Math.abs(n) < 100 ? gbp2.format(n) : gbp0.format(n));
  const money0 = (n) => gbp0.format(Math.round(n));
  const MONTHS = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const parseDate = (s) => { const [y, m, d] = s.split("-").map(Number); return new Date(y, m - 1, d); };
  const fmtDate = (s) => { const d = parseDate(s); return `${d.getDate()} ${MONTHS[d.getMonth()]} ${d.getFullYear()}`; };
  const daysSince = (s) => Math.floor((TODAY - parseDate(s)) / 86400000);
  function fnv(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
  const store = {
    get(k) { try { const v = localStorage.getItem("bf2:" + k); return v ? JSON.parse(v) : null; } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem("bf2:" + k, JSON.stringify(v)); } catch (e) { /* storage unavailable */ } }
  };

  /* ---------- scoring engine (unchanged from v1) ---------- */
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
    const expired = daysSince(b.testedOn) > 365;
    const gateFails = D.tests.filter((t) => t.gate && failed.has(t.id));
    const triggers = b.triggers || [];
    let verdict, reason;
    if (expired) { verdict = "unrated"; reason = `We last tested it on ${fmtDate(b.testedOn)}, more than a year ago`; }
    else if (triggers.length) { verdict = "rotten"; reason = D.triggers[triggers[0].type].t; }
    else if (gateFails.length) { verdict = "rotten"; reason = `It failed our safety check: ${gateFails[0].t.toLowerCase()}`; }
    else if (testScore < 60) { verdict = "rotten"; reason = `It failed ${100 - passed} of our 100 tests, mostly on cost`; }
    else { verdict = "fresh"; reason = `Passed ${passed} of our 100 tests`; }
    const fit = {};
    PROFILE_IDS.forEach((pid) => { fit[pid] = fitFor(b, pid, failed, verdict); });
    const split = inv != null && Math.abs(testScore - inv) >= 25;
    return { failed, passed, testScore, inv, verdict, reason, expired, fit, split, triggers };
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
    if (verdict !== "fresh") return { score, ok: false, reason: verdict === "unrated" ? "Not tested recently" : "Rotten for everyone" };
    if (p.excludeLeveraged && b.leveraged) return { score, ok: false, reason: "It sells risky leveraged products in the same app" };
    const miss = p.required.find((r) => failed.has(r.test));
    if (miss) return { score, ok: false, reason: miss.reason };
    if (score < 60) return { score, ok: false, reason: "It failed too many of the tests that matter to you" };
    return { score, ok: true, reason: "" };
  }

  const BROKERS = D.brokers.map((b) => Object.assign({}, b, { ev: evaluate(b), copy: COPY[b.id] || { good: [], bad: [], alt: "" } }));
  const BY_ID = Object.fromEntries(BROKERS.map((b) => [b.id, b]));

  // Order is set by test results and your own costs. Commission is never an input.
  // Brokers within 5 points of the best score are treated as equally good,
  // and the cheapest of those for your answers comes first.
  const TIE_WINDOW = 5;
  function rankFor(pid, s) {
    const fresh = BROKERS.filter((b) => b.ev.fit[pid].ok).sort((a, z) => z.ev.fit[pid].score - a.ev.fit[pid].score || a.name.localeCompare(z.name));
    if (!s || !fresh.length) return fresh;
    const top = fresh[0].ev.fit[pid].score;
    const lead = fresh.filter((b) => b.ev.fit[pid].score >= top - TIE_WINDOW).sort((a, z) => yearlyCost(a.fees, s).total - yearlyCost(z.fees, s).total);
    return lead.concat(fresh.filter((b) => !lead.includes(b)));
  }

  /* ---------- cost model ---------- */
  function yearlyCost(f, s) {
    const avg = s.balance + s.monthly * 6;
    let platform = (avg * f.pct) / 100;
    if (f.cap != null) platform = Math.min(platform, f.cap);
    platform = Math.max(platform, f.min || 0);
    const account = (f.flat || 0) * 12;
    const per = f.fund == null ? f.trade : f.fund;
    const regular = s.monthly > 0 ? 12 * (f.regular == null ? per : f.regular) : 0;
    const dealing = 2 * per;
    const total = platform + account + regular + dealing;
    return { total, parts: [["Platform fee", platform], ["Account fee", account], ["Monthly purchases", regular], ["Two other trades", dealing]] };
  }

  /* ---------- the three questions ---------- */
  const QUESTIONS = [
    { key: "goal", label: "I'm", opts: [["first-timer", "New to investing"], ["long-term", "Investing monthly for the long run"]] },
    { key: "start", label: "Starting with", opts: [[500, "Under £1k"], [5000, "£1k–10k"], [25000, "£10k–50k"], [75000, "£50k+"]] },
    { key: "monthly", label: "Adding each month", opts: [[0, "Nothing"], [50, "£50"], [200, "£200"], [500, "£500+"]] }
  ];
  let ans = Object.assign({ goal: "first-timer", start: 5000, monthly: 200 }, store.get("answers") || {});
  const scen = () => ({ balance: ans.start, monthly: ans.monthly });
  const costOf = (b) => yearlyCost(b.fees, scen()).total;
  const scenText = () => `${ans.start === 500 ? "under £1,000" : money0(ans.start)} invested${ans.monthly ? `, plus ${money0(ans.monthly)} a month` : ""}`;

  /* ---------- verdict marks ---------- */
  const LEAF = "M16 7.5C11.6 10.6 10.7 16.4 16 23.5C21.3 16.4 20.4 10.6 16 7.5Z";
  function mark(v, size) {
    const s = size || 24;
    if (v === "rotten") {
      return `<svg class="mark" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="var(--rotten)"/><g transform="rotate(150 16 16)"><path d="${LEAF}" fill="var(--on-verdict)"/></g></svg>`;
    }
    if (v === "unrated") {
      return `<svg class="mark" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="14.5" fill="none" stroke="var(--unrated)" stroke-width="2" stroke-dasharray="4 3"/><path d="${LEAF}" fill="none" stroke="var(--unrated)" stroke-width="1.8"/></svg>`;
    }
    return `<svg class="mark" width="${s}" height="${s}" viewBox="0 0 32 32" aria-hidden="true"><circle cx="16" cy="16" r="16" fill="var(--fresh)"/><path d="${LEAF}" fill="var(--on-verdict)"/></svg>`;
  }
  const WORD = { fresh: "Fresh", rotten: "Rotten", unrated: "Not tested recently", top: "Fresh" };
  const vword = (v) => `<span class="vw v-${v}">${WORD[v]}</span>`;

  const paidLine = (b) => (b.paid ? "They pay us if you sign up. That never changes a verdict." : "We earn £0 from this one. (Our accountant hates that.)");

  /* ---------- home ---------- */
  function home() {
    return `
    <section class="hero">
      <div class="wrap hero-grid">
        <div class="ask">
          <h1>We gave ${BROKERS.length} brokers our money. Then we tried to get it back.</h1>
          <p class="lede">${BROKERS.filter((b) => b.ev.verdict === "rotten").length} of them we'd never use again. Answer three questions and we'll tell you the one to pick.</p>
          <div class="qs">${QUESTIONS.map((q) => `
            <div class="q" role="radiogroup" aria-label="${esc(q.label)}">
              <span class="q-l">${esc(q.label)}</span>
              <div class="seg">${q.opts.map(([v, t]) => `<button role="radio" aria-checked="${ans[q.key] === v}" class="${ans[q.key] === v ? "on" : ""}" data-q="${q.key}" data-v="${esc(JSON.stringify(v))}">${esc(t)}</button>`).join("")}</div>
            </div>`).join("")}
          </div>
          <details class="notuk"><summary>Not in the ${C.code}?</summary><p>We only cover ${C.name} residents so far. Wherever you live, check a broker is on your national regulator's register before you send it money.</p></details>
        </div>
        <div class="answer" id="answer" aria-live="polite">${answerCard()}</div>
      </div>
    </section>

    <section class="wrap check" id="check">
      <h2>Already have a broker? Find out if it's rotten.</h2>
      <p class="sub">Type its name. We'll tell you if you should stay or go.</p>
      <div class="search">
        <label for="q" class="vh">Your broker's name</label>
        <input id="q" type="search" placeholder="Type your broker's name" autocomplete="off">
        <div class="results" id="q-results" hidden></div>
      </div>
    </section>

    <section class="wrap all" id="all">${allList()}</section>

    <section class="wrap promise">
      <p><b>Yes, some brokers pay us.</b> Here's the catch: they can't buy a verdict. Rotten brokers get no link at all. Our top pick for most people pays us nothing. And ${D.money.clicksToUnpaid}% of the people we sent anywhere last quarter went to a broker that pays us zero. <a href="#money">Read our rules</a> · <a href="#methodology">See how we test</a></p>
    </section>`;
  }

  function answerCard() {
    const ranked = rankFor(ans.goal, scen());
    const best = ranked[0];
    const alts = ranked.slice(1).filter((b) => b.copy.alt).slice(0, 2);
    const e = best.ev;
    const rated = BROKERS.filter((b) => b.ev.verdict !== "unrated");
    const avg = rated.reduce((t, b) => t + costOf(b), 0) / rated.length;
    const gap = avg - costOf(best);
    return `<article class="card">
      <p class="card-k">Pick this one</p>
      <div class="card-who">${mark("fresh", 44)}<h2>${esc(best.name)}</h2></div>
      <p class="card-cost"><span class="big">${money0(costOf(best))}</span> <span>a year</span></p>
      <p class="card-scen">in fees, for ${esc(scenText())}</p>
      ${gap > 0 ? `<p class="card-gap">The average broker we tested would take <b>${money0(gap * 10)}</b> more off you over 10 years.</p>` : ""}
      <p class="card-why">${esc(best.copy.receipt || best.oneLiner)}</p>
      <div class="card-act"><button class="btn" data-open="${best.id}">Sign up with ${esc(best.name)}</button><a href="#broker-${best.id}">Show me the proof</a></div>
      <p class="card-proof">${e.passed}/100 on our tests${e.inv != null ? ` · ${e.inv}% of customers would recommend it` : ""}</p>
      <p class="card-paid">${paidLine(best)}</p>
      ${alts.length ? `<div class="alts"><p class="card-k">Not feeling it?</p>${alts.map((b) => `<a class="alt" href="#broker-${b.id}"><span class="alt-q">${esc(b.copy.alt)}</span><span class="alt-a">${esc(b.name)} <span class="alt-c">${money0(costOf(b))}/yr</span></span></a>`).join("")}</div>` : ""}
    </article>`;
  }

  function allList() {
    const ranked = rankFor(ans.goal, scen());
    const rankedIds = new Set(ranked.map((b) => b.id));
    const freshOther = BROKERS.filter((b) => b.ev.verdict === "fresh" && !rankedIds.has(b.id));
    const rotten = BROKERS.filter((b) => b.ev.verdict === "rotten");
    const unrated = BROKERS.filter((b) => b.ev.verdict === "unrated");
    const P = D.profiles[ans.goal];
    const row = (b, note, showCost) => `<a class="li" href="#broker-${b.id}">
      ${mark(b.ev.verdict, 28)}
      <span class="li-main"><span class="li-name">${esc(b.name)}</span><span class="li-note">${esc(note)}</span></span>
      ${showCost ? `<span class="li-cost">${money0(costOf(b))}<small>/yr</small></span>` : ""}
    </a>`;
    return `
      <div class="all-head"><h2>Every broker we tested. Nobody paid to be on this list.</h2><p class="sub">Fees are for ${esc(scenText())}. Ranked for ${esc(P.phrase)}.</p></div>
      <div class="group">
        <h3>${vword("fresh")} <span class="n">${ranked.length + freshOther.length}</span></h3>
        <div class="lis">
          ${ranked.map((b) => row(b, b.oneLiner, true)).join("")}
          ${freshOther.map((b) => row(b, `Fresh, but not for ${P.phrase}: ${b.ev.fit[ans.goal].reason.toLowerCase()}`, true)).join("")}
        </div>
      </div>
      <div class="group">
        <h3>${vword("rotten")} <span class="n">${rotten.length}</span> <a href="#rotten">Scam warnings</a></h3>
        <div class="lis">${rotten.map((b) => row(b, b.copy.rotten || b.ev.reason, false)).join("")}</div>
      </div>
      ${unrated.length ? `<div class="group"><h3>${vword("unrated")} <span class="n">${unrated.length}</span></h3><div class="lis">${unrated.map((b) => row(b, "No verdict until we test it again", false)).join("")}</div></div>` : ""}`;
  }

  /* ---------- broker page ---------- */
  function brokerPage(id) {
    const b = BY_ID[id];
    if (!b) return notFound();
    const e = b.ev;
    const v = e.verdict;
    const best = rankFor(ans.goal, scen())[0];
    const cost = costOf(b);

    let side;
    const fitMe = e.fit[ans.goal];
    if (v === "fresh" && !fitMe.ok) {
      side = `<p class="side-stop">Good broker. Wrong for you.</p>
        <p class="side-reason">You told us you're ${ans.goal === "first-timer" ? "new to investing" : "investing monthly for the long run"}. ${esc(fitMe.reason)}.</p>
        <a class="btn wide" href="#broker-${best.id}">See ${esc(best.name)} instead</a>
        <button class="linkish" data-open="${b.id}">Open an account anyway</button>
        <p class="card-paid">${paidLine(b)}</p>`;
    } else if (v === "fresh") {
      side = `<p class="side-cost"><span class="big">${money0(cost)}</span> a year</p>
        <p class="side-scen">in fees, for ${esc(scenText())}. <a href="#home">Change</a></p>
        <button class="btn wide" data-open="${b.id}">Sign up with ${esc(b.name)}</button>
        <p class="card-paid">${paidLine(b)}</p>`;
    } else if (v === "rotten") {
      side = `<p class="side-stop">Don't open an account.</p>
        <p class="side-reason">${BROKERS.filter((x) => x.ev.verdict === "fresh").length} brokers passed our tests. This wasn't one of them.</p>
        <a class="btn wide" href="#broker-${best.id}">See ${esc(best.name)} instead</a>
        <p class="card-paid">We earn nothing from Rotten brokers. Their links are removed.</p>`;
    } else {
      side = `<p class="side-stop">No verdict right now.</p>
        <p class="side-reason">${esc(e.reason)}. Brokers change fees and terms, so we don't show old verdicts.</p>
        <a class="btn wide ghost" href="#home">See brokers we tested this year</a>`;
    }

    // Should you move? Shown when this isn't the best choice for the visitor.
    let move = "";
    if (b.id !== best.id && v !== "unrated") {
      const save = cost - costOf(best);
      if (v === "rotten") {
        const out = b.fees.transferOut == null ? `It won't transfer your investments out, so ask ${esc(b.name)} in writing for a transfer and keep the reply.` : b.fees.transferOut ? `It charges ${money(b.fees.transferOut)} per holding to leave. Ask ${esc(best.name)} whether it refunds exit fees.` : "Moving out is free.";
        move = `<div class="move bad"><b>Already have an account here? Move it.</b> ${esc(best.name)} is Fresh and costs ${money0(costOf(best))} a year for you. ${out}</div>`;
      } else if (save >= 50) {
        move = `<div class="move"><b>You're leaving ${money0(save)} a year on the table.</b> ${esc(best.name)} is the better fit for ${esc(D.profiles[ans.goal].phrase)}. <a href="#compare-${b.id}-${best.id}">Compare the two</a></div>`;
      } else if (b.ev.fit[ans.goal].ok) {
        move = `<div class="move good"><b>Already here? Stay.</b> Switching to ${esc(best.name)} saves under £50 a year. Not worth the paperwork.</div>`;
      }
    }

    const fl = PROFILE_IDS.map((pid) => e.fit[pid]);
    const fits = v !== "fresh" ? "" : fl.every((f) => !f.ok && f.reason === fl[0].reason)
      ? `<li class="no wide"><span>${PROFILE_IDS.map((pid) => D.profiles[pid].name).join(" and ")}</span><b>Not a good fit: ${esc(fl[0].reason.toLowerCase())}</b></li>`
      : PROFILE_IDS.map((pid) => { const f = e.fit[pid]; return `<li class="${f.ok ? "ok" : "no"}"><span>${esc(D.profiles[pid].name)}</span><b>${f.ok ? "Good fit" : esc(f.reason)}</b></li>`; }).join("");

    const good = b.copy.good.length ? `<div class="gb"><h3>The good</h3><ul class="ticks">${b.copy.good.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : "";
    const bad = b.copy.bad.length ? `<div class="gb"><h3>${good ? "The catch" : "What we found"}</h3><ul class="crosses">${b.copy.bad.map((t) => `<li>${esc(t)}</li>`).join("")}</ul></div>` : "";

    return `<section class="broker">
      <div class="wrap">
        <a class="back" href="#home">All brokers</a>
        <div class="bh">
          <div class="bh-main">
            <div class="bh-verdict">${mark(v, 72)}<span class="bh-word v-${v}">${WORD[v]}</span></div>
            <h1>${esc(b.name)}</h1>
            <p class="bh-line">${esc(v === "rotten" && b.copy.rotten ? b.copy.rotten : b.oneLiner)}</p>
            ${b.copy.receipt && v === "fresh" ? `<p class="receipt"><b>What happened when we tried it:</b> ${esc(b.copy.receipt)}</p>` : ""}
            <p class="bh-proof">${v === "unrated" ? `Last tested ${fmtDate(b.testedOn)}` : `Passed ${e.passed} of 100 tests${e.inv != null ? ` · ${e.inv}% of ${b.reviews.verified.toLocaleString("en-GB")} verified customers recommend it` : ""} · Tested ${fmtDate(b.testedOn)}`}</p>
            ${e.split && b.splitNote ? `<p class="split"><b>Our tests and its customers disagree.</b> ${esc(b.splitNote || "")}</p>` : ""}
          </div>
          <aside class="bh-side">${side}</aside>
        </div>
        ${move}
        ${good || bad ? `<div class="gbs">${good}${bad}</div>` : ""}
        ${fits ? `<ul class="fits">${fits}</ul>` : ""}
        <div class="details">
          <h2>The receipts</h2>
          ${e.triggers.map((tr) => `<details open><summary>Why it's Rotten</summary><div class="dbody"><p>${esc(tr.evidence)}</p><p class="fine">Evidence logged ${fmtDate(tr.d)}, checked by a second analyst and by our lawyers before publishing. This is automatic Rotten rule ${D.triggers[tr.type].n} of 7.</p></div></details>`).join("")}
          <details><summary>Fees <span>${money0(cost)} a year for you</span></summary><div class="dbody">${feeDetail(b)}</div></details>
          <details><summary>Our 100 tests <span>${e.passed} passed</span></summary><div class="dbody">${testDetail(b)}</div></details>
          <details><summary>What customers say <span>${b.reviews.verified.toLocaleString("en-GB")} verified</span></summary><div class="dbody">${reviewDetail(b)}</div></details>
          <details><summary>Safety <span>${e.failed.has("S01") ? "Not authorised" : `${C.regulator} authorised`}</span></summary><div class="dbody"><dl class="kv">
            <div><dt>Company</dt><dd>${esc(b.entity)}</dd></div>
            <div><dt>Authorised by the ${C.regulator}</dt><dd>${e.failed.has("S01") ? "No" : "Yes"}</dd></div>
            <div><dt>${C.scheme} protection</dt><dd>${e.failed.has("S03") ? "None" : `Up to ${money0(C.schemeLimit)}`}</dd></div>
            <div><dt>Founded</dt><dd>${b.founded}</dd></div></dl></div></details>
          <details><summary>Moving in or out</summary><div class="dbody"><p>${esc(b.transferIn)}</p><p>${b.fees.transferOut == null ? "Transfers out: refused." : b.fees.transferOut ? `Leaving costs ${money(b.fees.transferOut)} per holding.` : "Leaving is free."}</p></div></details>
          ${b.reply ? `<details><summary>${esc(b.name)}'s reply</summary><div class="dbody"><blockquote class="reply">${esc(b.reply)}</blockquote><p class="fine">Brokers can reply in public. They can't edit, hide or pay to change anything here.</p></div></details>` : ""}
          ${D.changes.some((c) => c.id === b.id) ? `<details><summary>Verdict history</summary><div class="dbody"><ul class="plain">${D.changes.filter((c) => c.id === b.id).map((c) => `<li>${fmtDate(c.d)}: ${WORD[c.from]} to ${WORD[c.to]}. ${esc(c.why)}</li>`).join("")}</ul></div></details>` : ""}
        </div>
        <p class="cmp-link"><a href="#compare-${b.id}-${(b.id === best.id ? rankFor(ans.goal, scen())[1] : best).id}">Compare ${esc(b.name)} with another broker</a></p>
      </div>
    </section>`;
  }

  function feeDetail(b) {
    const f = b.fees, c = yearlyCost(f, scen());
    const traps = b.feeTraps.length ? `<div class="traps">${b.feeTraps.map((t) => `<p>${esc(t)}</p>`).join("")}</div>` : "";
    return `${traps}
      <table class="tbl"><tbody>
        ${c.parts.filter(([, v]) => v > 0).map(([k, v]) => `<tr><th>${k}</th><td>${money(Math.round(v * 100) / 100)}</td></tr>`).join("")}
        <tr class="tot"><th>Total a year, for you</th><td>${money0(c.total)}</td></tr>
      </tbody></table>
      <table class="tbl"><tbody>
        <tr><th>Platform fee</th><td>${f.pct ? `${f.pct}% a year${f.cap ? `, max ${money0(f.cap)}` : ""}${f.min ? `, min ${money0(f.min)}` : ""}` : f.flat ? `${money(f.flat)} a month` : "None"}</td></tr>
        <tr><th>Share or ETF trade</th><td>${money(f.trade)}</td></tr>
        <tr><th>Fund trade</th><td>${money(f.fund == null ? f.trade : f.fund)}</td></tr>
        <tr><th>Monthly purchase</th><td>${f.regular == null ? "No monthly plan" : money(f.regular)}</td></tr>
        <tr><th>Currency conversion</th><td>${f.fx}%</td></tr>
      </tbody></table>
      <p class="fine">Fund managers' own charges are the same wherever you buy, so they're left out.</p>`;
  }

  function testDetail(b) {
    const e = b.ev;
    return D.categories.map((c) => {
      const tests = D.tests.filter((t) => t.cat === c.id);
      const fails = tests.filter((t) => e.failed.has(t.id));
      return `<div class="tcat"><p class="tcat-h"><b>${esc(c.name)}</b><span>${tests.length - fails.length} of ${tests.length}</span></p>
        ${fails.length ? `<ul class="crosses small">${fails.map((t) => `<li>${esc(t.t)}</li>`).join("")}</ul>` : `<p class="fine">Passed everything.</p>`}</div>`;
    }).join("") + `<p class="fine"><a href="#methodology">See all 100 tests and how we run them</a></p>`;
  }

  function reviewDetail(b) {
    const list = b.reviewsList.length ? b.reviewsList.map((r) => `<blockquote class="review"><p>${esc(r.t)}</p><footer>${r.rec ? "Recommends" : "Doesn't recommend"} · customer for ${r.months} months · ${fmtDate(r.d)}</footer></blockquote>`).join("") : `<p class="fine">No verified reviews yet.</p>`;
    return `${list}<p class="fine">Only customers who proved they hold an account count. ${b.reviews.unverified.toLocaleString("en-GB")} unverified comments are kept apart.${b.reviews.verified < 50 ? " We show a recommend score from 50 verified reviews." : ""}</p>`;
  }

  /* ---------- compare ---------- */
  function compare(ids) {
    let list = (ids || []).filter((x) => BY_ID[x]).slice(0, 3);
    if (list.length < 2) list = rankFor(ans.goal, scen()).slice(0, 2).map((b) => b.id);
    const bs = list.map((x) => BY_ID[x]);
    const yn = (b, id) => (b.ev.failed.has(id) ? "No" : "Yes");
    const rows = [
      ["Verdict", (b) => `${mark(b.ev.verdict, 20)} ${WORD[b.ev.verdict]}`],
      ["Fees for you", (b) => `<b>${money0(costOf(b))} a year</b>`],
      [`For ${D.profiles[ans.goal].phrase}`, (b) => (b.ev.fit[ans.goal].ok ? "Good fit" : esc(b.ev.fit[ans.goal].reason))],
      ["Tests passed", (b) => `${b.ev.passed} of 100`],
      ["Customers who recommend it", (b) => (b.ev.inv == null ? "Too few reviews" : `${b.ev.inv}%`)],
      ["Phone support", (b) => yn(b, "U02")],
      [C.taxAccount, (b) => yn(b, "P01")],
      ["Pension (SIPP)", (b) => yn(b, "P03")],
      ["Leaving costs", (b) => (b.fees.transferOut == null ? "Not allowed" : b.fees.transferOut ? `${money(b.fees.transferOut)} per holding` : "Nothing")]
    ];
    const pick = (i) => `<select data-cmp="${i}" aria-label="Broker ${i + 1}"><option value="">${i === 2 ? "Add another" : "Choose"}</option>${BROKERS.map((b) => `<option value="${b.id}"${list[i] === b.id ? " selected" : ""}>${esc(b.name)}</option>`).join("")}</select>`;
    return `<section class="wrap page">
      <a class="back" href="#home">All brokers</a>
      <h1>Compare</h1>
      <div class="pickers">${[0, 1, 2].map(pick).join("")}</div>
      <div class="scroll"><table class="cmp">
        <thead><tr><th></th>${bs.map((b) => `<th><a href="#broker-${b.id}">${esc(b.name)}</a></th>`).join("")}</tr></thead>
        <tbody>${rows.map(([l, f]) => `<tr><th>${esc(l)}</th>${bs.map((b) => `<td>${f(b)}</td>`).join("")}</tr>`).join("")}</tbody>
      </table></div>
      <p class="fine">Fees are for ${esc(scenText())}. <a href="#home">Change</a></p>
    </section>`;
  }

  /* ---------- trust pages ---------- */
  function rottenPage() {
    const list = BROKERS.filter((b) => b.ev.verdict === "rotten");
    return `<section class="wrap page narrow">
      <a class="back" href="#home">All brokers</a>
      <h1>If someone messaged you about investing, read this first.</h1>
      <p class="lede">Real brokers don't slide into your DMs. Scammers copy real brokers' names. Here's who the regulator has flagged, and the brokers we tested and would never use.</p>
      <h2>Firms the regulator has warned about</h2>
      <ul class="warnlist">${D.flagged.map((f) => `<li><b>${esc(f.name)}</b><span>${esc(f.note)}</span><small>Added ${fmtDate(f.d)}</small></li>`).join("")}</ul>
      <h2>Brokers we tested and would not use</h2>
      <div class="lis">${list.map((b) => `<a class="li" href="#broker-${b.id}">${mark("rotten", 28)}<span class="li-main"><span class="li-name">${esc(b.name)}</span><span class="li-note">${esc(b.copy.rotten || b.ev.reason)}</span></span></a>`).join("")}</div>
    </section>`;
  }

  function methodology() {
    return `<section class="wrap page narrow prose">
      <a class="back" href="#home">All brokers</a>
      <h1>How we test</h1>
      <p class="lede">We open an account like you would. With our own money. Then we spend a month poking it: pay in, buy, sell, swap currency, complain, and try to get the money back out. Every broker gets the same 100 pass/fail tests.</p>
      <h2>Fresh or Rotten</h2>
      <p>${mark("fresh", 22)} <b>Fresh</b> means it passed at least 60 of the 100 tests and our safety check. Good enough to stop researching.</p>
      <p>${mark("rotten", 22)} <b>Rotten</b> means it failed more than 40, or broke one of seven rules that make a broker Rotten whatever else it does well:</p>
      <ol>${Object.values(D.triggers).map((t) => `<li>${esc(t.t)}</li>`).join("")}</ol>
      <p>${mark("unrated", 22)} <b>Not tested recently</b> means our last test is over a year old. Fees and terms change, so we don't show old verdicts.</p>
      <h2>Your answer</h2>
      <p>The same results, weighted for how you invest. If you're investing monthly, cost counts double and a monthly plan is required. Brokers within 5 points of the best score count as equally good, and the one that's cheapest for your amounts comes first. Brokers that sell risky leveraged products in the same app are never recommended to new or long-term investors.</p>
      <h2>Reviews</h2>
      <p>Only customers who prove they hold an account, and have for at least 90 days, count. We ask one question: would you recommend this broker to a friend? Losing money on an investment isn't the broker's fault and doesn't count against it.</p>
      <h2>The 100 tests</h2>
      ${D.categories.map((c) => { const t = D.tests.filter((x) => x.cat === c.id); return `<details><summary>${esc(c.name)} <span>${t.length} tests</span></summary><div class="dbody"><ul class="plain">${t.map((x) => `<li>${esc(x.t)}</li>`).join("")}</ul></div></details>`; }).join("")}
      <p class="fine"><a href="#corrections">Changes and corrections</a></p>
    </section>`;
  }

  function moneyPage() {
    return `<section class="wrap page narrow prose">
      <a class="back" href="#home">All brokers</a>
      <h1>Yes, brokers pay us. Here's why it doesn't matter.</h1>
      <p class="lede">Some brokers pay us when you open and fund an account. Six rules keep that money a long way from any verdict.</p>
      <p class="stat"><span>${D.money.clicksToUnpaid}%</span> of the people we sent to a broker in ${esc(D.money.quarter)} went to one that pays us nothing.</p>
      <ol>
        <li><b>Rotten brokers get no link.</b> Their affiliate deal ends the day they turn Rotten.</li>
        <li><b>Order is set by test results and your own costs.</b> What a broker pays us is never an input.</li>
        <li><b>Every button says whether we're paid.</b></li>
        <li><b>Brokers that pay nothing are recommended too.</b> Our top answer for most people pays us nothing.</li>
        <li><b>Testers never talk to the people who sign deals.</b></li>
        <li><b>Brokers see nothing before it's published</b>, except a 5-day check of fee and licence facts.</li>
      </ol>
      <h2>Who pays us</h2>
      <div class="lis">${BROKERS.slice().sort((a, z) => a.name.localeCompare(z.name)).map((b) => `<a class="li" href="#broker-${b.id}">${mark(b.ev.verdict, 24)}<span class="li-main"><span class="li-name">${esc(b.name)}</span></span><span class="li-note r">${b.paid ? "Pays us" : b.formerlyPaid ? "Deal ended when it turned Rotten" : "Pays us nothing"}</span></a>`).join("")}</div>
    </section>`;
  }

  function corrections() {
    return `<section class="wrap page narrow prose">
      <a class="back" href="#home">All brokers</a>
      <h1>Changes and corrections</h1>
      <p class="lede">Every verdict change and every mistake we've made, with the reason. We fix errors within 2 business days.</p>
      <h2>Verdict changes</h2>
      <ul class="log">${D.changes.map((c) => `<li><small>${fmtDate(c.d)}</small><b><a href="#broker-${c.id}">${esc(BY_ID[c.id].name)}</a>: ${WORD[c.from]} to ${WORD[c.to]}</b><span>${esc(c.why)}</span></li>`).join("")}</ul>
      <h2>Corrections</h2>
      <ul class="log">${D.corrections.map((c) => `<li><small>${fmtDate(c.d)} · fixed in ${c.days} day${c.days > 1 ? "s" : ""}</small><b><a href="#broker-${c.id}">${esc(BY_ID[c.id].name)}</a></b><span>${esc(c.what)}</span></li>`).join("")}</ul>
    </section>`;
  }

  const notFound = () => `<section class="wrap page narrow"><h1>That page doesn't exist</h1><p><a href="#home">Go to the start</a></p></section>`;

  /* ---------- modal ---------- */
  function openModal(id) {
    const b = BY_ID[id];
    const m = document.getElementById("modal");
    m.innerHTML = `<div class="sheet" role="dialog" aria-modal="true" aria-labelledby="m-t">
      <h2 id="m-t">Next stop: ${esc(b.name)}'s sign-up page</h2>
      <p>This is a demo and ${esc(b.name)} is made up, so there's no real page to send you to.</p>
      <p class="sheet-k">Once your account is open</p>
      <ol class="steps"><li><b>Set up a monthly transfer</b> for the day after payday.</li><li><b>Buy one global index fund.</b> Just one. Seriously.</li><li><b>Move the app off your home screen.</b> Check once a year. Boring is the point.</li></ol>
      <button class="btn" data-close>Got it</button>
    </div>`;
    m.hidden = false;
    m.querySelector("[data-close]").focus();
  }
  const closeModal = () => { const m = document.getElementById("modal"); if (m) m.hidden = true; };

  /* ---------- router ---------- */
  let keepScroll = false;
  function route() {
    const h = (location.hash || "#home").slice(1) || "home";
    let html, title = "BrokerFresh";
    if (h.startsWith("broker-") && BY_ID[h.slice(7)]) { const b = BY_ID[h.slice(7)]; html = brokerPage(b.id); title = `${b.name} is ${WORD[b.ev.verdict]} · BrokerFresh`; }
    else if (h.startsWith("compare")) { html = compare(h.split("-").slice(1)); title = "Compare · BrokerFresh"; }
    else if (h === "rotten") { html = rottenPage(); title = "Scam warnings · BrokerFresh"; }
    else if (h === "methodology") { html = methodology(); title = "How we test · BrokerFresh"; }
    else if (h === "money") { html = moneyPage(); title = "How we make money · BrokerFresh"; }
    else if (h === "corrections") { html = corrections(); title = "Corrections · BrokerFresh"; }
    else if (["home", "check", "all", "match", "result", "calculator"].includes(h) || h.startsWith("best-")) { html = home(); }
    else html = notFound();
    closeModal();
    document.getElementById("main").innerHTML = html;
    document.title = title;
    if (!keepScroll) window.scrollTo(0, 0);
    keepScroll = false;
    const q = document.getElementById("q");
    if (q) wireSearch(q);
    if (h === "check" && q) { document.getElementById("check").scrollIntoView(); q.focus({ preventScroll: true }); }
    if ((h === "all" || h.startsWith("best-")) && document.getElementById("all")) document.getElementById("all").scrollIntoView();
  }

  function wireSearch(q) {
    const out = document.getElementById("q-results");
    const show = () => {
      const t = q.value.trim().toLowerCase();
      if (!t) { out.hidden = true; return; }
      const hits = BROKERS.filter((b) => b.name.toLowerCase().includes(t)).slice(0, 6);
      out.innerHTML = hits.length
        ? hits.map((b) => `<a href="#broker-${b.id}">${mark(b.ev.verdict, 24)}<span>${esc(b.name)}</span>${vword(b.ev.verdict)}</a>`).join("")
        : `<p>We haven't tested "${esc(q.value)}". If it contacted you first, <a href="#rotten">check the scam warnings</a>.</p>`;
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
    const t = ev.target.closest("[data-open],[data-close],[data-q]");
    if (!t) { if (ev.target.id === "modal") closeModal(); return; }
    if (t.hasAttribute("data-open")) { ev.preventDefault(); openModal(t.dataset.open); }
    else if (t.hasAttribute("data-close")) closeModal();
    else if (t.hasAttribute("data-q")) {
      ans[t.dataset.q] = JSON.parse(t.dataset.v);
      store.set("answers", ans);
      t.parentElement.querySelectorAll("button").forEach((x) => { const on = x === t; x.classList.toggle("on", on); x.setAttribute("aria-checked", on); });
      const a = document.getElementById("answer");
      a.innerHTML = answerCard();
      a.classList.remove("flash"); void a.offsetWidth; a.classList.add("flash");
      document.getElementById("all").innerHTML = allList();
    }
  });
  document.addEventListener("change", (ev) => {
    if (ev.target.matches("[data-cmp]")) {
      const ids = [...new Set([...document.querySelectorAll("[data-cmp]")].map((s) => s.value).filter(Boolean))];
      keepScroll = true;
      location.hash = `#compare-${ids.join("-")}`;
    }
  });
  document.addEventListener("keydown", (ev) => { if (ev.key === "Escape") closeModal(); });
  window.addEventListener("hashchange", route);

  window.BrokerFresh = { BROKERS, evaluate, yearlyCost, rankFor };
  route();
})();
