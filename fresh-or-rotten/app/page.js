import Link from 'next/link';
import { load, index } from '@/lib/data';
import Finder from '@/components/Finder';

export default function Home() {
  const d = load(); const idx = index();
  const all = Object.values(idx).flat().filter((b) => b.v !== 'unavailable'); const total = all.length; const called = all.filter((b) => b.v !== 'unrated').length;
  return (
    <section className="band"><div className="wrap">
      <h1>Is your broker safe where you live?</h1>
      <p className="lede">Most broker rankings are adverts. This one isn&apos;t. One word, Fresh or Rotten, for the company that would actually hold your money, and the evidence behind it.</p>
      <Finder countries={Object.fromEntries(Object.entries(d.countries).map(([k, c]) => [k, { name: c.name, slug: c.slug }]))} index={idx} initial="NG" remember />
      <Link className="pickme" href="/pick"><div>Don&apos;t have a broker yet?<span>Answer 3 questions. Get 1 name.</span></div><span className="go" aria-hidden="true">→</span></Link>
      <ul className="creed">
        <li><b>We have opinions.</b>We say what&apos;s good and we say what&apos;s nonsense, and we show the evidence for both.</li>
        <li><b>We say when we&apos;re guessing.</b>Every verdict tells you how sure we are. When we&apos;re not, we show our reasoning and how to check it yourself.</li>
        <li><b>We don&apos;t pretend to know everything.</b>Right now we can call {called} of {total} broker-and-country pairs. The rest say &quot;Not yet rated&quot; until we&apos;ve checked enough.</li>
      </ul>
    </div></section>
  );
}
