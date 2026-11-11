# PDFTech SEO audit

## Competitive and technical review — 2026-11-11

Reviewed [PDFCropper’s homepage](https://www.pdfcropper.in/), [tool directory](https://www.pdfcropper.in/tools), [Amazon](https://www.pdfcropper.in/tools/amazon-shipping-label-crop), [Flipkart](https://www.pdfcropper.in/tools/flipkart-shipping-label-crop) and [Meesho](https://www.pdfcropper.in/tools/meesho-shipping-label-crop) tools, and [blog index](https://www.pdfcropper.in/blog). The patterns below are visible in public pages; they do not establish keyword volume, traffic, backlinks or ranking causes. The research browser could not fetch PDFTech’s live homepage, tool page or sitemap directly, so technical findings describe the repository and generated site.

| Area | Competitive finding | PDFTech action |
|---|---|---|
| Tool intent | Marketplace names appear in URLs, titles, headings and tool links. Each page describes the marketplace’s options. | Keep the existing marketplace URLs. Use marketplace-specific titles, descriptions and visible FAQs; describe only supported options. |
| Tutorial intent | The Meesho tool links to related posts, and the blog covers concrete problems such as merging labels and invoices. | Keep the existing Flipkart guide. Add Amazon 4×6 printing and Meesho invoice-area cropping guides, with steps for difficult layouts and failed prints. |
| Discovery | The homepage and tool directory organize tools by marketplace; articles give sellers another route to the tools. | Add a dedicated shipping section to the blog and link to it from the homepage. Each shipping guide links to its tool, and each tool links back. |
| Crawl signals | Public page content is readable by the research crawler; competitor robots and sitemap could not be verified. | PDFTech generates its guides and tool copy in the initial HTML, lists canonical URLs in the sitemap, and uses permanent redirects for standard path aliases. New articles have published dates and sitemap modification dates. Limit URL substitution to canonical and Open Graph URL tags so other URLs in the template are preserved. |
| Snippets and rich results | Clear titles and task-specific answers describe what each page offers. | Keep visible FAQs for users. [Google limits FAQ rich results](https://developers.google.com/search/blog/2023/08/howto-faq-changes) to eligible government and health sites; no rich result is expected. |

### Search intent and destination

| Query examples | Primary destination |
|---|---|
| Amazon shipping label cropper | `/amazon-label-cropper` |
| How to print Amazon labels on 4×6 paper; Amazon label prints too small | `/blog/print-amazon-shipping-labels-4x6` |
| Flipkart shipping label cropper | `/flipkart-label-cropper` |
| How to keep Flipkart invoices and create picklists | `/blog/flipkart-label-crop-guide` |
| Meesho shipping label cropper | `/meesho-label-cropper` |
| How to crop a Meesho label without the invoice; Meesho label crop for scanned PDF | `/blog/crop-meesho-label-without-invoice` |

After deployment, verify the canonical homepage, three tools, and three guides in Search Console URL Inspection. Check that the public sitemap loads, test a trailing-slash redirect and a real 404, and confirm the declared and Google-selected canonicals agree. Compare impressions and clicks by query and landing page over comparable periods. Use field performance data when available; a repository review cannot establish mobile Core Web Vitals. Only expand to new marketplaces when the corresponding PDF layouts are supported and tested.

Audit date: 2026-11-08. Scope: repository source, generated website and local HTTP behavior. The public domain could not be fetched through the research browser, so this report does not claim a live production audit or access to Search Console data.

## Architecture and initial findings

PDFTech is a static HTML/CSS/ES-module application bundled with esbuild. There are 103 tools backed by pdf-lib, PDF.js, QPDF, Tesseract and an on-demand LibreOffice WASM engine. `build.mjs` builds `dist/`; `scripts/routes.mjs` generates tool routes and blog pages. `scripts/serve.mjs` is the local HTTP server. Apache `.htaccess` and compatible-host `_redirects` support clean paths. No new framework or processing dependency is needed.

| Severity | Existing issue | Fix and verification plan | Status |
|---|---|---|---|
| High | Homepage main content and most tool links require JavaScript. | Generate a complete homepage and crawlable catalog in initial HTML. | Implemented; deployment verification pending |
| High | Tool HTML contains only a heading and intro; runtime replaces it with a workspace. | Share factual tool content between static pages and runtime; include steps, constraints, FAQs, related tools and breadcrumbs below the workspace. | Implemented; deployment verification pending |
| High | Tools have no application, breadcrumb or FAQ schema. | Generate matching JSON-LD from visible content; update it on client navigation. | Implemented; deployment verification pending |
| High | No about, privacy, terms, FAQ or usable contact page. | Add factual informational pages; request actual contact/operator details; document policy review. | Implemented; deployment verification pending |
| High | Analytics ID is hardcoded and the tracking script loads immediately. | Build-time configuration; no optional analytics before consent, no filenames/content in events. | Implemented; deployment verification pending |
| Medium | All PDF libraries and the complete icon registry are reachable from the initial app import. | Separate tool metadata from engines, lazy-load processing, select used icons, minify and record bytes. | Implemented; deployment verification pending |
| Medium | External font CSS blocks rendering and creates extra third-party requests. | Use existing system-font fallbacks; preserve colors, spacing and layout. | Implemented; deployment verification pending |
| Medium | Canonicals are clean but slash/index aliases can remain served under duplicates; host/www policy unspecified. | Explicit canonical redirects and direct-refresh checks, keeping legacy hash migration. | Implemented; deployment verification pending |
| Medium | Unknown routes return plain text locally; production 404 behavior is host-dependent. | Build an accessible noindex 404 document and use actual 404 status; document host setup. | Implemented; deployment verification pending |
| Medium | No automated site-wide check for title uniqueness, link integrity, schema or sitemap exclusions. | Add generated-site and HTTP validation; retain tool regression tests. | Implemented; deployment verification pending |
| Medium | No webmaster verification configuration or documented monitoring process. | Optional verification meta tokens, setup and deployment documentation. | Implemented; deployment verification pending |
| Low | Sitemap already includes home, tools and 20 blog articles; no trustworthy modification dates tracked. | Extend it to informational pages; omit invented lastmod; validate canonical targets. | Implemented; deployment verification pending |
| Low | Blog HTML and Article schema exist, but publication dates, operator details and performance field data are unavailable. | Keep dates absent; improve site identity and document manual checks. | Implemented; deployment verification pending |

## Baseline observations

The generated app entry is 762,985 unminified bytes before this pass. This is an asset-size observation, not a measured LCP/INP/CLS score. Tool-related Office/OCR modules already load on demand and must continue working. The favicon and brand images already have explicit dimensions. Existing layouts include responsive breakpoints, focus styles, a skip link and reduced-motion support.

No ads are installed. Existing article copy is original and related tool links are present. Comparison articles avoid unverified competitor pricing/quotas, but remain editorial candidates for deeper firsthand comparisons. Advertising readiness requires actual contact details, operator-reviewed policies, appropriate consent configuration and a separate AdSense review. No approval or AI citation is guaranteed.

## Implemented results and validation

- 130 canonical HTML pages: home, 103 tools, blog index, 20 posts and five information pages. All three sitemap copies match; robots links to the production sitemap and llms.txt is generated.
- Answer-first guides, four steps, operation-specific constraints, visible FAQs and related tools are shared between initial tool HTML and the runtime workspace. Application, breadcrumb, FAQ, brand and article schema is generated from actual content.
- Contact uses the supplied pdftechsupport@gmail.com address. No operator/jurisdiction details were fabricated. Privacy/terms describe actual implementation and still require owner review before production reliance.
- Optional consent-gated analytics and webmaster meta configuration replace immediate hardcoded tracking. No ad scripts were added.
- Initial JavaScript measurement after the implementation: **89,282 bytes across three modules; 31,815 gzip bytes** versus **2,268,280 raw / 492,047 gzip** before (approximately 96% fewer initial raw JS bytes). Entry: 72,472 bytes versus 762,985. The final build import graph stays engine-free until file use. This is not a Core Web Vitals measurement.
- All 199 automated tests pass, including all generated canonical pages, local internal/fragment links, metadata, JSON-LD/visible FAQ consistency, direct HTTP refresh, canonical aliases, true 404 status, consent behavior and existing processing/workspace regressions.
- Local browser checks confirmed the active compressor workspace, blog navigation and article anchors, and mobile article/contact layouts at 390px width. A missing informational-page navigation gap was fixed. These spot checks are not a complete accessibility audit.
- The separate `npm run test:office` check stalled before producing any conversion output and was stopped after an extended wait. It is not recorded as a pass. The browser Office engine code/assets were not changed; repeat real Office conversion on the deployed isolated HTTPS host. Account verification, production delivery and field metrics were not performed.

## Remaining manual verification

- Confirm the production host/document root, redirects, TLS, cross-origin headers and real 404 status after deployment.
- Confirm the approved support mailbox works and supply operator details; review privacy/terms for actual practices and applicable obligations.
- Verify ownership in Google Search Console and Bing Webmaster Tools, submit the sitemap, inspect rendered representative pages and monitor indexing.
- Obtain real mobile Core Web Vitals and accessibility checks; local byte comparisons cannot establish field thresholds.
- Configure optional analytics only with a real ID and a consent process appropriate for the deployment. No ad scripts or fabricated account tokens should be added.

## Research basis

- [Google: AI features and your website](https://developers.google.com/search/docs/appearance/ai-features): ordinary SEO fundamentals apply; special AI markup is not required.
- [Google: sitemap generation](https://developers.google.com/search/docs/crawling-indexing/sitemaps/build-sitemap): list canonical URLs and use lastmod only when accurate.
- [Google: FAQ rich-result eligibility](https://developers.google.com/search/blog/2023/08/howto-faq-changes): FAQ markup is not a promise of search enhancements for this site.
- [Web Vitals thresholds](https://web.dev/articles/vitals): target LCP ≤2.5s, INP ≤200ms and CLS ≤0.1 with field validation.
- [Bing sitemap guidance](https://www2.bing.com/webmasters/help/sitemaps-3b5cf6ed) and [AdSense site review](https://support.google.com/adsense/answer/12131223): submission and review remain account-side actions.
