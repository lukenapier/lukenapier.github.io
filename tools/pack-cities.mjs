// node tools/pack-cities.mjs path/to/cities500.txt
// Packs the GeoNames list (geonames.org, CC BY 4.0) into personal/cities.txt:
// line 1 groups [country, region, count, 1 if the region's own name is known], line 2 six characters per place
// (position to 0.01 degrees, then size), then names, then other names of big cities with a tab and the line they mean.
import fs from 'node:fs'; import { createHash } from 'node:crypto';
import { flat } from '../personal/cities.js';
const NAMED = {
  US: Object.fromEntries('AL Alabama,AK Alaska,AZ Arizona,AR Arkansas,CA California,CO Colorado,CT Connecticut,DE Delaware,DC Washington DC,FL Florida,GA Georgia,HI Hawaii,ID Idaho,IL Illinois,IN Indiana,IA Iowa,KS Kansas,KY Kentucky,LA Louisiana,ME Maine,MD Maryland,MA Massachusetts,MI Michigan,MN Minnesota,MS Mississippi,MO Missouri,MT Montana,NE Nebraska,NV Nevada,NH New Hampshire,NJ New Jersey,NM New Mexico,NY New York,NC North Carolina,ND North Dakota,OH Ohio,OK Oklahoma,OR Oregon,PA Pennsylvania,RI Rhode Island,SC South Carolina,SD South Dakota,TN Tennessee,TX Texas,UT Utah,VT Vermont,VA Virginia,WA Washington,WV West Virginia,WI Wisconsin,WY Wyoming'.split(',').map((s) => [s.slice(0, 2), s.slice(3)])),
  CA: { '01': 'Alberta', '02': 'British Columbia', '03': 'Manitoba', '04': 'New Brunswick', '05': 'Newfoundland and Labrador', '07': 'Nova Scotia', '08': 'Ontario', '09': 'Prince Edward Island', 10: 'Quebec', 11: 'Saskatchewan', 12: 'Yukon', 13: 'Northwest Territories', 14: 'Nunavut' },
  AU: { '01': 'Australian Capital Territory', '02': 'New South Wales', '03': 'Northern Territory', '04': 'Queensland', '05': 'South Australia', '06': 'Tasmania', '07': 'Victoria', '08': 'Western Australia' },
};
const groups = new Map();
for (const line of fs.readFileSync(process.argv[2], 'utf8').split('\n')) {
  const f = line.split('\t'); if (f.length < 15 || !f[8]) continue;
  const k = f[8] + '.' + f[10]; if (!groups.has(k)) groups.set(k, { cc: f[8], region: NAMED[f[8]]?.[f[10]], named: !!NAMED[f[8]]?.[f[10]], list: [] });
  const g = groups.get(k), c = { name: f[1].replace(/\s+/g, ' ').trim(), lat: +f[4], lon: +f[5], pop: +f[14] || 0, alt: f[3], code: f[7] };
  if (!g.named && (c.code === 'PPLA' || (c.code === 'PPLC' && !g.region))) g.region = c.name;
  g.list.push(c);
}
const head = [], names = [], others = []; let codes = '';
for (const g of [...groups.values()].sort((a, b) => a.cc.localeCompare(b.cc))) {
  head.push([g.cc, g.region || '', g.list.length, ...(g.named ? [1] : [])]);
  for (const c of g.list.sort((a, b) => (flat(a.name) < flat(b.name) ? -1 : 1))) {
    let n = Math.round((c.lat + 90) * 100) * 36001 + Math.round((c.lon + 180) * 100), s = '';
    for (let k = 0; k < 5; k++) { s = String.fromCharCode(33 + n % 94) + s; n = Math.floor(n / 94); }
    const size = Math.round(Math.log10(Math.max(c.pop, 100)) * 10) - 20 + (c.code === 'PPLC' ? 4 : 0) - (c.code === 'PPLX' ? 8 : 0);   // neighborhoods rank below towns
    codes += s + String.fromCharCode(33 + Math.max(0, Math.min(90, size)));
    if (c.pop >= 100000 || c.code === 'PPLC') { const seen = new Set([flat(c.name)]); for (const o of c.alt.split(',')) { const q = flat(o); if (o.length > 3 && /^[\p{Script=Latin}\p{M} '’.-]+$/u.test(o) && !/^[A-Z]+$/.test(o) && !seen.has(q)) { seen.add(q); others.push(`${o}\t${names.length}`); } } }
    names.push(c.name);
  }
}
const text = JSON.stringify(head) + '\n' + codes + '\n' + [...names, ...others].join('\n');
fs.writeFileSync('personal/cities.txt', text);
const v = createHash('sha1').update(text).digest('hex').slice(0, 8);
fs.writeFileSync('personal/cities.js', fs.readFileSync('personal/cities.js', 'utf8').replace(/cities\.txt\?v=\w+/, 'cities.txt?v=' + v));
console.log({ places: names.length, otherNames: others.length, groups: head.length, MB: (Buffer.byteLength(text) / 1e6).toFixed(1), v });
