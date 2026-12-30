// Only observed or user-confirmed paths enter a reading. Traditional terms are
// labels. All interpretations and five-element poems are authored here.
export const lineNames=['感情线','智慧线','生命线','事业线','太阳线','水星线'];
export const hues=['#ff96ae','#ffdf84','#d4aeff','#70efd6','#ffae6c','#90c6ff'];
export const traceTips=[
 '从小指下方的掌边起，沿最靠近指根的横纹，往食指方向描。',
 '从虎口上方附近起，沿穿过掌心的那道横纹，向小指一侧描。',
 '从虎口附近起，沿环抱拇指根部的弧线，往手腕方向描。',
 '找掌心中部朝中指根方向延伸的纵纹。只描看得清的那一段。',
 '看无名指根下方有没有向上延伸的短纵纹。看不清就留空。',
 '看小指根下方掌心一侧，有没有斜向掌根的细纹。不要描掌边的轮廓。'
];
export const labels={missing:'未辨清',observed:'已辨认',candidate:'待确认',check:'待复核',manual:'已手描',confirmed:'已确认',dismissed:'已忽略'};
export const pending=s=>s==='candidate'||s==='check';
export const accepted=s=>s==='observed'||s==='manual'||s==='confirmed';
export const atlas=[
 {name:'劳宫',num:'PC8',channel:'手厥阴心包经',clue:'轻轻握拳，中指尖落在掌心的哪里？',location:'摊开手掌，沿食指和中指向掌心看。在第二、第三掌骨之间、靠近第三掌骨的一侧，可以找到劳宫。轻握拳时，中指尖所指的大致位置可作参照。',link:'https://jltcm.jl.gov.cn/xwdt/jgdt/202211/t20221129_2225210.html',source:'吉林省中医药管理局'},
 {name:'少府',num:'HT8',channel:'手少阴心经',clue:'在小指一侧，掌心还藏着哪一处穴位？',location:'从无名指和小指的指缝向手腕方向看，沿第四、第五掌骨之间找到与小指根部关节近端平齐的位置，这里是少府。它比劳宫更靠近小指一侧。',link:'https://fswjw.fushun.gov.cn/jkcs/20250213/99ae7812-2033-4c62-a0b0-e56607af0c65.html',source:'抚顺市卫生健康委员会'},
 {name:'鱼际',num:'LU10',channel:'手太阴肺经',clue:'拇指根部隆起的地方，为什么叫鱼际？',location:'拇指根部这块饱满的肌肉轮廓像鱼腹，称作大鱼际。沿拇指向手腕找，第一掌骨中点靠拇指外侧、掌面和手背肤色交界的位置，是鱼际穴。',link:'https://wjw.beijing.gov.cn/xwzx_20031/jcdt/202012/t20201210_2161136.html',source:'北京市卫生健康委员会'}
];
export function metric(path,w=1,h=1){
 if(!path||path.length<2)return null;
 const a=path[0],b=path.at(-1),dx=(b[0]-a[0])*w,dy=(b[1]-a[1])*h,len=Math.hypot(dx,dy);
 if(len<.025||!Number.isFinite(len))return null;
 let arc=0,distance=0,last=a;
 for(const [x,y] of path){
  arc=Math.max(arc,Math.abs(dx*(y-a[1])*h-dy*(x-a[0])*w)/(len*len));
  distance+=Math.hypot((x-last[0])*w,(y-last[1])*h);last=[x,y];
 }
 if(!Number.isFinite(distance)||distance>len*2.15)return null;
 return {angle:Math.round(Math.atan2(Math.abs(dy),Math.abs(dx))*180/Math.PI),arc,len,distance};
}
const subjects=['感情与表达','思路与选择','精力与节奏','事业与积累','兴趣与作品','沟通与协作'];
const customs=[
 '在西方手相传统中，靠近指根的横纹称为感情线，常借来谈情感表达。',
 '西方手相书用掌心中段的横纹讨论思路，常比较它平直还是向掌根倾斜。',
 '传统手相沿拇指根部的弧线讨论生活状态。线段长短不能用来推算寿命。',
 '事业线也称命运线。西方手相书按朝向中指根的纵纹来描述它，常用来谈人生方向。',
 '手相书借无名指下方的太阳线谈表现与认可。看不到这条纹，也不能推断才华或成就。',
 '西方手相书把小指根一带称为水星丘。这里仅借水星线谈交流，不能凭这条纹判断健康。'
];
const fates=[
 ['金','裁云见月','繁枝轻剪，明月自来。','先做减法','从两件犹豫不决的事里，选出真正舍不得放下的那一件。'],
 ['木','一枝新绿','春意未满，新芽已生。','留出余地','把想了很久的那一步缩小到今天就能做完，给它一次发芽的机会。'],
 ['水','行舟听雨','水绕山行，曲处逢春。','换个角度','卡住的时候，找一个看法不同的人聊聊，也许另一条路就在旁边。'],
 ['火','灯映长街','一点心灯，照见同路。','说出心意','如果脑海里浮现一个人，就把那句迟迟没说出口的谢意送给对方。'],
 ['土','山静云归','守一方寸，待万物成。','稳稳落地','把一个承诺写进日历。做完之后，再决定下一件值得投入的事。']
];
const angles=t=>t<18?'接近横向':t<42?'斜向延伸':t<68?'斜向明显':'接近竖直';
const curves=v=>v.arc<.06?'较直':v.arc<.12?'略弯':'弧度明显';
function measure(r,i,p,m){
 const a=p[0],b=p.at(-1);
 const tilt='两端连线与'+(r.manual?'画面':'校正后的')+'横向约成 '+m.angle+'°。';
 if(r.manual||!r.joints)return tilt;
 const nearest=x=>{
   const offsets=[5,9,13,17].map(k=>Math.abs(r.joints[k][0]-x));
   return ['食指','中指','无名指','小指'][offsets.indexOf(Math.min(...offsets))];
 };
 if(i===0)return '靠拇指一侧的端点在'+nearest(Math.min(a[0],b[0]))+'下方附近。'+tilt;
 if(i===1)return '向'+nearest(Math.max(a[0],b[0]))+'一侧延伸。'+tilt;
 if(i===2){
   const t=(Math.max(a[1],b[1])-r.joints[9][1])/r.palmLen;
   return '拇指根部的弧线延伸到掌心'+(t>.8?'下段，靠近手腕。':t>.55?'中下段。':'中段附近。')+'这里描述照片中能看清的部分。';
 }
 const end=a[1]<b[1]?a:b;
 return '这段纹路的上端靠近'+nearest(end[0])+'下方，纵向跨度约为掌长的 '+Math.round(Math.abs(a[1]-b[1])/r.palmLen*100)+'%。'+tilt;
}
function extraReading(i,m){
 if(i===3)return m.arc<.07?'在一个方向上持续积累':'在不同经历里找到一条主线';
 if(i===4)return m.angle>72?'让一件独立作品被更多人看见':'把不同的兴趣合成一件作品';
 return m.angle>70?'把自己的想法说得更直接':'在不同立场之间找到共同点';
}
function lineReading(i,m){
 if(i===0)return m.arc>=.09?'这道弧线像一句留有余味的话。你或许很在意对方说话的语气，连停顿也能听出几分意思。':'这道纹路走得利落。感情里，你或许看重对方能否说到做到，一次守约往往比许多漂亮话更有分量。';
 if(i===1)return m.arc>.105||m.angle>=42?'像沿着小径多拐了一个弯。你或许习惯把不同领域的经验拼在一起，从意外的联系里找到办法。':m.angle<18?'这条线接近横向。遇到难题，你或许愿意先列出限制条件，再挑最省力的路径。':'这道线朝掌根斜行。你或许习惯先想出几条路，再挑一条能立刻试走的。';
 if(i===2)return m.arc>=.15?'这道弧线像拉开的弓。沿着这个意象，可以给日常多留一段尝试新事物的时间。':'这道弧线绕着拇指根部收拢。借它给自己一句提醒，忙起来也留一点节奏稳定的独处时间。';
 return '借这道纹的走向，给你的提示是'+extraReading(i,m)+'。';
}
function overall(t){
 const [heart,head,life,fate,sun,mercury]=t;
 const sensitive=heart&&heart.arc>=.09;
 const inventive=head&&(head.arc>.105||head.angle>=42);
 const direct=head&&head.angle<18;
 const varied=life&&life.arc>=.15;
 let title,body;
 if(heart&&head){
   title=inventive?(sensitive?'心思细，想法也多':'敢想新路，看重实在'):(sensitive?'体察细腻，做事有序':direct?'直来直往，讲求实效':'心里有数，也敢尝鲜');
   const part=sensitive?'你很容易留意到别人的语气变化。':'你在意承诺，也看重行动。';
   body=part+(inventive?'碰到难题，你会试着把不同的经验串起来。':direct?'遇事喜欢把问题拆小，先做最有把握的一步。':'遇到新机会，你多半愿意小步试一试，再决定是否投入。');
 }else if(head&&life){
   title=inventive?'思路活，懂得留余地':'先理清，再往前走';
   body=(inventive?'你可能喜欢从熟悉的事情里找新思路。':'你或许更擅长把大问题拆成能动手的小步骤。')+'感情线未确认，这次先看做事的方式和节奏。';
 }else if(heart&&life){
   title=sensitive?'用心体会，慢慢靠近':'相处坦诚，重在长久';
   body=(sensitive?'你可能会记住对方无意中提过的小事。':'你可能更珍惜长久的陪伴和实实在在的回应。')+'智慧线未确认，这次先看相处方式和生活节奏。';
 }else{
   return {title:'还需核对主纹',body:'目前可用的主纹不足两条。可点选下方的纹路核对、补描，或换一张更清晰的手掌照片。',basis:'暂不生成性格与运势解读。',complete:false};
 }
 const extra=[3,4,5].filter(i=>t[i]);
 if(extra.length===1)body+='结合'+lineNames[extra[0]]+'，也可以试着'+extraReading(extra[0],t[extra[0]])+'。';
 else if(extra.length>1)body+='再看已确认的副纹，值得多花心思的是'+extra.map(i=>['积累经验','展示作品','表达想法'][i-3]).join('、')+'。';
 else if(life)body+=varied?'偶尔换个环境，或许会有新思路。':'独处时，思路往往更清楚。';
 const clauses=[heart&&('感情线'+curves(heart)),head&&('智慧线'+angles(head.angle)),life&&('生命线'+curves(life))].filter(Boolean);
 const basis=clauses.join('，')+'。'+(extra.length?'另含'+extra.map(i=>lineNames[i]).join('、')+'。':'');
 const entries=[
   ['性格底色',inventive?'思路容易从一个细节跳到另一个细节。把想到的几种可能画成一张小图，会更容易向别人讲清楚。':direct?'喜欢把目标和边界说清楚，容易忽略没说出口的顾虑。决定之前，可以再问一句大家最在意什么。':head?'你或许愿意为好奇心留出空间，也希望看到实际结果。挑一个最近常想到的念头，给自己一周做个小实验。':'在熟悉的关系里，你也许更愿意慢慢靠近。遇到拿不准的事，允许自己晚一点答复。'],
   ['感情与婚姻',heart?(sensitive?'在意小细节，有时候也容易替对方下结论。把你感受到的变化说出来，听听对方怎么讲。':'比起让对方猜，约定一件能做到的小事，可能更合你的相处方式。')+(varied?'下一次见面，可以一起去一条都没走过的街道。':'试着给彼此留出一段固定的聊天时间。'):'这次没有确认感情线，暂时略过。'],
   ['事业方向',fate?('结合你确认的事业线，主题是'+extraReading(3,fate)+'。'+(sun?'把最近完成的工作整理成一份能展示的作品。':'回头看看近一年的工作，找一件值得长期投入的事。')):head?('单看智慧线的走向，'+(inventive?'可以从需要联想和整合的工作找灵感。':'可以从拆解复杂任务开始。')+'事业线未确认，先只谈做事方法。'):'尚未确认相关纹路，暂时略过。'],
   ['财运签语',sun?'一艺有成，水到渠成。把你最拿手的本领磨细一点，让别人一眼看出它能解决什么问题。':mercury?'往来有信，日久见诚。认真听完对方的要求，再说清自己的边界。':varied?'春耕秋收。给新尝试留一小块试验田，也给老本领留足生长的时间。':'聚沙成塔。回头看那些不显眼却一直在做的事，累积的价值可能比想象中更大。']
 ];
 if(mercury)entries.push(['表达与协作','水星线给这份签添了一句提醒。'+(mercury.angle>70?'在会议开头先说结论，再用最短的例子解释理由。':'两边意见不同时，先把共同目标说清楚，再商量谁先退一步。')]);
 if(sun)entries.push(['兴趣与作品','太阳线对应的主题是展示。挑一件最想分享的作品，讲清它从想法到成形的过程，让别人看到你的用心。']);
 const num=sun?0:mercury?3:fate?4:inventive?2:sensitive?3:direct?0:varied?4:1;
 return {title,body,basis,complete:true,entries,num}
}
export function interpret(result){
 const {lines,review}=result;
 const obs=lineNames.map((name,i)=>{
   const v=metric(lines[i],result.ratio||1,1);
   const status=v?review[i].status:'missing';
   const active=accepted(status);
   return {name,title:subjects[i],v,status,active,custom:customs[i],
    summary:!v||status==='dismissed'?labels[status]:curves(v)+'，'+angles(v.angle),
    observation:v&&status!=='dismissed'?measure(result,i,lines[i],v):status==='dismissed'?'这条候选线已排除，未参与总评。':'照片中没有辨清这条纹，可能较浅或被光线遮住。'+traceTips[i],
    description:active?lineReading(i,v):pending(status)?'请对照原图。确认这段标记沿着同一道纹路后，再把它纳入总评。':''
   };
 });
 const m=obs.map(d=>d.active?d.v:null);
 const summary=overall(m);
 const figure=result.joints?'以中指根到腕部为掌长，食指根到小指根的距离约为掌长的 '+Math.round(result.palmWid/result.palmLen*100)+'%，中指长度约为掌长的 '+Math.round(result.midLen/result.palmLen*100)+'%。':'';
 return {m,obs,summary,figure,num:summary.num,fate:fates[summary.num],entries:summary.entries||[],
  mainCount:m.slice(0,3).filter(Boolean).length,extraCount:m.slice(3).filter(Boolean).length,pending:obs.filter(d=>pending(d.status)).length};
}
