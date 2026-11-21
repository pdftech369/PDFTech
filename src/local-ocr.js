export async function createLocalOCR(logger){
 const {default:Tesseract}=await import('tesseract.js');
 const root=new URL('./engines/ocr/',import.meta.url).href;
 return Tesseract.createWorker('eng',1,{workerPath:root+'worker.min.js',corePath:root,langPath:root,workerBlobURL:false,logger});
}
