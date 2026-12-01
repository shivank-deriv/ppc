import Link from 'next/link';
import { load, index } from '@/lib/data';
import Finder from '@/components/Finder';

export default function Home() {
  const d = load(); const idx = index();
  return (
    <section className="band"><div className="wrap">
      <h1>Is your broker safe where you live?</h1>
      <p className="lede">One word, Fresh or Rotten, for the company that would actually hold your money.</p>
      <Finder countries={Object.fromEntries(Object.entries(d.countries).map(([k, c]) => [k, { name: c.name, slug: c.slug }]))} index={idx} initial="NG" remember />
      <Link className="pickme" href="/pick"><div>Don&apos;t have a broker yet?<span>Answer 3 questions. Get 1 name.</span></div><span className="go" aria-hidden="true">→</span></Link>
    </div></section>
  );
}
