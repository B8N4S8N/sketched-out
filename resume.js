(()=>{
const $=id=>document.getElementById(id),panel=$('checkPanel'),say=t=>$('checkStatus').textContent=t
let storeDB,engine,aligned,mask,brush=0,refWidth
const surface=(w,h)=>Object.assign(document.createElement('canvas'),{width:w,height:h}).getContext('2d',{willReadFrequently:true})
const png=g=>new Promise(resolve=>g.canvas.toBlob(resolve))
function db(){
 if(!storeDB)storeDB=new Promise((ok,no)=>{
 const r=indexedDB.open('sketched-out-checkpoints',1)
 r.onupgradeneeded=()=>r.result.createObjectStore('sessions',{keyPath:'id'})
 r.onsuccess=()=>ok(r.result);r.onerror=()=>no(r.error)})
 return storeDB
}
async function io(action,arg){
 const t=(await db()).transaction('sessions','readwrite'),r=t.objectStore('sessions')[action](arg)
 return new Promise((ok,no)=>{t.oncomplete=()=>ok(r.result);t.onabort=()=>no(t.error)})
}
function frame(){
 if(!v.videoWidth||!v.srcObject||v.readyState<2)throw Error('Start the camera first and frame a single wall.')
 let scale=960/Math.max(stage.clientWidth,stage.clientHeight)
 const w=Math.round(stage.clientWidth*scale),h=Math.round(stage.clientHeight*scale),g=surface(w,h),s=Math.max(w/v.videoWidth,h/v.videoHeight)
 g.drawImage(v,(w-v.videoWidth*s)/2,(h-v.videoHeight*s)/2,v.videoWidth*s,v.videoHeight*s)
 return g
}
function vision(){
 if(!engine)engine=new Promise((ok,no)=>{
 let s=document.createElement('script')
 s.src='https://cdn.jsdelivr.net/npm/@techstark/opencv-js@5.0.0-release.1/dist/opencv.js'
 s.onload=()=>ok(window.cv);s.onerror=()=>{engine=null;no(Error('Matching engine unavailable. Check connection.'))};document.head.append(s)})
 return engine
}
const weak='No reliable match. Show more of the same wall, move closer to the original viewpoint, or align manually.'
async function register(old,now,overlay){
 const c=await vision(),allocated=[],keep=x=>(allocated.push(x),x)
 try{
 const orb=keep(new c.ORB());orb.setMaxFeatures(1600)
 function describe(g){
 const image=keep(c.imread(g.canvas)),gray=keep(new c.Mat()),points=keep(new c.KeyPointVector()),desc=keep(new c.Mat())
 c.cvtColor(image,gray,c.COLOR_RGBA2GRAY)
 orb.detectAndCompute(gray,keep(new c.Mat()),points,desc)
 if(points.size()<25)throw Error(weak)
 return {points,desc}
 }
 const a=describe(old),b=describe(now),pairs=keep(new c.DMatchVectorVector()),matcher=keep(new c.BFMatcher(c.NORM_HAMMING,false))
 matcher.knnMatch(a.desc,b.desc,pairs,2)
 const A=[],B=[],seen=new Set()
 for(let i=0;i<pairs.size();i++){
 let pair=pairs.get(i)
 if(pair.size()===2){
 let m=pair.get(0)
 if(m.distance<.72*pair.get(1).distance&&m.distance<58&&!seen.has(m.trainIdx)){
 seen.add(m.trainIdx)
 let p=a.points.get(m.queryIdx).pt,q=b.points.get(m.trainIdx).pt
 A.push(p.x,p.y);B.push(q.x,q.y)
 }}
 pair.delete()
 }
 if(A.length<36)throw Error(weak)
 const mat=arr=>keep(c.matFromArray(arr.length/2,1,c.CV_32FC2,arr)),inliers=keep(new c.Mat())
 const H=keep(c.findHomography(mat(A),mat(B),c.RANSAC,3,inliers))
 if(H.empty())throw Error(weak)
 const tiles=new Set(),w=old.canvas.width,h=old.canvas.height
 let count=0
 inliers.data.forEach((good,i)=>{if(good){count++;tiles.add(Math.floor(A[2*i]*4/w)+4*Math.floor(A[2*i+1]*4/h))}})
 if(count<18||count<A.length*.32||tiles.size<5)throw Error(weak)
 const z=H.data64F
 if(z[0]*z[4]-z[1]*z[3]<.22||Math.abs(z[6]*w)+Math.abs(z[7]*h)>.7||Math.max(Math.abs(z[0]),Math.abs(z[4]))>2.2)throw Error(weak)
 const result=keep(new c.Mat()),dest=surface(now.canvas.width,now.canvas.height)
 c.warpPerspective(keep(c.imread(overlay.canvas)),result,H,new c.Size(dest.canvas.width,dest.canvas.height))
 c.imshow(dest.canvas,result)
 return {dest,count}
 }finally{allocated.reverse().forEach(m=>m.delete())}
}
function clear(){
 aligned?.canvas.remove();aligned=null;mask=null;brush=0;art.hidden=false;size.disabled=false;toolsRow.hidden=true
}
function redraw(){
 aligned.canvas.style.opacity=fade.value/100
 aligned.putImageData(mask,0,0)
}
function install(g){
 clear();aligned=g;mask=g.getImageData(0,0,g.canvas.width,g.canvas.height);art.hidden=true;size.disabled=true
 Object.assign(g.canvas.style,{position:'absolute',inset:'0',width:'100%',height:'100%',pointerEvents:'none'})
 stage.appendChild(g.canvas);toolsRow.hidden=false;markDone.textContent='Mask painted areas';refWidth=stage.clientWidth
 redraw();note.textContent='Check several edges before tracing. Keep the phone fixed. Rematch after moving.'
}
fade.addEventListener('input',()=>{if(aligned)aligned.canvas.style.opacity=fade.value/100})
function mark(e){
 if(!aligned)return
 e.stopImmediatePropagation()
 if(!brush||!e.buttons&&e.type!=='pointerdown')return
 const box=stage.getBoundingClientRect(),s=aligned.canvas.width/box.width
 aligned.save();aligned.globalCompositeOperation='destination-out';aligned.beginPath();aligned.arc((e.clientX-box.left)*s,(e.clientY-box.top)*s,18*s,0,7);aligned.fill();aligned.restore()
}
stage.addEventListener('pointerdown',mark,true);stage.addEventListener('pointermove',mark,true)
markDone.onclick=()=>{brush=!brush;markDone.textContent=brush?'Finish masking':'Mask painted areas'}
unmask.onclick=redraw;manualAlign.onclick=clear
for(const el of [upload,cam,launchCorner,wallAR])el.addEventListener('click',clear,true)
desk.addEventListener('close',clear)
window.addEventListener('resize',()=>{if(aligned&&refWidth!==stage.clientWidth){clear();note.textContent='View changed. Match your checkpoint again.'}})
async function safe(fn){try{await fn()}catch(e){say(e.message||'Could not match this wall.')}} 
async function list(){
 checkList.replaceChildren()
 for(let row of (await io('getAll')).reverse()){
 let line=document.createElement('p'),btn=document.createElement('button'),del=document.createElement('button')
 btn.textContent=row.name;del.textContent='Delete'
 del.onclick=()=>safe(async()=>{if(confirm('Delete this local checkpoint?')){await io('delete',row.id);await list()}})
 btn.onclick=()=>safe(async()=>{
 clear();say('Matching wall details…');const now=frame()
 const read=async blob=>{const im=await createImageBitmap(blob),g=surface(im.width,im.height);g.drawImage(im,0,0);im.close();return g}
 const {dest,count}=await register(await read(row.photo),now,await read(row.art))
 if(!panel.open||!v.srcObject)return
 fade.value=row.opacity;install(dest);panel.close();note.textContent=count+' matching points. Verify edges. Keep phone fixed or rematch.'
 })
 line.append(btn,' ',del);checkList.append(line)
 }}
openChecks.onclick=()=>{panel.showModal();say('');safe(list)}
checkSave.onclick=()=>safe(async()=>{
 const photo=frame(),w=photo.canvas.width,h=photo.canvas.height,g=surface(w,h)
 if(aligned)g.drawImage(aligned.canvas,0,0,w,h)
 else{
 await art.decode()
 let s=Math.min(w/art.naturalWidth,h/art.naturalHeight)*size.value/100,a=art.naturalWidth*s,b=art.naturalHeight*s
 g.drawImage(art,(w-a)/2+x*w/stage.clientWidth,(h-b)/2+y*h/stage.clientHeight,a,b)
 }
 await io('put',{id:Date.now(),name:checkName.value.trim()||new Date().toLocaleString(),photo:await png(photo),art:await png(g),opacity:fade.value})
 say('Checkpoint saved in this browser.');await list()
})
})()