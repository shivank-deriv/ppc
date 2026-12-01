import Link from 'next/link';
import { load, index } from '@/lib/data';
import Finder from '@/components/Finder';

export default function Home() {
  const d = load(); const idx = index();
  const regions = ['Africa', 'Asia', 'Latin America'];
  return (
    <section className="band"><div className="wrap">
      <h1>Is your broker safe where you live?</h1>
      <p className="lede">Type your broker&apos;s name. We&apos;ll tell you if it&apos;s Fresh or Rotten in your country, and why.</p>
      <Finder countries={d.countries} index={idx} initial="NG" remember />
      <Link className="pickme" href="/pick"><div>Don&apos;t have a broker yet?<span>Answer 3 questions. Get 1 name.</span></div><span aria-hidden="true">Start</span></Link>
      {regions.map((r) => (
        <div key={r}><h3>{r}</h3>
          <ul className="geo">{Object.entries(d.countries).filter(([, c]) => c.region === r).map(([k, c]) => {
            const n = idx[k].filter((b) => b.v === 'fresh' || b.v === 'certified').length; const rot = idx[k].filter((b) => b.v === 'rotten').length;
            return <li key={k}><Link href={`/${c.slug}`}>{c.name}<span>{n} Fresh · {rot} Rotten</span></Link></li>;
          })}</ul>
        </div>
      ))}
    </div></section>
  );
}
