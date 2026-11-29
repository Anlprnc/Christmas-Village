/**
 * Static, crawlable pages generated at build time from the app's own data.
 * The 3D village is rendered by JavaScript; these pages give search engines
 * (and anyone without WebGL) real text about the Christmas village, its
 * Christmas movies and its free Christmas postcards, each linking into the app.
 */
import { LOCATIONS } from '../src/data/locations.ts'
import { FILMS } from '../src/locations/cinema/films.ts'
import { RECORDS } from '../src/audio/records.ts'
import { DESIGNS } from '../src/locations/post/postcard.ts'

export interface SeoPage {
  slug: string
  title: string
  description: string
  html: (site: string, gaId?: string) => string
}

const esc = (s: string) => s.replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;')

function jsonLd(data: unknown) {
  return `<script type="application/ld+json">${JSON.stringify(data).replace(/</g, '\\u003c')}</script>`
}

function layout(opts: { site: string; gaId: string; slug: string; title: string; description: string; body: string; ld: unknown[] }) {
  const url = opts.site ? `${opts.site}/${opts.slug}/` : `/${opts.slug}/`
  const abs = (p: string) => (opts.site ? `${opts.site}${p}` : p)
  const breadcrumbs = {
    '@context': 'https://schema.org',
    '@type': 'BreadcrumbList',
    itemListElement: [
      { '@type': 'ListItem', position: 1, name: 'Christmasville', item: abs('/') },
      { '@type': 'ListItem', position: 2, name: opts.title.split(' · ')[0], item: url },
    ],
  }
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0, viewport-fit=cover" />
<title>${esc(opts.title)}</title>
<meta name="description" content="${esc(opts.description)}" />
<meta name="robots" content="index, follow, max-image-preview:large" />
<meta name="theme-color" content="#0b1422" />
${opts.site ? `<link rel="canonical" href="${url}" />\n<meta property="og:url" content="${url}" />` : ''}
<meta property="og:site_name" content="Christmasville" />
<meta property="og:type" content="article" />
<meta property="og:title" content="${esc(opts.title)}" />
<meta property="og:description" content="${esc(opts.description)}" />
<meta property="og:image" content="${abs('/og-image.jpg')}" />
<meta name="twitter:card" content="summary_large_image" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="apple-touch-icon" href="/apple-touch-icon.png" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;0,600;1,500&family=Manrope:wght@400;500;600&display=swap" rel="stylesheet" />
<style>${CSS}</style>
${[breadcrumbs, ...opts.ld].map(jsonLd).join('\n')}
</head>
<body>
<header class="top">
  <a class="brand" href="/">✦ CHRISTMASVILLE</a>
  <nav aria-label="Pages">
    <a href="/christmas-village/"${opts.slug === 'christmas-village' ? ' aria-current="page"' : ''}>The village</a>
    <a href="/christmas-movies/"${opts.slug === 'christmas-movies' ? ' aria-current="page"' : ''}>Christmas movies</a>
    <a href="/christmas-postcards/"${opts.slug === 'christmas-postcards' ? ' aria-current="page"' : ''}>Christmas postcards</a>
  </nav>
</header>
<main>
${opts.body}
</main>
<footer>
  <p class="cta-wrap"><a class="cta" href="/">Enter the Christmas village</a></p>
  <p>Christmasville is a free interactive 3D Christmas village you can explore in your browser. Somewhere in the world, it's always Christmas.</p>
</footer>
${analyticsSnippet(opts.gaId)}
</body>
</html>`
}

/**
 * The same consent-first Google Analytics as the village: nothing loads until the
 * visitor agrees, and the choice is shared with the app (same storage key).
 */
function analyticsSnippet(gaId: string) {
  if (!/^G-[A-Z0-9]+$/i.test(gaId)) return ''
  return `<div id="cv-consent" class="consent" role="dialog" aria-label="Counting visits" hidden>
  <p class="consent-title">May we count your visit?</p>
  <p>With your permission, Christmasville uses Google Analytics cookies to count visitors. No ads, nothing sold. You can change your mind any time in the village's Settings.</p>
  <p><button type="button" data-yes>Yes, count me</button> <button type="button" data-no class="ghost">No thanks</button></p>
</div>
<script>
(function () {
  var ID = ${JSON.stringify(gaId)}, K = 'christmasville:analytics-consent', c = null;
  try { c = localStorage.getItem(K) } catch (e) {}
  function save(v) { try { localStorage.setItem(K, v) } catch (e) {} }
  function load() {
    window.dataLayer = window.dataLayer || [];
    window.gtag = function () { dataLayer.push(arguments) };
    gtag('js', new Date());
    gtag('config', ID, { allow_google_signals: false, allow_ad_personalization_signals: false });
    var s = document.createElement('script'); s.async = true;
    s.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(ID);
    document.head.appendChild(s);
  }
  if (c === 'granted') { load(); return }
  if (c === 'denied') return;
  var b = document.getElementById('cv-consent'); b.hidden = false;
  b.querySelector('[data-yes]').onclick = function () { save('granted'); b.hidden = true; load() };
  b.querySelector('[data-no]').onclick = function () { save('denied'); b.hidden = true };
})();
</script>`
}

const CSS = `
:root{color-scheme:dark}
*{box-sizing:border-box}
body{margin:0;background:radial-gradient(120% 60% at 50% 0%,#1c2c44 0%,#0b1422 55%,#070d17 100%) fixed;color:#f4f1e9;font:16px/1.7 Manrope,system-ui,sans-serif}
a{color:#d6ad69}
.top{display:flex;flex-wrap:wrap;gap:12px 24px;align-items:center;justify-content:space-between;max-width:960px;margin:0 auto;padding:24px}
.brand{font-family:'Cormorant Garamond',Georgia,serif;font-size:20px;letter-spacing:.22em;text-decoration:none;color:#f4f1e9}
nav{display:flex;flex-wrap:wrap;gap:6px 18px;font-size:12px;letter-spacing:.14em;text-transform:uppercase}
nav a{color:rgba(244,241,233,.7);text-decoration:none}nav a:hover,nav a[aria-current]{color:#d6ad69}
main{max-width:760px;margin:0 auto;padding:24px 24px 8px}
h1,h2,h3{font-family:'Cormorant Garamond',Georgia,serif;font-weight:500;line-height:1.1}
h1{font-size:clamp(36px,6vw,56px);margin:24px 0 12px}
h2{font-size:32px;margin:48px 0 8px;color:#f4f1e9}
h3{font-size:24px;margin:28px 0 4px}
.kicker{font-size:11px;letter-spacing:.26em;text-transform:uppercase;color:#d6ad69;margin:0}
.lead{font-family:'Cormorant Garamond',Georgia,serif;font-style:italic;font-size:22px;color:rgba(244,241,233,.85)}
.meta{font-size:12px;letter-spacing:.14em;text-transform:uppercase;color:rgba(244,241,233,.5);margin:0}
.card{border:1px solid rgba(244,241,233,.1);background:rgba(12,20,32,.55);border-radius:18px;padding:20px 24px;margin:16px 0}
.card p{margin:.4em 0}
ul.clean{padding-left:1.1em}
.cta-wrap{text-align:center;margin:40px 0 16px}
.cta{display:inline-block;background:#d6ad69;color:#172536;text-decoration:none;border-radius:999px;padding:14px 28px;font-size:12px;font-weight:600;letter-spacing:.24em;text-transform:uppercase}
footer{max-width:760px;margin:0 auto;padding:8px 24px 48px;text-align:center;color:rgba(244,241,233,.55);font-size:14px}
details{border-top:1px solid rgba(244,241,233,.1);padding:12px 0}
summary{cursor:pointer;font-family:'Cormorant Garamond',Georgia,serif;font-size:21px}
.consent{position:fixed;left:12px;right:12px;bottom:12px;z-index:10;max-width:440px;margin:0 auto;background:rgba(14,20,30,.94);border:1px solid rgba(244,241,233,.12);border-radius:18px;padding:16px 18px;font-size:13px;color:rgba(244,241,233,.7);box-shadow:0 20px 60px -20px rgba(0,0,0,.7)}
.consent[hidden]{display:none}
.consent p{margin:.3em 0}
.consent-title{font-family:'Cormorant Garamond',Georgia,serif;font-size:19px;color:#f4f1e9}
.consent button{cursor:pointer;border:0;border-radius:999px;background:#d6ad69;color:#172536;padding:10px 18px;font:600 10px Manrope,sans-serif;letter-spacing:.22em;text-transform:uppercase;margin:8px 6px 0 0}
.consent button.ghost{background:transparent;color:rgba(244,241,233,.8);border:1px solid rgba(244,241,233,.2)}
`

/* ------------------------------------------------------------------ */

const VILLAGE_FAQ: [string, string][] = [
  ['Is Christmasville free?', 'Yes. Christmasville is completely free, with no sign-up, no download and no ads.'],
  ['Do I need to download anything?', 'No. The Christmas village runs in your web browser on desktop, tablet and phone. It needs a modern browser with WebGL, which almost every device has.'],
  ['Does it work on phones?', 'Yes. On phones and tablets you can drag to look around, pinch to zoom and tap the name of any place to visit it.'],
  ['Is there Christmas music?', 'Yes, gently. A music box plays in the square, church bells ring in the distance, and the café gramophone plays classic Christmas carols such as Silent Night, Jingle Bells and Deck the Halls. Sound only starts when you enter.'],
  ['Is it suitable for children?', 'Yes. Christmasville is calm and family-friendly, with toys to wake, a snowman, a sleeping cat and a little fox to find.'],
  ['Can I visit at different times of day?', 'Yes. Switch between a winter morning, a Christmas sunset and a magical Christmas night.'],
]

const villagePage: SeoPage = {
  slug: 'christmas-village',
  title: 'Christmas Village · Explore a Virtual 3D Christmas Town | Christmasville',
  description:
    'A free virtual Christmas village to explore in 3D: a snowy Christmas town with a giant Christmas tree, a cosy café, a Christmas market, a toy workshop, a cinema of Christmas movies and a frozen lake.',
  html: (site, gaId = '') =>
    layout({
      site,
      gaId,
      slug: 'christmas-village',
      title: villagePage.title,
      description: villagePage.description,
      ld: [
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: VILLAGE_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
        },
        {
          '@context': 'https://schema.org',
          '@type': 'TouristAttraction',
          name: 'Christmasville Christmas Village (virtual)',
          description: villagePage.description,
          isAccessibleForFree: true,
          url: site ? `${site}/` : '/',
        },
      ],
      body: `
<p class="kicker">Somewhere in the world, it's always Christmas</p>
<h1>A Christmas village you can explore in 3D</h1>
<p class="lead">Christmasville is a snowy little Christmas town, open every day of the year. Wander its cobbled square, warm up by the fire and find the secrets hidden in the snow.</p>
<p>Built like a traditional Alpine and Scandinavian Christmas village, Christmasville gathers half-timbered houses, glowing windows and wrought-iron street lamps around a giant Christmas tree hung with hundreds of lights. Snow falls all the time, smoke drifts from the chimneys and villagers wander between the shops. You can explore the whole Christmas town for free, right in your browser.</p>

<h2>Places to visit in the Christmas town</h2>
${LOCATIONS.map(
  (l) => `<section class="card"><p class="kicker">${esc(l.kicker)}</p><h3>${esc(l.name)}</h3><p>${esc(l.description)}</p>${
    l.id === 'tree' ? '' : `<p><a href="/?visit=${l.id}">Visit ${esc(l.name)}</a></p>`
  }</section>`,
).join('\n')}

<h2>Things to do in the Christmas village</h2>
<ul class="clean">
  <li><strong>Sip hot chocolate by the fire</strong> in Café Kerzenlicht, take a seat in an armchair and play Christmas carols on the gramophone.</li>
  <li><strong>Send a free Christmas postcard</strong> from the Old Post Office. <a href="/christmas-postcards/">How it works</a>.</li>
  <li><strong>Wander the Christmas market</strong>: ice gingerbread hearts, warm your hands on mulled wine, roast chestnuts, knit mittens, light a candle and blow a glass bauble to hang on the great Christmas tree.</li>
  <li><strong>Wake the toys</strong> in the Toy Workshop: a wrapping machine, a toy train, a jack-in-the-box and a music box.</li>
  <li><strong>Pick a Christmas movie</strong> at the Lumière Cinema. <a href="/christmas-movies/">See the programme</a>.</li>
  <li><strong>Skate on the frozen lake</strong> under the stars.</li>
  <li><strong>Find the eight hidden secrets</strong>: a shy snowman, a sleeping café cat, a little fox, a glowing present and more.</li>
</ul>

<h2>Christmas carols on the café gramophone</h2>
<ul class="clean">
${RECORDS.map((r) => `  <li>${esc(r.title)} <span class="meta">${esc(r.credit)}</span></li>`).join('\n')}
</ul>

<h2>Questions about Christmasville</h2>
${VILLAGE_FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
`,
    }),
}

/* ------------------------------------------------------------------ */

const moviesPage: SeoPage = {
  slug: 'christmas-movies',
  title: `${FILMS.length} Classic Christmas Movies to Watch This December | Christmasville`,
  description: `The Lumière Cinema's Christmas movie list: ${FILMS.length} classic and family Christmas films, from It's a Wonderful Life to Elf and Klaus, with why each one is worth watching.`,
  html: (site, gaId = '') =>
    layout({
      site,
      gaId,
      slug: 'christmas-movies',
      title: moviesPage.title,
      description: moviesPage.description,
      ld: [
        {
          '@context': 'https://schema.org',
          '@type': 'ItemList',
          name: 'Classic Christmas movies to watch',
          numberOfItems: FILMS.length,
          itemListElement: FILMS.map((f, i) => ({
            '@type': 'ListItem',
            position: i + 1,
            item: { '@type': 'Movie', name: f.title, dateCreated: String(f.year), description: f.blurb, genre: f.moods },
          })),
        },
      ],
      body: `
<p class="kicker">Tonight at the Lumière Cinema</p>
<h1>${FILMS.length} classic Christmas movies to watch this December</h1>
<p class="lead">The little picture house in Christmasville keeps a programme of well-loved Christmas films: timeless classics, family favourites, romances, animated films and plenty of laughs.</p>
<p>Whether you want a cosy classic for Christmas Eve or a funny Christmas movie for the whole family, here is the Lumière's December list, in our own words.</p>
${FILMS.map(
  (f, i) => `<section class="card">
  <p class="meta">${i + 1}. ${f.year} · ${esc(f.runtime)} · ${esc(f.moods.join(', '))}</p>
  <h2 style="margin-top:6px">${esc(f.title)} (${f.year})</h2>
  <p>${esc(f.blurb)}</p>
  <p><strong>Why we love it:</strong> ${esc(f.why)}</p>
</section>`,
).join('\n')}
<h2>Christmas movies by mood</h2>
<ul class="clean">
${(['Classics', 'Family', 'Romance', 'Animated', 'Laughs'] as const)
  .map((m) => `  <li><strong>${m}:</strong> ${FILMS.filter((f) => f.moods.includes(m)).map((f) => esc(f.title)).join(', ')}</li>`)
  .join('\n')}
</ul>
<p><a href="/?visit=cinema">Open the Lumière Cinema in the Christmas village</a> to browse the posters and tear off a ticket.</p>
`,
    }),
}

/* ------------------------------------------------------------------ */

const POSTCARD_FAQ: [string, string][] = [
  ['Is the Christmas postcard really free?', 'Yes. Writing and sending a postcard from Christmasville is free, with no account and no email address needed.'],
  ['How do I send it?', 'Choose a design, write your message and the name of the person it is for, then copy the postcard link and send it however you like: by message, email or social media.'],
  ['Is my message stored anywhere?', 'No. The whole postcard travels inside its link. Nothing is saved on a server.'],
  ['What does the person receive?', 'When they open the link, the postcard greets them before the Christmas village opens, and turns over to show your message.'],
]

const postcardsPage: SeoPage = {
  slug: 'christmas-postcards',
  title: 'Send a Free Christmas Postcard Online · Digital Christmas E-Card | Christmasville',
  description:
    'Write and send a free digital Christmas postcard from the Old Post Office in Christmasville. Choose an illustrated Christmas card, add your message and share the link. No sign-up needed.',
  html: (site, gaId = '') =>
    layout({
      site,
      gaId,
      slug: 'christmas-postcards',
      title: postcardsPage.title,
      description: postcardsPage.description,
      ld: [
        {
          '@context': 'https://schema.org',
          '@type': 'HowTo',
          name: 'How to send a free Christmas postcard online',
          step: [
            { '@type': 'HowToStep', name: 'Visit the Old Post Office', text: 'Open Christmasville and step into the Old Post Office.' },
            { '@type': 'HowToStep', name: 'Choose a design', text: `Pick one of ${DESIGNS.length} illustrated Christmas postcards.` },
            { '@type': 'HowToStep', name: 'Write your message', text: 'Add who it is for, your Christmas message and your name.' },
            { '@type': 'HowToStep', name: 'Share the link', text: 'Copy the postcard link and send it by message, email or social media.' },
          ],
        },
        {
          '@context': 'https://schema.org',
          '@type': 'FAQPage',
          mainEntity: POSTCARD_FAQ.map(([q, a]) => ({ '@type': 'Question', name: q, acceptedAnswer: { '@type': 'Answer', text: a } })),
        },
      ],
      body: `
<p class="kicker">The Old Post Office · est. 1874</p>
<h1>Send a free Christmas postcard</h1>
<p class="lead">Brass mailboxes, wax seals and a writing desk by the window. Every letter written here finds its way home.</p>
<p>In the post office of Christmasville you can write a digital Christmas postcard, a free Christmas e-card, to anyone you like. Pick an illustrated card, write a few warm words, and we'll stamp it with the village postmark. Then copy the link and send it on its way.</p>
<h2>Choose your Christmas card</h2>
<ul class="clean">
${DESIGNS.map((d) => `  <li>${esc(d.name)}</li>`).join('\n')}
</ul>
<h2>How to send your Christmas postcard</h2>
<ol>
  <li>Open the <a href="/?visit=post">Old Post Office</a> in Christmasville.</li>
  <li>Choose one of the ${DESIGNS.length} Christmas postcard designs.</li>
  <li>Write who it is for, your Christmas message and your name, and turn the card over to preview it.</li>
  <li>Press <em>Copy postcard link</em> and send it by message, email or social media.</li>
</ol>
<p>Your Christmas greeting is never stored: the whole postcard lives inside its link.</p>
<h2>Questions about Christmas postcards</h2>
${POSTCARD_FAQ.map(([q, a]) => `<details><summary>${esc(q)}</summary><p>${esc(a)}</p></details>`).join('\n')}
<p class="cta-wrap"><a class="cta" href="/?visit=post">Write a Christmas postcard</a></p>
`,
    }),
}

export const SEO_PAGES: SeoPage[] = [villagePage, moviesPage, postcardsPage]

export function sitemapXml(site: string) {
  const today = new Date().toISOString().slice(0, 10)
  const urls = [{ loc: `${site}/`, priority: '1.0' }, ...SEO_PAGES.map((p) => ({ loc: `${site}/${p.slug}/`, priority: '0.8' }))]
  return `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
${urls.map((u) => `  <url><loc>${u.loc}</loc><lastmod>${today}</lastmod><changefreq>weekly</changefreq><priority>${u.priority}</priority></url>`).join('\n')}
</urlset>
`
}

export function robotsTxt(site: string) {
  return `User-agent: *
Allow: /
${site ? `\nSitemap: ${site}/sitemap.xml\n` : ''}`
}

/** A real "not found" page, so unknown addresses return 404 instead of the homepage. */
export function notFoundHtml() {
  return `<!doctype html>
<html lang="en">
<head>
<meta charset="UTF-8" />
<meta name="viewport" content="width=device-width, initial-scale=1.0" />
<title>Lost in the snow · Christmasville</title>
<meta name="robots" content="noindex" />
<link rel="icon" href="/favicon.svg" type="image/svg+xml" />
<link rel="preconnect" href="https://fonts.googleapis.com" />
<link rel="preconnect" href="https://fonts.gstatic.com" crossorigin />
<link href="https://fonts.googleapis.com/css2?family=Cormorant+Garamond:ital,wght@0,500;1,500&family=Manrope:wght@400;600&display=swap" rel="stylesheet" />
<style>${CSS}
.lost{min-height:80vh;display:flex;flex-direction:column;align-items:center;justify-content:center;text-align:center;padding:24px}</style>
</head>
<body>
<main class="lost">
  <p class="kicker">404</p>
  <h1>Lost in the snow</h1>
  <p class="lead">This lane doesn't lead anywhere. The lamps are still lit back in the square.</p>
  <p class="cta-wrap"><a class="cta" href="/">Back to the village</a></p>
</main>
</body>
</html>`
}
