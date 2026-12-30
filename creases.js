// Coordinates refer to the upright, thumb-left model crop. Work at a finer
// scale than the 512px network output, always sampling the original photo.
const {min,max,round,abs,hypot,sqrt}=Math;
const clamp=(x,a,b)=>min(b,max(a,x));
const S=512, side=S*2;
export function field(photo,crop,joints){
  const {width:w,height:h,data}=photo;
  const [x0,y0]=crop([0,0]),[x1,y1]=crop([1,0]),[x2,y2]=crop([0,1]);
  const ux=(x1-x0)/side,uy=(y1-y0)/side,vx=(x2-x0)/side,vy=(y2-y0)/side;
  const g=new Float32Array(side*side);
  const grey=k=>.25*data[k]+.58*data[k+1]+.17*data[k+2];
  const xlo=max(0,Math.floor((joints[5][0]-.18)*side)),xhi=min(side,Math.ceil((joints[17][0]+.16)*side));
  const ylo=max(0,Math.floor((joints[9][1]-.13)*side)),yhi=min(side,Math.ceil((joints[0][1]+.05)*side));
  for(let j=ylo;j<yhi;j++){
    let x=x0+vx*j+ux*xlo-.5,y=y0+vy*j+uy*xlo-.5;
    for(let i=xlo;i<xhi;i++,x+=ux,y+=uy){
      if(x<0||x>=w-1||y<0||y>=h-1)continue;
      const a=x|0,b=y|0,fx=x-a,fy=y-b,k=(a+b*w)*4;
      g[i+side*j]=(1-fy)*((1-fx)*grey(k)+fx*grey(k+4))+fy*((1-fx)*grey(k+w*4)+fx*grey(k+w*4+4));
    }
  }
  // Pixel centres have integral coordinates in this finer grid.
  function at(x,y){
    x=x*2;y=y*2;
    const a=Math.floor(x),b=Math.floor(y),fx=x-a,fy=y-b,k=a+side*b;
    return (1-fy)*((1-fx)*g[k]+fx*g[k+1])+fy*((1-fx)*g[k+side]+fx*g[k+side+1]);
  }
  const palm=S*(joints[0][1]-joints[9][1]),cx=S*joints[9][0],cy=S*joints[9][1];
  let a=0,b=0,sum=0,count=0,clipped=0;
  for(let y=cy+.10*palm;y<cy+.73*palm;y+=1.35)for(let x=cx-.18*palm;x<cx+.28*palm;x+=1.35){
    const c=at(x,y);sum+=c;count++;clipped+=c>=249||c<=6;
    a+=abs(2*c-at(x-1.2,y)-at(x+1.2,y))+abs(2*c-at(x,y-1.2)-at(x,y+1.2));
    b+=abs(2*c-at(x-4,y)-at(x+4,y))+abs(2*c-at(x,y-4)-at(x,y+4));
  }
  const mean=sum/count,detail=a/(b||1),noise=clamp(.88+a/count*.058,.9,1.65);
  const low=detail<.215||a/count<1.05||mean<52||clipped/count>.08;
  const bad=detail<.122||a/count<.46||clipped/count>.43||mean<22;
  const tip=mean<52?'掌心偏暗，请在明亮的散射光下重拍。':clipped/count>.08?'掌心反光太强，请关掉闪光灯，避开直射光。':'掌纹细节不够清晰，请擦净镜头，轻点掌心对焦后再拍。';
  return {at,palm,cx,cy,noise,low,bad,tip,detail,sharp:a/count,mean};
}
// Dark centre flanked by lighter shoulders at several physical widths.
// Subtract asymmetry to penalize single edges, gradients and side shadows.
function response(at,x,y,nx,ny,unit){
  const c=at(x,y);
  let peak=0;
  for(let w=1.28;w<=5.13;w*=2){
    const r=w*unit,a=at(x+r*nx,y+r*ny),b=at(x-r*nx,y-r*ny);
    const v=(.5*(a+b)-c-.29*abs(a-b))/(1+.15*w);
    if(v>peak)peak=v;
  }
  return peak;
}
function smooth(a,r=1){
  return a.map((v,i)=>{
    let sum=0,n=0;
    for(let j=-r;j<=r;j++){
      const u=(r+1-abs(j));
      sum+=u*a[clamp(i+j,0,a.length-1)];n+=u;
    }
    return sum/n;
  });
}
function dense(path,step){
  const ps=[path[0].map(t=>t*S)];
  for(let j=1;j<path.length;j++){
    const [x,y]=ps.at(-1),dx=path[j][0]*S-x,dy=path[j][1]*S-y,n=Math.ceil(hypot(dx,dy)/step);
    for(let i=1;i<=n;i++)ps.push([x+dx*i/n,y+dy*i/n])
  }
  return ps;
}
function pack(ps){
  const x=smooth(ps.map(p=>p[0]),2),y=smooth(ps.map(p=>p[1]),2);
  return ps.map((_,i)=>[x[i]/S,y[i]/S]).filter((_,i)=>i%2===0||i===ps.length-1);
}
export function refine(path,field){
  if(!path)return {path:null,status:'missing'};
  const {palm,at,noise,low}=field,unit=clamp(palm/240,.72,1.4);
  const ps=dense(path,1.55*unit),n=ps.length,r=10,size=r*2+1;
  const evidence=[],parents=[],normals=[],step=.5*unit;
  let last;
  for(let i=0;i<n;i++){
    const [x,y]=ps[i],a=ps[max(0,i-3)],b=ps[min(n-1,i+3)];
    const dx=b[0]-a[0],dy=b[1]-a[1],len=hypot(dx,dy)||1,nx=-dy/len,ny=dx/len;
    normals.push([nx,ny]);
    const row=new Float32Array(size),e=new Float32Array(size),par=new Uint8Array(size);
    for(let k=0;k<size;k++){
      const offset=(k-r)*step;
      let sum=0;
      for(let t=-1;t<=1;t++)sum+=response(at,x+offset*nx+t*ny*unit,y+offset*ny-t*nx*unit,nx,ny,unit);
      e[k]=sum/(3*noise);
      let score=min(4,Math.log1p(e[k]))-.012*(k-r)**2;
      if(i){
        let best=-Infinity;
        for(let j=max(0,k-3);j<=min(size-1,k+3);j++){
          const v=last[j]-.16*(k-j)**2;
          if(v>best){best=v;par[k]=j}
        }
        score+=best;
      }
      row[k]=score;
    }
    last=row;parents.push(par);evidence.push(e)
  }
  const offsets=[],strength=[];
  for(let i=n-1,k=last.indexOf(max(...last));i>=0;i--){
    offsets[i]=(k-r)*step;strength[i]=evidence[i][k];k=parents[i][k];
  }
  const shift=smooth(offsets,4);
  const adjusted=ps.map(([x,y],i)=>[x+shift[i]*normals[i][0],y+shift[i]*normals[i][1]]);
  const support=strength.filter(v=>v>1.38).length/n;
  // Only a local support measure. This isn't a calibrated probability.
  const status=support<.15?'missing':support<.42||low?'check':'observed';
  return {path:status==='missing'?null:pack(adjusted),support,status};
}
// Independent search for lengthwise creases. Each family has a narrow search
// corridor in joint coordinates. Follow intensity valleys, not a template.
// Mask primary strokes; allow short crossings with them, but no shared runs.
function occupied(paths){
  const grid=new Uint8Array(S*S);
  for(let k=0;k<paths.length;k++){
    const path=paths[k];if(!path)continue;
    const r=k===2?6:k>2?8:4;
    for(const [x,y] of dense(path,1.6)){
      for(let i=-r;i<=r;i++)for(let j=-r;j<=r;j++){
        if(i*i+j*j<=r*r)grid[round(x+i)+round(y+j)*S]=1;
      }
    }
  }
  return grid;
}
function candidate(field,joints,paths,type){
  const blank={status:'missing',path:null};
  const {palm,at,noise,cy,cx,low}=field;
  if(low)return blank;
  const anchor=joints[[9,13,17][type]],ax=anchor[0]*S,ay=anchor[1]*S;
  const height=palm*[.90,.68,.79][type],top=round(ay+.012*palm),bottom=round(cy+height);
  const u=clamp(palm/240,.74,1.35),spacing=(joints[17][0]-joints[5][0])*S/3;
  const half=spacing*[.52,.46,.44][type];
  const blocked=occupied(paths),rows=[];
  const slopes=[[-.28,-.14,0,.14,.28],[-.36,-.18,0,.18],[-.67,-.48,-.29,-.10,.08]][type];
  const minSpan=round(palm*[.24,.145,.18][type]);
  const noiseFloor=1.4*noise;
  let best;
  for(let y=top;y<=bottom;y+=2){
    const center=ax-(ax-cx)*(y-ay)/palm*[0,.42,.88][type];
    const left=round(center-half),right=round(center+half);
    const row={y,left,cells:[]},prev=rows.at(-1);rows.push(row);
    for(let x=left;x<=right;x++){
      const masked=!!blocked[y*S+x];
      let signal=0,slope=0;
      if(!masked)for(const t of slopes){
        const nx=1/sqrt(1+t*t),ny=-t*nx,run=2.35*u;
        const m=response(at,x,y,nx,ny,u),a=response(at,x-run*t,y-run,nx,ny,u),b=response(at,x+run*t,y+run,nx,ny,u);
        const v=(2*min(a,b,m)+a+b+2*m)/6;
        if(v>signal){slope=t;signal=v}
      }
      const ratio=signal/noiseFloor;
      const evidence=masked?-.76:clamp(Math.log(max(.01,ratio))-.26,-1.06,1.42);
      const local=evidence-.145*((x-center)/half)**2;
      const node={x,y,score:local,first:y,slope,ratio,masked,from:null};
      if(prev)for(let step=-2;step<=2;step++){
        const p=prev.cells[x-step-prev.left];if(!p||p.score<=0)continue;
        const v=p.score+local-.21*abs(step-slope*2)-.125*abs(step-p.slope*2)-.18*max(0,abs(step)-1);
        if(v>node.score){node.score=v;node.first=p.first;node.from=p}
      }
      row.cells.push(node);
      if(y-node.first>=minSpan&&ratio>1.55&&(!best||node.score>best.score))best=node;
    }
  }
  if(!best)return blank;
  const ps=[];for(let p=best;p;p=p.from)ps.push(p);
  ps.reverse();
  const span=ps.at(-1).y-ps[0].y;
  const clear=ps.filter(p=>p.ratio>1.40).length/ps.length;
  const strength=best.score/ps.length;
  const direction=(ps.at(-1).x-ps[0].x)/span;
  let gap=0,longest=0,run=0,good=0;
  for(const p of ps){
    if(p.ratio>1.1){gap=0;run++}else{gap++;run=0}
    longest=max(longest,gap);good=max(good,run);
  }
  // Extrapolate only for classifying the upper destination, never for drawing.
  const target=ps[0].x-clamp(direction,-.52,.35)*(ps[0].y-ay);
  const shift=abs(target-ax)/spacing;
  if(clear<.57||strength<.18||longest>8||good<7||shift>.72||ps[0].y-ay>palm*(type===0?.55:.32))return blank;
  return {status:'candidate',path:pack(ps.map(p=>[p.x,p.y])),support:clear}
}
export function secondary(field,joints,main){
  const paths=main.slice(),extra=[];
  for(let i=0;i<3;i++){
    const found=candidate(field,joints,paths,i);
    extra.push(found);paths.push(found.path);
  }
  return extra;
}
