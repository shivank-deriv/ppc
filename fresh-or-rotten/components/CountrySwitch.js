'use client';
import { useRouter } from 'next/navigation';
export default function CountrySwitch({ countries, current, broker }) {
  const router = useRouter();
  return (
    <select className="csw" aria-label="Country" value={current} onChange={(e) => { try { localStorage.setItem('for-country', e.target.value); } catch {} router.push(`/${countries[e.target.value].slug}/${broker}`); }}>
      {Object.entries(countries).map(([k, c]) => <option key={k} value={k}>{c.name}</option>)}
    </select>
  );
}
