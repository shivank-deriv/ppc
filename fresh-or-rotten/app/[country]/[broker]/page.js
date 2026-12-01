import Link from 'next/link';
import { notFound } from 'next/navigation';
import { load, ranked } from '@/lib/data';
import { CATEGORIES, GATES, THRESHOLDS } from '@/lib/methodology';
import { WORD } from '@/lib/words';
import { reason, facts, licence } from '@/lib/copy';
import Mark from '@/components/Mark';
import CountrySwitch from '@/components/CountrySwitch';

export const dynamicParams = false;
export function generateStaticParams() {
  const { countries, brokers } = load();
  return Object.values(countries).flatMap((c) => brokers.map((b) => ({ country: c.slug, broker: b.id })));
}
function ctx(params) {
  const d = load();
  const cc = d.bySlug[params.country];
  const b = d.brokers.find((x) => x.id === params.broker);
  if (!cc || !b) return null;
  return { d, cc, b, country: d.countries[cc], v: d.V[cc][b.id] };
}
export async function generateMetadata({ params }) {
  const x = ctx(await params);
  if (!x) return {};
  return { title: `${x.b.name} in ${x.country.name}: ${WORD[x.v.verdict]}`, description: reason(x.b, x.v, x.country) };
}
const MO = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
const fd = (d) => { const [y, m, dd] = d.split('-'); return `${+dd} ${MO[m - 1]} ${y}`; };
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return null; } };
function Src({ url }) { const h = url && host(url); return h ? <> · <a href={url} rel="nofollow noopener noreferrer" target="_blank">{h}</a></> : null; }

function Check({ k }) {
  return (
    <li><Mark ok={k.counted ? k.scored === 'pass' : null} size={20} /><span>{k.text}</span><span className="pts">{k.points}</span>
      <small>{k.value}{k.status === 'unknown' && k.counted ? '. Unknown safety checks count as failed' : ''}<Src url={k.source} /></small></li>
  );
}

