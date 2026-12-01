import Link from 'next/link';
import { notFound } from 'next/navigation';
import { load, ranked } from '@/lib/data';
import { CATEGORIES, GATES, THRESHOLDS } from '@/lib/methodology';
import { WORD } from '@/lib/words';
import { reason, facts } from '@/lib/copy';
import Mark from '@/components/Mark';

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
const host = (u) => { try { return new URL(u).hostname.replace(/^www\./, ''); } catch { return null; } };
function Src({ url }) { const h = url && host(url); return h ? <> · <a href={url} rel="nofollow noopener noreferrer" target="_blank">{h}</a></> : null; }

function Check({ k }) {
  const ok = k.status === 'pass' ? true : k.status === 'fail' ? false : null;
  return (
    <li><Mark ok={k.counted ? k.scored === 'pass' : null} size={20} /><span>{k.text}</span><span className="pts">{k.points} pt{k.points === 1 ? '' : 's'}</span>
      <small>{k.id} · {k.value}{ok === null && k.counted ? ' · unknown safety checks count as failed' : ''}<Src url={k.source} /></small></li>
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
  const elsewhere = Object.entries(d.countries).filter(([k]) => k !== cc).map(([k, c]) => ({ c, v: d.V[k][b.id] }));
  const failed = scored ? v.checks.filter((k) => k.counted && k.scored === 'fail') : [];
  const passed = scored ? v.checks.filter((k) => k.scored === 'pass') : [];
  const out = scored ? v.checks.filter((k) => !k.counted) : [];
  return (
    <>
      <section className={`verdict v-${v.verdict}`}>
        <div className="wrap">
          <Link className="back" href={`/${country.slug}`}>Check another broker</Link>
          <p className="vname">{b.name} <span>in {country.name}</span></p>
          <h1 className={`vword${v.verdict === 'certified' ? ' long' : ''}`}>{WORD[v.verdict]}</h1>
          <p className="vwhy">{reason(b, v, country)}</p>
          {scored ? <p className="vscore">Freshness {v.freshness}% · Safety {v.safety}% · {Math.round(v.completeness * 100)}% of the score checked</p> : null}
          {v.verdict === 'rotten' ? <p className="vsay">Don&apos;t send them your money.</p> : null}
          {good && site ? (
            <>
              <a className="cta" href={`https://${site}`} rel="nofollow noopener noreferrer" target="_blank">Go to {b.name}<small>Tip: deposit a little, then withdraw some. If that works, add more.</small></a>
              <p className="fine">You&apos;ll sign with {v.entity.legal_name}. {b.name} pays us nothing. This is a plain link, with no tracking and no commission.</p>
            </>
          ) : (
            <>
              {alt && v.verdict !== 'unavailable' ? <Link className="cta" href={`/${country.slug}/${alt.b.id}`}>See {alt.b.name} instead<small>Fresh in {country.name}, at {alt.v.freshness}% of what we could check.</small></Link> : null}
              {!alt && v.verdict === 'rotten' ? <p className="fine">Nothing is Fresh in {country.name} right now. Waiting costs you nothing.</p> : null}
              <p className="fine">We only link out to brokers that are Fresh. We make nothing from this page.</p>
            </>
          )}
        </div>
      </section>
      <section className="band">
        <div className="wrap">
          {v.gates?.length ? (
            <div className="heads">
              <b>{v.verdict === 'rotten' ? 'Why this is an instant Rotten' : 'Deal-breakers found'}</b>
              <ul className="plain" style={{ margin: '8px 0 0' }}>
                {v.gates.map((g) => <li key={g.id}>{g.id} {GATES.find((z) => z.id === g.id).name}. {g.detail}<Src url={g.source} /></li>)}
              </ul>
            </div>
          ) : null}
          {v.resolution ? (
            <p className="heads"><b>Who you&apos;d sign with:</b> {v.entity.legal_name}{v.entity.licence_no ? `, licence ${v.entity.licence_no}` : ''}, {v.regulator.tier ? `${v.regulator.name} (tier ${v.regulator.tier})` : 'no brokerage licence'}. {v.resolution.confidence === 'low' ? 'We are not yet certain this is the company that serves ' + country.name + ', so we assumed the weakest one that might. That blocks Certified Fresh. ' : ''}{v.resolution.note}<Src url={v.resolution.evidence} /></p>
          ) : v.note ? <p className="heads">{v.note}</p> : null}

          {scored ? (
            <>
              <h2>The 3 questions that decide it</h2>
              <ul className="facts">{facts(b, v, country).map((f) => <li key={f.q}><Mark ok={f.ok} /><b>{f.q}</b><span>{f.a}</span></li>)}</ul>

              <h2 style={{ marginTop: 40 }}>Where the score comes from</h2>
              <p className="mute">Freshness is points passed divided by points we could check: {v.passed} of {v.evaluated}. Anyone can redo the sum from the list below.</p>
              {Object.entries(CATEGORIES).map(([key, cat]) => {
                const ks = v.checks.filter((k) => k.category === key);
                const got = ks.filter((k) => k.scored === 'pass').reduce((s, k) => s + k.points, 0);
                const ev = ks.filter((k) => k.counted).reduce((s, k) => s + k.points, 0);
                return (<div className="bar" key={key}><span>{cat.name}</span><i><b style={{ width: `${(100 * got) / cat.points}%` }} /></i><span className="mute">{got} of {ev}{ev < cat.points ? ` (${cat.points - ev} unchecked)` : ''}</span></div>);
              })}

              <details>
                <summary>See all 30 checks, with receipts</summary>
                {failed.length ? <><p className="evh">Failed ({failed.length})</p><ul className="ev">{failed.map((k) => <Check key={k.id} k={k} />)}</ul></> : null}
                <p className="evh">Passed ({passed.length})</p><ul className="ev">{passed.map((k) => <Check key={k.id} k={k} />)}</ul>
                {out.length ? <><p className="evh">Not counted ({out.length})</p><p className="mute" style={{ fontSize: 15 }}>We couldn&apos;t establish these, so they leave the sum instead of helping or hurting.</p><ul className="ev">{out.map((k) => <Check key={k.id} k={k} />)}</ul></> : null}
              </details>
            </>
          ) : null}

          {b.signals?.length ? (
            <details>
              <summary>Regulator actions on record ({b.signals.length})</summary>
              <ul className="ev">{b.signals.map((s, i) => <li key={i}><span /><span>{s.regulator}: {s.summary}</span><small>{s.date || 'date not confirmed'} · names {s.target}<Src url={s.url} /></small></li>)}</ul>
            </details>
          ) : null}

          <details>
            <summary>{b.name} in other countries</summary>
            <ul className="res">{elsewhere.map(({ c, v: o }) => <li key={c.slug}><Link href={`/${c.slug}/${b.id}`}><span>{c.name}{o.entity ? <small>{o.entity.legal_name}</small> : null}</span><span className={`vt vt-${o.verdict}`}>{WORD[o.verdict]}</span></Link></li>)}</ul>
          </details>

          <p className="mute" style={{ fontSize: 14, marginTop: 28 }}>Methodology v{v.version} · data as of {v.dataDate} · first rating, tracked for {v.daysTracked ?? 0} days. Certified Fresh needs {THRESHOLDS.certifiedDaysTracked} days of tracking, so nobody has it yet. Listed as &quot;{b.listing_name}&quot; in our source list.</p>
        </div>
      </section>
    </>
  );
}
