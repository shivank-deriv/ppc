import { load, index } from '@/lib/data';
import Picker from '@/components/Picker';
export const metadata = { title: 'Pick a broker for me', description: 'Three questions, one name. And if nothing is Fresh where you live, we say so.' };
export default function Page() { const d = load(); return <Picker countries={Object.fromEntries(Object.entries(d.countries).map(([k, c]) => [k, { name: c.name, slug: c.slug, region: c.region }]))} index={index()} />; }
