import {writeFile} from 'node:fs/promises';

// Original synthesized score. All instruments and effects are generated here.
export async function writeScore(path, ranges){
  const rate=44100, bpm=112, beat=60/bpm, tau=2*Math.PI;
  const length=Math.round(ranges.at(-1)*rate), pcm=Buffer.alloc(44+length*4);
  pcm.write('RIFF');pcm.writeUInt32LE(pcm.length-8,4);pcm.write('WAVEfmt ',8);pcm.writeUInt32LE(16,16);
  pcm.writeUInt16LE(1,20);pcm.writeUInt16LE(2,22);pcm.writeUInt32LE(rate,24);pcm.writeUInt32LE(rate*4,28);
  pcm.writeUInt16LE(4,32);pcm.writeUInt16LE(16,34);pcm.write('data',36);pcm.writeUInt32LE(length*4,40);
  const chords=[[45,52,57,60,64],[41,48,53,57,60],[48,55,60,64,67],[43,50,55,59,62]];
  const freq=n=>440*2**((n-69)/12);
  const scanStart=ranges[3]+.7, aiStart=ranges[4]+.5, logo=ranges[6];
  let noise=873;
  for(let i=0;i<length;i++){
    const t=i/rate, b=t/beat, bar=Math.floor(b/4), chord=chords[bar%4], q=t%beat, a=t%(beat/2), k=t%(beat*2);
    noise=(Math.imul(noise,1664525)+1013904223)>>>0;
    const hiss=noise/2147483648-1;
    let x=.14*Math.sin(tau*(49*k+3.4*(1-Math.exp(-k*39))))*Math.exp(-k*16);
    x+=hiss*.04*Math.exp(-q*95)*(Math.floor(b)%2?.95:.4);
    x+=.095*Math.sin(tau*freq(chord[0]-12)*t)*(1-Math.exp(-q*50))*Math.exp(-q*3);
    let spread=0;
    for(let n=1;n<chord.length;n++){
      const phase=tau*freq(chord[n])*t;
      spread+=.026*Math.sin(phase+Math.sin(t*.47+n)*.5)*( .65+.35*Math.sin(t*.84+n));
    }
    const note=freq(chord[[1,3,2,4,3,2,4,2][Math.floor(b*2)%8]]+12);
    spread+=.065*(Math.sin(tau*note*a)+.21*Math.sin(tau*note*2*a))*Math.exp(-a*13)*(1-Math.exp(-a*210));
    for(const cue of ranges.slice(1,-1)){
      const d=t-cue;
      if(d>-.30&&d<.22){const u=(d+.30)/.52;x+=.065*Math.sin(Math.PI*u)*(hiss*.7+.3*Math.sin(tau*(126*d+590*d*d)));}
    }
    for(const cue of [scanStart,aiStart]){
      const d=t-cue;
      if(d>0&&d<1)x+=.038*Math.sin(tau*(430*d+520*d*d))*Math.sin(Math.PI*d)**2;
    }
    const d=t-logo;
    if(d>=0)x+=.13*Math.exp(-d*2.1)*(Math.sin(tau*56*d)+.28*Math.sin(tau*704*d))*(1-Math.exp(-d*95));
    const envelope=Math.min(1,t*9,(length/rate-t)/.72);
    pcm.writeInt16LE(Math.round(Math.tanh((x+spread*.91)*1.55)*envelope*28500),44+i*4);
    pcm.writeInt16LE(Math.round(Math.tanh((x+spread*1.09)*1.55)*envelope*28500),46+i*4);
  }
  await writeFile(path,pcm);
}
