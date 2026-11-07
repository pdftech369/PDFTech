import {
  PDFDocument_default,
  StandardFonts,
  strFromU8,
  strToU8,
  zipSync
} from "./chunk-QRB2TNKB.js";
import "./chunk-EES4HJXU.js";
import "./chunk-4VNS5WPM.js";

// src/document-codecs.js
var officeInputs = /* @__PURE__ */ new Set(["word", "excel", "powerpoint", "odt", "ods", "odp", "odg", "rtf", "wps", "wpd", "pub", "vsd"]);
async function blobBytes(canvas, type = "image/png", quality = 0.92) {
  const blob = await new Promise((r) => canvas.toBlob(r, type, quality));
  if (!blob) throw new Error("The browser could not encode this image.");
  if (type === "image/webp" && blob.type !== type) throw new Error("This browser cannot export WebP.");
  return new Uint8Array(await blob.arrayBuffer());
}
async function canvasFor(page, scale = 1.5) {
  const original = page.getViewport({ scale: 1 });
  let view = page.getViewport({ scale });
  if (view.width * view.height > 16e6) view = page.getViewport({ scale: Math.sqrt(16e6 / (original.width * original.height)) });
  const canvas = document.createElement("canvas");
  canvas.width = Math.ceil(view.width);
  canvas.height = Math.ceil(view.height);
  await page.render({ canvasContext: canvas.getContext("2d"), viewport: view, background: "white" }).promise;
  return { canvas, original };
}
function bmpBytes(canvas) {
  const { width: w, height: h } = canvas, stride = Math.ceil(w * 3 / 4) * 4, bytes = new Uint8Array(54 + stride * h), v = new DataView(bytes.buffer);
  bytes.set([66, 77]);
  v.setUint32(2, bytes.length, true);
  v.setUint32(10, 54, true);
  v.setUint32(14, 40, true);
  v.setInt32(18, w, true);
  v.setInt32(22, h, true);
  v.setUint16(26, 1, true);
  v.setUint16(28, 24, true);
  v.setUint32(34, stride * h, true);
  const p = canvas.getContext("2d").getImageData(0, 0, w, h).data;
  for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) {
    const from = ((h - y - 1) * w + x) * 4, to = 54 + y * stride + x * 3;
    bytes[to] = p[from + 2];
    bytes[to + 1] = p[from + 1];
    bytes[to + 2] = p[from];
  }
  return bytes;
}
async function imageCanvas(data, file) {
  if (/\.tiff?$/i.test(file.name)) {
    const { default: UTIF } = await import("./UTIF-3GXTU4AA.js");
    const ifds = UTIF.decode(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength));
    if (!ifds.length || ifds.length > 100) throw new Error("TIFF must contain 1 to 100 images.");
    const pages = [];
    for (const ifd of ifds) {
      if (!ifd.width) ifd.width = ifd.t256?.[0];
      if (!ifd.height) ifd.height = ifd.t257?.[0];
      if (!ifd.width || !ifd.height || ifd.width * ifd.height > 16e6) throw new Error("TIFF images must be below 16 megapixels.");
      UTIF.decodeImage(data.buffer.slice(data.byteOffset, data.byteOffset + data.byteLength), ifd);
      const canvas = document.createElement("canvas");
      canvas.width = ifd.width;
      canvas.height = ifd.height;
      canvas.getContext("2d").putImageData(new ImageData(UTIF.toRGBA8(ifd), ifd.width, ifd.height), 0, 0);
      pages.push(canvas);
    }
    return pages;
  }
  const bitmap = await createImageBitmap(file, { imageOrientation: "from-image" });
  try {
    if (bitmap.width * bitmap.height > 4e7) throw new Error("Images must be below 40 megapixels.");
    const c = document.createElement("canvas");
    c.width = bitmap.width;
    c.height = bitmap.height;
    const ctx = c.getContext("2d");
    ctx.fillStyle = "white";
    ctx.fillRect(0, 0, c.width, c.height);
    ctx.drawImage(bitmap, 0, 0);
    return [c];
  } finally {
    bitmap.close();
  }
}
async function convertInput(t, items, o, progress, { textPdf, output, openArchive, readXML }) {
  const base = items[0].file.name.replace(/\.[^.]+$/, "").replace(/[^\w .-]/g, "_") || "document";
  if (officeInputs.has(t.input)) {
    const { officeToPdf } = await import("./office-engine-EHMSIK2L.js");
    return output(await officeToPdf(items[0], progress), `${base}.pdf`, "application/pdf", "Converted locally. Check the layout before sharing.");
  }
  if (t.input === "images" || t.input === "cbz") {
    const pdf = await PDFDocument_default.create();
    let input = items;
    if (t.input === "cbz") {
      const entries = openArchive(items[0].data);
      input = Object.entries(entries).filter(([name]) => /\.(jpe?g|png|webp)$/i.test(name)).sort(([a], [b]) => a.localeCompare(b, void 0, { numeric: true })).map(([name, data]) => ({ data, file: new File([data], name, { type: /\.png$/i.test(name) ? "image/png" : /\.webp$/i.test(name) ? "image/webp" : "image/jpeg" }) }));
      if (!input.length || input.length > 100) throw new Error("Comic archive must contain 1 to 100 supported images.");
    }
    let pageCount = 0;
    for (let i = 0; i < input.length; i++) {
      for (const canvas of await imageCanvas(input[i].data, input[i].file)) {
        try {
          if (++pageCount > 100) throw new Error("Convert up to 100 image pages at a time.");
          const image = await pdf.embedJpg(await blobBytes(canvas, "image/jpeg")), w = image.width * 0.75, h = image.height * 0.75;
          if (w > 14400 || h > 14400) throw new Error("The image is too large for a PDF page.");
          pdf.addPage([w, h]).drawImage(image, { x: 0, y: 0, width: w, height: h });
        } finally {
          canvas.width = canvas.height = 0;
        }
      }
      progress((i + 1) / input.length, "Converting images\u2026");
    }
    return output(await pdf.save(), `${base}.pdf`);
  }
  let content = t.input === "epub" ? "" : new TextDecoder("utf-8", { fatal: true }).decode(items[0].data);
  if (t.input === "svg") {
    const doc = readXML(content);
    if (doc.documentElement.localName !== "svg") throw new Error("Choose a valid SVG image.");
    const { default: createDOMPurify } = await import("./purify.es-CCNX5XKH.js");
    const purify = createDOMPurify.sanitize ? createDOMPurify : createDOMPurify(document.defaultView);
    const safe = purify.sanitize(content, { USE_PROFILES: { svg: true, svgFilters: false }, FORBID_TAGS: ["style", "foreignObject", "image", "use", "a", "script", "animate", "set", "animateTransform"], FORBID_ATTR: ["style", "href", "xlink:href"] });
    const cleaned = readXML(safe);
    for (const e of cleaned.querySelectorAll("*")) for (const attr of Array.from(e.attributes)) if (/url\s*\(/i.test(attr.value)) e.removeAttribute(attr.name);
    const svg = new XMLSerializer().serializeToString(cleaned), file = new File([svg], "image.svg", { type: "image/svg+xml" }), bitmap = await createImageBitmap(file);
    try {
      if (!bitmap.width || !bitmap.height || bitmap.width * bitmap.height > 16e6) throw new Error("SVG dimensions must be below 16 megapixels.");
      const c = document.createElement("canvas");
      c.width = bitmap.width;
      c.height = bitmap.height;
      c.getContext("2d").drawImage(bitmap, 0, 0);
      const pdf = await PDFDocument_default.create(), e = await pdf.embedPng(await blobBytes(c));
      pdf.addPage([e.width * 0.75, e.height * 0.75]).drawImage(e, { x: 0, y: 0, width: e.width * 0.75, height: e.height * 0.75 });
      c.width = c.height = 0;
      return output(await pdf.save(), `${base}.pdf`);
    } finally {
      bitmap.close();
    }
  }
  if (t.input === "html") {
    const { default: createDOMPurify } = await import("./purify.es-CCNX5XKH.js");
    const DOMPurify = createDOMPurify.sanitize ? createDOMPurify : createDOMPurify(document.defaultView);
    const safe = DOMPurify.sanitize(content, { ALLOWED_TAGS: ["p", "div", "span", "br", "h1", "h2", "h3", "h4", "ul", "ol", "li", "table", "tr", "td", "th", "strong", "em", "pre", "code"], ALLOWED_ATTR: [] });
    const doc = new DOMParser().parseFromString(safe, "text/html");
    for (const e of doc.querySelectorAll("p,div,br,h1,h2,h3,h4,li,tr")) e.append("\n");
    content = doc.body.textContent;
  } else if (t.input === "json") {
    try {
      content = JSON.stringify(JSON.parse(content), null, 2);
    } catch {
      throw new Error("Choose a valid JSON file.");
    }
  } else if (t.input === "xml" || t.input === "fb2") {
    content = readXML(content).documentElement.textContent;
  } else if (t.input === "csv") {
    const { default: Papa } = await import("./papaparse.min-L7QPY7BM.js");
    const parsed = Papa.parse(content, { skipEmptyLines: true });
    if (parsed.errors.length) throw new Error("The CSV contains malformed quoted fields.");
    content = parsed.data.map((row) => row.join(" | ")).join("\n");
  } else if (t.input === "epub") {
    const archive = openArchive(items[0].data), container = archive["META-INF/container.xml"];
    if (!container) throw new Error("The EPUB container is missing.");
    const path = readXML(strFromU8(container)).querySelector("rootfile")?.getAttribute("full-path");
    if (!path || !archive[path]) throw new Error("The EPUB package is missing.");
    const opf = readXML(strFromU8(archive[path])), folder = path.includes("/") ? path.slice(0, path.lastIndexOf("/") + 1) : "", manifest = new Map(Array.from(opf.querySelectorAll("manifest > item"), (e) => [e.getAttribute("id"), e.getAttribute("href")]));
    const chapters = [];
    for (const item of opf.querySelectorAll("spine > itemref")) {
      const href = manifest.get(item.getAttribute("idref"));
      if (!href) continue;
      const resolved = new URL(href, "https://local.invalid/" + folder);
      if (resolved.origin !== "https://local.invalid") throw new Error("External EPUB chapters are not supported.");
      const bytes = archive[decodeURIComponent(resolved.pathname.slice(1))];
      if (!bytes) continue;
      const chapter = readXML(strFromU8(bytes));
      chapter.querySelectorAll("script,style").forEach((e) => e.remove());
      chapters.push(chapter.documentElement.textContent);
    }
    content = chapters.join("\n\n");
  }
  return output(await textPdf(content), `${base}.pdf`, "application/pdf", "Text conversion uses standard Latin fonts. Unsupported characters become ?. Original layout may differ.");
}
function docx(texts, esc) {
  const files = {
    "[Content_Types].xml": '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/word/document.xml" ContentType="application/vnd.openxmlformats-officedocument.wordprocessingml.document.main+xml"/></Types>',
    "_rels/.rels": '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="word/document.xml"/></Relationships>',
    "word/document.xml": `<w:document xmlns:w="http://schemas.openxmlformats.org/wordprocessingml/2006/main"><w:body>${texts.map((text, i) => `${i ? '<w:p><w:r><w:br w:type="page"/></w:r></w:p>' : ""}${text.split("\n").map((line) => `<w:p><w:r><w:t xml:space="preserve">${esc(line)}</w:t></w:r></w:p>`).join("")}`).join("")}<w:sectPr><w:pgSz w:w="11906" w:h="16838"/><w:pgMar w:top="720" w:right="720" w:bottom="720" w:left="720"/></w:sectPr></w:body></w:document>`
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));
}
function xlsx(rows, esc) {
  const files = {
    "[Content_Types].xml": '<Types xmlns="http://schemas.openxmlformats.org/package/2006/content-types"><Default Extension="rels" ContentType="application/vnd.openxmlformats-package.relationships+xml"/><Default Extension="xml" ContentType="application/xml"/><Override PartName="/xl/workbook.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet.main+xml"/><Override PartName="/xl/worksheets/sheet1.xml" ContentType="application/vnd.openxmlformats-officedocument.spreadsheetml.worksheet+xml"/></Types>',
    "_rels/.rels": '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/officeDocument" Target="xl/workbook.xml"/></Relationships>',
    "xl/workbook.xml": '<workbook xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main" xmlns:r="http://schemas.openxmlformats.org/officeDocument/2006/relationships"><sheets><sheet name="Extracted text" sheetId="1" r:id="rId1"/></sheets></workbook>',
    "xl/_rels/workbook.xml.rels": '<Relationships xmlns="http://schemas.openxmlformats.org/package/2006/relationships"><Relationship Id="rId1" Type="http://schemas.openxmlformats.org/officeDocument/2006/relationships/worksheet" Target="worksheets/sheet1.xml"/></Relationships>',
    "xl/worksheets/sheet1.xml": `<worksheet xmlns="http://schemas.openxmlformats.org/spreadsheetml/2006/main"><sheetData>${rows.map((row, i) => `<row r="${i + 1}">${row.map((value) => `<c t="inlineStr"><is><t xml:space="preserve">${esc(String(value).slice(0, 32767))}</t></is></c>`).join("")}</row>`).join("")}</sheetData></worksheet>`
  };
  return zipSync(Object.fromEntries(Object.entries(files).map(([k, v]) => [k, strToU8(v)])));
}
async function pptx(images) {
  const { default: PptxGenJS } = await import("./pptxgen.es-5JGO2LO6.js");
  const ppt = new PptxGenJS();
  ppt.layout = "LAYOUT_WIDE";
  ppt.author = "PDFTech";
  for (const bytes of Object.values(images)) {
    const img = await createImageBitmap(new Blob([bytes], { type: "image/png" }));
    try {
      const ratio = Math.min(13.333333 / img.width, 7.5 / img.height), width = img.width * ratio, height = img.height * ratio;
      let raw = "";
      for (let i = 0; i < bytes.length; i += 8192) raw += String.fromCharCode(...bytes.subarray(i, i + 8192));
      ppt.addSlide().addImage({ data: "image/png;base64," + btoa(raw), x: (13.333333 - width) / 2, y: (7.5 - height) / 2, w: width, h: height });
    } finally {
      img.close();
    }
  }
  return new Uint8Array(await ppt.write({ outputType: "arraybuffer" }));
}
async function pageText(page) {
  const content = await page.getTextContent();
  const rows = [];
  let row = [], previousY;
  for (const item of content.items) {
    if (item.str === void 0) continue;
    const y = item.transform[5];
    if (row.length && previousY !== void 0 && Math.abs(y - previousY) > 3) {
      rows.push(row);
      row = [];
    }
    row.push(item.str);
    previousY = y;
    if (item.hasEOL) {
      rows.push(row);
      row = [];
    }
  }
  if (row.length) rows.push(row);
  return { text: rows.map((r) => r.join(" ")).join("\n"), rows };
}
async function convertPdf(t, items, o, progress, { parsePages, loadRendered, output, pack, xmlEsc, latin }) {
  const first = items[0], base = first.file.name.replace(/\.[^.]+$/, "").replace(/[^\w .-]/g, "_") || "document", id = t.id, doc = await loadRendered(first.data);
  let ocrWorker;
  try {
    const all = Array.from({ length: doc.numPages }, (_, i) => i), chosen = o.pages ? parsePages(o.pages, doc.numPages) : all;
    const textMode = ["pdf-to-markdown", "pdf-to-json", "pdf-to-html", "pdf-to-word", "pdf-to-csv", "pdf-to-excel", "pdf-to-epub", "extract-tables"].includes(id);
    if (!textMode && doc.numPages > 100) throw new Error("Image tools support PDFs with up to 100 pages.");
    if (textMode) {
      const records = [];
      for (let i = 0; i < chosen.length; i++) {
        const p = await doc.getPage(chosen[i] + 1), v = p.getViewport({ scale: 1 }), { text, rows: rows2 } = await pageText(p);
        records.push({ page: chosen[i] + 1, width: v.width, height: v.height, text, rows: rows2 });
        progress((i + 1) / chosen.length, "Extracting text\u2026");
      }
      if (!records.some((r) => r.text.trim())) throw new Error("No selectable text found. Run OCR first for scanned pages.");
      if (id === "pdf-to-json") return output(JSON.stringify({ pages: records }, null, 2), `${base}.json`, "application/json");
      if (id === "pdf-to-markdown") return output(records.map((r) => `## Page ${r.page}

${r.text}`).join("\n\n"), `${base}.md`, "text/markdown");
      if (id === "pdf-to-html") return output(`<!doctype html><html lang="en"><meta charset="utf-8"><title>${xmlEsc(base)}</title><style>body{font:16px system-ui;max-width:900px;margin:40px auto;padding:20px}pre{white-space:pre-wrap}</style>${records.map((r) => `<section><h1>Page ${r.page}</h1><pre>${xmlEsc(r.text)}</pre></section>`).join("")}</html>`, `${base}.html`, "text/html");
      if (id === "pdf-to-word") return output(docx(records.map((r) => r.text), xmlEsc), `${base}.docx`, "application/vnd.openxmlformats-officedocument.wordprocessingml.document", "Editable text export. Original document layout is not preserved.");
      if (id === "pdf-to-epub") {
        const files2 = { "mimetype": strToU8("application/epub+zip"), "META-INF/container.xml": strToU8('<container version="1.0" xmlns="urn:oasis:names:tc:opendocument:xmlns:container"><rootfiles><rootfile full-path="content.opf" media-type="application/oebps-package+xml"/></rootfiles></container>'), "content.opf": strToU8(`<package xmlns="http://www.idpf.org/2007/opf" version="3.0" unique-identifier="id"><metadata xmlns:dc="http://purl.org/dc/elements/1.1/"><dc:identifier id="id">urn:uuid:${crypto.randomUUID()}</dc:identifier><dc:title>${xmlEsc(base)}</dc:title><dc:language>en</dc:language><meta property="dcterms:modified">${(/* @__PURE__ */ new Date()).toISOString().slice(0, 19)}Z</meta></metadata><manifest><item id="text" href="text.xhtml" media-type="application/xhtml+xml"/><item id="nav" href="nav.xhtml" media-type="application/xhtml+xml" properties="nav"/></manifest><spine><itemref idref="text"/></spine></package>`), "text.xhtml": strToU8(`<html xmlns="http://www.w3.org/1999/xhtml"><head><title>${xmlEsc(base)}</title></head><body>${records.map((r) => `<section id="page-${r.page}"><h1>Page ${r.page}</h1><p>${xmlEsc(r.text).replaceAll("\n", "<br/>")}</p></section>`).join("")}</body></html>`), "nav.xhtml": strToU8(`<html xmlns="http://www.w3.org/1999/xhtml" xmlns:epub="http://www.idpf.org/2007/ops"><head><title>Contents</title></head><body><nav epub:type="toc"><h1>Contents</h1><ol>${records.map((r) => `<li><a href="text.xhtml#page-${r.page}">Page ${r.page}</a></li>`).join("")}</ol></nav></body></html>`) };
        return output(zipSync(files2, { level: 0 }), `${base}.epub`, "application/epub+zip");
      }
      const rows = records.flatMap((r) => r.rows.map((row) => [String(r.page), ...row]));
      if (id === "pdf-to-excel") return output(xlsx([["Page", "Text cells"], ...rows], xmlEsc), `${base}.xlsx`, "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", "Text rows extracted. Check column alignment manually.");
      const csvCell = (value) => `"${String(value).replace(/^[=+@\-\t\r]/, "'$&").replaceAll('"', '""')}"`;
      return output("\uFEFF" + [["Page", "Text cells"], ...rows].map((row) => row.map(csvCell).join(",")).join("\r\n"), `${base}.csv`, "text/csv");
    }
    const pdf = await PDFDocument_default.create(), files = {}, ocrTexts = [];
    let renderedPixels = 0;
    let selected = new Set(chosen), removed = 0;
    const preserveUnselected = ["redact-pdf", "pdf-to-greyscale", "invert-colors", "adjust-colors", "scanner-effect"].includes(id);
    const pages = preserveUnselected || ["sanitize-pdf", "remove-blank-pages"].includes(id) ? all : chosen;
    let font;
    if (id === "ocr-pdf") {
      const { default: Tesseract } = await import("./src-YCSPZ5UL.js");
      const { createWorker } = Tesseract;
      const root = new URL("./engines/ocr/", import.meta.url).href;
      ocrWorker = await createWorker("eng", 1, { workerPath: root + "worker.min.js", corePath: root, langPath: root, workerBlobURL: false, logger: (m) => progress(0, `OCR: ${m.status}`) });
      font = await pdf.embedFont(StandardFonts.Helvetica);
    }
    for (let i = 0; i < pages.length; i++) {
      const p = await doc.getPage(pages[i] + 1);
      if (id === "extract-images") {
        const { OPS } = await import("./vendor/pdf.mjs");
        const operations = await p.getOperatorList();
        let count = 0;
        for (let n = 0; n < operations.fnArray.length; n++) {
          const op = operations.fnArray[n], args = operations.argsArray[n];
          let img;
          if (op === OPS.paintImageXObject) img = await new Promise((r) => p.objs.get(args[0], r));
          else if (op === OPS.paintInlineImageXObject) img = args[0];
          else continue;
          if (!img?.width || !img?.height || img.width * img.height > 16e6) continue;
          const c = document.createElement("canvas");
          c.width = img.width;
          c.height = img.height;
          try {
            const cx = c.getContext("2d");
            if (img.bitmap) cx.drawImage(img.bitmap, 0, 0);
            else if (img.data) {
              const rgba = new Uint8ClampedArray(img.width * img.height * 4), d = img.data;
              for (let pixel = 0; pixel < img.width * img.height; pixel++) {
                const j = pixel * 4;
                if (img.kind === 1) {
                  const value = (d[pixel >> 3] >> 7 - (pixel & 7) & 1) * 255;
                  rgba[j] = rgba[j + 1] = rgba[j + 2] = value;
                } else {
                  const channels = img.kind === 2 ? 3 : 4;
                  rgba[j] = d[pixel * channels];
                  rgba[j + 1] = d[pixel * channels + 1];
                  rgba[j + 2] = d[pixel * channels + 2];
                }
                rgba[j + 3] = img.kind === 3 ? d[pixel * 4 + 3] : 255;
              }
              cx.putImageData(new ImageData(rgba, img.width, img.height), 0, 0);
            } else continue;
            files[`page-${pages[i] + 1}-image-${++count}.png`] = await blobBytes(c);
          } finally {
            c.width = c.height = 0;
          }
        }
        progress((i + 1) / pages.length, "Extracting embedded images\u2026");
        continue;
      }
      const { canvas, original } = await canvasFor(p), ctx = canvas.getContext("2d");
      renderedPixels += canvas.width * canvas.height;
      if (renderedPixels > 12e7) {
        canvas.width = canvas.height = 0;
        throw new Error("This task exceeds the image memory limit. Select fewer pages.");
      }
      try {
        if (id === "remove-blank-pages") {
          const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height).data;
          let dark = 0;
          for (let n = 0; n < pixels.length; n += 4) if (Math.min(pixels[n], pixels[n + 1], pixels[n + 2]) < 245) dark++;
          if (dark === 0) {
            removed++;
            continue;
          }
        }
        if (selected.has(pages[i])) {
          if (id === "redact-pdf") {
            const x = Number(o.x), y = Number(o.y), w = Number(o.width), h = Number(o.height);
            if (x + w > 100 || y + h > 100) throw new Error("The redaction rectangle must stay inside the page.");
            ctx.fillStyle = "#000";
            ctx.fillRect(Math.floor(canvas.width * x / 100), Math.floor(canvas.height * y / 100), Math.ceil(canvas.width * w / 100), Math.ceil(canvas.height * h / 100));
          }
          if (["pdf-to-greyscale", "invert-colors", "adjust-colors", "scanner-effect"].includes(id)) {
            const pixels = ctx.getImageData(0, 0, canvas.width, canvas.height), d = pixels.data;
            for (let n = 0; n < d.length; n += 4) {
              if (id === "pdf-to-greyscale" || id === "scanner-effect") {
                let grey = Math.round(d[n] * 0.299 + d[n + 1] * 0.587 + d[n + 2] * 0.114);
                if (id === "scanner-effect") grey = grey < 180 ? 0 : 255;
                d[n] = d[n + 1] = d[n + 2] = grey;
              } else for (let k = 0; k < 3; k++) d[n + k] = id === "invert-colors" ? 255 - d[n + k] : Math.max(0, Math.min(255, ((d[n + k] - 128) * Number(o.contrast) / 100 + 128) * Number(o.brightness) / 100));
            }
            ctx.putImageData(pixels, 0, 0);
          }
        }
        if (id === "ocr-pdf") {
          const { data } = await ocrWorker.recognize(canvas, {}, { text: true, blocks: true });
          ocrTexts.push(data.text || "");
          if (o.output === "text") continue;
          const img = await pdf.embedJpg(await blobBytes(canvas, "image/jpeg")), page = pdf.addPage([original.width, original.height]);
          page.drawImage(img, { x: 0, y: 0, width: original.width, height: original.height });
          const words = (data.blocks || []).flatMap((b) => b.paragraphs || []).flatMap((p2) => p2.lines || []).flatMap((l) => l.words || []);
          for (const word of words) {
            const value = latin(word.text || "").replace(/[\r\n\t]/g, " "), b = word.bbox;
            if (!value.trim() || !b) continue;
            const size = Math.max(2, (b.y1 - b.y0) * original.height / canvas.height * 0.85);
            const target = (b.x1 - b.x0) * original.width / canvas.width, natural = font.widthOfTextAtSize(value, size);
            page.drawText(value, { x: b.x0 * original.width / canvas.width, y: original.height - b.y1 * original.height / canvas.height, size: Math.min(size, natural ? size * target / natural : size), font, opacity: 0 });
          }
        } else if (id === "pdf-to-pptx") {
          files[`slide-${i + 1}.png`] = await blobBytes(canvas);
        } else if (["pdf-to-png", "pdf-to-webp", "pdf-to-bmp", "pdf-to-tiff", "pdf-to-svg", "pdf-to-cbz"].includes(id)) {
          const ext = id === "pdf-to-cbz" ? "png" : id.slice(7), key = `${base}-page-${String(pages[i] + 1).padStart(3, "0")}.${ext}`;
          if (ext === "bmp") files[key] = bmpBytes(canvas);
          else if (ext === "tiff") {
            const { default: UTIF } = await import("./UTIF-3GXTU4AA.js");
            files[key] = new Uint8Array(UTIF.encodeImage(ctx.getImageData(0, 0, canvas.width, canvas.height).data.buffer, canvas.width, canvas.height));
          } else if (ext === "svg") files[key] = strToU8(`<svg xmlns="http://www.w3.org/2000/svg" xmlns:xlink="http://www.w3.org/1999/xlink" width="${canvas.width}" height="${canvas.height}" viewBox="0 0 ${canvas.width} ${canvas.height}"><image width="100%" height="100%" xlink:href="${canvas.toDataURL("image/png")}"/></svg>`);
          else files[key] = await blobBytes(canvas, `image/${ext}`);
        } else {
          const image = await pdf.embedPng(await blobBytes(canvas));
          pdf.addPage([original.width, original.height]).drawImage(image, { x: 0, y: 0, width: original.width, height: original.height });
        }
      } finally {
        canvas.width = canvas.height = 0;
        p.cleanup();
      }
      progress((i + 1) / pages.length, id === "ocr-pdf" ? "Recognizing pages\u2026" : "Converting pages\u2026");
    }
    if (id === "ocr-pdf" && o.output === "text") {
      if (!ocrTexts.some((x) => x.trim())) throw new Error("OCR did not recognize readable text.");
      return output(ocrTexts.join("\n\n"), `${base}-ocr.txt`, "text/plain");
    }
    if (id === "pdf-to-pptx") return output(await pptx(files), `${base}.pptx`, "application/vnd.openxmlformats-officedocument.presentationml.presentation");
    if (id === "extract-images") {
      if (!Object.keys(files).length) throw new Error("No supported embedded bitmap images were found.");
      return pack(files, `${base}-embedded-images.zip`);
    }
    if (Object.keys(files).length) {
      if (id === "pdf-to-cbz") return pack(files, `${base}.cbz`);
      if (Object.keys(files).length === 1) {
        const [name, data] = Object.entries(files)[0];
        return output(data, name, `image/${name.split(".").pop() === "svg" ? "svg+xml" : name.split(".").pop()}`);
      }
      return pack(files, `${base}-images.zip`);
    }
    if (!pdf.getPageCount()) throw new Error("No pages would remain in the result.");
    if (id === "ocr-pdf" && !ocrTexts.some((x) => x.trim())) throw new Error("OCR did not recognize readable text.");
    return output(await pdf.save(), `${base}-${id}.pdf`, "application/pdf", id === "ocr-pdf" ? "English OCR text added as a searchable layer. Review recognition accuracy." : id === "remove-blank-pages" ? `${removed} blank pages removed. Remaining pages were rasterized.` : "Pages rebuilt as images; original text layers, annotations, forms and attachments are not retained.");
  } finally {
    if (ocrWorker) await ocrWorker.terminate();
    await doc.destroy();
  }
}
export {
  convertInput,
  convertPdf,
  imageCanvas
};
