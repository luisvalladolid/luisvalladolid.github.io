// Publishes a blog post from the /write page by committing to GitHub.
// Netlify environment variables:
//   BLOG_PASSWORD   (required) the password typed on the Write page
//   GITHUB_TOKEN    (required) fine-grained token with Contents: Read and write on this repo
//   GITHUB_REPO     (optional) defaults to luisvalladolid/luisvalladolid-blog
//   GITHUB_BRANCH   (optional) defaults to main
//   OPENAI_API_KEY  (optional) enables "Tidy up with AI"

const json = (obj, status = 200) => new Response(JSON.stringify(obj), { status, headers: { 'content-type': 'application/json' } });
const b64 = s => Buffer.from(s, 'utf8').toString('base64');
const unb64 = s => Buffer.from(s, 'base64').toString('utf8');

function slugify(s) {
  return String(s).toLowerCase().normalize('NFKD').replace(/[̀-ͯ]/g, '')
    .replace(/[^a-z0-9]+/g, '-').replace(/^-+|-+$/g, '').slice(0, 60).replace(/-+$/, '') || 'post';
}

function manilaDate() {
  // YYYY-MM-DD in Philippine time
  return new Intl.DateTimeFormat('en-CA', { timeZone: 'Asia/Manila', year: 'numeric', month: '2-digit', day: '2-digit' }).format(new Date());
}

function firstWords(text, n) {
  const words = text.replace(/[#>*_`\[\]()]/g, '').split(/\s+/).filter(Boolean);
  return words.slice(0, n).join(' ') + (words.length > n ? '…' : '');
}

async function tidy(text, title, key) {
  const res = await fetch('https://api.openai.com/v1/chat/completions', {
    method: 'POST',
    headers: { 'content-type': 'application/json', authorization: `Bearer ${key}` },
    signal: AbortSignal.timeout(45000),
    body: JSON.stringify({
      model: 'gpt-4o-mini',
      response_format: { type: 'json_object' },
      messages: [
        { role: 'system', content: 'You turn a spoken voice transcript into a blog post. Keep the author\'s own words, voice, opinions and first person. Only fix punctuation, capitalisation, filler words (um, uh, like, you know), false starts and repeated phrases, and split it into paragraphs. Add a few short "## " section headings only if the post is long. Do not add facts, examples or ideas that are not in the transcript. Return JSON: {"title": string, "summary": one sentence under 25 words, "markdown": string}.' },
        { role: 'user', content: (title ? `Title the author chose: ${title}\n\n` : '') + `Transcript:\n${text}` }
      ]
    })
  });
  if (!res.ok) throw new Error('AI tidy-up failed');
  const data = await res.json();
  const out = JSON.parse(data.choices[0].message.content);
  if (!out.markdown) throw new Error('AI tidy-up returned nothing');
  return out;
}

async function gh(path, opts = {}) {
  const repo = Netlify.env.get('GITHUB_REPO') || 'luisvalladolid/luisvalladolid-blog';
  const res = await fetch(`https://api.github.com/repos/${repo}/contents/${path}`, {
    ...opts,
    headers: { authorization: `Bearer ${Netlify.env.get('GITHUB_TOKEN')}`, accept: 'application/vnd.github+json', 'user-agent': 'lv-blog-publisher', 'content-type': 'application/json' },
    signal: AbortSignal.timeout(15000)
  });
  return res;
}

export default async (request) => {
  if (request.method !== 'POST') return json({ error: 'Method not allowed' }, 405);
  const password = Netlify.env.get('BLOG_PASSWORD');
  if (!password || !Netlify.env.get('GITHUB_TOKEN')) return json({ error: 'Publishing is not set up yet (missing BLOG_PASSWORD or GITHUB_TOKEN in Netlify).' }, 503);

  let input;
  try {
    const raw = await request.text();
    if (raw.length > 200000) return json({ error: 'Post is too long.' }, 413);
    input = JSON.parse(raw);
  } catch { return json({ error: 'Invalid request.' }, 400); }

  if (input.password !== password) {
    await new Promise(r => setTimeout(r, 800));
    return json({ error: 'Wrong password.' }, 401);
  }

  let text = String(input.text || '').trim();
  let title = String(input.title || '').trim().slice(0, 140);
  if (text.length < 20) return json({ error: 'Say or type a bit more first.' }, 400);
  let summary = '';

  if (input.tidy) {
    const key = Netlify.env.get('OPENAI_API_KEY');
    if (!key) return json({ error: 'AI tidy-up is not set up (no OPENAI_API_KEY). Untick it to post as-is.' }, 400);
    try {
      const out = await tidy(text, title, key);
      text = String(out.markdown).trim();
      title = title || String(out.title || '').trim();
      summary = String(out.summary || '').trim();
    } catch (e) { return json({ error: e.message }, 502); }
  }

  if (!title) title = firstWords(text.split(/\n/)[0], 8).replace(/[.,;:!?…]+$/, '');
  if (!summary) summary = firstWords(text, 24);

  const branch = Netlify.env.get('GITHUB_BRANCH') || 'main';
  const listPath = 'posts/posts.json';

  // Read the current post list
  const listRes = await gh(`${listPath}?ref=${branch}`);
  if (!listRes.ok) return json({ error: `Could not read the post list from GitHub (${listRes.status}). Check GITHUB_TOKEN.` }, 502);
  const listFile = await listRes.json();
  let posts;
  try { posts = JSON.parse(unb64(listFile.content)); } catch { return json({ error: 'posts.json on GitHub is not valid JSON.' }, 500); }

  // Unique slug
  const base = slugify(title);
  let slug = base, n = 2;
  while (posts.some(p => p.slug === slug)) slug = `${base}-${n++}`;

  const date = manilaDate();
  const entry = { slug, title, date, summary };
  if (input.draft) entry.draft = true;

  // 1) Write the essay file
  const postRes = await gh(`posts/${slug}.md`, {
    method: 'PUT',
    body: JSON.stringify({ message: `New post: ${title}`, content: b64(text + '\n'), branch })
  });
  if (!postRes.ok) return json({ error: `GitHub refused the post file (${postRes.status}).` }, 502);

  // 2) Add it to the top of the list
  posts.unshift(entry);
  const putList = await gh(listPath, {
    method: 'PUT',
    body: JSON.stringify({ message: `Add "${title}" to post list`, content: b64(JSON.stringify(posts, null, 2) + '\n'), sha: listFile.sha, branch })
  });
  if (!putList.ok) return json({ error: `Saved the essay, but GitHub refused the post list update (${putList.status}). Try again.` }, 502);

  return json({ ok: true, slug, title, draft: !!input.draft });
};

export const config = { path: '/api/publish-post', method: 'POST' };
