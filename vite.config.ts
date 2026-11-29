import { defineConfig, loadEnv, type Plugin } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'
import { SEO_PAGES, notFoundHtml, robotsTxt, sitemapXml } from './seo/pages.ts'

/**
 * Search-engine plumbing. Set SITE_URL (e.g. https://christmasville.com) in the
 * environment or in `.env.production` so canonical links, social previews and
 * the sitemap carry the real address. Without it, those absolute URLs are left
 * out rather than guessed.
 */
function seo(site: string, gaId: string): Plugin {
  const fillUrls = (html: string) => {
    const tags = site
      ? [
          `<link rel="canonical" href="${site}/" />`,
          `<meta property="og:url" content="${site}/" />`,
          `<meta property="og:image" content="${site}/og-image.jpg" />`,
          `<meta name="twitter:image" content="${site}/og-image.jpg" />`,
        ]
      : [`<meta property="og:image" content="/og-image.jpg" />`, `<meta name="twitter:image" content="/og-image.jpg" />`]
    let out = html.replace('<!--SEO:URLS-->', tags.join('\n    '))
    // structured data: fill the site address, or drop the url fields when unknown
    out = site ? out.replaceAll('%SITE_URL%', site) : out.replace(/^\s*"(url|image)": "%SITE_URL%[^"]*",\n/gm, '')
    return out
  }
  return {
    name: 'christmasville-seo',
    transformIndexHtml: fillUrls,
    configureServer(server) {
      // serve the content pages, robots and sitemap while developing
      server.middlewares.use((req, res, next) => {
        const path = (req.url ?? '').split('?')[0]
        const page = SEO_PAGES.find((p) => path === `/${p.slug}/` || path === `/${p.slug}`)
        if (page) {
          res.setHeader('Content-Type', 'text/html; charset=utf-8')
          res.end(page.html(site, gaId))
          return
        }
        if (path === '/robots.txt') {
          res.setHeader('Content-Type', 'text/plain')
          res.end(robotsTxt(site))
          return
        }
        if (path === '/sitemap.xml' && site) {
          res.setHeader('Content-Type', 'application/xml')
          res.end(sitemapXml(site))
          return
        }
        next()
      })
    },
    generateBundle() {
      for (const p of SEO_PAGES) this.emitFile({ type: 'asset', fileName: `${p.slug}/index.html`, source: p.html(site, gaId) })
      this.emitFile({ type: 'asset', fileName: 'robots.txt', source: robotsTxt(site) })
      this.emitFile({ type: 'asset', fileName: '404.html', source: notFoundHtml() })
      if (site) this.emitFile({ type: 'asset', fileName: 'sitemap.xml', source: sitemapXml(site) })
      else this.warn('SITE_URL is not set: canonical links, og:url and sitemap.xml were left out. Set it to your domain before deploying.')
    },
  }
}

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  const site = (env.SITE_URL ?? '').trim().replace(/\/+$/, '')
  return {
    plugins: [react(), tailwindcss(), seo(site, (env.VITE_GA_ID ?? '').trim())],
    build: {
      // three.js lives in the lazily-loaded village chunk; the title screen doesn't wait for it
      chunkSizeWarningLimit: 1400,
    },
  }
})
