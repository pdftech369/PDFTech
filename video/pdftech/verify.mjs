import assert from 'node:assert/strict';
import {spawnSync} from 'node:child_process';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {duration,editions} from './scenes.mjs';

const ffmpeg=process.env.PDFTECH_FFMPEG || 'ffmpeg';
for(const [mode,edition] of Object.entries(editions)){
  const file=fileURLToPath(new URL(`../../public/videos/pdftech/pdftech-${mode}.mp4`,import.meta.url));
  const content=await readFile(file);
  const atoms=[];
  for(let pos=0;pos<content.length;){
    const length=content.readUInt32BE(pos);
    assert(length>=8 && pos+length<=content.length,`${mode}: invalid MP4 atom`);
    atoms.push(content.toString('ascii',pos+4,pos+8));
    pos+=length;
  }
  assert(atoms.includes('moov') && atoms.includes('mdat') && atoms.indexOf('moov')<atoms.indexOf('mdat'),`${mode}: missing fast-start metadata`);
  const decoded=spawnSync(ffmpeg,['-hide_banner','-xerror','-nostats','-progress','pipe:1','-i',file,'-map','0:v','-map','0:a?','-f','null','-'],{encoding:'utf8',windowsHide:true});
  if(decoded.error) throw decoded.error;
  assert.equal(decoded.status,0,decoded.stderr);
  const video=decoded.stderr.split(/\r?\n/).find(line=>line.includes('Video: h264'));
  assert(video?.includes(`${edition.width}x${edition.height}`) && video.includes('yuv420p') && video.includes(`${edition.rate} fps`),`${mode}: unexpected video format`);
  const audio=decoded.stderr.includes('Audio: aac');
  assert.equal(audio,mode!=='hero',`${mode}: unexpected audio track`);
  const timing=decoded.stderr.match(/Duration: (\d+):(\d+):([\d.]+)/);
  assert(timing,`${mode}: duration unavailable`);
  assert.equal(+timing[1]*3600 + +timing[2]*60 + +timing[3],duration(edition),`${mode}: incorrect duration`);
  const frames=[...decoded.stdout.matchAll(/^frame=(\d+)\r?$/gm)];
  assert.equal(Number(frames.at(-1)?.[1]),duration(edition)*edition.rate,`${mode}: incomplete video`);
  console.log(`${mode}  ${edition.width}×${edition.height}  ${duration(edition)} s  ${frames.at(-1)[1]} frames  ${audio?'AAC':'silent'}  ${(content.length/1e6).toFixed(2)} MB`);
}
