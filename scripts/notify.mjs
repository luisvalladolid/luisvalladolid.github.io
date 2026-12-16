// Tells Airtable about newly published posts so it can email subscribers.
// Compares posts/posts.json before and after the push. Needs AIRTABLE_POST_WEBHOOK.
import { execSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
const hook = process.env.AIRTABLE_POST_WEBHOOK;
const SITE = 'https://luisvalladolid.github.io';
if (!hook) { console.log('AIRTABLE_POST_WEBHOOK not set; skipping.'); process.exit(0); }
const send = async (p) => {
  const r = await fetch(hook, { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify(p) });
  console.log(`Sent "${p.title}" -> ${r.status} ${await r.text()}`);
  if (!r.ok) process.exitCode = 1;
};
if (process.env.TEST_SEND === 'true') {
  await send({ title: 'Test post', summary: 'This is a test from the blog setup.', url: SITE + '/' });
  process.exit();
}
const now = JSON.parse(readFileSync('posts/posts.json', 'utf8'));
let before = [];
try { before = JSON.parse(execSync(`git show ${process.env.BEFORE_SHA || 'HEAD~1'}:posts/posts.json`, { encoding: 'utf8' })); } catch { before = []; }
const wasLive = new Set(before.filter(p => !p.draft).map(p => p.slug));
const fresh = now.filter(p => !p.draft && !wasLive.has(p.slug));
if (!fresh.length) console.log('No newly published posts.');
for (const p of fresh) await send({ title: p.title, summary: p.summary || '', url: `${SITE}/#${encodeURIComponent(p.slug)}` });
