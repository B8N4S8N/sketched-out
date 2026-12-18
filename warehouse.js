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
function mural(img){
 const side=Math.max(img.naturalWidth,img.naturalHeight)
 paint.forEach((g,k)=>{
 g.clearRect(0,0,1650,800)
 for(let i=0;i<440;i++){
 let z=1-i*.7071/1400,offset=i*.7071/z/710*side
 let src=img.naturalWidth/2+(k?offset:-offset)
 if(src<0||src>=img.naturalWidth)continue
 let h=710*z*img.naturalHeight/side
 g.drawImage(img,src,0,Math.max(1,side/710),img.naturalHeight,k?i:1649-i,400-h/2,1,h)
 }
 const im=g.getImageData(0,0,1650,800),pix=im.data,edges=lines[k].createImageData(1650,800)
 for(let i=0;i<pix.length-13200;i+=4){
 if(!pix[i+3])continue
 let delta=Math.abs(pix[i+1]-pix[i+13])+Math.abs(pix[i+1]-pix[i+13201])
 edges.data.set(delta>122?[24,25,19,255]:[228,224,203,235],i)
 }
 lines[k].putImageData(edges,0,0)
 g.globalCompositeOperation='source-atop'
 g.globalAlpha=.14;g.drawImage(walls[k].canvas,0,0);g.globalAlpha=1;g.globalCompositeOperation='source-over'
 })
}
const initial=new Image();initial.onload=()=>mural(initial);initial.src=window.muralSource
art.src=initial.src
demoFile.onchange=async()=>{
 if(!demoFile.files[0])return
 let img=new Image();img.src=URL.createObjectURL(demoFile.files[0])
 try{await img.decode();mural(img);art.src=img.src;resetArt();scrollTo(0,ride.offsetHeight*.49)}catch{sceneText.textContent='Choose a readable image'}
}
const clamp=v=>Math.max(0,Math.min(1,v)),ease=v=>{let t=clamp(v);return t*t*(3-2*t)}
function move(){
 const W=room.clientWidth,H=room.clientHeight,m=innerWidth<=750,p=clamp(-ride.getBoundingClientRect().top/(ride.offsetHeight-$('screen').clientHeight)),reduce=matchMedia('(prefers-reduced-motion: reduce)').matches
 let turn=reduce?1:ease(p/.64),end=ease((p-.7)/.3),angle=.54+turn*(Math.PI/4-.54)
 const sn=Math.sin(angle),cs=Math.cos(angle),d=1400-200*(reduce?0:Math.sin(turn*Math.PI))
 let X=W*(.5+(m?.06:.26)*(1-turn)),Y=H*(.5+(m?.115:.05)*(1-turn))
 if(!m)X+=W*.16*Math.sin(turn*Math.PI);let f=d*Math.min(W/(m?905:1350),H/930)*(1+((m?.08:-.09)*(1-turn))+.12*Math.sin(turn*Math.PI))
 function map(g,origin,a,b){
 function vec([x,y,z],o){let depth=o+(x*sn-z*cs)/d;return [X*depth+(x*cs+z*sn)*f/d,Y*depth+y*f/d,0,depth]}
 g.canvas.style.transform='matrix3d('+[...vec(a,0),...vec(b,0),0,0,1,0,...vec(origin,1)].join(',')+')'
 }
 map(floor,[-1650,400,0],[1,0,0],[0,0,1]);map(roof,[-1650,-400,0],[1,0,0],[0,0,1])
 for(let i=0;i<2;i++){
 for(let g of [walls[i],paint[i],lines[i]])map(g,i?[0,-400,0]:[-1650,-400,0],i?[0,0,1]:[1,0,0],[0,1,0])
 lines[i].canvas.style.opacity=ease((p-.09)/.13)*(1-ease((p-.33)/.22))
 const cut=reduce?0:Math.round((1-ease(p/.42))*245)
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