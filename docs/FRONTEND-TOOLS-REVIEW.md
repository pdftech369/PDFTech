# PDFTech frontend integration review

Reviewed on 7 November 2026. This is an independent implementation, not a fork of either reviewed application.

## Source review

- [BentoPDF](https://github.com/alam00000/bentopdf/tree/ed197274e906a2d378d7c566b0de88e403321b50): broad client-side toolkit, AGPL-3.0 application. No application code, proprietary engine, AGPL engine, branding or UI was copied. The feature inventory was used as a reference.
- [Saeed-Ali-1/ihatepdf](https://github.com/Saeed-Ali-1/ihatepdf/tree/5db99aebe53bf4fedffad012df6463074da1c8f4): MIT application with Electron-specific APIs and optional native LibreOffice. Its `protectPdf` only re-saves without encryption; `redactPdf` draws rectangles over recoverable content; `unlockPdf` ignores encryption instead of implementing decryption. These implementations were not reused.
- PDFTech retains its original 12 tools. 91 independent additions bring the visible catalog to 103. The source remains private as requested.
- PDF Workflow Builder is explicitly excluded.

## Structure and backend compatibility

The existing `src/` to `dist/` structure, hash routing, branding, file picker, progress display and result/download flow are retained. `src/extra-tools.js` is the new catalog and PDF manipulation layer; `src/document-codecs.js` handles conversions; QPDF and Office run in dedicated local workers. Esbuild was already a dependency and now bundles the modules with lazy engine loading.

The production build is static. It has no Node server imports, Electron bridge, document upload endpoint, account service, database, native executable or secret API key. Development scripts use Node only for serving static files and verification. Existing Google Fonts/Analytics site requests remain; documents are not sent to them by the application.

Office conversion needs HTTPS/localhost and COOP/COEP headers. `dist/_headers` supplies a compatible hosting configuration; other static hosts need equivalent headers. Without them, Office displays an actionable error. QPDF, basic tools and OCR do not depend on the Office module. The Office assets are compressed and split into parts below 20 MB; approximately 78 MB must be loaded for Office conversion and substantially more memory is needed at runtime.

Root `index.html` is now a launcher, not the former self-contained 12-tool build. Use `npm start` or deploy `dist/`; `file://` does not support this complete worker/module architecture. `PDFTech.zip` remains the older archive, not the current deployment.

## Verification

- `npm test`: 190 checks passed, covering the settings/file-selection path for every catalog entry plus PDF manipulation, original tool regressions, ZIP/XML/OOXML structure, encryption/decryption, metadata/attachment removal, text exports, image output, forms, bookmarks and signature placement on rotated/cropped pages.
- `npm run test:office`: real engine round trips for DOC, DOCX, XLS, XLSX, PPT, PPTX, ODT, ODS, ODP, RTF and ODG, followed by PDF parsing. Run `npm test` first to generate the input fixtures.
- Browser smoke checks: actual QPDF worker encryption; Word-to-PDF completion; local English OCR completion and downloaded OCR PDF text extraction. Excel conversion additionally exercises the split Office asset loader.
- A downloadable browser-encrypted fixture was opened with its test password and parsed successfully. The downloaded OCR PDF contained recognized, selectable text.
- Sign PDF was independently extended with draw/type/image input, drag positioning, proportional resizing, exact percentage controls, keyboard movement and multiple placements across pages. Browser tests saved all three input methods to distinct pages; the downloaded PDF contained one signature image on each chosen page and none on the untouched page. Pixel checks verify saved placement at 0/90/180/270 degrees with crop offsets.
- Build and dependency audit are checked separately. A passing fixture suite is not a guarantee of zero bugs or compatibility with every PDF, malformed file, browser, device or Office document.

## Safety and fidelity limits

- Encryption is AES-256 using QPDF, not a re-save placeholder. Decryption requires the document password.
- Redaction rebuilds every page into a new image PDF; covered text, original text layers, forms, annotations, scripts and attachments are not copied. Cropping only changes the visible box and is explicitly not redaction.
- Annotation/attachment/metadata removal is followed by QPDF rewriting to discard unreachable source objects. Sanitization is the stronger raster reconstruction option.
- Text exports do not promise original layout. PDF-to-Word preserves editable extracted text; PDF-to-Excel/CSV exports positioned text rows, not guaranteed semantic table reconstruction; PDF-to-PowerPoint uses page images.
- PDF-to-SVG contains raster page images rather than vector reconstruction. Markdown/HTML/XML/EPUB-to-PDF currently export readable text rather than reproducing every style, script, illustration or font. Standard text-PDF generation supports Latin fonts; unsupported characters are visibly substituted. Office conversions have their own font/layout support.
- OCR is English-only and needs review for recognition errors. Drawn signatures remain visual signatures, not certificate signatures.
- Image tasks have a page/pixel budget. Blank-page removal is deliberately conservative and rasterizes retained pages. Crop currently rejects rotated input rather than applying incorrect coordinates.
- Files and passwords stay in memory; password settings are redacted from the browser agent tool. Archives have bounded expanded size and entry count. XML entities/DOCTYPEs are rejected, generated HTML/XML are escaped, imported HTML is sanitized without active resources, and CSV formula prefixes are neutralized.

## Remaining upstream features: not implemented or not equivalent

This is not full feature parity with BentoPDF. The following are not advertised as working tools in this build:

- Full existing-text reflow/vector editing, multi-tool visual editing, PDF optional-content/layer editing, automatic deskew, true font-to-outline conversion and validated PDF/A conversion.
- Cryptographic certificate signing, online certificate trust/revocation validation and trusted RFC 3161 timestamps; upstream flows can require external certificate/TSA/CORS services and do not meet the requested self-contained frontend scope as supplied.
- HEIC/PSD decoders, native Apple Pages, email/MSG, MOBI and XPS conversion. These need separate compatible implementations and fixtures; AGPL-only/proprietary upstream engines were not imported.
- WPS, WordPerfect, Publisher and Visio inputs are excluded because the selected Office wrapper does not list them as supported formats.
- Precise semantic table extraction, vector SVG export and layout-preserving editable Word exports remain limited as described above.
- Duplicate format landing pages and compression-target SEO pages are not separate implementations; use Images to PDF, the common compression tools and the existing toolkit interface.

## Added tool inventory

| Tool | Route | Actual behavior |
| --- | --- | --- |
| Delete pages | `#tool=delete-pages` | Remove selected pages while keeping the rest. |
| Reverse pages | `#tool=reverse-pages` | Reverse the order of every page. |
| Duplicate pages | `#tool=duplicate-pages` | Append copies of the selected pages. |
| Add blank pages | `#tool=add-blank-page` | Insert blank pages after a selected page. |
| Alternate merge | `#tool=alternate-merge` | Interleave one page from each PDF in the order shown. |
| Duplex collate | `#tool=duplex-collate` | Combine front scans with reversed back scans. |
| Overlay PDFs | `#tool=overlay-pdf` | Overlay the second PDF on the first. Page sizes may differ. |
| Multiple pages per sheet | `#tool=n-up-pdf` | Arrange pages on sheets for printing. |
| Booklet | `#tool=pdf-booklet` | Arrange pages for double-sided booklet printing. |
| Combine to one page | `#tool=combine-single-page` | Stack selected pages into a single long page. |
| Divide pages | `#tool=divide-pages` | Split each page into vertical or horizontal halves. |
| Crop PDF | `#tool=crop-pdf` | Set a visible crop rectangle. Cropping does not remove hidden content. |
| Resize pages | `#tool=resize-pdf` | Fit pages to a standard paper size. |
| Custom rotation | `#tool=rotate-custom` | Rotate page artwork on an expanded canvas. |
| Split into separate pages | `#tool=split-each-page` | Download every page as a separate PDF in a ZIP. |
| Split by file size | `#tool=split-by-size` | Group pages into PDFs below your chosen size. |
| Split by text | `#tool=split-by-text` | Start a new PDF at each page containing your phrase. |
| Split by bookmarks | `#tool=split-by-bookmarks` | Split at top-level document bookmarks. |
| PDFs to ZIP | `#tool=pdf-to-zip` | Bundle original PDFs in a ZIP archive. |
| Page dimensions | `#tool=page-dimensions` | Download page sizes and rotations as JSON. |
| View metadata | `#tool=view-metadata` | Download the document information as JSON. |
| Edit metadata | `#tool=edit-metadata` | Set the title, author, subject and keywords. |
| Remove metadata | `#tool=remove-metadata` | Remove document information and the XMP metadata stream. |
| Remove annotations | `#tool=remove-annotations` | Remove comments, links and form widgets. Form values will be lost. |
| Flatten forms | `#tool=flatten-pdf` | Make filled form fields permanent page content. |
| Fill PDF forms | `#tool=form-filler` | Fill named text, checkbox, dropdown and radio fields using JSON. |
| Inspect form fields | `#tool=form-fields` | Download field names, types and current values as JSON. |
| Create form fields | `#tool=form-creator` | Add text fields or checkboxes using JSON. Coordinates are PDF points from the bottom left. |
| Header and footer | `#tool=header-footer` | Add text headers and footers. Use {page} and {total}. |
| Bates numbering | `#tool=bates-numbering` | Add padded document numbers with a prefix. |
| Page labels | `#tool=add-page-labels` | Set page labels for PDF viewers. |
| Add bookmarks | `#tool=bookmark` | Create top-level bookmarks from a JSON list of title and page. |
| Table of contents | `#tool=table-of-contents` | Add a contents page from top-level PDF bookmarks. |
| Extract attachments | `#tool=extract-attachments` | Download embedded files as a ZIP. Treat extracted files as untrusted. |
| Add attachments | `#tool=add-attachments` | Choose a PDF first, then files to embed. Attachments are stored without execution. |
| Remove attachments | `#tool=remove-attachments` | Remove embedded file entries and attachment annotations. |
| Protect PDF | `#tool=protect-pdf` | Encrypt with AES-256 on your device. |
| Unlock PDF | `#tool=unlock-pdf` | Remove encryption using the document password. |
| PDF permissions | `#tool=change-permissions` | Encrypt and set printing and copying permissions. Viewer enforcement varies. |
| Optimize for web | `#tool=linearize-pdf` | Linearize a PDF for faster progressive loading. |
| Repair PDF | `#tool=repair-pdf` | Attempt to rebuild a damaged PDF structure. Some files cannot be recovered. |
| Lossless compression | `#tool=lossless-compress` | Optimize PDF streams without rasterizing pages. |
| PDF fingerprint | `#tool=fingerprint-pdf` | Compute the SHA-256 hash of the original file. |
| Rasterize PDF | `#tool=rasterize-pdf` | Rebuild selected pages as images. Interactive content and text layers are removed. |
| Sanitize PDF | `#tool=sanitize-pdf` | Rebuild all visible pages as images in a new document. Removes text, forms, scripts, metadata and attachments. |
| Redact a region | `#tool=redact-pdf` | Permanently remove a rectangle by rebuilding all pages as images. Text layers and attachments are discarded. |
| Grayscale PDF | `#tool=pdf-to-greyscale` | Rebuild pages as grayscale images. |
| Invert colors | `#tool=invert-colors` | Rebuild pages with inverted image colors. |
| Adjust colors | `#tool=adjust-colors` | Rebuild pages with adjusted brightness and contrast. |
| Page background | `#tool=background-color` | Place a background behind existing artwork. Opaque page artwork may cover it. |
| Remove blank pages | `#tool=remove-blank-pages` | Remove visually blank pages using a conservative pixel threshold. |
| PDF to PNG | `#tool=pdf-to-png` | Export selected pages as lossless PNG images. |
| PDF to WebP | `#tool=pdf-to-webp` | Export selected pages as WebP images. |
| PDF to BMP | `#tool=pdf-to-bmp` | Export selected pages as uncompressed BMP images. |
| PDF to TIFF | `#tool=pdf-to-tiff` | Export selected pages as individual TIFF files in a ZIP. |
| PDF to SVG | `#tool=pdf-to-svg` | Export SVG files containing raster page images, not editable vectors. |
| PDF to comic archive | `#tool=pdf-to-cbz` | Export selected pages as PNG images in a CBZ archive. |
| Images to PDF | `#tool=image-to-pdf` | Convert JPG, PNG, WebP, BMP or TIFF images to PDF. |
| Scan to PDF | `#tool=scan-to-pdf` | Capture document photos with your device camera and combine them into a PDF. |
| Comic archive to PDF | `#tool=cbz-to-pdf` | Convert JPG, PNG and WebP pages from a CBZ archive. |
| Text to PDF | `#tool=txt-to-pdf` | Convert UTF-8 text to paginated PDF. Standard Latin text is supported. |
| Markdown to PDF | `#tool=markdown-to-pdf` | Convert Markdown source to a readable plain-text PDF. Markdown styling is not rendered. |
| HTML to PDF | `#tool=html-to-pdf` | Convert local HTML to a text PDF. Scripts, remote resources and CSS are not executed. |
| JSON to PDF | `#tool=json-to-pdf` | Format valid JSON as a paginated text PDF. |
| XML to PDF | `#tool=xml-to-pdf` | Convert XML text content to PDF without executing resources. |
| CSV to PDF | `#tool=csv-to-pdf` | Convert CSV cells to a paginated text PDF. |
| EPUB to PDF | `#tool=epub-to-pdf` | Convert unencrypted EPUB chapter text to PDF. Layout and illustrations are not preserved. |
| PDF to Markdown | `#tool=pdf-to-markdown` | Export selectable text as Markdown with page headings. |
| PDF to JSON | `#tool=pdf-to-json` | Export page text, dimensions and metadata as structured JSON. |
| PDF to HTML | `#tool=pdf-to-html` | Export selectable text to a self-contained, escaped HTML document. |
| PDF to Word | `#tool=pdf-to-word` | Export selectable text to an editable DOCX. Original page layout is not retained. |
| PDF to CSV | `#tool=pdf-to-csv` | Export positioned text rows to CSV. Complex tables may need correction. |
| PDF to Excel | `#tool=pdf-to-excel` | Export positioned text rows to an XLSX spreadsheet. Complex tables may need correction. |
| PDF to EPUB | `#tool=pdf-to-epub` | Export selectable text to a reflowable EPUB. Original layout is not retained. |
| PDF to PowerPoint | `#tool=pdf-to-pptx` | Create slides containing page images. Text within each image is not editable. |
| Extract images | `#tool=extract-images` | Extract embedded bitmap images from selected pages. |
| Extract text rows | `#tool=extract-tables` | Export selectable text rows to CSV; verify complex table columns. |
| Poster printing | `#tool=posterize-pdf` | Tile each page across a grid of sheets. |
| Scanner effect | `#tool=scanner-effect` | Create a high-contrast grayscale raster copy. |
| Remove permissions | `#tool=remove-restrictions` | Remove permissions using the owner password. |
| SVG to PDF | `#tool=svg-to-pdf` | Rasterize a local SVG to PDF. Scripts and external resources are excluded. |
| FB2 to PDF | `#tool=fb2-to-pdf` | Convert FictionBook XML text to PDF. Images and layout are not retained. |
| OpenDocument drawing to PDF | `#tool=odg-to-pdf` | Convert locally with the browser Office engine. |
| OCR PDF | `#tool=ocr-pdf` | Recognize English scans locally and export text or a searchable PDF. |
| Word to PDF | `#tool=word-to-pdf` | Convert locally using the browser Office engine. First use loads a large module; complex documents may differ. |
| Excel to PDF | `#tool=excel-to-pdf` | Convert locally using the browser Office engine. First use loads a large module; complex documents may differ. |
| PowerPoint to PDF | `#tool=powerpoint-to-pdf` | Convert locally using the browser Office engine. First use loads a large module; complex documents may differ. |
| OpenDocument text to PDF | `#tool=odt-to-pdf` | Convert locally using the browser Office engine. First use loads a large module; complex documents may differ. |
| OpenDocument spreadsheet to PDF | `#tool=ods-to-pdf` | Convert locally using the browser Office engine. First use loads a large module; complex documents may differ. |
| OpenDocument presentation to PDF | `#tool=odp-to-pdf` | Convert locally using the browser Office engine. First use loads a large module; complex documents may differ. |
| RTF to PDF | `#tool=rtf-to-pdf` | Convert locally using the browser Office engine. First use loads a large module; complex documents may differ. |
