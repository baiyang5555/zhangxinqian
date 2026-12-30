import {atlas,traceTips,lineNames,hues,metric,interpret} from './readings.js';
import {example} from './sample.js';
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
function toast(s){$('toast').textContent=s;$('toast').hidden=false;const n=++sequence;setTimeout(()=>{if(sequence===n)$('toast').hidden=true},2800)}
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
listen('private',()=>modal('照片如何处理','<p>识别在本机浏览器内完成。网站只下载程序、插画和模型文件，不上传掌心照片、描线或解读结果。</p><p>返回首页或关闭页面后，程序会清除当前照片。相册中的原图和你自行保存的签图不受影响。浏览器可缓存识别工具，方便下次打开。</p><p>签图只包含文字、星盘插画和网站二维码。请自行决定是否分享。</p><p class="note">手相和五行签语取材于民俗。中医识穴用于了解穴位位置，不能凭掌纹诊断疾病、推算寿命或判断真实财运。</p><a href="./credits.html" target="_blank" rel="noreferrer">资料与开源说明</a>'));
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
 stop();closeSheet();shown=name;previous=null;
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
 const s=Math.min(1,1440/Math.max(w,h));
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
   const incoming=await navigator.mediaDevices.getUserMedia({audio:false,video:{facingMode:{ideal:which},width:{ideal:1440},height:{ideal:1440}}});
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
   worker=new Worker(new URL('./worker.js',import.meta.url),{type:'module'});
   const token=request;
   timer=setTimeout(()=>{if(token===request)failed('加载时间过长。可以重新识别，或直接沿照片中的掌纹描线。')},115000);
   worker.onmessage=({data:d})=>{
     if(token!==request)return;
     if(d.stage==='fail'){failed(d.reason);return}
     if(d.stage==='result'){stop();report=d.result;showReport();return}
     if(d.stage==='load'){
       const per=Math.round(d.done/d.total*100);$('progress').value=per;$('percent').textContent=per+'%';
     }else{
       $('scanTitle').textContent={init:'正在启动本机模型',detect:'正在寻找手掌轮廓',line:'正在辨认掌纹'}[d.stage];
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
function drawPath(ctx,ps,color,width,height,active=true){
 if(!ps?.length)return;
 ctx.save();ctx.strokeStyle=color;ctx.fillStyle=color;ctx.globalAlpha=active?1:.53;
 ctx.lineWidth=Math.max(2.8,Math.min(width,height)*.009);
 ctx.lineCap=ctx.lineJoin='round';ctx.shadowColor='#211428';ctx.shadowBlur=width*.006;
 ctx.beginPath();ps.forEach(([x,y])=>ctx.lineTo(x*width,y*height));ctx.stroke();
 for(let p of [ps[0],ps[ps.length-1]]){
   ctx.beginPath();ctx.arc(p[0]*width,p[1]*height,ctx.lineWidth*1.28,0,2*Math.PI);ctx.fill();
 }
 ctx.restore();
}
function manual(){
 view('manual','手动描线',linePicker('manualLines')+'<p class="lead" id="traceHelp"></p><div id="traceBox"><canvas tabindex="0" id="trace" aria-label="用手指划线或依次点选同一条纹路，方向键移动，空格键落点"></canvas></div><p class="hint center">按住滑动或沿纹路点选。至少描出两条线。</p><div class="tools"><button id="undo">撤销</button><button id="clear">清除此线</button><button id="revert">自动识别</button></div><button class="primary" id="done" disabled>查看解读</button>'+navButtons);
 let active=0,drag=null,cursor=null,lines=[[],[],[]],history=[];
 const c=$('trace'),w=c.width=source.width,h=c.height=source.height,ctx=c.getContext('2d');
 function fit(){
   const maxW=Math.min($('inside').clientWidth-34,460,innerHeight*.5*w/h);
   $('traceBox').style.width=maxW+'px';$('traceBox').style.aspectRatio=w+'/'+h;
 }
 fit();const controls=Array.from($('manualLines').children);
 function redraw(){
   ctx.drawImage(source,0,0);lines.forEach((a,i)=>drawPath(ctx,a,hues[i],w,h,i===active));
   if(cursor){ctx.strokeStyle='white';ctx.lineWidth=w*.003;ctx.beginPath();ctx.arc(cursor[0]*w,cursor[1]*h,w*.018,0,2*Math.PI);ctx.stroke()}
   controls.forEach((b,i)=>{toggle(b,i===active);const done=metric(lines[i],w/h)&&lines[i].length>=2;b.textContent=lineNames[i]+(done?' ✓':'')});
   $('traceHelp').textContent=traceTips[active];$('undo').disabled=history.length===0;$('clear').disabled=lines[active].length===0;
   $('done').disabled=lines.filter(p=>metric(p,w/h)).length<2;
 }
 controls.forEach((b,i)=>b.onclick=()=>{active=i;cursor=null;redraw()});
 const point=e=>{let rect=c.getBoundingClientRect();return [(e.clientX-rect.left)/rect.width,(e.clientY-rect.top)/rect.height].map(n=>Math.min(1,Math.max(0,n)))};
 const save=()=>{history.push([active,lines[active].slice()]);if(history.length>100)history.shift()};
 c.onpointerdown=e=>{if(drag!==null)return;cursor=null;drag=e.pointerId;c.setPointerCapture(e.pointerId);save();lines[active].push(point(e));redraw()};
 c.onpointermove=e=>{if(e.pointerId===drag){lines[active].push(point(e));redraw()}};
 c.onlostpointercapture=c.onpointerup=c.onpointercancel=()=>drag=null;
 c.onkeydown=e=>{
   if(!['ArrowUp','ArrowDown','ArrowLeft','ArrowRight',' ','Enter'].includes(e.key))return;
   e.preventDefault();cursor=cursor||[.5,.5];
   if([' ','Enter'].includes(e.key)){save();lines[active].push([...cursor])}else{
     let dim=/Up|Down/.test(e.key)?1:0;cursor[dim]=Math.max(0,Math.min(1,cursor[dim]+(/Up|Left/.test(e.key)?-.015:.015)));
   }redraw()
 };
 listen('undo',()=>{const [k,before]=history.pop();active=k;lines[k]=before;redraw()});
 listen('clear',()=>{save();lines[active]=[];redraw()});listen('revert',analyse);
 listen('done',()=>{report={lines:lines.map(p=>metric(p,w/h)?p:null),ratio:w/h,manual:true};showReport()});
 redraw()
}
function renderPhoto(canvas,show=true,active=-1){
 const edge=1024;
 canvas.width=report.manual?source.width:edge;
 canvas.height=report.manual?source.height:edge;
 const g=canvas.getContext('2d'),w=canvas.width,h=canvas.height;
 g.fillStyle='#0e0c21';g.fillRect(0,0,w,h);
 g.save();g.imageSmoothingQuality='high';
 if(!report.manual){
   const [[x,y],u,v]=report.frame;
   const m=new DOMMatrix([(u[0]-x)/w,(u[1]-y)/w,(v[0]-x)/h,(v[1]-y)/h,x,y]).inverse();
   g.setTransform(m.a,m.b,m.c,m.d,m.e,m.f);
 }
 g.drawImage(source,0,0);g.restore();
 if(show)report.lines.forEach((a,i)=>drawPath(g,a&&report.flip?a.map(([x,y])=>[1-x,y]):a,hues[i],w,h,active===-1||i===active));
}
async function showExample(){
 ensureHistory();erase();
 view('example','解读示例','<p class="lead">正在打开示例…</p>');const token=request;
 try{
  const img=await imageOf('./assets/sample.jpg');if(token!==request)return;
  source=canvasOf(img.naturalWidth,img.naturalHeight);source.getContext('2d').drawImage(img,0,0);
  report=example;fromSample=true;showReport();
 }catch{if(request===token)errorPage('示例暂时无法显示','请检查网络，或直接选择一张自己的手掌照片。')}
}
listen('example',showExample);
function showReport(){
 const data=interpretation=interpret(report);const [element,title,verse,keyword,advice]=data.fate;
 const info=atlas[data.num%3];
 view('reading',fromSample?'解读示例':'我的掌心签',
 '<div class="byline">'+(fromSample?'示范手图 · AI 生成，模型实测描线':report.manual?'手动描线 · 按你的标记解读':'本机识别 · 辨认出 '+report.lines.filter(Boolean).length+' 条主纹')+'</div>'+
 '<div class="picture"><canvas id="resultPic" aria-label="手掌照片与主纹标记"></canvas><button id="reveal" class="view-toggle" aria-pressed="false">看原图</button></div>'+
 '<section class="report-intro article">'+linePicker('chooseLine')+'<div id="interpret" aria-live="polite"></div>'+
 (!fromSample?'<button class="textbtn" id="refine">自己重新描线</button>':'')+'</section>'+
 '<div class="fortune"><div class="element">'+iconInline()+' '+element+' 行 签 '+iconInline()+'</div><h2>'+title+'</h2><p>'+verse+'</p><div class="note">'+keyword+' · '+advice+'</div></div>'+
 '<section class="article">'+(!report.manual?'<h3>'+icon('star')+'掌型与掌丘</h3><p>这张照片里，'+data.figure+'。拇指根部隆起的区域在手相里常称金星丘，小指下方的一侧常称水星丘。</p><p class="small">单张照片无法可靠估计掌丘厚度，手指张开的幅度和镜头角度也会影响比例。</p>':'')+
 data.entries.map(([t,p])=>'<section class="focusline"><h3>'+icon('star')+t+'</h3><p>'+p+'</p></section>').join('')+'</section>'+
 '<div class="article"><h3>'+icon('star')+'中医识穴 · '+info.name+'</h3><p>'+info.clue+'</p><button class="textbtn" id="locate">在掌中图上查看'+info.name+'穴</button></div>'+
 '<details class="summary"><summary>这张签是怎样生成的？</summary><p>程序根据照片中可见线段的弧度、倾斜方向与手掌比例，或你手绘的轨迹，匹配原创的五行签文。五行主题是写作意象，与个人生辰、体质无关。示例图采用同一模型预先描线。</p><p>识别可能漏线或偏移。签语取材于民俗，不预测健康、寿命、婚姻结果或投资收益。穴位图只用于学习位置。</p><a href="./credits.html" target="_blank" rel="noreferrer">查阅资料与开源说明</a></details>'+
 '<p class="hint center">手相为民俗解读，生命线长短不代表寿命。</p>'+
 '<button class="primary" id="saveArt">'+icon('share')+'生成分享长图</button>'+
 '<p class="hint center" style="margin-top:10px">长图不含手掌照片或掌纹轨迹</p><button class="secondary" id="again">'+(fromSample?'拍我的手掌':'再拍一张')+'</button>'+
 '<div class="tools"><button data-click="gallery">从相册选择</button><button id="forget">清除照片并返回</button></div>');
 let visible=true,active=report.lines.findIndex(Boolean);
 const controls=Array.from($('chooseLine').children);
 function update(){
  controls.forEach((b,i)=>toggle(b,i===active));
  const d=data.obs[active];
  $('interpret').innerHTML='<h3 style="color:'+hues[active]+'">'+d.title+'</h3><p class="small">'+d.name+' · '+d.summary+'</p><p>'+ (d.observation||'') +d.description+'</p>';
  renderPhoto($('resultPic'),visible,active);
  $('reveal').textContent=visible?'看原图':'看描线';toggle($('reveal'),!visible);
 }
 controls.forEach((b,i)=>b.onclick=()=>{active=i;visible=true;update()});update();
 listen('reveal',()=>{visible=!visible;update()});
 if(!fromSample)listen('refine',manual);
 listen('saveArt',makeCard);listen('again',()=>camera());listen('forget',leave);
 listen('locate',()=>{
   previous=window.scrollY||1;pointIndex=data.num%3;$('front').hidden=false;$('inside').hidden=true;homeTab(true);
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
  const width=1080,paint=canvasOf(width,4200),g=paint.getContext('2d');
  g.fillStyle='#0a091d';g.fillRect(0,0,width,4200);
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
  align('掌 心 签   ·   '+element+' 行'+(fromSample?'   示 例':''),540,752,display(38),gold,true);
  align(title,540,874,display(92),gold,true);
  align(verse,540,964,display(49),light,true);rule(1032);
  let y=1114;
  d.obs.forEach((v,i)=>{align(v.name,100,y,display(41),hues[i]);align(v.summary,365,y,normal(39),light);y+=78});
  rule(y-4);y+=92;
  for(let [header,body] of d.entries){
    align(header,94,y,display(47),gold);y=wrap(body,94,y+72,875,normal(40),64,light)+55;
  }
  align(word,94,y,display(47),gold);y=wrap(advice,94,y+72,875,normal(40),64,light)+20;
  rule(y);y+=50;
  g.drawImage(qr,818,y,166,166);
  align('掌心签',92,y+54,display(51),gold);align('扫码解读掌纹 · 认识掌中穴位',92,y+112,normal(34),soft);
  align('民俗签语，不作医疗或决策依据',92,y+162,normal(28),'#b6a9c4');y+=235;
  if(y>4200)throw Error('size');
  const out=canvasOf(width,y);out.getContext('2d').drawImage(paint,0,0);paint.width=0;
  const blob=await new Promise(resolve=>out.toBlob(resolve,'image/jpeg',.93));out.width=0;
  if(task!==request||!blob)return;
  const file=new File([blob],'掌心签-'+title+'.jpg',{type:'image/jpeg'});
  cardURL=URL.createObjectURL(blob);
  const canShare=navigator.canShare?.({files:[file]});
  modal('保存掌心签','<img src="'+cardURL+'" alt="五行签语、三道掌纹特征和四项解读长图"><p class="center hint">可以长按图片保存，签图中不含手掌照片。</p><div class="pair"><a class="primary" href="'+cardURL+'" download="'+file.name+'">保存长图</a>'+(canShare?'<button id="systemShare" class="secondary">系统分享</button>':'')+'</div>');
  if(canShare)listen('systemShare',async()=>{try{await navigator.share({files:[file],title:'掌心签 · '+title})}catch(e){if(e.name!=='AbortError')$('systemShare').textContent='请长按保存'}});
 }catch{toast('没能生成长图，请检查网络后重试')}
 finally{btn.disabled=false;btn.innerHTML=icon('share')+'生成分享长图'}
}
