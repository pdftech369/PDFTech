import "./chunk-4VNS5WPM.js";

// src/qpdf-engine.js
async function runQpdf(data, flags) {
  const worker = new Worker(new URL("./qpdf-worker.js", import.meta.url), { type: "module" });
  return new Promise((resolve, reject) => {
    const timer = setTimeout(() => {
      worker.terminate();
      reject(new Error("PDF processing timed out. Try a smaller file."));
    }, 12e4);
    const finish = () => {
      clearTimeout(timer);
      worker.terminate();
    };
    worker.onmessage = (event) => {
      finish();
      event.data.error ? reject(new Error(event.data.error)) : resolve(event.data.bytes);
    };
    worker.onerror = () => {
      finish();
      reject(new Error("The local PDF engine could not start. Serve the site over HTTP or HTTPS."));
    };
    worker.postMessage({ data, flags });
  });
}
export {
  runQpdf
};
