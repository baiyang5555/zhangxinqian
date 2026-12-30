// Local inference. Inputs stay in volatile memory. No camera stream is sent to the models.
import {field,refine,secondary} from './creases.js?v=2';
import ort from './vendor/ort.wasm.min.mjs';
const hypot=Math.hypot, min=Math.min,max=Math.max,abs=Math.abs;
const dist=(a,b)=>hypot(a[0]-b[0],a[1]-b[1]);
const sub=(a,b)=>[a[0]-b[0],a[1]-b[1]];
const mid=(a,b)=>[(a[0]+b[0])/2,(a[1]+b[1])/2];
function box(points){
  const xx=points.map(p=>p[0]), yy=points.map(p=>p[1]);
  const l=min(...xx),t=min(...yy),r=max(...xx),b=max(...yy);
  return {l,t,r,b,w:r-l,h:b-t,c:[(l+r)/2,(t+b)/2]};
}
function frame(wrist,finger){
  let [x,y]=sub(wrist,finger),length=hypot(x,y)||1;x/=length;y/=length;
  return {to:([a,b])=>[y*a-x*b,x*a+y*b],from:([a,b])=>[y*a+x*b,-x*a+y*b]};
}
function sample(img,n,map,normal=false){
  const {width:w,height:h,data}=img,dst=new Float32Array(n*n*3),plane=n*n;
  let o=map([.5/n,.5/n]),ex=sub(map([1.5/n,.5/n]),o),ey=sub(map([.5/n,1.5/n]),o);
  for(let j=0,p=0;j<n;j++){
    let x=o[0]+ey[0]*j-.5,y=o[1]+ey[1]*j-.5;
    for(let i=0;i<n;i++,p++,x+=ex[0],y+=ex[1]){
      let xi=Math.floor(x),yi=Math.floor(y),fx=x-xi,fy=y-yi,idx=4*(yi*w+xi);
      const outside=xi<0||xi>=w-1||yi<0||yi>=h-1;
      for(let k=0;k<3;k++,idx++){
        let v=outside?0:((data[idx]*(1-fx)+data[idx+4]*fx)*(1-fy)+(data[idx+4*w]*(1-fx)+data[idx+4*w+4]*fx)*fy)/255;
        if(normal)dst[p+plane*k]=(v-[.485,.456,.406][k])/[.229,.224,.225][k];
        else dst[p*3+k]=v;
      }
    }
  }
  return new ort.Tensor('float32',dst,normal?[1,3,n,n]:[1,n,n,3]);
}
async function predict(session,tensor){
  try{return await session.run({[session.inputNames[0]]:tensor})}
  finally{tensor.dispose()}
}
function fail(reason){const e=new Error(reason);e.user=true;throw e}
function palmBox(pred,side,width,height){
  const arr=pred.Identity.data,scores=pred.Identity_1.data,all=[];
  for(let i=0;i<2016;i++){
    const score=1/(1+Math.exp(-scores[i]));
    if(score<.46)continue;
    const g=i<1152?24:12,index=g===24?i>>1:Math.floor((i-1152)/6);
    const cx=((index%g+.5)/g-.5)*side+width/2,cy=((Math.floor(index/g)+.5)/g-.5)*side+height/2;
    const coord=k=>[cx+arr[i*18+k]*side/192,cy+arr[i*18+k+1]*side/192];
    all.push({score,p:coord(0),d:arr[i*18+2]*side/192,keys:Array.from({length:7},(_,j)=>coord(4+j*2))});
  }
  all.sort((a,b)=>b.score-a.score);
  if(!all.length)fail('没有找到清晰的手掌。请用素色背景，掌心朝向镜头，五指自然分开。');
  const best=all[0];
  if(all.some(a=>a.score>.68&&dist(a.p,best.p)>.85*max(a.d,best.d)))fail('画面里有多只手。请一次只拍一只手掌。');
  if(best.d<min(width,height)*.18||best.d<68)fail('手掌在画面里太小了。请靠近一些，让整只手尽量填满取景框。');
  return best;
}
async function detect(photo,sessions){
  const {width:w,height:h}=photo,side=max(w,h);
  const pred=await predict(sessions.palm,sample(photo,192,([x,y])=>[(x-.5)*side+w/2,(y-.5)*side+h/2]));
  const det=palmBox(pred,side,w,h),k=det.keys,f=frame(k[0],k[2]),b=box(k.map(f.to));
  let size=max(b.w,b.h)*2.82;
  const center=[b.c[0],b.c[1]-.4*b.h];
  const point=([x,y])=>f.from([(x-.5)*size+center[0],(y-.5)*size+center[1]]);
  const hres=await predict(sessions.hand,sample(photo,224,point));
  const c=hres.Identity_1.data[0], handed=hres.Identity_2.data[0];
  const lm=Array.from({length:21},(_,i)=>point([hres.Identity.data[3*i]/224,hres.Identity.data[3*i+1]/224]));
  if(c<.55||lm.some(p=>!Number.isFinite(p[0]+p[1])))fail('手掌轮廓不完整。请把手腕、掌心和五根手指一起拍入画面。');
  const axis=frame(lm[0],lm[9]),upright=lm.map(axis.to),flip=upright[5][0]>upright[17][0];
  const rect=box(upright),s=max(rect.w,rect.h)*1.085;
  const crop=([x,y])=>axis.from([(x-.5)*s*(flip?-1:1)+rect.c[0],(y-.5)*s+rect.c[1]]);
  const pts=upright.map(([x,y])=>[.5+(x-rect.c[0])/s*(flip?-1:1),.5+(y-rect.c[1])/s]);
  const palmLen=dist(pts[0],pts[9]),palmWid=dist(pts[5],pts[17]);
  if([8,12,16,20].filter(i=>pts[i][1]<pts[i-2][1]-.035).length<3||palmWid<.14||palmWid<palmLen*.38)fail('请摊开手指，让掌心正对镜头，避免握拳或侧着拍。');
  const inside=p=>p[0]>=-.07*w&&p[0]<=1.07*w&&p[1]>=-.07*h&&p[1]<=1.07*h;
  if(![0,5,9,13,17].every(i=>inside(lm[i]))||[4,8,12,16,20].filter(i=>inside(lm[i])).length<3)fail('手掌超出了画面。请稍微移远，露出指尖和腕横纹。');
  if((flip&&handed<.15)||(!flip&&handed>.85))fail('看起来可能拍到了手背。请将掌心朝向镜头，露出掌纹再试一次。');
  return {crop,flip,pts,score:det.score,handed,c,palmWid,palmLen,thumb:pts[4][0],midLen:dist(pts[9],pts[12])};
}
function linePath(pixels,k){
  if(pixels.length<110)return null;
  const vertical=k===3;
  let lo=511,hi=0;
  let buckets=Array.from({length:512},()=>[]);
  for(const i of pixels){const x=i%512,y=i>>9,a=vertical?y:x;buckets[a].push(vertical?x:y);lo=min(lo,a);hi=max(hi,a)}
  const span=hi-lo;
  if(span<44)return null;
  const dots=[];
  for(let a=lo;a<=hi;a++){
    const vals=buckets[a];if(vals.length===0)continue;
    vals.sort((a,b)=>a-b);const v=vals[vals.length>>1];dots.push(vertical?[v,a]:[a,v]);
  }
  if(dots.length<.74*span)return null;
  const steps=min(34,Math.floor(dots.length/4));
  const out=[];
  for(let i=0;i<=steps;i++){
    const center=Math.round(i/steps*(dots.length-1)), radius=min(4,center+1,dots.length-center),start=max(0,center-radius),end=min(dots.length,center+radius+1);
    let x=0,y=0;
    for(let t=start;t<end;t++){x+=dots[t][0];y+=dots[t][1]}
    const p=[(x/(end-start)+.5)/512,(y/(end-start)+.5)/512];
    if(out.length&&dist(out.at(-1),p)>.075)return null;
    out.push(p);
  }
  return out;
}
function extract(logits,pts){
  const area=512*512,mask=new Uint8Array(area);
  const t=max(0,min(...[5,9,13,17].map(n=>pts[n][1]))-.045);
  const left=pts[5][0]-.135,right=pts[17][0]+.117;
  for(let i=0;i<area;i++){
    const x=(i%512)/512,y=(i>>9)/512;
    if(y<t||y>pts[0][1]||x<left||x>right)continue;
    let label=0,score=logits[i];
    for(let k=1;k<=3;k++){let z=logits[i+k*area];if(z>score){score=z;label=k}}
    mask[i]=label;
  }
  const largest=[[],[],[],[]];
  for(let i=0;i<area;i++){
    const label=mask[i];if(!label)continue;
    let q=[i];mask[i]=0;
    for(let j=0;j<q.length;j++){
      const cell=q[j];
      for(let d of [-513,-512,-511,-1,1,511,512,513]){let nb=cell+d;if(mask[nb]===label){q.push(nb);mask[nb]=0}}
    }
    if(q.length>largest[label].length)largest[label]=q;
  }
  return [1,2,3].map(k=>linePath(largest[k],k));
}
// Independently segment a second, tighter crop. Back-project both tracks
// before testing agreement, so a nearby but unrelated line can't count.
async function pass(photo,model,info,tight){
  const factor=tight ? .89:1,dx=.5*(1-factor),dy=dx+(tight ? .046:0);
  const from=([x,y])=>[x*factor+dx,y*factor+dy];
  const points=info.pts.map(([x,y])=>[(x-dx)/factor,(y-dy)/factor]);
  const input=sample(photo,512,p=>info.crop(from(p)),true);
  const pred=await predict(model,input);
  try{return extract(pred.logits.data,points).map(p=>p?p.map(from):null)}
  finally{pred.logits.dispose()}
}
function agreement(a,b,tolerance){
  if(!a||!b)return 0;
  const matches=(s,t)=>s.filter(p=>t.some(q=>dist(p,q)<tolerance)).length;
  return (matches(a,b)+matches(b,a))/(a.length+b.length);
}
function combine(a,b,field){
  const first=refine(a,field),next=refine(b,field);
  const support=agreement(first.path,next.path,field.palm*.029/512);
  const pick=first.path?first:next;
  // Apply small perpendicular corrections only where both passes see
  // the same crease. Don't stretch a short track or bridge a missing line.
  if(support>=.72){
    pick.path=first.path.map(([x,y],i,track)=>{
      const [a,b]=track[max(i-3,0)],[c,d]=track[min(i+3,track.length-1)];
      const len=hypot(c-a,d-b)||1,nx=(d-b)/len,ny=(a-c)/len;
      let sum=0,w=0;
      for(const [xx,yy] of next.path){
        const dx=xx-x,dy=yy-y,t=hypot(dx,dy)*512;
        if(t>5)continue;
        const weight=1-t/5;
        sum+=weight*(dx*nx+dy*ny);w+=weight;
      }
      const shift=w ? .5*sum/w:0;
      return [x+shift*nx,y+shift*ny]
    });
  }
  if(!pick.path)return pick;
  if(support<.72||next.status!=='observed')pick.status='check';
  return {...pick,consistent:support>=.72};
}
export async function readPalm(photo,sessions,onstage=()=>{}){
  const info=await detect(photo,sessions);onstage('line');
  const {crop,pts,flip,palmWid,palmLen,midLen}=info;
  const pixels=field(photo,crop,pts);
  if(pixels.bad)fail(pixels.tip);
  const paths=await pass(photo,sessions.lines,info,false);
  onstage('fine');
  const second=await pass(photo,sessions.lines,info,true);
  const main=paths.map((p,i)=>combine(p,second[i],pixels));
  const lines=main.map(o=>o.path);
  if(!main.some(o=>o.status==='observed')&&pixels.low)fail(pixels.tip);
  if(lines.filter(Boolean).length<2)fail('这张照片里能辨认的主纹太少。请擦净镜头，在均匀的自然光下重拍，或改用手动描线。');
  onstage('extra');
  const extra=secondary(pixels,pts,lines);
  const review=main.concat(extra).map(({status,consistent})=>({status,consistent}));
  const quality={low:pixels.low,tip:pixels.low?pixels.tip:''};
  const project=p=>crop([flip?1-p[0]:p[0],p[1]]);
  return {lines:lines.concat(extra.map(e=>e.path)),review,quality,flip,palmWid,palmLen,midLen,frame:[[0,0],[1,0],[0,1]].map(project),joints:pts};
}
export {detect};
