import "./chunk-4VNS5WPM.js";

// node_modules/@matbee/libreoffice-converter/dist/browser.js
var $ = { "PDF/A-1b": 1, "PDF/A-2b": 2, "PDF/A-3b": 3 };
function L(u) {
  if (!u) return "";
  let t = {};
  return u.pdfaLevel && (t.SelectPdfVersion = { type: "long", value: String($[u.pdfaLevel] ?? 0) }), u.quality !== void 0 && (t.Quality = { type: "long", value: String(u.quality) }), Object.keys(t).length > 0 ? JSON.stringify(t) : "";
}
var N = "/wasm/";
function R(u = N) {
  let t = u.endsWith("/") ? u : `${u}/`;
  return { sofficeJs: `${t}soffice.js`, sofficeWasm: `${t}soffice.wasm`, sofficeData: `${t}soffice.data`, sofficeWorkerJs: `${t}soffice.worker.js` };
}
var x = ((a) => (a.UNKNOWN = "UNKNOWN", a.INVALID_INPUT = "INVALID_INPUT", a.UNSUPPORTED_FORMAT = "UNSUPPORTED_FORMAT", a.CORRUPTED_DOCUMENT = "CORRUPTED_DOCUMENT", a.PASSWORD_REQUIRED = "PASSWORD_REQUIRED", a.WASM_NOT_INITIALIZED = "WASM_NOT_INITIALIZED", a.CONVERSION_FAILED = "CONVERSION_FAILED", a.LOAD_FAILED = "LOAD_FAILED", a))(x || {});
var d = class extends Error {
  code;
  details;
  constructor(t, e, r) {
    super(e), this.name = "ConversionError", this.code = t, this.details = r;
  }
};
var P = { pdf: "writer_pdf_Export", docx: "MS Word 2007 XML", doc: "MS Word 97", odt: "writer8", rtf: "Rich Text Format", txt: "Text", html: "HTML (StarWriter)", xlsx: "Calc MS Excel 2007 XML", xls: "MS Excel 97", ods: "calc8", csv: "Text - txt - csv (StarCalc)", pptx: "Impress MS PowerPoint 2007 XML", ppt: "MS PowerPoint 97", odp: "impress8", png: "writer_png_Export", jpg: "writer_jpg_Export", svg: "writer_svg_Export" };
var T = { pdf: "application/pdf", docx: "application/vnd.openxmlformats-officedocument.wordprocessingml.document", doc: "application/msword", odt: "application/vnd.oasis.opendocument.text", rtf: "application/rtf", txt: "text/plain", html: "text/html", xlsx: "application/vnd.openxmlformats-officedocument.spreadsheetml.sheet", xls: "application/vnd.ms-excel", ods: "application/vnd.oasis.opendocument.spreadsheet", csv: "text/csv", pptx: "application/vnd.openxmlformats-officedocument.presentationml.presentation", ppt: "application/vnd.ms-powerpoint", odp: "application/vnd.oasis.opendocument.presentation", png: "image/png", jpg: "image/jpeg", svg: "image/svg+xml" };
var ot = new TextEncoder();
var W = new TextDecoder();
var B = class {
  worker = null;
  initialized = false;
  initializing = false;
  messageId = 0;
  pendingRequests = /* @__PURE__ */ new Map();
  options;
  constructor(t = {}) {
    let e = R();
    this.options = { verbose: false, browserWorkerJs: "/dist/browser.worker.global.js", ...e, ...t };
  }
  async initialize() {
    if (!this.initialized) {
      if (this.initializing) {
        for (; this.initializing; ) await new Promise((t) => setTimeout(t, 100));
        return;
      }
      this.initializing = true, this.emitProgress("loading", 0, "Starting worker...");
      try {
        this.worker = new Worker(this.options.browserWorkerJs), this.worker.onmessage = (t) => this.handleWorkerMessage(t), this.worker.onerror = (t) => {
          console.error("[WorkerConverter] Worker error:", t), this.options.onError?.(new d("WASM_NOT_INITIALIZED", t.message));
        }, await new Promise((t, e) => {
          let r = setTimeout(() => e(new Error("Worker load timeout")), 1e4), o = (n) => {
            n.data.type === "loaded" && (clearTimeout(r), this.worker?.removeEventListener("message", o), t());
          };
          this.worker.addEventListener("message", o);
        }), await this.sendMessage("init", { sofficeJs: this.options.sofficeJs, sofficeWasm: this.options.sofficeWasm, sofficeData: this.options.sofficeData, sofficeWorkerJs: this.options.sofficeWorkerJs, enableProgressTracking: this.options.enableProgressTracking, verbose: this.options.verbose, fonts: this.options.fonts }), this.initialized = true, this.emitProgress("complete", 100, "Ready"), this.options.onReady?.();
      } catch (t) {
        let e = t instanceof d ? t : new d("WASM_NOT_INITIALIZED", String(t));
        throw this.options.onError?.(e), e;
      } finally {
        this.initializing = false;
      }
    }
  }
  handleWorkerMessage(t) {
    let e = t.data;
    if (e.type === "progress") {
      let o = e.progress;
      o && this.emitProgress("converting", o.percent, o.message);
      return;
    }
    let r = this.pendingRequests.get(e.id);
    r && (this.pendingRequests.delete(e.id), e.type === "error" ? r.reject(new d("CONVERSION_FAILED", e.error ?? "Unknown error")) : e.type === "result" ? r.resolve(e.data) : e.type === "ready" ? r.resolve(void 0) : e.type === "pageCount" ? r.resolve(e.pageCount) : e.type === "previews" ? r.resolve(e.previews) : e.type === "singlePagePreview" || e.type === "fullQualityPagePreview" ? r.resolve(e.preview) : e.type === "documentInfo" ? r.resolve(e.documentInfo) : e.type === "lokInfo" ? r.resolve(e.lokInfo) : e.type === "editResult" ? r.resolve(e.editResult) : e.type === "pageRectangles" ? r.resolve(e.pageRectangles) : e.type === "testLokOperations" ? r.resolve(e.testLokOperationsResult) : e.type === "editorSession" ? r.resolve(e.editorSession) : e.type === "editorOperationResult" ? r.resolve(e.editorOperationResult) : e.type === "documentClosed" && r.resolve(e.data));
  }
  sendMessage(t, e = {}) {
    return new Promise((r, o) => {
      if (!this.worker) {
        o(new Error("Worker not initialized"));
        return;
      }
      let n = ++this.messageId;
      if (this.pendingRequests.set(n, { resolve: r, reject: o }), e.inputData instanceof Uint8Array) {
        let i = new Uint8Array(e.inputData.length);
        i.set(e.inputData);
        let s = { type: t, id: n, ...e, inputData: i };
        this.worker.postMessage(s, [i.buffer]);
      } else {
        let i = { type: t, id: n, ...e };
        this.worker.postMessage(i);
      }
    });
  }
  async convert(t, e, r = "document") {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let o = Date.now(), n = t instanceof Uint8Array ? t : new Uint8Array(t);
    if (n.length === 0) throw new d("INVALID_INPUT", "Empty document");
    let i = this.getExt(r) || e.inputFormat || "docx", s = e.outputFormat;
    if (!P[s]) throw new d("UNSUPPORTED_FORMAT", `Unsupported: ${s}`);
    let a = e.filterOptions ?? "";
    !e.filterOptions && s === "pdf" && e.pdf && (a = L(e.pdf));
    let l = await this.sendMessage("convert", { inputData: n, inputExt: i, outputFormat: s, filterOptions: a, password: e.password }), c = r.includes(".") ? r.substring(0, r.lastIndexOf(".")) : r, m = l.length >= 2 && l[0] === 80 && l[1] === 75, h = ["png", "jpg", "jpeg", "svg"].includes(s.toLowerCase());
    return m && h ? { data: l, mimeType: "application/zip", filename: `${c}_pages.zip`, duration: Date.now() - o } : { data: l, mimeType: T[s], filename: `${c}.${s}`, duration: Date.now() - o };
  }
  async convertFile(t, e) {
    let r = await t.arrayBuffer();
    return this.convert(new Uint8Array(r), e, t.name);
  }
  async convertFromUrl(t, e) {
    let r = await fetch(t);
    if (!r.ok) throw new Error(`Fetch failed: ${r.statusText}`);
    let o = await r.arrayBuffer(), n = t.split("/").pop() || "document";
    return this.convert(new Uint8Array(o), e, n);
  }
  download(t, e) {
    let r = new Uint8Array(t.data).buffer, o = new Blob([r], { type: t.mimeType }), n = URL.createObjectURL(o), i = document.createElement("a");
    i.href = n, i.download = e || t.filename, i.click(), setTimeout(() => URL.revokeObjectURL(n), 1e3);
  }
  createBlobUrl(t) {
    let e = new Uint8Array(t.data).buffer, r = new Blob([e], { type: t.mimeType });
    return URL.createObjectURL(r);
  }
  preview(t) {
    return window.open(this.createBlobUrl(t), "_blank");
  }
  async getPageCount(t, e) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let r = t instanceof Uint8Array ? t : new Uint8Array(t), o = e.inputFormat || "docx";
    return await this.sendMessage("getPageCount", { inputData: r, inputExt: o });
  }
  async renderPreviews(t, e, r = 256) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let o = t instanceof Uint8Array ? t : new Uint8Array(t), n = e.inputFormat || "docx";
    return await this.sendMessage("renderPreviews", { inputData: o, inputExt: n, maxWidth: r });
  }
  async renderSinglePage(t, e, r, o = 256) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let n = t instanceof Uint8Array ? t : new Uint8Array(t), i = e.inputFormat || "docx";
    return await this.sendMessage("renderSinglePage", { inputData: n, inputExt: i, pageIndex: r, maxWidth: o });
  }
  async renderPageViaConvert(t, e, r, o = 256) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let n = t instanceof Uint8Array ? t : new Uint8Array(t), i = e.inputFormat || "pdf";
    return await this.sendMessage("renderPageViaConvert", { inputData: n, inputExt: i, pageIndex: r, maxWidth: o });
  }
  async getDocumentInfo(t, e) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let r = t instanceof Uint8Array ? t : new Uint8Array(t), o = e.inputFormat || "docx";
    return await this.sendMessage("getDocumentInfo", { inputData: r, inputExt: o });
  }
  async getLokInfo(t, e) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let r = t instanceof Uint8Array ? t : new Uint8Array(t), o = e.inputFormat || "docx";
    return await this.sendMessage("getLokInfo", { inputData: r, inputExt: o });
  }
  async renderPageRectangles(t, e, r = 256) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let o = t instanceof Uint8Array ? t : new Uint8Array(t), n = e.inputFormat || "docx";
    return await this.sendMessage("renderPageRectangles", { inputData: o, inputExt: n, maxWidth: r });
  }
  async editText(t, e, r) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let o = t instanceof Uint8Array ? t : new Uint8Array(t), n = e.inputFormat || "docx";
    return await this.sendMessage("editText", { inputData: o, inputExt: n, findText: r.findText, replaceText: r.replaceText, insertText: r.insertText });
  }
  async testLokOperations(t, e) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let r = t instanceof Uint8Array ? t : new Uint8Array(t), o = e.inputFormat || "docx";
    return await this.sendMessage("testLokOperations", { inputData: r, inputExt: o });
  }
  async openDocument(t, e) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let r = t instanceof Uint8Array ? t : new Uint8Array(t), o = e.inputFormat || "docx", n = await this.sendMessage("openDocument", { inputData: r, inputExt: o });
    return new F(this, n.sessionId, n.documentType, n.pageCount);
  }
  async _sendEditorOperation(t, e, r = []) {
    return await this.sendMessage("editorOperation", { sessionId: t, editorMethod: e, editorArgs: r });
  }
  async _closeDocument(t) {
    return await this.sendMessage("closeDocument", { sessionId: t });
  }
  async renderPage(t, e, r, o, n) {
    return this.renderSinglePage(t, e, r, o);
  }
  async renderPagePreviews(t, e, r) {
    let o = r?.width ?? 256;
    return this.renderPreviews(t, e, o);
  }
  async renderPageFullQuality(t, e, r, o) {
    if (!this.initialized || !this.worker) throw new d("WASM_NOT_INITIALIZED", "Not initialized");
    let n = t instanceof Uint8Array ? t : new Uint8Array(t), i = e.inputFormat || "docx";
    return await this.sendMessage("renderPageFullQuality", { inputData: n, inputExt: i, pageIndex: r, dpi: o?.dpi ?? 150, maxDimension: o?.maxDimension, editMode: o?.editMode ?? false });
  }
  async editorOperation(t, e, r) {
    return await this._sendEditorOperation(t, e, r ?? []);
  }
  async closeDocument(t) {
    return this._closeDocument(t);
  }
  async destroy() {
    if (this.worker) {
      try {
        await this.sendMessage("destroy");
      } catch {
      }
      this.worker.terminate(), this.worker = null;
    }
    this.initialized = false, this.pendingRequests.clear();
  }
  isReady() {
    return this.initialized && this.worker !== null;
  }
  static getSupportedOutputFormats() {
    return Object.keys(P);
  }
  getExt(t) {
    let e = t.split(".");
    return e.length > 1 && e.pop()?.toLowerCase() || null;
  }
  emitProgress(t, e, r) {
    this.options.onProgress?.({ phase: t, percent: e, message: r });
  }
};
var F = class {
  converter;
  _sessionId;
  _documentType;
  _pageCount;
  _closed = false;
  constructor(t, e, r, o) {
    this.converter = t, this._sessionId = e, this._documentType = r, this._pageCount = o;
  }
  get sessionId() {
    return this._sessionId;
  }
  get documentType() {
    return this._documentType;
  }
  get pageCount() {
    return this._pageCount;
  }
  get isOpen() {
    return !this._closed;
  }
  async getStructure() {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "getStructure");
  }
  async undo() {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "undo");
  }
  async redo() {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "redo");
  }
  async find(t, e) {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "find", [t, e]);
  }
  async findAndReplaceAll(t, e, r) {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "findAndReplaceAll", [t, e, r]);
  }
  async getSelection() {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "getSelection");
  }
  async clearSelection() {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "clearSelection");
  }
  async getStateChanges() {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "getStateChanges");
  }
  async flushAndPollState() {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "flushAndPollState");
  }
  async getFormat() {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "getFormat");
  }
  async getSelectionFormat() {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "getSelectionFormat");
  }
  async getParagraph(t) {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "getParagraph", [t]);
  }
  async getParagraphs(t, e) {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "getParagraphs", [t, e]);
  }
  async insertParagraph(t, e) {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "insertParagraph", [t, e]);
  }
  async replaceParagraph(t, e) {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "replaceParagraph", [t, e]);
  }
  async deleteParagraph(t) {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "deleteParagraph", [t]);
  }
  async formatText(t, e) {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "formatText", [t, e]);
  }
  async replaceText(t, e, r) {
    return this.assertOpen(), this.converter._sendEditorOperation(this._sessionId, "replaceText", [t, e, r]);
  }
  async close() {
    return this.assertOpen(), this._closed = true, this.converter._closeDocument(this._sessionId);
  }
  assertOpen() {
    if (this._closed) throw new Error("Document session is closed");
  }
};

