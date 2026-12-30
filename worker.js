import ort from './vendor/ort.wasm.min.mjs';
import {sizes} from './weights.js';
import {readPalm} from './vision.js?v=2';
const total=Object.values(sizes).flat().reduce((a,b)=>a+b,0);
const tell=(stage,data={})=>postMessage({stage,...data});
let done=0;
async function unpack(bytes){
  if(typeof DecompressionStream!=='undefined'){
    const stream=new Response(bytes).body.pipeThrough(new DecompressionStream('gzip'));
    return new Uint8Array(await new Response(stream).arrayBuffer());
  }
  return (await import('./vendor/fflate.js')).gunzipSync(bytes);
}
async function part(name,i,size,cache){
  const url=new URL('vendor/weights-v1/'+name+'-'+i+'.bin',self.location.href).href;
  let local; try{local=await cache?.match(url)}catch{}
  if(local){
    const b=await local.arrayBuffer();
    if(b.byteLength===size)return new Uint8Array(b);
  }
  for(let attempt=0;attempt<3;attempt++){
    const ctrl=new AbortController(),timer=setTimeout(()=>ctrl.abort(),26000);
    try{
      const res=await fetch(url,{signal:ctrl.signal,credentials:'omit',cache:attempt?'reload':'default'});
      if(!res.ok)throw Error('network');
      const buffer=await res.arrayBuffer();
      if(buffer.byteLength!==size)throw Error('incomplete');
      try{await cache?.put(url,new Response(buffer))}catch{}
      return new Uint8Array(buffer);
    }catch(e){if(attempt===2)throw e}
    finally{clearTimeout(timer)}
  }
}
async function prepare(){
  let cache;
  try{cache=await caches.open('palm-static-weights-v1')}catch{}
  const blocks={},tasks=[];
  for(const [name,list] of Object.entries(sizes)){
    blocks[name]=new Uint8Array(list.reduce((a,b)=>a+b,0));
    list.forEach((size,i)=>tasks.push(async()=>{
      blocks[name].set(await part(name,i,size,cache),list.slice(0,i).reduce((a,b)=>a+b,0));
      done+=size;tell('load',{done,total});
    }));
  }
  const get=async()=>{while(tasks.length)await tasks.shift()()};
  await Promise.all([get(),get(),get(),get()]);
  tell('init');
  ort.env.wasm.numThreads=1;ort.env.wasm.proxy=false;ort.env.logLevel='error';
  ort.env.wasm.wasmBinary=await unpack(blocks.runtime);
  const models={};
  for(const name of ['palm','hand','lines']){
    models[name]=await ort.InferenceSession.create(await unpack(blocks[name]),{executionProviders:['wasm']});
    delete blocks[name];
  }
  return models;
}
// One worker per reading. Terminated on completion, cancellation or switching to manual mode.
self.onmessage=async ({data:photo})=>{
  try{
    const sessions=await prepare();tell('detect');
    const result=await readPalm(photo,sessions,tell);
    tell('result',{result});
  }catch(e){tell('fail',{reason:e.user?e.message:'当前网络或浏览器未能载入识别工具。可重试，或用手指沿掌纹描线。',system:!e.user})}
};
