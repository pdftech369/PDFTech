# PDFTech project guide

PDFTech is a browser-based PDF and document toolkit. It covers PDF editing and organization, visual signatures, image and Office conversion, text extraction, OCR, and Amazon, Flipkart, and Meesho shipping labels. The [tool catalog](src/tools.js) defines the available tools, inputs, and settings. The [tool and compatibility report](docs/FRONTEND-TOOLS-REVIEW.md) describes format limitations.

## Run locally

Run these commands from the repository root with Node.js and npm. Open `http://127.0.0.1:8000` after the server starts.

```powershell
npm ci
npm run build
npm start
```

- `npm run preview` serves the generated site locally without the Worker APIs.
- `npm run prepare:ocr` restores the English OCR model if the build reports it missing.
- `npm test` checks processing, workspace behavior, routing, and Worker endpoints. Run `npm run test:office` after the main suite to exercise Office conversion with its generated fixtures.
- `npm run build` produces `dist/`. Edit the source and build scripts to change generated pages.

## Source map

| Area | Entry points and responsibilities |
| --- | --- |
| Browser shell | [src/app.js](src/app.js) routes clean tool URLs, manages files and settings, renders previews, and starts processing. [src/index.html](src/index.html) and [src/styles.css](src/styles.css) provide the shared page and styles. |
| Tool registry and content | [src/tools.js](src/tools.js) defines tool metadata and settings. [src/tool-content.js](src/tool-content.js) supplies tool help, page metadata, and structured data. [src/home-content.js](src/home-content.js) renders the catalog and search interface. |
| Processing | [src/pdf-engine.js](src/pdf-engine.js) validates files, renders with PDF.js, and dispatches tool actions. [src/extra-tools.js](src/extra-tools.js) handles extended tools and dispatches to format-specific engines. [src/document-codecs.js](src/document-codecs.js) handles document conversions and parsing. |
| Specialized engines | [src/qpdf-engine.js](src/qpdf-engine.js) uses a Web Worker for QPDF. [src/office-engine.js](src/office-engine.js) loads the LibreOffice WASM engine. [src/local-ocr.js](src/local-ocr.js) loads Tesseract and local English language data. |
| Signatures | [src/signature-editor.js](src/signature-editor.js) manages visual signature input and positioning. [src/signature-placement.js](src/signature-placement.js) maps preview positions to the output PDF. |
| Shipping | [src/flipkart-ui.js](src/flipkart-ui.js) and [src/flipkart-settings.js](src/flipkart-settings.js) serve all three marketplaces. [Flipkart](src/flipkart-processing.js), [Amazon](src/amazon-processing.js), and [Meesho](src/meesho-processing.js) each detect and analyze their own layouts. Flipkart's processing module also assembles shared PDF and ZIP output. [Meesho print layout](src/meesho-print.js) supplies marketplace-specific placement. |
| Build and SEO | [build.mjs](build.mjs) bundles the browser app and copies or packages local engine assets. [scripts/routes.mjs](scripts/routes.mjs) generates tool pages, sitemap, and hosting files. [scripts/blog.mjs](scripts/blog.mjs) generates the blog from [src/blog-posts.mjs](src/blog-posts.mjs). |
| Hosting and data | [worker/index.js](worker/index.js) serves static assets and optional APIs. [wrangler.jsonc](wrangler.jsonc) defines Cloudflare routing and the asset binding. [migrations/001_tool_usage.sql](migrations/001_tool_usage.sql) defines the optional Neon usage table. |
| Verification | [tests/](tests/) covers catalog and workspace behavior, processing fixtures, shipping layouts, signatures, SEO and routing, and upload storage. |

## How a document moves through the app

1. The browser selects a tool by route and builds its settings from the registry.
2. Selecting files loads the processing code, validates the inputs, and collects any preview metadata. Most tools accept files up to 50 MB each. The workspace caps a task at 100 MB, and PDF page limits vary by tool.
3. The engine reads the selected files and settings, then creates a downloadable result. Label tools analyze order and shipment details, associate invoices, and assemble print layouts, picklists, or PDFs grouped in a ZIP.
4. Processing runs in the browser. [site.config.json](site.config.json) currently disables server document storage. [src/analytics.js](src/analytics.js) handles optional consent-gated usage reporting separately from processing.

For label layout and settings details, see [Amazon](docs/AMAZON-LABEL-CROPPER.md), [Flipkart](docs/FLIPKART-PROCESSOR.md), and [Meesho](docs/MEESHO-LABEL-CROPPER.md). Amazon's **Print SKU and quantity** setting defaults to checked. Amazon previews the generated PDF after processing.

## Build and deployment

- Deploy the Worker and its `dist/` assets with `npx wrangler deploy`. Static hosting is also supported with document storage disabled. Use [the hosting instructions](README.md#website) for route rewrites and static-host headers.
- Office conversion requires a secure, cross-origin-isolated context. Serve `Cross-Origin-Opener-Policy: same-origin` and `Cross-Origin-Embedder-Policy: require-corp`. The build emits those headers for compatible static hosts.
- [.env.example](.env.example) lists the build-time metadata inputs. Optional usage storage reads `DATABASE_URL` in the Worker. The optional R2 path has its own [storage setup guide](docs/R2-DOCUMENT-STORAGE.md).
- [SEO implementation](SEO_IMPLEMENTATION.md) covers canonical routes and metadata. [Content strategy](CONTENT_STRATEGY.md) covers editorial planning.

## Performance review

| Change | Before | After |
| --- | ---: | ---: |
| Initial static JavaScript imports from `app.js`, minified | 637,228 bytes | 156,032 bytes |
| Same files, individually gzip-compressed | 251,451 bytes | 51,662 bytes |
| Shared shipping text grouping, synthetic 5,000-item input | 28.37 ms | 6.26 ms |

Flipkart's analyzer now loads when analysis starts. This keeps PDF parsing and archive dependencies out of the initial import graph. The size figures use production esbuild options and exclude lazy imports, HTML, and CSS.

All three label analyzers use the same text-grouping function. Its row lookup previously scanned existing rows for each text item. After sorting by descending vertical position, only the last row can match. The benchmark checked identical output, including the 1.5-point row boundary, and reports the median of 31 warm runs on Node.js 26. These are local measurements of specific operations.

Two remaining costs are visible in the code. [Ordinary PDF thumbnails](src/app.js#L131) reopen the same document when rendering multiple pages. [Shipping analysis and PDF generation](src/flipkart-ui.js#L80) can both parse the same files, especially costly when OCR is involved. Reusing work across those steps would require explicit document lifetime and settings invalidation rules.
