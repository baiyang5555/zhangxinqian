// Curvature and inclination are observations in the image plane.
// Interpretation and the five poetic themes below are original cultural writing.
export const lineNames=['感情线','智慧线','生命线'];
export const hues=['#ff9aab','#ffdf8e','#d9b6ff'];
export const traceTips=[
'从小指下方的掌边起，沿最靠近指根的横纹，往食指方向描。',
'从虎口上方附近起，沿穿过掌心的那道横纹，向小指一侧描。',
'从虎口附近起，沿环抱拇指根部的弧线，往手腕方向描。'
];
export const atlas=[
 {name:'劳宫',num:'PC8',channel:'手厥阴心包经',clue:'轻轻握拳，中指尖落在掌心的哪里？',location:'摊开手掌，沿食指和中指向掌心看。在第二、第三掌骨之间、靠近第三掌骨的一侧，可以找到劳宫。轻握拳时，中指尖所指的大致位置可作参照。',link:'https://jltcm.jl.gov.cn/xwdt/jgdt/202211/t20221129_2225210.html',source:'吉林省中医药管理局'},
 {name:'少府',num:'HT8',channel:'手少阴心经',clue:'在小指一侧，掌心还藏着哪一处穴位？',location:'从无名指和小指的指缝向手腕方向看，沿第四、第五掌骨之间找到与小指根部关节近端平齐的位置，这里是少府。它比劳宫更靠近小指一侧。',link:'https://fswjw.fushun.gov.cn/jkcs/20250213/99ae7812-2033-4c62-a0b0-e56607af0c65.html',source:'抚顺市卫生健康委员会'},
 {name:'鱼际',num:'LU10',channel:'手太阴肺经',clue:'拇指根部隆起的地方，为什么叫鱼际？',location:'拇指根部这块饱满的肌肉轮廓像鱼腹，称作大鱼际。沿拇指向手腕找，第一掌骨中点靠拇指外侧、掌面和手背肤色交界的位置，是鱼际穴。',link:'https://wjw.beijing.gov.cn/xwzx_20031/jcdt/202012/t20201210_2161136.html',source:'北京市卫生健康委员会'}
];
export function metric(path,w=1,h=1){
 if(!path||path.length<2)return null;
 let a=path[0],b=path[path.length-1],dx=(b[0]-a[0])*w,dy=(b[1]-a[1])*h,len=Math.hypot(dx,dy),arc=0;
 if(len<.025)return null;
 for(const [x,y] of path)arc=Math.max(arc,Math.abs(dx*(y-a[1])*h-dy*(x-a[0])*w)/(len*len));
 let angle=Math.round(Math.atan2(Math.abs(dy),Math.abs(dx))*180/Math.PI);
 return {angle,arc,round:arc>.115,flat:angle<17,steep:angle>32};
}
const titles=['感情与婚姻','思路与选择','生活节奏'];
const symbols=[
 ['这道纹像一弯新月。按手相里的说法，弧线让人想到细腻的表达，你或许更习惯从语气和小动作里体会关心。','这道纹走得利落。在手相故事里，它像一句直白的承诺。比起反复猜测，你可能更愿意听对方把心意说清。'],
 ['这道斜纹像一条通往掌心深处的曲径。你或许喜欢把不同线索串起来，先想象几种可能，再挑一条去试。','这条线有几分尺规的意味。遇到没做过的事，你或许愿意先找出最关键的一步，边做边校准。'],
 ['这道纹像张开的弓。民俗里常借它说动与静的平衡。给熟悉的生活留个小缺口，也许会遇到久违的新鲜感。','这段线更像一条收拢的小径。按民俗的比喻，适合把心力放回少数想做好的事，守住自己的节奏。']
];
const fates=[
 ['金','裁云见月','繁枝轻剪，明月自来。','先做减法','从两件犹豫不决的事里，选出真正舍不得放下的那一件。'],
 ['木','一枝新绿','春意未满，新芽已生。','留出余地','把想了很久的那一步缩小到今天就能做完，给它一次发芽的机会。'],
 ['水','行舟听雨','水绕山行，曲处逢春。','换个角度','卡住的时候，找一个看法不同的人聊聊，也许另一条路就在旁边。'],
 ['火','灯映长街','一点心灯，照见同路。','说出心意','如果脑海里浮现一个人，就把那句迟迟没说出口的谢意送给对方。'],
 ['土','山静云归','守一方寸，待万物成。','稳稳落地','把一个承诺写进日历。做完之后，再决定下一件值得投入的事。']
];
function measure(result,i,values){
 const ps=result.lines[i];
 if(result.manual)return '按手动标记的起止点计算，这段线与画面横向的夹角约为 '+values.angle+'°。';
 const labels=['食指','中指','无名指','小指'];
 let x=i===0?ps[0][0]:ps.at(-1)[0];
 let offsets=[5,9,13,17].map(j=>Math.abs(result.joints[j][0]-x));
 let near=labels[offsets.indexOf(Math.min(...offsets))];
 if(i===0)return '手掌摆正后，这条纹靠拇指一侧的端点，大致在'+near+'下方。';
 if(i===1)return '这段纹向'+near+'一侧延伸，两端连线与横向约成 '+values.angle+'°。';
 const end=ps.at(-1)[1],start=result.joints[9][1],t=(end-start)/result.palmLen;
 return '以中指根到手腕为参照，这段弧线的末端落在掌心'+(t>.8?'下段，靠近腕部。':t>.55?'中下段。':'中段附近。');
}
export function interpret(result){
 let m=result.lines.map(p=>metric(p,result.ratio||1,1));
 const [heart,head,life]=m;
 const wide=result.palmWid&&result.palmWid/result.palmLen>.66;
 const fingers=result.midLen&&result.midLen/result.palmLen>.86;
 const figure=result.palmWid? (wide?'掌幅舒展':'掌形偏长')+'，'+(fingers?'中指相对修长':'指掌比例紧凑'):'手动描线';
 const expressive=heart&&(heart.arc>.095||heart.angle>36);
 const winding=head&&head.arc>.109;
 const steady=wide&&(!fingers||life?.arc>.145);
 const num=winding?2:expressive?3:steady||life?.arc>.205?4:head?.steep?1:0;
 const fate=fates[num];
 const obs=m.map((v,i)=>{
  if(!v)return {name:lineNames[i],title:'暂未辨清',description:'这一条线的信息不足，本次略过。可以重拍，或对着原图手动描出这道纹。',summary:'未辨清'};
  const curvature=v.arc>.16?'弧度明显':v.arc>.085?'略带弧度':'走向较直';
  const direction=i===2?'沿拇指根部向下':(v.flat?'接近横向':v.steep?'斜向明显':'横斜延伸');
  return {name:lineNames[i],title:titles[i],summary:curvature+'，'+direction,observation:measure(result,i,v),description:symbols[i][(i===1?v.steep||winding:i===0?expressive:v.arc>.145)?0:1]};
 });
 const timing=life?(life.arc>.17?'适合把相处的场景换一换，比如一起去没走过的街道散步。':'适合留出一段固定的时间，把近来的小事慢慢说给彼此听。'):'找个不赶时间的晚上聊聊，对方会更容易接住你的话。';
 const entries=[
 ['性格底色',head?(head.steep?(expressive?'你像一个收集细节的人，先记住氛围，再慢慢拼出全貌。给自己一点独处的空白，想法会更清楚。':'你容易在心里展开很多设想，开口时却倾向只说结论。偶尔讲讲中间的过程，身边的人更能跟上你的思路。'):(expressive?'做事讲条理，待人却有柔软的一面。你常愿意替别人多走一步，也值得给自己留些余量。':'看重一件事能不能落地。你可能比起听漂亮话，更喜欢看见一个人实实在在地兑现承诺。')):'能观察别人细微的反应，也需要有一段自己的节奏。忙过一阵，别忘了给喜欢的事情留时间。'],
 ['感情与婚姻',heart?(expressive?'你或许比自己想的更重视被理解。别把所有期待都藏在细节里，挑一件最在意的事直说。':'关系里，你可能更看重可靠与坦诚。遇到分歧，先讲自己希望怎样被对待，再一起商量办法。')+timing:'感情线尚未辨清，暂不解读这部分。'],
 ['事业方向',head?(head.steep?'适合试一试需要联想和整合信息的角色。面对一个新想法，可以先做一个小样，听听真正使用它的人怎么说。':'你或许更享受把复杂事拆成几个步骤。接到模糊的任务时，把目标写成一句能验收的话，长处就有了用武之地。'):'智慧线尚未辨清，暂不解读这部分。'],
 ['财运签语',['聚沙成塔。值得珍惜的是分辨轻重的眼光，尤其是知道哪些热闹可以错过。','春耕秋收。把自己擅长的一门本领再磨细一点，旧经验也能长出新用处。','细水长流。给日常留一点余地，意外的变化也能从容应对。','灯火相传。你愿意把经验分享给别人，彼此信任的关系也值得珍惜。','厚积薄发。常被忽略的收获，是那些日复一日留下的小进步。'][num]]
 ];
 return {m,figure,fate,obs,entries,num};
}