// src/office-engine.js
async function officeToPdf(item, progress) {
  if (!globalThis.crossOriginIsolated) throw new Error("Office conversion needs HTTPS (or localhost) with Cross-Origin-Opener-Policy: same-origin and Cross-Origin-Embedder-Policy: require-corp. See the hosting instructions.");
  const root = new URL("./engines/office/", import.meta.url).href, urls = [];
  let converter;
  try {
    const manifestResponse = await fetch(root + "parts.json");
    if (!manifestResponse.ok) throw new Error("The Office engine manifest is missing. Rebuild the site.");
    const manifest = await manifestResponse.json();
    async function unpack(name, type) {
      const parts = [];
      for (const part of manifest[name] || []) {
        if (!/^[\w.]+$/.test(part)) throw new Error("Invalid Office engine part.");
        const response = await fetch(root + part);
        if (!response.ok) throw new Error("A local Office engine part is missing. Rebuild the site.");
        parts.push(await response.blob());
      }
      if (!parts.length) throw new Error("The Office engine is missing.");
      const stream = new Blob(parts).stream().pipeThrough(new DecompressionStream("gzip")), blob = await new Response(stream).blob(), url = URL.createObjectURL(new Blob([blob], { type }));
      urls.push(url);
      return url;
    }
    progress(0, "Loading the local Office engine (large download)\u2026");
    const wasm = await unpack("soffice.wasm", "application/wasm"), data = await unpack("soffice.data", "application/octet-stream");
    converter = new B({ sofficeJs: root + "soffice.js", sofficeWasm: wasm, sofficeData: data, sofficeWorkerJs: root + "soffice.worker.js", browserWorkerJs: root + "browser.worker.global.js", verbose: false, onProgress: (p) => progress(Math.min(0.9, (p.percent || 0) / 100), p.message || "Converting locally\u2026") });
    await converter.initialize();
    const result = await converter.convert(item.data, { outputFormat: "pdf" }, item.file.name);
    if (!result.data?.length) throw new Error("No converted PDF was produced.");
    return new Uint8Array(result.data);
  } finally {
    if (converter) {
      const worker = converter.worker;
      let timer;
      try {
        await Promise.race([converter.destroy(), new Promise((r) => timer = setTimeout(r, 1e3))]);
      } finally {
        clearTimeout(timer);
        worker?.terminate();
      }
    }
    urls.forEach((url) => URL.revokeObjectURL(url));
  }
}
export {
  officeToPdf
};
