# luisvalladolid.github.io

Luis Valladolid's personal essay blog. Plain HTML, hosted free on GitHub Pages.
Separate from the Luis Valladolid Systems landing page (lv-systems.netlify.app).

## Post by voice (easiest)

1. Open **https://luisvalladolid.github.io/write/** in Chrome or Edge.
2. First time only: open **Settings** and paste a GitHub key (fine-grained token for this repo,
   Contents: Read and write). Optionally add an OpenAI key to use **Tidy up with AI**.
   Keys are saved only in that browser.
3. Tap the microphone, talk, tap again to stop, fix any words, press **Publish**.
   The post is live about a minute later.

## Post by editing files

1. Add `posts/<slug>.md` with the essay in Markdown.
2. Add `{ "slug", "title", "date": "YYYY-MM-DD", "summary" }` to the top of `posts/posts.json`
   (add `"draft": true` to hide it).
3. Commit. GitHub Pages updates the site in about a minute, and the **Update RSS feed** action refreshes `rss.xml`.

## Newsletter

The sign-up form is an Airtable form embedded on the site. Sign-ups land in the
**Blog Newsletter** Airtable base, table **Subscribers**.

## Files

- `index.html`: home, writing list, essay pages, about, newsletter
- `posts/`: essays and the post list
- `write/`: the voice posting page (not linked from the site; needs your GitHub key)
- `scripts/rss.mjs`: builds `rss.xml` on each deploy
- `.github/workflows/rss.yml`: rebuilds `rss.xml` when posts change (Pages serves the `main` branch as is)

## New-post emails

When `posts/posts.json` gains a newly published post, the **Email subscribers about new posts**
workflow sends its title, summary and link to an Airtable automation (webhook URL stored in the
repo secret `AIRTABLE_POST_WEBHOOK`). Airtable then emails every subscriber marked Subscribed.
New subscribers get a welcome email from the **Welcome new subscriber** automation.

## Editing a post

Open any post on the blog in the browser where your GitHub key is saved and press **Edit this post**
(visitors never see the button). Or go to `/write/` and pick a post from **Edit an existing post**,
including hidden drafts. Change the title, summary or text, then press **Save changes**.
Unticking "Save as hidden draft" publishes a draft, which also emails subscribers.
