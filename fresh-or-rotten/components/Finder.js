'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';
import { useRouter } from 'next/navigation';
import { WORD } from '@/lib/words';

const GROUPS = [['fresh', 'Fresh'], ['rotten', 'Rotten'], ['unrated', 'Not yet rated'], ['unavailable', "Doesn't take clients here"]];

export default function Finder({ countries, index, initial, remember }) {
  const [cc, setCc] = useState(initial);
  const [q, setQ] = useState('');
  const router = useRouter();
  useEffect(() => {
    if (!remember) { try { localStorage.setItem('for-country', initial); } catch {} return; }
    try { const s = localStorage.getItem('for-country'); if (s && countries[s]) setCc(s); } catch {}
  }, [remember, initial, countries]);
  const pick = (v) => { setCc(v); try { localStorage.setItem('for-country', v); } catch {} if (!remember) router.push('/' + countries[v].slug); };
  const here = index[cc];
  const needle = q.trim().toLowerCase();
  const hit = needle ? here.filter((b) => b.name.toLowerCase().includes(needle)) : here;
  const href = (b) => `/${countries[cc].slug}/${b.id}`;
  const row = (b) => (
    <li key={b.id}><Link href={href(b)}><span>{b.name}{b.f != null && b.v !== 'unavailable' ? <small>{b.f}%{b.v === 'unrated' ? ' so far' : ''}</small> : null}</span><span className={`vt vt-${b.v}`}>{WORD[b.v]}</span></Link></li>
  );
  const count = (v) => here.filter((b) => (v === 'fresh' ? b.v === 'fresh' || b.v === 'certified' : b.v === v)).length;
  return (
    <>
      <form className="search" role="search" onSubmit={(e) => { e.preventDefault(); if (hit[0]) router.push(href(hit[0])); }}>
        <label className="sr" htmlFor="q">Broker name</label>
        <input id="q" placeholder="Your broker's name" autoComplete="off" value={q} onChange={(e) => setQ(e.target.value)} />
      </form>
      <p className="trust">Free. No sign-up. No broker pays to be listed, and none can pay to change a verdict.</p>
      <h2 className="label">Every broker we check in <label className="sr" htmlFor="cs">Country</label>
        <select id="cs" value={cc} onChange={(e) => pick(e.target.value)}>
          {Object.entries(countries).map(([k, c]) => <option key={k} value={k}>{c.name}</option>)}
        </select>
      </h2>
      <p className="tally mute"><span><b className="vt-fresh">{count('fresh')}</b> Fresh</span><span><b className="vt-rotten">{count('rotten')}</b> Rotten</span><span>{count('unrated')} not yet rated</span><span>{count('unavailable')} not available</span></p>
      {needle ? (
        <ul className="res" aria-live="polite">
          {hit.length ? hit.map(row) : <li className="none">We haven&apos;t checked &quot;{q.trim()}&quot; yet. Careful: not checked doesn&apos;t mean safe.</li>}
        </ul>
      ) : GROUPS.map(([v, label]) => {
        const list = here.filter((b) => (v === 'fresh' ? b.v === 'fresh' || b.v === 'certified' : b.v === v));
        if (!list.length) return v === 'fresh' ? <p key={v} className="heads" style={{ marginTop: 20 }}><b>No broker is Fresh in {countries[cc].name} yet.</b> We&apos;d rather say that than fill the list. The least-rotten options are below, still labelled Rotten.</p> : null;
        return (<div key={v}><p className="grp">{label}</p><ul className="res">{list.map(row)}</ul></div>);
      })}
    </>
  );
}
