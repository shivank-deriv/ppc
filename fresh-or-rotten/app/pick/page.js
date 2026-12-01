import { load, index } from '@/lib/data';
import Picker from '@/components/Picker';
export const metadata = { title: 'Pick a broker for me', description: 'Three questions, one name. And if nothing is Fresh where you live, we say so.' };
export default function Page() { const d = load(); return <Picker countries={d.countries} index={index()} />; }
