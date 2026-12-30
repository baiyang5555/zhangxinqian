import {atlas,traceTips,lineNames,hues,metric,interpret,labels,accepted,pending} from './readings.js?v=2';
import {example} from './sample.js?v=2';
const $=id=>document.getElementById(id);
const icon=name=>'<svg class="icon" aria-hidden="true"><use href="#'+name+'"/></svg>';
const toggle=(e,b)=>e.setAttribute('aria-pressed',String(b));
const listen=(id,fn)=>$(id).addEventListener('click',fn);
const startLink='https://baiyang5555.github.io/zhangxinqian/';
const navButtons='<div class="tools"><button data-click="camera">'+icon('camera')+'重新拍照</button><button data-click="gallery">'+icon('photo')+'从相册选择</button></div>';
const imageOf=async src=>{const im=new Image();im.src=src;await im.decode();return im};
const canvasOf=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h});
let worker,stream,source,report,interpretation,request=0,timer,sequence=0,pointIndex=0,cardURL,shown='main',previous=null,fromSample=false;
const sheet=$('sheet');
function stop(){
 request++;
 clearTimeout(timer);
 if(stream)stream.getTracks().forEach(t=>t.stop());
 stream=null;
 if(worker)worker.terminate();
 worker=null;
}
function erase(){
 stop();
 if(source)source.width=0;
 source=report=interpretation=null;
 $('file').value='';$('native').value='';
 fromSample=false;
}
function toast(s){$('toast').textContent=s;$('toast').hidden=false;const n=++sequence;setTimeout(()=>{if(sequence===n)$('toast').hidden=true},1850)}
function modal(title,html){
 $('sheetTitle').textContent=title;
 $('sheetText').innerHTML=html;
 if(!sheet.open)sheet.showModal();
 sheet.scrollTop=0;
}
function closeSheet(){if(sheet.open)sheet.close()}
sheet.onclose=()=>{if(cardURL){URL.revokeObjectURL(cardURL);cardURL=null}$('sheetText').replaceChildren()};
sheet.addEventListener('click',e=>{const r=sheet.getBoundingClientRect();if(e.target===sheet&&(e.clientX<r.left||e.clientX>r.right||e.clientY<r.top||e.clientY>r.bottom))closeSheet()});
listen('close',closeSheet);
function qrPanel(){
 modal('手机扫码打开','<img width="230" src="./assets/qr.png" alt="掌心签网站二维码"><p class="center">用手机打开后，拍照或选择相册里的手掌照片。</p><p style="word-break:break-all" class="center hint">'+startLink+'</p><button class="primary" id="copyLink">复制网址</button>');
 listen('copyLink',async()=>{try{await navigator.clipboard.writeText(startLink);$('copyLink').textContent='网址已复制'}catch{$('copyLink').textContent='请长按上方网址复制'}});
}
listen('deskqr',qrPanel);
listen('private',()=>modal('照片如何处理','<p>识别在本机浏览器内完成。网站只下载程序、插画和模型文件，不上传掌心照片、描线或解读结果。</p><p>返回首页或关闭页面后，程序会清除当前照片。相册中的原图和你自行保存的签图不受影响。浏览器可缓存识别工具，方便下次打开。</p><p>签图只包含文字、星盘插画和网站二维码。请自行决定是否分享。</p><p class="note">手相和五行签语取材于民俗。中医识穴用于了解穴位位置，不能凭掌纹诊断疾病、推算寿命或判断真实财运。</p><a href="./credits.html?v=2" target="_blank" rel="noreferrer">资料与开源说明</a>'));
function pointSelect(i){
 pointIndex=i;
 document.querySelectorAll('[data-pt]').forEach(b=>toggle(b,Number(b.dataset.pt)===i));
 const info=atlas[i];
 $('pointText').innerHTML='<h2>'+info.name+'穴<small>'+info.channel+' · '+info.num+'</small></h2><h3>'+info.clue+'</h3><p>'+info.location+'</p><p class="small">图中圆点为位置示意，可点选其他穴位。请勿按图自行针刺。</p><button class="textbtn" id="showSource">查看依据</button><button class="textbtn" id="nextPt">下一个穴位</button><button class="textbtn" id="returnTo">'+(previous?'返回解读':'拍照看手相')+'</button>';
 listen('nextPt',()=>pointSelect((i+1)%atlas.length));
 listen('showSource',()=>modal(info.name+'穴 · 定位依据','<p>'+info.name+'穴属于'+info.channel+'。此图用于认识手掌区域，不作个体取穴或治疗指导。</p><p><a target="_blank" rel="noreferrer" href="'+info.link+'">'+info.source+'的定位资料</a></p><p><a target="_blank" rel="noreferrer" href="https://openstd.samr.gov.cn/bzgk/std/newGbInfo?hcno=397548AE7248D3D87DD15E0AB8107185">GB/T 12346—2021《经穴名称与定位》</a></p>'));
 listen('returnTo',()=>{if(previous)resume();else camera()});
}
document.querySelectorAll('[data-pt]').forEach(b=>b.onclick=()=>pointSelect(+b.dataset.pt));
function homeTab(isAtlas){
 if(previous&&!isAtlas){resume();return}
 $('front').classList.toggle('atlas',isAtlas);
 toggle($('tcmMode'),isAtlas);toggle($('palmMode'),!isAtlas);
 $('lineNames').hidden=$('palmPanel').hidden=isAtlas;
 $('pointNav').hidden=$('atlasPanel').hidden=!isAtlas;
 if(isAtlas){
   if(!$('atlasimg').getAttribute('src'))$('atlasimg').src='./assets/atlas.jpg';
   pointSelect(pointIndex);
 }
 window.scrollTo(0,0);
}
function home(){
 closeSheet();erase();previous=null;shown='main';
 $('inside').hidden=true;$('view').replaceChildren();$('front').hidden=false;homeTab(false);
}
function resume(){
 const scroll=previous;previous=null;homeTab(false);
 $('front').hidden=true;$('inside').hidden=false;
 window.scrollTo(0,scroll||0);
}
function view(name,caption,html){
 stop();closeSheet();$("toast").hidden=true;shown=name;previous=null;
 $('front').hidden=true;$('inside').hidden=false;
 $('caption').textContent=caption;$('view').innerHTML=html;
 $('view').querySelectorAll('[data-click]').forEach(b=>b.onclick=({camera,gallery})[b.dataset.click]);
 $('caption').focus({preventScroll:true});window.scrollTo(0,0);
}
function ensureHistory(){
 if(!history.state?.palmInside)history.pushState({palmInside:true},'',location.pathname+location.search);
}
function leave(){
 if(previous){resume();return}
 home();
 if(history.state?.palmInside)history.back();
}
window.addEventListener('popstate',()=>{if(previous){resume();ensureHistory()}else home()});
window.addEventListener('pagehide',()=>{if(shown!=='main'||previous)home()});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&shown==='camera'&&stream){stop();cameraPaused()}});
listen('brand',leave);listen('goHome',leave);listen('leave',leave);
listen('palmMode',()=>homeTab(false));listen('tcmMode',()=>homeTab(true));
listen('take',()=>camera());listen('pick',gallery);
function gallery(){$('file').value='';$('file').click()}
function takeNative(){$('native').value='';$('native').click()}
function errorPage(title,text){
 view('error',title,'<div class="focus-card"><img src="./assets/moon.svg" width="62" alt="" style="margin:24px auto"><p id="statusText"></p>'+navButtons+'<button class="textbtn" data-example>先看解读示例</button></div>');
 $('statusText').textContent=text;$('view').querySelector('[data-example]').onclick=showExample;
}
function cameraPaused(){
 if(!$('camMsg'))return;
 $('video').srcObject=null;
 $('camMsg').hidden=false;$('camMsg').textContent='相机已暂停';
 $('shoot').disabled=false;$('shoot').textContent='重新开启相机';$('shoot').onclick=()=>camera();
}
function copyPhoto(img){
 const w=img.videoWidth||img.naturalWidth,h=img.videoHeight||img.naturalHeight;
 if(!w||!h||Math.min(w,h)<135)throw Error('small');
 const s=Math.min(1,1920/Math.max(w,h));
 const c=canvasOf(Math.round(s*w),Math.round(s*h));
 const ctx=c.getContext('2d',{willReadFrequently:true});
 ctx.fillStyle='#181429';ctx.fillRect(0,0,c.width,c.height);ctx.drawImage(img,0,0,c.width,c.height);
 return c;
}
async function camera(which){
 ensureHistory();erase();
 if(typeof which!=='string')which='environment';
 view('camera','拍照看手相','<h2 class="viewTitle">掌心向前，五指自然分开</h2><p class="lead">只拍一只手，指尖和手腕都要入镜。</p><div class="artwork"><video id="video" playsinline muted autoplay></video><div id="camMsg">请允许浏览器使用相机</div><div class="framecorner"></div></div><button class="primary" id="shoot" disabled>'+icon('camera')+'拍下手掌</button><div class="tools"><button id="flip">切换镜头</button><button id="nativeBtn">系统相机</button><button data-click="gallery">从相册选择</button></div><p class="hint">均匀光线下更容易看清掌纹。照片仅在本机处理。</p>');
 const token=request,video=$('video');
 listen('nativeBtn',takeNative);
 listen('flip',()=>camera(which==='environment'?'user':'environment'));
 $('shoot').onclick=()=>{
   if(!video.videoWidth){toast('相机正在准备，请稍候');return}
   try{source=copyPhoto(video);analyse()}catch{toast('画面尚未就绪，请稍后再拍')}
 };
 const unavailable=()=>{
   if(token!==request)return;
   stop();video.srcObject=null;
   $('camMsg').hidden=false;$('camMsg').textContent='浏览器未能打开镜头。可在手机上调用系统相机，或从相册选择清晰的手掌照片。';
   $('shoot').innerHTML=icon('camera')+'调用系统相机';$('shoot').disabled=false;$('shoot').onclick=takeNative;
   $('flip').textContent='重新尝试';$('flip').onclick=()=>camera(which);$('nativeBtn').hidden=true;
 };
 if(!navigator.mediaDevices?.getUserMedia){unavailable();return}
 try{
   const incoming=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:which},width:{ideal:1920},height:{ideal:1920}}});
   if(token!==request||document.hidden){incoming.getTracks().forEach(t=>t.stop());if(token===request)cameraPaused();return}
   stream=incoming;video.srcObject=stream;
   await video.play();
   if(token!==request)return;
   $('camMsg').hidden=true;$('shoot').disabled=false;
 }catch{unavailable()}
}
for(const id of ['native','file'])$(id).onchange=async e=>{
 const f=e.target.files?.[0];if(!f)return;
 ensureHistory();erase();
 if(f.size>38*1024*1024||/svg|xml|html/i.test(f.type+' '+f.name.slice(-5))){errorPage('换一张照片','请选用 38 MB 以内的 JPG、PNG 或手机支持的照片格式。');return}
 view('decode','准备照片','<p class="lead">正在本机打开照片…</p>');
 const token=request,url=URL.createObjectURL(f);
 try{
   const img=await imageOf(url);
   if(token!==request)return;
   source=copyPhoto(img);analyse();
 }catch(err){if(token===request)errorPage('照片无法读取',err.message==='small'?'照片尺寸太小，请选择清晰的原图。':'请改用 JPG 或 PNG 格式的清晰照片。')}
 finally{URL.revokeObjectURL(url)}
};
function analyse(){
 view('processing','掌纹识别','<section class="focus-card"><div class="artwork" id="scanview"><div class="sweep" id="sweep"></div></div><div role="status" aria-live="polite"><h2 class="viewTitle" id="scanTitle">正在准备识别工具</h2><p id="statusText">首次使用需下载约 17.6 MB 的模型与运行文件，照片留在本机。</p><progress class="progress" id="progress" max="100"></progress><p class="note" id="percent"></p></div><div class="pair"><button class="secondary" id="manual">手动描线</button><button class="primary" id="retry" hidden>重新识别</button></div>'+navButtons+'</section>');
 $('scanview').prepend(source);source.setAttribute('aria-label','所选手掌照片');
 listen('manual',()=>manual());listen('retry',analyse);
 function failed(text){
   stop();$('sweep').hidden=true;$('progress').hidden=true;$('scanTitle').textContent='这次没能看清掌纹';
   $('statusText').textContent=text;$('percent').textContent='';$('retry').hidden=false
 }
 try{
   worker=new Worker(new URL('./worker.js?v=2',import.meta.url),{type:'module'});
   const token=request;
   timer=setTimeout(()=>{if(token===request)failed('加载时间过长。可以重新识别，或直接沿照片中的掌纹描线。')},115000);
   worker.onmessage=({data:d})=>{
     if(token!==request)return;
     if(d.stage==='fail'){failed(d.reason);return}
     if(d.stage==='result'){stop();report=d.result;showReport();return}
     if(d.stage==='load'){
       const per=Math.round(d.done/d.total*100);$('progress').value=per;$('percent').textContent=per+'%';
     }else{
       $('scanTitle').textContent={init:'正在启动本机模型',detect:'正在寻找手掌轮廓',line:'正在定位三道主纹',fine:'换一个取景范围复核主纹',extra:'正在查找三种副纹'}[d.stage];
       $('statusText').textContent='照片仅在本机处理';$('percent').textContent='';$('progress').removeAttribute('value');
     }
   };
   worker.onerror=e=>{if(token===request)failed('这个浏览器暂时无法运行识别程序。可重新尝试，或沿照片手动描线。')};
   const pixels=source.getContext('2d').getImageData(0,0,source.width,source.height);
   worker.postMessage(pixels,[pixels.data.buffer]);
 }catch{failed('无法启动本机识别。请手动描线，或使用新版浏览器。')}
}
function linePicker(id){
 return '<div class="line-tabs" id="'+id+'">'+lineNames.map((s,i)=>'<button style="--tone:'+hues[i]+'">'+s+'</button>').join('')+'</div>'
}
function drawPath(ctx,ps,color,width,height,active=true,dashed=false){
 if(!ps?.length)return;
 ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.globalAlpha=active ? .99:.74;
 ctx.lineWidth=Math.max(2,Math.min(width,height)*(active ? .007:.0054));
 ctx.lineCap=ctx.lineJoin='round';ctx.shadowColor='#160b15';ctx.shadowBlur=width*.004;
 if(dashed)ctx.setLineDash([ctx.lineWidth*2.2,ctx.lineWidth*1.95]);
 ctx.beginPath();ps.forEach(([x,y])=>ctx.lineTo(x*width,y*height));
 ctx.save();ctx.strokeStyle='#230c2e99';ctx.lineWidth+=Math.min(width,height)*.0026;ctx.stroke();ctx.restore();ctx.stroke();
 if(active)for(const p of [ps[0],ps.at(-1)]){
   ctx.beginPath();ctx.arc(p[0]*width,p[1]*height,ctx.lineWidth*1.24,0,2*Math.PI);ctx.fill();
 }
 ctx.restore()
}
// The image and the strokes share one reversible crop, including mirror mode.
function viewport(full){
 if(!report||report.manual||full)return {x:0,y:0,s:1};
 const p=report.joints,mid=(p[5][0]+p[17][0])/2;
 const s=Math.min(.83,Math.max(report.palmWid*1.7,report.palmLen*1.25,.54));
 const x=Math.min(1-s,Math.max(0,(report.flip?1-mid:mid)-s/2));
 const y=Math.min(1-s,Math.max(0,p[0][1]-s+.04));
 return {x,y,s}
}
function screenPath(ps,v){
 return ps&&ps.map(([x,y])=>[((report?.flip?1-x:x)-v.x)/v.s,(y-v.y)/v.s])
}
function baseFrame(c,v){
 const auto=report&&!report.manual;
 c.width=auto?1080:source.width;c.height=auto?1080:source.height;
 const g=c.getContext('2d'),w=c.width,h=c.height;
 g.fillStyle='#0e0c21';g.fillRect(0,0,w,h);
 g.save();g.imageSmoothingQuality='high';
 if(auto){
   const [[x,y],u,t]=report.frame;
   const m=new DOMMatrix([(u[0]-x)/w,(u[1]-y)/w,(t[0]-x)/h,(t[1]-y)/h,x,y]).inverse();
   g.scale(1/v.s,1/v.s);g.translate(-v.x*w,-v.y*h);
   g.transform(m.a,m.b,m.c,m.d,m.e,m.f);
 }
 g.drawImage(source,0,0);g.restore()
}
function renderPhoto(canvas,show,active,full){
 const v=viewport(full);
 baseFrame(canvas,v);
 if(!show)return;
 const g=canvas.getContext('2d');
 function paint(i){
   const status=report.review[i].status;
   if(status==='dismissed')return;
   drawPath(g,screenPath(report.lines[i],v),hues[i],canvas.width,canvas.height,active===i,pending(status));
 }
 report.lines.forEach((_,i)=>{if(i!==active)paint(i)});paint(active);
}
function manual(start=0){
 const prior=report;
 const zoom=viewport(false);
 const lines=lineNames.map((_,i)=>prior?.lines[i]?.slice()||[]);
 const edited=lines.map(()=>false);
 const actions='<div class="tools edit-buttons"><button id="undo">撤销</button><button id="clear">清除此线</button><button id="revert">'+(prior?'取消修改':'自动识别')+'</button></div>';
 view('manual',prior?'校正掌纹':'手动描线',linePicker('manualLines')+'<p class="lead" id="traceHelp"></p><div id="traceBox"><canvas tabindex="0" id="trace" aria-label="用手指描线或沿同一条纹路分次点选，方向键移动，空格键落点"></canvas></div><p class="hint center" id="editHint"></p>'+actions+'<button class="primary" id="done" disabled>'+(prior?'更新整体解读':'查看整体解读')+'</button>'+(prior?'':navButtons));
 let active=start,drag=null,cursor=null,history=[];
 const c=$('trace'),bg=canvasOf(1,1);baseFrame(bg,zoom);
 const w=c.width=bg.width,h=c.height=bg.height,ctx=c.getContext('2d');
 const maxW=Math.min($('inside').clientWidth-34,460,innerHeight*.49*w/h);
 $('traceBox').style.width=maxW+'px';$('traceBox').style.aspectRatio=w+'/'+h;
 const controls=Array.from($('manualLines').children);
 function redraw(){
   ctx.drawImage(bg,0,0);
   lines.forEach((a,i)=>{
     const status=edited[i]?'manual':prior?.review[i].status;
     if(status!=='dismissed')drawPath(ctx,screenPath(a,zoom),hues[i],w,h,i===active,pending(status))
   });
   if(cursor){ctx.lineWidth=w*.003;ctx.strokeStyle='white';ctx.beginPath();ctx.arc(cursor[0]*w,cursor[1]*h,w*.018,0,2*Math.PI);ctx.stroke()}
   const valid=lines.map((p,i)=>!!metric(p,w/h)&&(edited[i]||prior?.review[i].status!=='dismissed'));
   controls.forEach((b,i)=>{
     toggle(b,i===active);
     b.textContent=lineNames[i]+(valid[i]?(edited[i]||accepted(prior?.review[i].status)?' ✓':' ?'):'')
   });
   const invalid=lines.some((ps,i)=>edited[i]&&ps.length&&!valid[i]);
   $('traceHelp').textContent=traceTips[active];$('undo').disabled=history.length===0;$('clear').disabled=lines[active].length===0;
   const enough=valid.slice(0,3).filter(Boolean).length>=2;
   $('editHint').textContent=invalid?'线段太短或折返太多，沿同一道纹继续描，或清除重画。':prior?'在图上重画选中纹路，其他线条会保留。':'沿掌纹滑动或逐点轻触。上排至少描两条，副纹可留空。';
   $('done').disabled=!enough||invalid||(prior&&!edited.some(Boolean));
   if(!enough&&prior&&!invalid)$('editHint').textContent='上排请至少保留两条主纹。';
 }
 controls.forEach((b,i)=>b.onclick=()=>{active=i;cursor=null;redraw()});
 const point=e=>{const r=c.getBoundingClientRect();return [(e.clientX-r.left)/r.width,(e.clientY-r.top)/r.height].map(n=>Math.min(1,Math.max(0,n)))};
 function save(){
   history.push([active,lines[active].slice(),edited[active]]);
   if(history.length>80)history.shift();
   if(!edited[active])lines[active]=[];
   edited[active]=true
 }
 function add([x,y]){
   x=x*zoom.s+zoom.x;y=y*zoom.s+zoom.y;
   if(prior?.flip)x=1-x;
   const a=lines[active],b=a.at(-1);
   if(a.length<2200&&(!b||Math.hypot(x-b[0],y-b[1])>.00065))a.push([x,y]);
   redraw()
 }
 c.onpointerdown=e=>{if(drag!==null)return;cursor=null;drag=e.pointerId;c.setPointerCapture(e.pointerId);save();add(point(e))};
 c.onpointermove=e=>{if(e.pointerId===drag)add(point(e))};
 c.onpointerup=e=>{if(e.pointerId===drag){add(point(e));drag=null}};
 c.onlostpointercapture=c.onpointercancel=()=>drag=null;
 c.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter'].includes(e.key))return;
   e.preventDefault();cursor=cursor||[.5,.5];
   if([' ','Enter'].includes(e.key)){save();add(cursor.slice())}else{
     const dim=/Up|Down/.test(e.key)?1:0;cursor[dim]=Math.max(0,Math.min(1,cursor[dim]+(/Up|Left/.test(e.key)?-.012:.012)));
   }redraw()
 };
 listen('undo',()=>{const [k,before,was]=history.pop();active=k;lines[k]=before;edited[k]=was;redraw()});
 listen('clear',()=>{save();lines[active]=[];redraw()});
 listen('revert',()=>prior?showReport(start):analyse());
 listen('done',()=>{
   const strokes=lines.map(p=>metric(p,w/h)?p:null);
   const review=strokes.map((p,i)=>!p?{status:'missing'}:edited[i]?{status:'manual'}:prior.review[i]);
   report={...(prior||{ratio:w/h,manual:true}),lines:strokes,review};
   showReport(active);if(prior)toast('已保留其他纹路，整体解读已更新');
 });
 redraw()
}
async function showExample(){
 ensureHistory();erase();
 view('example','解读示例','<p class="lead">正在打开示例…</p>');const token=request;
 try{
  const img=await imageOf('./assets/sample.jpg');if(token!==request)return;
  source=canvasOf(img.naturalWidth,img.naturalHeight);source.getContext('2d').drawImage(img,0,0);
  report=JSON.parse(JSON.stringify(example));fromSample=true;showReport();
 }catch{if(request===token)errorPage('示例暂时无法显示','请检查网络，或直接选择一张自己的手掌照片。')}
}
listen('example',showExample);
function sourceSheet(){
 modal('这份解读的依据',
  '<h3>从照片里看到了什么</h3><p>主纹在两种取景范围内分别描线，回到原图后沿着纹路的明暗变化微调。两次定位不一致的部分标为待复核。副纹按中指、无名指和小指下方的区域分别查找，需要你确认。</p>'+
  '<h3>哪些线写进了总评</h3><p>只采用已辨认、已确认或手描的纹路。总评结合感情线的弯曲、智慧线的方向和生命线的弧形来组织文字。确认副纹后，会补充事业、创作或沟通主题。</p>'+
  '<h3>传统说法的出处</h3><p>《神相全编·论掌纹》谈到上、中、下三纹。这里六种纹路的名称和区域另参考 Cheiro 的《Palmistry for All》。不同传统的分类并不完全相同。</p>'+
  '<p>总评和五行签是结合这些形态写的民俗故事，不能用来判断健康、寿命或预测个人命运。穴位图独立展示，不随签文推荐穴位。</p><a href="./credits.html?v=2" target="_blank" rel="noreferrer">查看原书、定位标准和识别模型</a>')
}
function showReport(selected=-1){
 const data=interpretation=interpret(report),s=data.summary;
 const sourceTag=fromSample?'AI 示例图':report.manual?'手动描线':'本机识别';
 const stats=[data.mainCount+' 条主纹'];if(data.extraCount)stats.push(data.extraCount+' 条副纹');
 if(data.pending)stats.push(data.pending+' 条'+(data.obs.slice(0,3).some(d=>pending(d.status))?'':'副纹')+'待核对');else if(!data.extraCount&&!report.manual)stats.push(data.obs.slice(3).some(d=>d.status==='dismissed')?'副纹未采用':'副纹未辨清');
 const [element,title,verse,keyword,advice]=data.fate||[];
 const countInfo='<div class="byline">'+sourceTag+' · '+stats.join(' · ')+'</div>';
 const text='<section class="verdict" aria-labelledby="verdictTitle">'+
  '<div class="vlabel"><span>整体结论</span><button id="why">解读依据</button></div>'+
  '<h1 id="verdictTitle">'+s.title+'</h1><p>'+s.body+'</p>'+
  '<div class="basis">'+iconInline()+'<span>'+s.basis+'</span></div></section>';
 const chart='<section class="evidence">'+countInfo+
  '<div class="picture"><canvas id="resultPic" aria-label="手掌照片和标记，虚线表示待确认的纹路"></canvas>'+
  (!report.manual?'<button id="zoom" class="view-toggle">看全手</button>':'')+
  '<button id="reveal" class="view-toggle">看原图</button></div>'+
  linePicker('chooseLine')+
  (data.pending?'<p class="guide"><i></i>虚线待核对，确认后才计入总评。</p>':'')+
  '<div id="interpret" class="article" aria-live="polite"></div>'+
  '<div id="adjust" class="tools"></div></section>';
 const story=s.complete?'<div class="fortune"><div class="element">'+iconInline()+' '+element+' 行 签 '+iconInline()+'</div><h2>'+title+'</h2><p>'+verse+'</p><div class="note">'+keyword+' · '+advice+'</div></div>'+
 '<section class="article">'+(data.figure?'<h3>'+icon('star')+'掌型与掌丘</h3><p>'+data.figure+'拇指根部隆起的区域在手相里常称金星丘，小指根下方称水星丘。</p><p class="small">张指幅度和拍摄角度都会影响比例。单张照片无法可靠衡量掌丘厚度。</p>':'')+
 data.entries.map(([t,p])=>'<section class="focusline"><h3>'+icon('star')+t+'</h3><p>'+p+'</p></section>').join('')+'</section>':'';
 view('reading',fromSample?'解读示例':'我的掌心签',text+chart+story+
 '<div class="article atlasEntry"><h3>'+icon('star')+'中医识穴</h3><p class="small">单独查看穴位的标准位置。掌纹不能用来诊断疾病。</p><div class="tools">'+atlas.map((a,i)=>'<button '+(i?'':'id="locate" ')+'data-locate="'+i+'">'+a.name+'穴</button>').join('')+'</div></div>'+
 '<details class="summary"><summary>关于掌纹和签文</summary><p>图上的线只代表可见片段。光线、对焦和手势可能影响识别。未辨清也可能是纹路很浅。自动主纹经两次取景复核，三种副纹需你自行确认。</p><p>形态分组和五行签是本站的写作规则，签文用于自我思考。它们不能预测健康、寿命、婚姻结果或投资收益。</p><a href="./credits.html?v=2" target="_blank" rel="noreferrer">查阅资料与开源说明</a></details>'+
 (s.complete?'<button class="primary" id="saveArt">'+icon('share')+'生成分享长图</button><p class="hint center">长图只含解读文字、插画和网站二维码。</p>':'')+
 '<button class="secondary" id="again">'+(fromSample?'拍我的手掌':'重新拍照')+'</button>'+
 '<div class="tools"><button data-click="gallery">从相册选择</button><button id="forget">清除照片并返回</button></div>');
 let visible=true,full=false,active=selected>=0?selected:Math.max(0,report.lines.findIndex(Boolean));
 const controls=Array.from($('chooseLine').children);
 const draw=()=>{
   renderPhoto($('resultPic'),visible,active,full);
   $('reveal').textContent=visible?'看原图':'看描线';toggle($('reveal'),!visible);
   if($('zoom')){$('zoom').textContent=full?'放大掌心':'看全手';toggle($('zoom'),full)}
 };
 function update(){
  controls.forEach((b,i)=>{
    const a=data.obs[i];
    toggle(b,i===active);
    b.dataset.status=a.status;
    b.innerHTML='<span>'+a.name+'</span><small>'+labels[a.status]+'</small>';
    b.setAttribute('aria-label',a.name+'，'+labels[a.status]);
  });
  const d=data.obs[active],r=report.review[active];
  const page=[67,8,36,47,61,83][active],chapter=['七','二','三','五','六','十'][active];
  const meta=d.active||pending(d.status)?d.summary:'';
  const provenance=d.status==='manual'?'沿手描线测量':d.status==='confirmed'?'由你核对确认':d.status==='candidate'?'纵纹候选':d.status==='observed'?'两次描线相符':d.status==='check'?'两次定位或纹路清晰度待核对':labels[d.status];
  $('interpret').innerHTML='<h3 style="color:'+hues[active]+'">'+d.name+'<small>'+d.title+'</small></h3>'+
    '<p class="small">'+provenance+(meta?' · '+meta:'')+'</p><p>'+d.observation+'</p>'+
    (d.description?'<p>'+d.description+'</p>':'')+
    '<details class="trad"><summary>传统说法与出处</summary><p>'+d.custom+'</p><a href="https://www.gutenberg.org/files/20480/20480-h/20480-h.htm#Page_'+page+'" target="_blank" rel="noreferrer">《Palmistry for All》上篇第'+chapter+'章 · 第 '+page+' 页</a></details>';
  function change(status){
    if(!r.initial)r.initial=r.status;
    r.status=status;
    showReport(active);
    toast(status==='confirmed'?d.name+'已纳入整体解读':status==='dismissed'?d.name+'已排除':'已恢复候选线')
  }
  const revise=pending(d.status)?'<button class="ok-line" id="okLine">确认并纳入总评</button><button id="skipLine">忽略</button>':
    d.status==='confirmed'||d.status==='dismissed'?'<button id="restoreLine">恢复待核对</button>':'';
  $('adjust').innerHTML=revise+'<button id="refine">'+(d.status==='missing'?'补描此线':'校正此线')+'</button>';
  if($('okLine'))listen('okLine',()=>change('confirmed'));
  if($('skipLine'))listen('skipLine',()=>change('dismissed'));
  if($('restoreLine'))listen('restoreLine',()=>change(r.initial||'candidate'));
  listen('refine',()=>manual(active));
  draw();
 }
 controls.forEach((b,i)=>b.onclick=()=>{active=i;visible=true;update()});update();
 listen('reveal',()=>{visible=!visible;draw()});
 if($('zoom'))listen('zoom',()=>{full=!full;draw()});
 listen('why',sourceSheet);
 if($('saveArt'))listen('saveArt',makeCard);
 listen('again',()=>camera());listen('forget',leave);
 document.querySelectorAll('[data-locate]').forEach(b=>b.onclick=()=>{
   previous=window.scrollY||1;pointIndex=+b.dataset.locate;$('front').hidden=false;$('inside').hidden=true;homeTab(true);
 });
}
function iconInline(){return '<span aria-hidden="true">✦</span>'}
async function makeCard(){
 const task=request,btn=$('saveArt');btn.disabled=true;btn.textContent='正在排版…';
 const d=interpretation,[element,title,verse,word,advice]=d.fate;
 try{
  const [art,qr]=await Promise.all([imageOf('./assets/atlas.jpg'),imageOf('./assets/qr.png')]);
  await document.fonts.ready;
  if(task!==request)return;
  const width=1080,paint=canvasOf(width,5200),g=paint.getContext('2d');
  g.fillStyle='#0a091d';g.fillRect(0,0,width,5200);
  const display=(size)=>'700 '+size+'px Moon,MoonExtra,"Songti SC",serif';
  const normal=(size)=>'400 '+size+'px -apple-system,"PingFang SC",sans-serif';
  const align=(s,x,y,font,color='#f8e3bd',center=false)=>{
    g.textAlign=center?'center':'left';g.font=font;g.fillStyle=color;g.fillText(s,x,y);
  };
  const wrap=(s,x,y,max,font,lead,color)=>{
   g.font=font;let line='';
   for(const ch of s){
    if(g.measureText(line+ch).width>max&&!'。，“”！？、：'.includes(ch)){
     align(line,x,y,font,color);y+=lead;line=''
    }
    line+=ch;
   }
   if(line)align(line,x,y,font,color);return y+lead
  };
  const rule=y=>{g.fillStyle='#705778';g.fillRect(78,y,924,1);align('✦',540,y+10,normal(28),'#ebc280',true)};
  const gold='#ffe0a8',light='#f2e8f8',soft='#cfbfdf';
  g.drawImage(art,0,0,art.width,art.height,0,-28,width,width);
  const fade=g.createLinearGradient(0,530,0,1000);
  fade.addColorStop(0,'rgba(10,9,29,0)');fade.addColorStop(1,'#0a091d');g.fillStyle=fade;g.fillRect(0,530,width,540);
  align('掌 心 签   ·   整 体 结 论'+(fromSample?'   示 例':''),540,751,display(38),gold,true);
  align(d.summary.title,540,869,display(74),gold,true);

  let y=975;
  y=wrap(d.summary.body,94,y,877,normal(40),63,light)+15;
  rule(y);y+=90;
  d.obs.forEach((v,i)=>{if(!v.active)return;align(v.name,100,y,display(41),hues[i]);align(v.summary,365,y,normal(39),light);y+=78});
  rule(y-4);y+=92;
  for(let [header,body] of d.entries){
    align(header,94,y,display(47),gold);y=wrap(body,94,y+72,875,normal(40),64,light)+55;
  }
  rule(y-28);y+=56;align(element+'行签  ·  '+title,94,y,display(49),gold);y+=76;align(verse,94,y,display(39),soft);y+=105;
  align(word,94,y,display(47),gold);y=wrap(advice,94,y+72,875,normal(40),64,light)+20;
  rule(y);y+=50;
  g.drawImage(qr,818,y,166,166);
  align('掌心签',92,y+54,display(51),gold);align('扫码解读掌纹 · 认识掌中穴位',92,y+112,normal(34),soft);
  align('民俗签语，不作医疗或决策依据',92,y+162,normal(28),'#b6a9c4');y+=235;
  if(y>5200)throw Error('size');
  const out=canvasOf(width,y);out.getContext('2d').drawImage(paint,0,0);paint.width=0;
  const blob=await new Promise(resolve=>out.toBlob(resolve,'image/jpeg',.93));out.width=0;
  if(task!==request||!blob)return;
  const file=new File([blob],'掌心签-'+title+'.jpg',{type:'image/jpeg'});
  cardURL=URL.createObjectURL(blob);
  const canShare=navigator.canShare?.({files:[file]});
  modal('保存掌心签','<img src="'+cardURL+'" alt="整体结论、掌纹特征和分项解读长图"><p class="center hint">可以长按图片保存，签图中不含手掌照片。</p><div class="pair"><a class="primary" href="'+cardURL+'" download="'+file.name+'">保存长图</a>'+(canShare?'<button id="systemShare" class="secondary">系统分享</button>':'')+'</div>');
  if(canShare)listen('systemShare',async()=>{try{await navigator.share({files:[file],title:'掌心签 · '+title})}catch(e){if(e.name!=='AbortError')$('systemShare').textContent='请长按保存'}});
 }catch{toast('没能生成长图，请检查网络后重试')}
 finally{btn.disabled=false;btn.innerHTML=icon('share')+'生成分享长图'}
}
