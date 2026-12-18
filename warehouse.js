(()=>{
const $=id=>document.getElementById(id),room=$('room3'),phone=$('phone')
let seed=42
const rand=()=>((seed=seed*16807%2147483647)/2147483647)
function plane(w,h){
 const c=document.createElement('canvas');c.width=w;c.height=h;room.insertBefore(c,phone)
 return c.getContext('2d')
}
const floor=plane(1650,1650),roof=plane(1650,1650),walls=[plane(1650,800),plane(1650,800)],paint=[plane(1650,800),plane(1650,800)]
function concrete(g,w,h,tone){
 const img=g.createImageData(w,h)
 for(let i=0;i<img.data.length;i+=4){
 let v=tone+rand()*35;img.data.set([v,v,v*.94,255],i)}
 g.putImageData(img,0,0)
 for(let i=0;i<6500;i++){g.fillStyle=rand()>.5?'#0707030a':'#ffffea09';g.fillRect(rand()*w,rand()*h,rand()*13,rand()*110)}
 g.fillStyle='#090b0b90'
 for(let x=0;x<w;x+=200)g.fillRect(x,0,2,h)
 for(let y=0;y<h;y+=200)g.fillRect(0,y,w,2)
}
concrete(floor,1650,1650,42);concrete(roof,1650,1650,16)
for(let i=0;i<1650;i+=190){
 roof.fillStyle='#101311';roof.fillRect(0,i,1650,32);roof.fillRect(i,0,20,1650)
 roof.fillStyle='#fffee7';roof.shadowColor='#fff5ce';roof.shadowBlur=18;roof.fillRect(340,i+9,210,7);roof.shadowBlur=0
 floor.fillStyle='#c7ac50';floor.fillRect(0,710,1650,6);floor.fillRect(940,0,6,1650)
}
walls.forEach((g,k)=>{
 concrete(g,1650,800,k?62:88)
 const shade=g.createLinearGradient(0,0,0,800)
 shade.addColorStop(0,'#000c');shade.addColorStop(.4,'#0000');shade.addColorStop(1,'#0008')
 g.fillStyle=shade;g.fillRect(0,0,1650,800)
 for(let i=0;i<1650;i+=200)for(let j=0;j<800;j+=200){g.fillStyle='#08090999';g.fillRect(i+14,j+14,5,5)}
 g.fillStyle='#131512';g.fillRect(0,773,1650,27);g.fillRect(0,36,1650,16)
 for(let i=0;i<3;i++){let x=k?830+i*260:65+i*260;g.fillRect(x,0,22,800)
 g.fillStyle='#202420';g.fillRect(x+20,90,238,218)
 for(let a=0;a<5;a++)for(let b=0;b<4;b++){g.fillStyle='rgba(230,238,205,'+(.2+rand()*.55)+')';g.fillRect(x+27+a*46,97+b*52,41,47)}
 g.fillStyle='#151715';g.font='bold 80px Arial';g.fillText('0'+(i+1),x+70,520)}
 g.fillStyle='#1118';g.fillRect(k?0:1642,0,8,800)
})
const lines=[plane(1650,800),plane(1650,800)]
const blank=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h})
function source(img){
 const w=img.naturalWidth,h=img.naturalHeight,s=Math.min(1,1536/Math.max(w,h))
 const g=blank(Math.max(1,Math.round(w*s)),Math.max(1,Math.round(h*s))).getContext('2d')
 g.drawImage(img,0,0,g.canvas.width,g.canvas.height);return g.getImageData(0,0,g.canvas.width,g.canvas.height)
}
function prepare(input,bg,color,tolerance,style,level,hero=false){
 const {width:w,height:h}=input,n=w*h,base=blank(w,h),g=base.getContext('2d'),im=new ImageData(input.data.slice(),w,h),p=im.data
 const rgb=[1,3,5].map(i=>parseInt(color.slice(i,i+2),16))
 const gray=new Float32Array(n)
 for(let i=0;i<n;i++){
 const j=i*4,r=p[j],a=p[j+1],b=p[j+2]
 if(bg!=='keep'){
 const d=bg==='white'?255-Math.min(r,a,b):Math.max(Math.abs(r-rgb[0]),Math.abs(a-rgb[1]),Math.abs(b-rgb[2]))
 let strength=Math.min(1,Math.max(0,(d-tolerance)/32))
 if(hero){
 const x=i%w/w,y=Math.floor(i/w)/h
 const edge=Math.min(x,1-x,y,1-y)
 const fade=Math.min(1,Math.max(0,(edge-.008+.022*Math.sin(x*62+y*74)+.014*Math.sin(x*290-y*311))/.095))
 strength=Math.max(strength,Math.min(1,edge*4.6))*fade
 }
 p[j+3]*=strength
 }
 gray[i]=255-(255-(.299*r+.587*a+.114*b))*p[j+3]/255
 }
 g.putImageData(im,0,0)
 const sketch=blank(w,h),pen=sketch.getContext('2d'),ink=pen.createImageData(w,h)
 const sum=new Float64Array((w+1)*(h+1)),stride=w+1
 for(let y=0;y<h;y++){let row=0;for(let x=0;x<w;x++){row+=gray[y*w+x];sum[(y+1)*stride+x+1]=sum[y*stride+x+1]+row}}
 function mean(x,y,r){
 const a=Math.max(0,x-r),b=Math.min(w,x+r+1),c=Math.max(0,y-r)*stride,d=Math.min(h,y+r+1)*stride
 return (sum[d+b]-sum[d+a]-sum[c+b]+sum[c+a])/((d-c)/stride*(b-a))
 }
 const rad=Math.max(1,Math.round(Math.max(w,h)/590))
 for(let i=0;i<n;i++){
 let j=i*4;if(!p[j+3])continue
 let x=i%w,y=(i-x)/w
 let dark=255-gray[i],fine=mean(x,y,rad),middle=mean(x,y,rad*4),coarse=mean(x,y,rad*10)
 let amount=style==='ink'?dark*(.45+level/100):((middle-fine)*1.4+(coarse-middle)*.55+(fine-gray[i])*.27-12+level*.14)*(5+level*.085)
 ink.data[j]=14;ink.data[j+1]=14;ink.data[j+2]=11;ink.data[j+3]=Math.min(p[j+3],amount)
 }
 pen.putImageData(ink,0,0);return {base,sketch}
}
let custom=false,illusion=false
function mural({base,sketch}){
 const side=Math.max(base.width,base.height)
 const scale=710/side
 for(let k=0;k<2;k++){
 for(const [g,img] of [[paint[k],base],[lines[k],sketch]]){
 g.clearRect(0,0,1650,800)
 const width=img.width*scale,height=img.height*scale
 if(!illusion){
 const origin=k?0:1650
 g.drawImage(img,origin-width/2,400-height/2,width,height)
 }else{
 for(let i=0;i<440;i++){
 let z=1-i*.7071/1400,offset=i*.7071/z/scale
 let src=img.width/2+(k?offset:-offset)
 if(src<0||src>=img.width)continue
 g.drawImage(img,src,0,Math.max(1,.7071/scale/z/z),img.height,k?i:1649-i,400-height*z/2,1,height*z)
 }}
 g.globalCompositeOperation='source-atop'
 if(g===paint[k]){
 g.globalAlpha=.22;g.drawImage(walls[k].canvas,0,0);g.globalAlpha=1
 let shade=g.createLinearGradient(k?0:1650,0,k?115:1535,0)
 shade.addColorStop(0,'#06070979');shade.addColorStop(.08,'#06070938');shade.addColorStop(1,'#0000')
 g.fillStyle=shade;g.fillRect(0,0,1650,800)
 if(k){g.fillStyle='#10172128';g.fillRect(0,0,1650,800)}
 }else{g.fillStyle='#fff4d9';g.fillRect(0,0,1650,800)}
 g.globalCompositeOperation='source-over'
 }}
}
let active,draft,showInk=true,fromStudio=false,preview,originalURL,settings
const initial=new Image()
initial.onload=()=>{if(!active){active=source(initial);originalURL=initial.src;mural(prepare(active,'sample','#000000',20,'photo',52,true))}}
initial.src=window.muralSource;art.src=initial.src
function refresh(){
 preview=prepare(draft,bgChoice.value,swatch.value,+tol.value,kind.value,+detail.value,draft===active&&!custom&&bgChoice.value==='sample'&&swatch.value==='#000000')
 const image=showInk?preview.sketch:preview.base
 proof.width=image.width;proof.height=image.height;proof.getContext('2d').drawImage(image,0,0)
 flip.textContent=showInk?'View color':'View sketch';applyArt.textContent=showInk?'Use sketch':'Use color'
}
let pending
function request(){cancelAnimationFrame(pending);pending=requestAnimationFrame(refresh)}
for(const el of [detail,tol,kind,bgChoice,swatch,fold])el.oninput=()=>{if(el===swatch)bgChoice.value='sample';if(el===kind||el===detail)showInk=true;request()}
proof.onclick=e=>{
 const rect=proof.getBoundingClientRect(),offset=4*(Math.floor((e.clientY-rect.top)*draft.height/rect.height)*draft.width+Math.floor((e.clientX-rect.left)*draft.width/rect.width))
 swatch.value='#'+Array.from(draft.data.slice(offset,offset+3)).map(n=>n.toString(16).padStart(2,'0')).join('')
 bgChoice.value='sample';showInk=false;refresh()
}
flip.onclick=()=>{showInk=!showInk;refresh()}
discard.onclick=()=>prep.close()
let candidate,newName
function openPrep(data,url,studioMode,reopen=false){
 newName=null;draft=data;candidate=url;fromStudio=studioMode
 let white=0,count=0,mid=0
 for(let i=0;i<data.data.length;i+=28){
 const p=data.data,t=(p[i]+p[i+1]+p[i+2])/3
 if(p[i+3]<20)continue
 count++;if(t>244)white++;if(t>40&&t<218)mid++
 }
 const paper=white>count*.35
 const opts=reopen&&settings?settings:[paper?'white':'keep','#ffffff',24,mid<count*.15?'ink':'photo',56,'wrap']
 ;[bgChoice.value,swatch.value,tol.value,kind.value,detail.value,fold.value]=opts
 if(reopen&&!custom){bgChoice.value='sample';swatch.value='#000000'}
 showInk=true;prepStatus.textContent='Use sketch keeps just the lines. Use color keeps the edited image.'
 prep.showModal();refresh()
}
for(const input of [demoFile,upload])input.onchange=async()=>{
 if(!input.files[0])return
 const img=new Image();img.dataset.name=input.files[0].name;img.src=URL.createObjectURL(input.files[0]);input.value=''
 try{await img.decode();openPrep(source(img),img.src,input===upload);newName=img.dataset.name}catch{alert('Try a JPEG, WebP or PNG image.')}
}
tuneArt.onclick=()=>{if(active)openPrep(active,originalURL,false,true)}
editArt.onclick=async()=>{await art.decode();if(art.src===lastArt||art.src===initial.src)openPrep(active,originalURL,true,true);else openPrep(source(art),art.src,true)}
let lastArt
applyArt.onclick=()=>{
 refresh();active=draft;originalURL=candidate;custom=true;illusion=fold.value==='illusion'
 settings=[bgChoice.value,swatch.value,tol.value,kind.value,detail.value,fold.value]
 mural(preview)
 lastArt=!showInk&&bgChoice.value==='keep'?originalURL:(showInk?preview.sketch:preview.base).toDataURL()
 if(newName)freshTitle(newName);art.src=lastArt;resetArt();prep.close()
 if(!fromStudio)scrollTo(0,(ride.offsetHeight-$('screen').clientHeight)*(showInk?.27:.63))
 queue()
}
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{let t=clamp(v);return t*t*(3-2*t)}
function move(){
 const W=room.clientWidth,H=room.clientHeight,m=innerWidth<=750,p=clamp(-ride.getBoundingClientRect().top/(ride.offsetHeight-$('screen').clientHeight)),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let turn=reduce?1:ease(p/.64),end=ease((p-.7)/.3),angle=.46+turn*(Math.PI/4-.46)+(reduce?0:.23*Math.sin(turn*4.5)*Math.sin(turn*Math.PI))
 const sn=Math.sin(angle),cs=Math.cos(angle),d=1400-200*(reduce?0:Math.sin(turn*Math.PI))
 let X=W*(.5+(m?.06:.26)*(1-turn)),Y=H*(.5+(m?.115:.05)*(1-turn))
 if(!m)X+=W*.16*Math.sin(turn*Math.PI);let f=d*Math.min(W/(m?820:1230),H/930)*(1+((m?.08:-.09)*(1-turn))+.12*Math.sin(turn*Math.PI))
 function map(g,origin,a,b){
 function vec([x,y,z],o){let depth=o+(x*sn-z*cs)/d;return [X*depth+(x*cs+z*sn)*f/d,Y*depth+y*f/d,0,depth]}
 g.canvas.style.transform='matrix3d('+[...vec(a,0),...vec(b,0),0,0,1,0,...vec(origin,1)].join(',')+')'
 }
 map(floor,[-1650,400,0],[1,0,0],[0,0,1]);map(roof,[-1650,-400,0],[1,0,0],[0,0,1])
 for(let i=0;i<2;i++){
 for(let g of [walls[i],paint[i],lines[i]])map(g,i?[0,-400,0]:[-1650,-400,0],i?[0,0,1]:[1,0,0],[0,1,0])
 const opacity=ease((p-.09)/.13)*(1-ease((p-.33)/.22));lines[i].canvas.style.opacity=opacity;paint[i].canvas.style.opacity=1-opacity
 const cut=reduce||custom?0:Math.round((1-ease(p/.42))*245)
 paint[i].canvas.style.clipPath='polygon(0 0,100% 0,'+Array.from({length:121},(_,j)=> (100-j*100/120)+'% '+(800-cut*(1+.14*Math.sin(j*.45)+.085*Math.sin(j*7.2)-.17*Math.pow(Math.sin(j*41),12)))+'px').join(',')+')'
 }
 headline.style.opacity=1-ease(p/.14);beat.style.opacity=ease((p-.14)/.08)*(1-ease((p-.32)/.12));beat.style.transform='translateY('+(-12*turn)+'px)';glass.style.opacity=1-ease(p/.28);finish.style.opacity=end
 phone.style.opacity=end;room.style.borderRadius=end*36+'px'
 room.style.inset=m?end*28+'% '+end*15+'% '+end*12+'%':end*10+'% '+end*10+'% '+end*10+'% '+end*58+'%'
 sceneText.textContent=p<.18?'↓ SCROLL TO PAINT':p<.55?'02 / TURN THE CORNER':p<.78?'03 / FIND THE ANGLE':'04 / YOUR TURN'
 bar.style.transform='scaleX('+p+')'
}
let frame
function queue(){cancelAnimationFrame(frame);frame=requestAnimationFrame(move)}
addEventListener('scroll',queue,{passive:true});new ResizeObserver(queue).observe(room);move()
})()