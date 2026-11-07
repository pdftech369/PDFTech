import { mkdirSync, writeFileSync } from 'node:fs';
const response=await fetch('https://tessdata.projectnaptha.com/4.0.0/eng.traineddata.gz');if(!response.ok)throw new Error(`OCR data download failed: ${response.status}`);
mkdirSync('assets/ocr',{recursive:true});writeFileSync('assets/ocr/eng.traineddata.gz',new Uint8Array(await response.arrayBuffer()));
console.log('Downloaded English OCR data; retain the Apache-2.0 notice.');
