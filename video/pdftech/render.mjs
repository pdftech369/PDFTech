import {spawn} from 'node:child_process';
import {once} from 'node:events';
import {mkdtemp, mkdir, rename, rm, writeFile} from 'node:fs/promises';
import {tmpdir} from 'node:os';
import {join,resolve} from 'node:path';
import {fileURLToPath} from 'node:url';
import {createCanvas} from '@napi-rs/canvas';
import {draw,duration,editions} from './scenes.mjs';
import {writeScore} from './score.mjs';

const output = fileURLToPath(new URL('../../public/videos/pdftech/',import.meta.url));
const ffmpeg = process.env.PDFTECH_FFMPEG || 'ffmpeg';
const [target='all',preview] = process.argv.slice(2);
const modes = target==='all' ? Object.keys(editions) : [target];
if(modes.some(mode=>!Object.hasOwn(editions,mode))) throw new Error('Choose hero, reel, square or all.');
await mkdir(output,{recursive:true});

for(const mode of modes){
  const edition=editions[mode];
  const {width,height,rate,ranges}=edition;
  const canvas=createCanvas(width,height), context=canvas.getContext('2d');
  if(preview){
    const time=Number(preview);
    if(!Number.isFinite(time)||time<0||time>=duration(edition)) throw new Error('Preview time must be inside the cut.');
    await mkdir(resolve('.test-output'),{recursive:true});
    draw(context,mode,time);
    await writeFile(resolve(`.test-output/pdftech-${mode}-${preview}.png`),await canvas.encode('png'));
    continue;
  }
  const temp=await mkdtemp(join(tmpdir(),'pdftech-promo-'));
  const audio=join(temp,'score.wav');
  const file=join(output,`pdftech-${mode}.mp4`), partial=join(output,`pdftech-${mode}.partial.mp4`);
  let encoder, finish;
  try{
    if(mode!=='hero') await writeScore(audio,ranges);
    encoder=spawn(ffmpeg,[
      '-hide_banner','-loglevel','error','-y','-f','rawvideo','-pix_fmt','rgba','-s',`${width}x${height}`,'-r',String(rate),'-i','pipe:0',
      ...(mode==='hero'?['-an']:['-i',audio,'-af',`atrim=end_sample=${duration(edition)*44100-1024}`,'-c:a','aac','-b:a','144k']),
      '-c:v','libx264','-threads','4','-preset','veryfast','-crf',mode==='hero'?'25':'21',
      ...(mode==='hero'?['-maxrate','2400k','-bufsize','3600k']:[]),
      '-pix_fmt','yuv420p','-movflags','+faststart',partial,
    ],{stdio:['pipe','inherit','inherit']});
    finish=once(encoder,'close');
    // Observe encoder failures even if they occur before all frames are written.
    finish.catch(()=>{});
    encoder.stdin.on('error',()=>{});
    for(let frame=0;frame<duration(edition)*rate;frame++){
      if(encoder.stdin.destroyed) break;
      draw(context,mode,frame/rate);
      if(!encoder.stdin.write(canvas.data())){
        await new Promise((accept,reject)=>{
          const settle=error=>{
            encoder.stdin.off('drain',drain);encoder.stdin.off('error',settle);
            if(error) reject(error);else accept();
          };
          const drain=()=>settle();
          encoder.stdin.once('drain',drain);encoder.stdin.once('error',settle);
        });
      }
    }
    encoder.stdin.end();
    const [status]=await finish;
    if(status!==0) throw new Error(`FFmpeg exited with status ${status}`);
    await rename(partial,file);
    console.log(file);
  } finally {
    if(encoder && encoder.exitCode===null && encoder.signalCode===null){
      encoder.kill();
      await finish.catch(()=>{});
    }
    await rm(partial,{force:true}).catch(error=>console.error(error.message));
    await rm(temp,{recursive:true,force:true});
  }
}
