# PDFTech

A Smallpdf-inspired PDF toolkit with original branding and 12 browser-based tools.

## Preview

Open `index.html` in a current Chrome, Edge, Firefox, or Safari browser. The preview contains its document-processing libraries. Font loading uses Google Fonts; document contents are never uploaded.

## Website

The deployable website is in `dist/`. It can be served by any static web host. For local development, run `python -m http.server 8000 --directory dist` and open `http://localhost:8000`.

`node build.mjs` rebuilds the site using installed dependencies. `node standalone.mjs` generates the self-contained root `index.html` startup file. `build.mjs` also supports the prepared cloud environment's existing libraries.

## Supported tools

Merge, extract pages, organize pages, rotate, image-based compression, JPG/PNG to PDF, PDF to JPG, add text overlays, drawn signatures, watermarks, page numbers, and selectable text extraction.

Each file is limited to 50 MB, each task to 100 MB and 30 files, and PDFs to 500 pages. Compression and JPG conversion process at most 100 pages per task. Password-protected PDFs are not supported. Image-based compression flattens document features. Office conversion, OCR, existing-text editing, certificate-based signing, subscriptions, and user accounts are outside this version.

## Publication status

A private Site has been registered. Live publication is pending network-enabled source upload. The registered domain is not yet a working website.