export default async function Page({ params }) {
  const x = ctx(await params);
  if (!x) notFound();
  const { d, cc, b, country, v } = x;
  const scored = v.checks != null;
  const good = v.verdict === 'fresh' || v.verdict === 'certified';
  const alt = ranked(cc).find((r) => r.b.id !== b.id && (r.v.verdict === 'fresh' || r.v.verdict === 'certified'));
  const site = b.domains?.[0];
  const slim = Object.fromEntries(Object.entries(d.countries).map(([k, c]) => [k, { name: c.name, slug: c.slug }]));
  const elsewhere = Object.entries(d.countries).filter(([k]) => k !== cc).map(([k, c]) => ({ c, v: d.V[k][b.id] }));
  const failed = scored ? v.checks.filter((k) => k.counted && k.scored === 'fail') : [];
  const passed = scored ? v.checks.filter((k) => k.scored === 'pass') : [];
  const out = scored ? v.checks.filter((k) => !k.counted) : [];
  const rated = scored && v.verdict !== 'unrated' && !v.byGate;
  const differs = elsewhere.some((e) => e.v.verdict !== v.verdict && e.v.verdict !== 'unavailable');
  return (
    <>
      <section className={`verdict v-${v.verdict}`}>
        <div className="wrap">
          <Link className="back" href={`/${country.slug}`}>‹ All brokers in {country.name}</Link>
          <p className="vname">{b.name} <span>in</span> <CountrySwitch countries={slim} current={cc} broker={b.id} /></p>
          <h1 className={`vword${v.verdict === 'certified' ? ' long' : ''}`}>{WORD[v.verdict]}</h1>
          <p className="vwhy">{reason(b, v, country)}</p>
          {rated ? (
            <div className="meter" role="img" aria-label={`Passes ${v.freshness}% of what we checked. Fresh starts at ${THRESHOLDS.fresh}%.`}>
              <div className="track"><b style={{ width: `${v.freshness}%` }} /><i style={{ left: `${THRESHOLDS.fresh}%` }} /></div>
              <p><b>{v.freshness}%</b> of what we checked passes. Fresh starts at {THRESHOLDS.fresh}%.</p>
            </div>
          ) : null}
          {v.verdict === 'unrated' && scored ? (
            <div className="meter" role="img" aria-label={`${Math.round(v.completeness * 100)}% checked. We give a verdict at ${THRESHOLDS.completeness * 100}%.`}>
              <div className="track"><b style={{ width: `${v.completeness * 100}%` }} /><i style={{ left: `${THRESHOLDS.completeness * 100}%` }} /></div>
              <p><b>{Math.round(v.completeness * 100)}%</b> checked so far. We give a verdict at {THRESHOLDS.completeness * 100}%.</p>
            </div>
          ) : null}
          {v.verdict === 'rotten' ? <p className="vsay">Don&apos;t send them your money.</p> : null}
          {good && site ? (
            <>
              <a className="cta" href={`https://${site}`} rel="nofollow noopener noreferrer" target="_blank">Go to {b.name}<small>Start small. Deposit a little, withdraw some, then decide.</small></a>
              <p className="fine">A plain link. {b.name} pays us nothing.</p>
            </>
          ) : (
            <>
              {alt && v.verdict !== 'unavailable' ? <Link className="cta" href={`/${country.slug}/${alt.b.id}`}>See {alt.b.name} instead<small>It&apos;s Fresh in {country.name}.</small></Link> : null}
              {!alt && v.verdict === 'rotten' ? <p className="fine">Nothing is Fresh in {country.name} right now. Waiting costs you nothing.</p> : null}
              {v.verdict === 'unavailable' ? <Link className="cta" href={`/${country.slug}`}>See who does in {country.name}<small>Every broker we check there.</small></Link> : null}
            </>
          )}
          <p className="stamp">Checked {fd(v.dataDate)}{differs ? ` · The answer is different in other countries` : ''}</p>
        </div>
      </section>
      <section className="band">
        <div className="wrap">
          {v.verdict === 'rotten' && v.byGate ? (
            <>
              <h2>Why it&apos;s Rotten</h2>
              <ul className="facts">{v.gates.map((g) => <li key={g.id}><Mark ok={false} /><b>{GATES.find((z) => z.id === g.id).plain}</b><span>{g.detail}<Src url={g.source} /></span></li>)}</ul>
              <p className="mute" style={{ marginBottom: 40 }}>Any one of these is an instant Rotten, however good the rest looks.</p>
            </>
          ) : null}

          {scored ? (
            <>
              <h2>{v.verdict === 'unrated' ? 'What we know so far' : 'The questions that matter'}</h2>
              <ul className="facts">{facts(b, v, country).map((f) => <li key={f.q}><Mark ok={f.ok} /><b>{f.q}</b><span>{f.a}</span></li>)}</ul>

              <h2 style={{ marginTop: 44 }}>Who would hold your money</h2>
              <dl className="card">
                <div><dt>Company</dt><dd>{v.entity.legal_name}</dd></div>
                <div><dt>Licence</dt><dd>{licence(v, country)}{v.regulator.tier ? <span>{[licence(v, country).includes(v.regulator.name) ? null : v.regulator.name, v.entity.licence_no ? `Licence no. ${v.entity.licence_no}` : null].filter(Boolean).join(' · ')}</span> : <span>A company registration is not a licence. Nobody supervises it.</span>}</dd></div>
                <div><dt>How sure are we</dt><dd>{v.resolution.confidence === 'high' ? 'Confirmed' : 'Our best reading'}<span>{v.resolution.confidence === 'high' ? `Named for ${country.name} in the broker's own documents.` : `${b.name} runs several companies and doesn't say plainly which one serves ${country.name}. ${v.regulator.tier === 1 || v.regulator.tier === 2 ? 'This is the most likely one, and it may change as we confirm it.' : "When it's unclear, we assume the weakest one that might."}`}</span></dd></div>
              </dl>
              <p className="mute" style={{ fontSize: 15 }}>A brand is usually several companies. We judge the one you&apos;d actually sign with, not the best licence in the group.</p>

              <details>
                <summary>All 30 checks, with receipts</summary>
                <p className="mute" style={{ fontSize: 15 }}>Each check is pass or fail and worth the points shown. Score = points passed ÷ points we could check: {v.passed} of {v.evaluated}.</p>
                {Object.entries(CATEGORIES).map(([key, cat]) => {
                  const ks = v.checks.filter((k) => k.category === key);
                  const got = ks.filter((k) => k.scored === 'pass').reduce((s, k) => s + k.points, 0);
                  return (<div className="bar" key={key}><span>{cat.name}</span><i><b style={{ width: `${(100 * got) / cat.points}%` }} /></i><span className="mute">{got} / {cat.points}</span></div>);
                })}
                {failed.length ? <><p className="evh">Failed ({failed.length})</p><ul className="ev">{failed.map((k) => <Check key={k.id} k={k} />)}</ul></> : null}
                {passed.length ? <><p className="evh">Passed ({passed.length})</p><ul className="ev">{passed.map((k) => <Check key={k.id} k={k} />)}</ul></> : null}
                {out.length ? <><p className="evh">Not checked yet ({out.length})</p><p className="mute" style={{ fontSize: 15 }}>These leave the sum. They neither help nor hurt.</p><ul className="ev">{out.map((k) => <Check key={k.id} k={k} />)}</ul></> : null}
                {v.resolution.note ? <p className="mute" style={{ fontSize: 14 }}>Research note on the company: {v.resolution.note}<Src url={v.resolution.evidence} /></p> : null}
              </details>
            </>
          ) : v.note ? <p className="heads">{v.note}</p> : null}

          {b.signals?.length ? (
            <details>
              <summary>Regulator actions on record ({b.signals.length})</summary>
              <ul className="ev">{b.signals.map((s, i) => <li key={i}><span /><span>{s.regulator}: {s.summary}</span><span /><small>{s.date ? fd(s.date) : 'Date not confirmed'} · names {s.target}<Src url={s.url} /></small></li>)}</ul>
            </details>
          ) : null}

          <details>
            <summary>{b.name} in other countries</summary>
            <ul className="res">{elsewhere.map(({ c, v: o }) => <li key={c.slug}><Link href={`/${c.slug}/${b.id}`}><span className="who">{c.name}{o.entity ? <small>{o.entity.legal_name}</small> : null}</span><span className={`vt vt-${o.verdict}`}>{WORD[o.verdict]}</span></Link></li>)}</ul>
          </details>
        </div>
      </section>
    </>
  );
}
