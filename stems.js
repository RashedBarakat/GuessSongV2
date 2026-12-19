import * as ort from "https://cdn.jsdelivr.net/npm/onnxruntime-web@1.29.0/dist/ort.wasm.min.mjs";
ort.env.wasm.wasmPaths="https://cdn.jsdelivr.net/npm/onnxruntime-web@1.29.0/dist/";
ort.env.wasm.numThreads=1;
const url="https://huggingface.co/csukuangfj/sherpa-onnx-spleeter-2stems/resolve/7001ba316a615cacddb3f9ef3ec416661a277e26/vocals.onnx";
// Two-stem Spleeter. The two models predict stereo magnitudes, combined
// as complementary masks. Work in 512-frame blocks to bound memory use.
async function session(path){
  const cache=await caches.open("gts-spleeter-v1").catch(()=>null);
  let response=await cache?.match(path);
  if(!response){
    response=await fetch(path);
    if(!response.ok)throw Error("Model download failed");
    cache?.put(path,response.clone()).catch(()=>{});
  }
  return ort.InferenceSession.create(await response.arrayBuffer());
}
const N=4096, hop=1024, frames=512, block=frames*hop;
const cos=Float32Array.from({length:N},(_,i)=>Math.cos(2*Math.PI*i/N));
const sin=Float32Array.from({length:N},(_,i)=>Math.sin(2*Math.PI*i/N));
const hann=cos.map(c=>(1-c)/2);
function fft(re,im,inverse=false){
  for(let i=1,j=0;i<N;i++){
    let bit=N>>1;
    while(j&bit){j^=bit;bit>>=1;}
    j^=bit;
    if(i<j){
      const r=re[i],v=im[i];
      re[i]=re[j];im[i]=im[j];re[j]=r;im[j]=v;
    }
  }
  for(let half=1;half<N;half*=2){
    const step=N/(2*half);
    for(let start=0;start<N;start+=half*2){
      for(let i=start,k=0;i<start+half;i++,k+=step){
        const j=i+half,c=cos[k],s=inverse?sin[k]:-sin[k];
        const r=re[j]*c-im[j]*s,v=re[j]*s+im[j]*c;
        re[j]=re[i]-r;im[j]=im[i]-v;
        re[i]+=r;im[i]+=v;
      }
    }
  }
}

let ready;
self.onmessage=async({data:{channels,mode,id}})=>{
  try{
    ready??=Promise.all([session(url),session(url.replace("vocals.onnx","accompaniment.onnx"))]);
    const models=await ready;
    const mono=new Float32Array(channels[0].length);
    const re=new Float32Array(N),im=new Float32Array(N);
    const real=new Float32Array(block*2),imag=new Float32Array(block*2);
    const magnitude=new Float32Array(block*2);
    const chunks=Math.ceil((mono.length+N/2)/block);
    for(let part=0;part<chunks;part++){
      self.postMessage({id,status:"Separating audio · "+(part+1)+" / "+chunks});
      magnitude.fill(0);
      const count=Math.min(frames,Math.ceil((mono.length+N/2-part*block)/hop));
      for(let ch=0;ch<2;ch++)for(let f=0;f<count;f++){
        const start=part*block+f*hop-N/2,base=ch*block+f*hop;
        for(let k=0;k<N;k++)re[k]=(channels[ch][start+k]||0)*hann[k];
        im.fill(0);fft(re,im);
        for(let k=0;k<hop;k++){
          real[base+k]=re[k];imag[base+k]=im[k];
          magnitude[base+k]=Math.sqrt(re[k]*re[k]+im[k]*im[k]);
        }
      }
      const input={x:new ort.Tensor("float32",magnitude,[2,1,frames,hop])};
      const voice=(await models[0].run(input)).y.data;
      const music=(await models[1].run(input)).y.data;
      for(let f=0;f<count;f++){
        re.fill(0);im.fill(0);
        for(let ch=0;ch<2;ch++)for(let k=0;k<hop;k++){
          const j=ch*block+f*hop+k,v=voice[j]**2,m=music[j]**2;
          const mask=(mode==="vocals"?v:m)/(v+m+1e-10);
          re[k]+=real[j]*mask*0.5;im[k]+=imag[j]*mask*0.5;
        }
        for(let k=1;k<hop;k++){re[N-k]=re[k];im[N-k]=-im[k];}
        fft(re,im,true);
        const start=part*block+f*hop-N/2;
        for(let k=Math.max(0,-start);k<N&&start+k<mono.length;k++)
          mono[start+k]+=hann[k]*re[k]/(1.5*N);
      }
    }
    let peak=0;
    for(const v of mono)peak=Math.max(peak,Math.abs(v));
    if(!(peak>0.001))throw Error("Empty stem");
    const wav=new ArrayBuffer(44+mono.length*2), out=new DataView(wav);
    const label=(offset,s)=>[...s].forEach((c,i)=>out.setUint8(offset+i,c.charCodeAt(0)));
    label(0,"RIFF");out.setUint32(4,wav.byteLength-8,true);label(8,"WAVEfmt ");
    out.setUint32(16,16,true);out.setUint16(20,1,true);out.setUint16(22,1,true);
    out.setUint32(24,44100,true);out.setUint32(28,88200,true);
    out.setUint16(32,2,true);out.setUint16(34,16,true);label(36,"data");
    out.setUint32(40,mono.length*2,true);
    for(let i=0;i<mono.length;i++)out.setInt16(44+2*i,mono[i]*30000/peak,true);
    self.postMessage({id,wav},[wav]);
  }catch(e){self.postMessage({id,error:String(e)});}
};
