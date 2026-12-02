import Link from 'next/link';
import { load } from '@/lib/data';
import { CATEGORIES, CHECKS, GATES, NOT_COLLECTED, THRESHOLDS, TIERS, VERSION, DATA_DATE } from '@/lib/methodology';
import { WORD } from '@/lib/words';

export const metadata = { title: 'How we decide', description: 'Five safety gates, 30 pass/fail checks worth 100 points, and one verdict per broker per country. Every weight and threshold is published here.' };

export default function How() {
  const d = load();
  const tally = {}; let total = 0;
  for (const cc of Object.keys(d.countries)) for (const b of d.brokers) { const v = d.V[cc][b.id].verdict; tally[v] = (tally[v] || 0) + 1; total++; }
  const gated = [];
  for (const [cc, c] of Object.entries(d.countries)) for (const b of d.brokers) { const v = d.V[cc][b.id]; if (v.verdict === 'rotten' && v.byGate) gated.push({ c, b, g: v.gates[0] }); }
  return (
    <section className="band"><div className="wrap">
      <h1>How we call it</h1>
      <p className="lede">Same 30 questions for every broker. Each one is pass or fail, with the evidence shown. We add up the points. Nobody can pay to change the answer.</p>
      <ul className="rules">
        <li><span className="vt vt-fresh">Fresh</span><span>Passes {THRESHOLDS.fresh}% or more of the points we could check, and trips no deal-breaker.</span></li>
        <li><span className="vt vt-certified">Certified Fresh</span><span>{THRESHOLDS.certified}% or more, safety at {THRESHOLDS.certifiedSafety}% or more, a top or mid-tier licence confirmed on the register, {THRESHOLDS.certifiedCompleteness * 100}% of the score checked, and {THRESHOLDS.certifiedDaysTracked} days of tracking. We started tracking on {DATA_DATE}, so nobody has it yet.</span></li>
        <li><span className="vt vt-rotten">Rotten</span><span>Below {THRESHOLDS.fresh}%, or any one deal-breaker below.</span></li>
        <li><span className="vt vt-unrated">Not yet rated</span><span>We could check less than {THRESHOLDS.completeness * 100}% of the score, or couldn&apos;t confirm which company serves that country. We don&apos;t guess.</span></li>
      </ul>
      <p className="mute">Right now: {total} broker-and-country verdicts. {(tally.fresh || 0) + (tally.certified || 0)} Fresh, {tally.rotten || 0} Rotten, {tally.unrated || 0} not yet rated, {tally.unavailable || 0} where the broker doesn&apos;t take clients.</p>

      <h2 style={{ marginTop: 40 }}>How sure we are, and how we tell you</h2>
      <p>Not everything on this site is equally solid, and we won&apos;t dress a guess up as a fact. Every verdict carries one of three labels:</p>
      <ul className="rules">
        <li><b>Confirmed</b><span>We read it at the source: the regulator&apos;s own list, or the broker&apos;s own documents naming the company for your country.</span></li>
        <li><b>Our research</b><span>We read public pages and reports and this is our honest reading. Brokers change terms without notice, and we can misread. Treat it as informed, not final.</span></li>
        <li><b>Our best guess</b><span>The broker doesn&apos;t say plainly which of its companies serves your country, so we reasoned our way to one. We show the reasoning and a two-minute way to check it yourself. If the guess is wrong, the verdict is wrong.</span></li>
      </ul>
      <p>The same goes for single facts. In the list of checks, &quot;Quoted&quot; means we hold the exact words from the source and show them. &quot;Our research&quot; means we don&apos;t, yet.</p>
      <p>Where we can&apos;t establish a safety fact, we score it as a failure. That is deliberate and it is harsh. A broker that makes it hard to find out whether your money is protected has told you something.</p>

      <h2 style={{ marginTop: 40 }}>We judge the company, not the logo</h2>
      <p>A big brand is usually several companies. One may be licensed in London while the one that takes clients from Lagos or Jakarta is registered on an island. Each verdict is for one broker in one country, and it describes the company you would actually sign with there. A licence the group holds somewhere else earns nothing.</p>
      <p>We find that company in this order: the broker&apos;s own &quot;which entity serves you&quot; page or legal documents, then the client agreement shown at sign-up. If neither settles it, we assume the weakest company in the group that might serve the country, and say so on the page.</p>

      <h2 style={{ marginTop: 40 }}>Instant Rotten</h2>
      <p>Any one of these and it&apos;s Rotten, whatever the score. These apply the moment we find them.</p>
      <ul className="plain">{GATES.map((g) => <li key={g.id}><b>{g.id} {g.name}.</b> {g.rule}</li>)}</ul>
      <p className="mute">A foreign regulator saying a firm is &quot;not authorised here&quot; is not a deal-breaker. It fails check S7 instead. That is how a real broker licensed elsewhere is told apart from a fake clone. A home-regulator warning does not apply where the broker now holds that same regulator&apos;s licence. G4 fires only on evidence of a mismatch; the automatic register comparison is not running yet.</p>

      <h2 style={{ marginTop: 40 }}>The score</h2>
      <p>Freshness = points passed ÷ points we could check. An unknown safety check counts as failed, because missing safety data should never help. Unknown checks elsewhere leave the sum.</p>
      <div className="tbl"><table><thead><tr><th>Category</th><th>Points</th><th>Checks</th></tr></thead><tbody>
        {Object.entries(CATEGORIES).map(([k, c]) => <tr key={k}><td>{c.name}</td><td className="n">{c.points}</td><td className="n">{CHECKS.filter((x) => x.category === k).length}</td></tr>)}
      </tbody></table></div>
      <details open>
        <summary>All 30 checks and their points</summary>
        {Object.entries(CATEGORIES).map(([k, c]) => (
          <div key={k}><p className="evh">{c.name} ({c.points})</p>
            <ul className="ev">{CHECKS.filter((x) => x.category === k).map((x) => <li key={x.id}><span /><span>{x.text}</span><span className="pts">{x.points} pt{x.points === 1 ? '' : 's'}</span><small>{x.id}{NOT_COLLECTED[x.id] ? ` · not collected yet, so it is left out of every score. ${NOT_COLLECTED[x.id]}` : ''}</small></li>)}</ul>
          </div>
        ))}
      </details>

      <details>
        <summary>Regulator tiers</summary>
        <p className="mute">The tier list is a judgement call, published so you can disagree with it. A licence from your own national regulator counts as tier 2 at least.</p>
        <div className="tbl"><table><thead><tr><th>Tier</th><th>Meaning</th><th>Regulators</th></tr></thead><tbody>
          {TIERS.map((t) => <tr key={t.tier}><td className="n">{t.tier}</td><td>{t.meaning}</td><td>{Object.values(d.regulators).filter((r) => r.tier === t.tier).map((r) => r.name).join('; ')}</td></tr>)}
        </tbody></table></div>
      </details>

      <details>
        <summary>What we could and couldn&apos;t check this time</summary>
        <ul className="plain">
          <li>Home-regulator warning lists read directly: {Object.entries(d.homeWarnings.sources).map(([k, s]) => `${d.countries[k].name} (${s.name}, ${s.entries_total.toLocaleString('en')} entries)`).join('; ')}. For the other countries, warnings come from desk research, so a missing warning is not proof there is none.</li>
          <li>App ratings come from the App Store and Google Play, only for apps we could identify with certainty.</li>
          <li>Licence numbers were recorded from regulator and broker documents. A direct re-check of each one on the regulator&apos;s register is still to come, and check S2 passes only where the record is high-confidence.</li>
          <li>Four checks have no collector yet and are left out of every score: {Object.keys(NOT_COLLECTED).join(', ')}. That caps the checked share at 85%.</li>
          <li>Fees, withdrawal terms and local payment methods are the thinnest part of the data. That is the main reason so many verdicts read &quot;Not yet rated&quot;.</li>
          <li>Entries a regulator labels as a clone of a broker describe an impostor, and are not held against the real broker.</li>
        </ul>
      </details>

      <details>
        <summary>Instant-Rotten verdicts and what caused them ({gated.length})</summary>
        <ul className="ev">{gated.map(({ c, b, g }, i) => <li key={i}><span /><span><Link href={`/${c.slug}/${b.id}`}>{b.name}</Link> in {c.name}: {g.id} {GATES.find((z) => z.id === g.id).name}</span><small>{g.detail}</small></li>)}</ul>
      </details>

      <h2 style={{ marginTop: 40 }}>Money and independence</h2>
      <ul className="plain">
        <li>This site has no affiliate links and takes no listing fees. The code that decides verdicts reads no commercial data at all.</li>
        <li>If that ever changes, a Rotten broker will still get no outbound link, and paid placements will sit outside ranked lists and be labelled.</li>
        <li>Lists are sorted by freshness, then safety, then name. Nothing else.</li>
        <li>The person who runs this site works for Deriv, a broker rated here. Deriv&apos;s verdict comes from the same automated checks, with no manual override.</li>
        <li>A broker can correct a fact by sending evidence. It cannot negotiate a verdict.</li>
      </ul>

      <h2 style={{ marginTop: 40 }}>Who is on the list</h2>
      <p>We started from the {d.brokers.length + d.excluded.length} forex employers listed on Jobs in Forex and rate the {d.brokers.length} that are retail brokers or investing apps. The rest are not rated:</p>
      <ul className="plain">{d.excluded.map((e) => <li key={e.listing_name}><b>{e.listing_name}.</b> {e.reason}</li>)}</ul>
      <p className="mute" style={{ fontSize: 14 }}>Methodology v{VERSION}. All weights and thresholds are starting values, to be calibrated once more data is in. {WORD.rotten} is a description of check results on a stated date, not a statement about anyone&apos;s intent.</p>
    </div></section>
  );
}
