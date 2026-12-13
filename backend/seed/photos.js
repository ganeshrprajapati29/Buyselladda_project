/*
 * Downloads real, freely-licensed product photos from Wikimedia Commons for demo listings
 * that have no photo bundled in seed/images. Runs on the server during `npm run seed`.
 * Every photo's author and licence is recorded (shown on the /page/photo-credits page).
 */
const fs = require('fs');
const path = require('path');

const UA = 'BuySellAddaDemoSeed/2.0 (https://test.buyselladda.com; demo listing photos)';
const OK = /^(CC0|Public domain|PD|CC BY(-SA)? [0-9.]+)/i;
const sleep = (ms) => new Promise((r) => setTimeout(r, ms));

async function get(url, type = 'json') {
  for (let i = 0; i < 4; i++) {
    const res = await fetch(url, { headers: { 'User-Agent': UA } });
    if (res.status === 429) { await sleep(20000 * (i + 1)); continue; }
    if (!res.ok) throw new Error(`HTTP ${res.status}`);
    return type === 'json' ? res.json() : Buffer.from(await res.arrayBuffer());
  }
  throw new Error('rate limited');
}

async function fetchPhotos(products, uploadDir, hasLocal) {
  const credits = [];
  const todo = products.filter((p) => p.q && !hasLocal(p.key) && !fs.existsSync(path.join(uploadDir, `seed-web-${p.key}-1.jpg`)));
  if (!todo.length) return credits;
  console.log(`Downloading photos for ${todo.length} demo listings from Wikimedia Commons...`);
  for (const p of todo) {
    try {
      const q = new URLSearchParams({ action: 'query', generator: 'search', gsrsearch: `${p.q} filetype:bitmap`, gsrnamespace: '6', gsrlimit: '20', prop: 'imageinfo', iiprop: 'url|extmetadata|size', iiurlwidth: '960', format: 'json' });
      const data = await get(`https://commons.wikimedia.org/w/api.php?${q}`);
      const pages = Object.values(data?.query?.pages || {}).sort((a, b) => (a.index || 99) - (b.index || 99));
      let got = 0;
      for (const pg of pages) {
        if (got >= 2) break;
        const ii = pg.imageinfo?.[0];
        const m = ii?.extmetadata || {};
        const lic = m.LicenseShortName?.value || '';
        if (!ii || !OK.test(lic) || ii.width < ii.height * 1.05 || ii.width < 800 || !/\.jpe?g$/i.test(pg.title)) continue;
        const buf = await get(ii.thumburl.replace('://thumb.wikimedia.org', '://upload.wikimedia.org'), 'buf');
        const file = `seed-web-${p.key}-${got + 1}.jpg`;
        fs.writeFileSync(path.join(uploadDir, file), buf);
        const artist = String(m.Artist?.value || 'Unknown').replace(/<[^>]+>/g, '').replace(/\s+/g, ' ').trim();
        credits.push(`${file}: "${pg.title.slice(5)}" by ${artist}, ${lic}, ${ii.descriptionurl}`);
        got++;
        await sleep(1200);
      }
      console.log(`  ${p.key}: ${got} photo(s)`);
    } catch (e) {
      console.log(`  ${p.key}: skipped (${e.message})`);
    }
    await sleep(1500);
  }
  return credits;
}

module.exports = { fetchPhotos };
