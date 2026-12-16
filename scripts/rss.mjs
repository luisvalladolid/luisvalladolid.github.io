// Builds rss.xml from posts/posts.json. Netlify runs this on every deploy.
import { readFileSync, writeFileSync } from 'node:fs';
const SITE = process.env.URL || 'https://luisvalladolid.netlify.app';
const esc = s => String(s).replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&apos;' }[c]));
const posts = JSON.parse(readFileSync('posts/posts.json', 'utf8'))
  .filter(p => !p.draft)
  .sort((a, b) => b.date.localeCompare(a.date));
const items = posts.map(p => `  <item>
    <title>${esc(p.title)}</title>
    <link>${SITE}/#${esc(p.slug)}</link>
    <guid>${SITE}/#${esc(p.slug)}</guid>
    <pubDate>${new Date(p.date + 'T00:00:00+08:00').toUTCString()}</pubDate>
    <description>${esc(p.summary || '')}</description>
  </item>`).join('\n');
writeFileSync('rss.xml', `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
<channel>
  <title>Luis Valladolid</title>
  <link>${SITE}/</link>
  <description>Essays on automation, work, and building things.</description>
${items}
</channel>
</rss>
`);
console.log(`rss.xml: ${posts.length} posts`);
