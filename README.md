# luisvalladolid.netlify.app

Luis Valladolid's personal essay blog. Plain HTML, hosted on Netlify. Separate from the
Luis Valladolid Systems landing page.

## Post by voice (easiest)

Open **/write/** on the site in Chrome or Edge, tap the microphone, talk, press **Publish**.
The post is live about a minute later.

One-time setup in Netlify → Site configuration → Environment variables, then redeploy:

- `BLOG_PASSWORD`: the password you type on the Write page
- `GITHUB_TOKEN`: a fine-grained GitHub token for this repo only, with Contents: Read and write
- `OPENAI_API_KEY` (optional): turns on "Tidy up with AI"

## Post by editing files

1. Add `posts/<slug>.md` with the essay in Markdown.
2. Add `{ "slug", "title", "date": "YYYY-MM-DD", "summary" }` to the top of `posts/posts.json`
   (add `"draft": true` to hide it).
3. Commit and push. Netlify rebuilds the site and `rss.xml`.

## Files

- `index.html`: home, writing list, essay pages, about, newsletter
- `posts/`: essays and the post list
- `write/`: the voice posting page (not linked from the site, password protected)
- `netlify/functions/publish-post.mjs`: commits new posts to GitHub
- `scripts/rss.mjs`: builds `rss.xml` on each deploy

Newsletter sign-ups appear in Netlify under Forms → newsletter.
