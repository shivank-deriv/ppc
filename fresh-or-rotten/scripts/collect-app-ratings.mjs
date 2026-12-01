// Collector for check P2. Reads app identifiers from the broker files, asks both stores, writes data/app-ratings.json.
// Usage: node scripts/collect-app-ratings.mjs   (needs outbound access to itunes.apple.com and play.google.com)
import fs from 'node:fs';
import { execFileSync } from 'node:child_process';
const get = (u) => { try { return execFileSync('curl', ['-sS', '-m', '30', '-L', '-A', 'Mozilla/5.0 (X11; Linux x86_64) Chrome/126 Safari/537.36', '-H', 'Accept-Language: en-US', u], { encoding: 'utf8', maxBuffer: 5e7 }); } catch { return ''; } };
const dir = 'data/brokers';
const out = {};
const today = new Date().toISOString().slice(0, 10);
for (const f of fs.readdirSync(dir)) {
  const b = JSON.parse(fs.readFileSync(`${dir}/${f}`, 'utf8'));
  const o = b.offer.default;
  const rec = { ios: null, android: null, observed: today };
  let ios = null;
  // Only apps named by id in the broker file are looked up: a name search returns companion apps and look-alikes.
  let store = 'us';
  if (o.ios_app_id) for (const c of ['us', 'gb', 'za', 'my']) { try { ios = JSON.parse(get(`https://itunes.apple.com/lookup?id=${o.ios_app_id}&country=${c}`)).results[0]; } catch {} if (ios) { store = c; break; } }
  if (ios && ios.userRatingCount != null) rec.ios = { id: String(ios.trackId), name: ios.trackName, seller: ios.sellerName, rating: ios.averageUserRating, count: ios.userRatingCount, store, url: `https://apps.apple.com/${store}/app/id${ios.trackId}` };
  if (o.android_package) {
    const url = `https://play.google.com/store/apps/details?id=${o.android_package}&hl=en&gl=us`;
    const h = get(url);
    const title = (h.match(/<title[^>]*>([^<]*)<\/title>/) || [])[1] || '';
    const rating = (h.match(/"starRating":\s*"?([\d.]+)/) || h.match(/aria-label="Rated ([\d.]+) stars out of five/) || [])[1];
    const count = (h.match(/"ratingCount":\s*"?(\d+)/) || [])[1] || ((h.match(/>([\d.,]+[KM]?) reviews</) || [])[1]);
    const n = count && /[KM]/.test(count) ? Math.round(parseFloat(count) * (count.includes('M') ? 1e6 : 1e3)) : count ? Number(String(count).replace(/,/g, '')) : null;
    if (rating && n) rec.android = { package: o.android_package, name: title.replace(/ - Apps on Google Play/, ''), rating: Number(rating), count: n, url };
  }
  if (rec.ios || rec.android) out[b.id] = rec;
  console.log(b.id.padEnd(16), rec.ios ? `${rec.ios.name} | ${rec.ios.seller} | ${rec.ios.rating?.toFixed(2)} (${rec.ios.count})` : '-', ' || ', rec.android ? `${rec.android.name} | ${rec.android.rating} (${rec.android.count})` : '-');
}
fs.writeFileSync('data/app-ratings.json', JSON.stringify(out, null, 1));
