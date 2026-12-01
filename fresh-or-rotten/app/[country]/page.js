import Link from 'next/link';
import { notFound } from 'next/navigation';
import { load, index } from '@/lib/data';
import Finder from '@/components/Finder';

export const dynamicParams = false;
export function generateStaticParams() { return Object.values(load().countries).map((c) => ({ country: c.slug })); }
export async function generateMetadata({ params }) {
  const { country } = await params; const d = load(); const c = d.countries[d.bySlug[country]];
  return c ? { title: `Brokers in ${c.name}: Fresh or Rotten`, description: `Every broker we check in ${c.name}, judged on the company that would actually hold your money there.` } : {};
}
export default async function Page({ params }) {
  const { country } = await params; const d = load(); const cc = d.bySlug[country];
  if (!cc) notFound();
  const c = d.countries[cc]; const src = d.homeWarnings.sources[cc];
  return (
    <section className="band"><div className="wrap">
      <h1>Is your broker safe in {c.name}?</h1>
      <p className="lede">One word, Fresh or Rotten, for the company that would actually hold your money in {c.name}.</p>
      <Finder countries={Object.fromEntries(Object.entries(d.countries).map(([k, c]) => [k, { name: c.name, slug: c.slug }]))} index={index()} initial={cc} remember={false} />
      <p className="mute" style={{ fontSize: 15, marginTop: 24 }}>{src ? <>Home-regulator warnings for {c.name} come from the <a href={src.url} rel="nofollow noopener noreferrer" target="_blank">{src.name}</a>, read on {src.fetched}.</> : <>We do not yet read {c.name}&apos;s regulator warning list automatically. Warnings here come from desk research, so a missing warning is not proof there is none.</>}</p>
      <Link className="pickme" href="/pick"><div>Don&apos;t have a broker yet?<span>Answer 3 questions. Get 1 name.</span></div><span className="go" aria-hidden="true">→</span></Link>
    </div></section>
  );
}
