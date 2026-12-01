'use client';
import { useEffect, useState } from 'react';
import Link from 'next/link';

const DEP = [['Less than USD 50', 49], ['USD 50 to 250', 250], ['USD 250 to 1,000', 1000], ['More than USD 1,000', 1e9]];
const CARE = [['safety', 'Keeping my money safe', 'We rank by the safety checks first.'], ['cost', 'Low trading costs', 'We rank by typical EURUSD cost first.'], ['local', 'Paying in and out locally', 'We put brokers with local bank, mobile money or e-wallet options first.']];

export default function Picker({ countries, index }) {
  const [step, setStep] = useState(0);
  const [a, setA] = useState({ cc: null, dep: null, care: null });
  const [last, setLast] = useState(null);
  useEffect(() => { try { const s = localStorage.getItem('for-country'); if (s && countries[s]) setLast(s); } catch {} }, [countries]);
  const answer = (k, v) => { setA({ ...a, [k]: v }); setStep(step + 1); if (k === 'cc') { try { localStorage.setItem('for-country', v); } catch {} } };
  const reset = () => { setA({ cc: null, dep: null, care: null }); setStep(0); };

  if (step > 2) {
    const c = countries[a.cc];
    const fresh = index[a.cc].filter((b) => b.v === 'fresh' || b.v === 'certified');
    const fit = fresh.filter((b) => b.min != null && b.min <= DEP[a.dep][1]);
    const key = { safety: (b) => -(b.s ?? 0), cost: (b) => b.cost ?? 99, local: (b) => (b.local ? 0 : 1) }[a.care];
    const sorted = fit.slice().sort((x, y) => key(x) - key(y) || y.f - x.f);
    const again = <p style={{ marginTop: 22 }}><button className="linkb" type="button" onClick={reset} style={{ color: '#fff' }}>Start over</button></p>;
    if (!sorted.length) {
      const msg = !fresh.length ? `No broker we check is Fresh in ${c.name} right now.` : `Every Fresh broker in ${c.name} needs more than that to start. The lowest minimum is USD ${Math.min(...fresh.filter((b) => b.min != null).map((b) => b.min))}.`;
      return (<section className="verdict v-unrated"><div className="wrap"><p className="vname">Our honest answer</p><h1 className="vword">None of them</h1><p className="vwhy">{msg} We&apos;d rather say that than send you somewhere bad.</p><Link className="cta" href={`/${c.slug}`}>See every broker in {c.name}<small>Including the ones we call Rotten, and why.</small></Link><p className="fine">We make nothing from this answer.</p>{again}</div></section>);
    }
    const pick = sorted[0], alt = sorted[1];
    return (<section className={`verdict v-${pick.v}`}><div className="wrap"><p className="vname">Your broker in {c.name}</p><h1 className="vword long">{pick.name}</h1>
      <p className="vwhy">It&apos;s Fresh in {c.name} at {pick.f}% of what we could check, with safety at {pick.s}%. You can start with USD {pick.min}{pick.local ? ', and it takes local payments' : ''}.</p>
      <p className="fine" style={{ marginTop: 0 }}>Of {fit.length} Fresh broker{fit.length === 1 ? '' : 's'} in {c.name} that fit your budget, it ranks first on what you said matters most.</p>
      <Link className="cta" href={`/${c.slug}/${pick.id}`}>See why it&apos;s Fresh<small>Then deposit a little, withdraw some, and only then add more.</small></Link>
      {alt ? <p className="alt2">Not feeling it? Second choice: <Link href={`/${c.slug}/${alt.id}`}>{alt.name}</Link>.</p> : null}{again}</div></section>);
  }
  const qs = [
    ['Where do you live?', Object.entries(countries).sort(([x], [y]) => (x === last ? -1 : y === last ? 1 : 0)).map(([k, c]) => [k, c.name, c.region]), 'cc', true],
    ['How much are you starting with?', DEP.map((d, i) => [i, d[0], '']), 'dep', false],
    ['What matters most to you?', CARE, 'care', false],
  ][step];
  return (<section className="band"><div className="wrap">
    <div className="step"><span>Question {step + 1} of 3</span><span className="dots" aria-hidden="true">{[0, 1, 2].map((i) => <i key={i} className={i <= step ? 'on' : ''} />)}</span></div>
    <h1>{qs[0]}</h1>
    <div className={`opts${qs[3] ? ' two' : ''}`}>{qs[1].map(([v, t, s]) => <button key={v} className="opt" type="button" onClick={() => answer(qs[2], v)}>{t}{s ? <span>{s}</span> : null}</button>)}</div>
    <p style={{ marginTop: 22 }}>{step ? <button className="linkb" type="button" onClick={() => setStep(step - 1)}>Back</button> : <Link href="/" className="mute">I already have one. Check it.</Link>}</p>
  </div></section>);
}
