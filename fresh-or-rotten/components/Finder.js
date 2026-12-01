'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WORD } from '@/lib/words';

const TZ = { 'Africa/Lagos': 'NG', 'Africa/Nairobi': 'KE', 'Africa/Johannesburg': 'ZA', 'Asia/Kolkata': 'IN', 'Asia/Calcutta': 'IN', 'Asia/Jakarta': 'ID', 'Asia/Makassar': 'ID', 'Asia/Jayapura': 'ID', 'Asia/Kuala_Lumpur': 'MY', 'Asia/Kuching': 'MY', 'Asia/Ho_Chi_Minh': 'VN', 'Asia/Saigon': 'VN', 'America/Sao_Paulo': 'BR', 'America/Bahia': 'BR', 'America/Fortaleza': 'BR', 'America/Manaus': 'BR', 'America/Recife': 'BR', 'America/Mexico_City': 'MX', 'America/Monterrey': 'MX', 'America/Tijuana': 'MX', 'America/Cancun': 'MX', 'America/Bogota': 'CO' };
const isFresh = (b) => b.v === 'fresh' || b.v === 'certified';

export default function Finder({ countries, index, initial, remember }) {
  const [cc, setCc] = useState(initial);
  const [q, setQ] = useState('');
  const router = useRouter();
  useEffect(() => {
    if (!remember) { try { localStorage.setItem('for-country', initial); } catch {} return; }
    let s = null;
    try { s = localStorage.getItem('for-country'); } catch {}
    if (!s) { try { s = TZ[Intl.DateTimeFormat().resolvedOptions().timeZone]; } catch {} }
    if (s && countries[s]) setCc(s);
  }, [remember, initial, countries]);
  const pick = (v) => { setCc(v); try { localStorage.setItem('for-country', v); } catch {} if (!remember) router.push('/' + countries[v].slug); };
  const here = index[cc], c = countries[cc];
  const needle = q.trim().toLowerCase();
  const hit = needle ? here.filter((b) => b.name.toLowerCase().includes(needle)) : [];
  const href = (b) => `/${c.slug}/${b.id}`;
  const row = (b) => (
    <li key={b.id}><Link href={href(b)}><span className="who">{b.name}<small>{b.why}</small></span><span className={`vt vt-${b.v}`}>{WORD[b.v]}</span></Link></li>
  );
  const fresh = here.filter(isFresh), rotten = here.filter((b) => b.v === 'rotten'), unrated = here.filter((b) => b.v === 'unrated'), na = here.filter((b) => b.v === 'unavailable');
  return (
    <>
      <p className="live"><label htmlFor="cs">I live in</label>
        <select id="cs" value={cc} onChange={(e) => pick(e.target.value)}>
          {Object.entries(countries).map(([k, x]) => <option key={k} value={k}>{x.name}</option>)}
        </select>
      </p>
      <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (hit[0]) router.push(href(hit[0])); }}>
        <label className="sr" htmlFor="q">Broker name</label>
        <input id="q" placeholder="Type your broker's name" autoComplete="off" autoCapitalize="off" spellCheck="false" enterKeyHint="search" value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
      {needle ? (
        <ul className="res" aria-live="polite">
          {hit.length ? hit.map(row) : <li className="none">We haven&apos;t checked &quot;{q.trim()}&quot; yet. Careful: not checked doesn&apos;t mean safe.</li>}
        </ul>
      ) : (
        <>
          <p className="trust">No broker pays to be here. None can pay to change a verdict.</p>
          {fresh.length ? (<><h2 className="grp">Fresh in {c.name}</h2><ul className="res">{fresh.map(row)}</ul></>) : (
            <p className="heads" style={{ marginTop: 28 }}><b>Nothing is Fresh in {c.name} yet.</b> We&apos;d rather say that than pad the list.</p>
          )}
          {rotten.length ? (<><h2 className="grp">Rotten in {c.name}</h2><ul className="res">{rotten.map(row)}</ul></>) : null}
          {unrated.length ? (
            <details className="more"><summary>{unrated.length} we can&apos;t call yet</summary>
              <p className="mute">We haven&apos;t checked enough to give a verdict. Each page shows what we do know: who would hold your money and whether a regulator has warned about them.</p>
              <ul className="res">{unrated.map(row)}</ul></details>
          ) : null}
          {na.length ? (<details className="more"><summary>{na.length} that don&apos;t take clients in {c.name}</summary><ul className="res">{na.map(row)}</ul></details>) : null}
        </>
      )}
    </>
  );
}
