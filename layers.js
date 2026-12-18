(()=>{
let F,c,mode='select',pan,history=[],index=-1,busy=false,fonts={},library=[],loaded,editing=false
const $=id=>document.getElementById(id),msg=s=>hint.textContent=s
const get=()=>c.getActiveObject()
function safe(fn){return async(...args)=>{try{await fn(...args)}catch(e){msg(e.message||'Could not complete edit.')}}}
function json(){return c.toObject(['label'])}
function describe(o){return o.label||o.text||({image:'Image',path:'Brush stroke'}[o.type]||o.type)}
function refresh(){
 const a=get();stack.replaceChildren()
 for(const o of c.getObjects().reverse()){
 const b=document.createElement('button');b.textContent=(o.visible?'':'Hidden · ')+describe(o);b.setAttribute('aria-pressed',o===a)
 b.onclick=()=>{tool('select');c.setActiveObject(o);c.requestRenderAll();refresh()};stack.append(b)
 }
 fontOptions.hidden=!a||typeof a.text!=='string'
 if(!fontOptions.hidden){wordValue.value=a.text;typeface.value=a.fontFamily}
 for(const el of transformPanel.querySelectorAll('input')){el.disabled=!a;if(a)el.value=a[el.dataset.field]}
 undoDesign.disabled=index<=0||busy;redoDesign.disabled=index>=history.length-1||busy
}
function commit(){
 if(busy)return
 const state=json()
 history.splice(index+1);history.push(state)
 if(history.length>50)history.shift()
 index=history.length-1;refresh();c.requestRenderAll()
}
async function step(dir){
 if(busy||!history[index+dir])return
 busy=true;refresh()
 try{c.discardActiveObject();await c.loadFromJSON(history[index+dir]);index+=dir;c.requestRenderAll();msg('Edit '+(index+1)+' of '+history.length)}
 finally{busy=false;refresh()}
}
undoDesign.onclick=safe(()=>step(-1));redoDesign.onclick=safe(()=>step(1))
document.addEventListener('keydown',e=>{
 if(!compose.open||e.target.tagName==='INPUT'||get()?.isEditing||!(e.ctrlKey||e.metaKey))return
 const k=e.key.toLowerCase()
 if(k==='z'||k==='y'){e.preventDefault();safe(step)(k==='y'||e.shiftKey?1:-1)}
})
function tool(t){
 mode=t;c.isDrawingMode=t==='draw';c.skipTargetFind=t!=='select';c.selection=false;c.defaultCursor=t==='pan'?'grab':'default'
 if(t!=='select')c.discardActiveObject()
 if(t==='draw'){c.freeDrawingBrush=new F.PencilBrush(c);c.freeDrawingBrush.color=pigment.value;c.freeDrawingBrush.width=Number(nib.value)/c.getZoom()}
 strokeOptions.hidden=t!=='draw'
 for(const [id,key] of [['chooseTool','select'],['panTool','pan'],['penTool','draw']])$(id).setAttribute('aria-pressed',key===t)
 c.requestRenderAll();refresh()
}
chooseTool.onclick=()=>tool('select');panTool.onclick=()=>tool('pan');penTool.onclick=()=>tool('draw');nib.oninput=()=>tool('draw')
function bounds(){
 const boxes=c.getObjects().filter(o=>o.visible).map(o=>o.getBoundingRect())
 if(!boxes.length)return null
 const x=Math.min(...boxes.map(r=>r.left)),y=Math.min(...boxes.map(r=>r.top))
 return {x,y,w:Math.max(1,Math.max(...boxes.map(r=>r.left+r.width))-x),h:Math.max(1,Math.max(...boxes.map(r=>r.top+r.height))-y)}
}
function fit(){
 const b=bounds();if(!b){c.setViewportTransform([1,0,0,1,0,0]);return}
 const z=Math.min(c.width/b.w,c.height/b.h)*.78
 c.setViewportTransform([z,0,0,z,c.width/2-(b.x+b.w/2)*z,c.height/2-(b.y+b.h/2)*z])
}
fitAll.onclick=fit
function zoom(n){c.zoomToPoint(new F.Point(c.width/2,c.height/2),Math.min(20,Math.max(.02,c.getZoom()*n)))}
plusZoom.onclick=()=>zoom(1.25);minusZoom.onclick=()=>zoom(.8)
function add(o,label){
 tool('select');if(label)o.label=label
 o.set({visible:true,originX:'center',originY:'center'});o.scaleToWidth(c.width*.43/c.getZoom());c.add(o);c.viewportCenterObject(o);c.setActiveObject(o);o.setCoords();commit()
}
function change(key,val,record=true){
 const a=get();if(!a)return
 a.set(key,val);a.setCoords();c.requestRenderAll();if(record)commit()
}
for(const [field,label,min,max,s] of [['angle','Rotate',-180,180,1],['skewX','Skew',-70,70,1],['scaleX','Width',.01,6,.01],['scaleY','Height',.01,6,.01],['opacity','Opacity',0,1,.01]]){
 const row=document.createElement('div'),el=document.createElement('input');row.className='row'
 Object.assign(el,{type:'range',min,max,step:s});el.setAttribute('aria-label',label);el.dataset.field=field
 el.oninput=()=>change(field,+el.value,false);el.onchange=commit;row.append(el,label);transformPanel.append(row)
}
addWords.onclick=()=>{add(new F.IText('Your text',{fill:pigment.value,fontFamily:typeface.value||'Arial',fontSize:90}));wordValue.focus();wordValue.select()}
wordValue.oninput=()=>change('text',wordValue.value,false);wordValue.onchange=commit
typeface.onchange=()=>change('fontFamily',typeface.value)
pigment.oninput=()=>{if(mode==='draw')tool('draw');else if(get()?.type!=='image')change(get()?.type==='path'?'stroke':'fill',pigment.value,false)}
pigment.onchange=()=>{if(get())commit()}
function read(file){return new Promise((ok,no)=>{const r=new FileReader();r.onload=()=>ok(r.result);r.onerror=no;r.readAsDataURL(file)})}
async function font(name,src){
 const face=await new FontFace(name,'url('+src+')').load()
 document.fonts.add(face);fonts[name]=src
 if(![...typeface.options].some(o=>o.value===name))typeface.add(new Option(name,name))
}
fontFile.onchange=safe(async()=>{
 const file=fontFile.files[0];if(!file)return
 const name=file.name.replace(/\.[^.]+$/,'').replace(/[^a-zA-Z0-9_-]/g,'_')
 await font(name,await read(file));change('fontFamily',name);fontFile.value=''
})
layerImage.onchange=safe(async()=>{for(const file of layerImage.files){add(await F.FabricImage.fromURL(await read(file)),file.name)}layerImage.value=''})
copyElement.onclick=safe(async()=>{const a=get();if(!a)return;const o=await a.clone(['label']);o.set({left:a.left+15,top:a.top+15});c.add(o);c.setActiveObject(o);commit()})
removeElement.onclick=()=>{if(get()){c.remove(get());c.discardActiveObject();commit()}}
raiseObj.onclick=()=>{if(get()){c.bringObjectForward(get());commit()}}
lowerObj.onclick=()=>{if(get()){c.sendObjectBackwards(get());commit()}}
hideObj.onclick=()=>{if(get())change('visible',!get().visible)}
seeStack.onclick=()=>stack.scrollIntoView({block:'center'})
const marks=[['Bolt','M65 0 L5 59 H41 L25 100 L95 33 H56 Z'],['Star','M50 1 L63 35 L99 37 L70 60 L81 96 L50 75 L19 96 L30 60 L1 37 L37 35 Z'],['Spark','M50 0 Q52 47 100 50 Q52 53 50 100 Q48 53 0 50 Q48 47 50 0Z'],['Arrow','M0 34 H60 V0 L100 50 L60 100 V66 H0Z'],['Wave','M0 60 Q30 0 60 40 Q80 65 100 20 Q85 90 50 60 Q20 35 0 60Z'],['Heart','M50 99 L9 55 C-20 10 27 -12 50 24 C73 -12 120 10 91 55Z']]
function paletteList(){
 assets.replaceChildren()
 const item=(name,fn)=>{if(!name.toLowerCase().includes(findAsset.value.toLowerCase()))return;const b=document.createElement('button');b.textContent=name;b.onclick=safe(fn);assets.append(b)}
 for(let [name,path] of marks)item(name,()=>add(new F.Path(path,{fill:pigment.value}),name))
 item('Circle',()=>add(new F.Circle({radius:50,fill:pigment.value}),'Circle'))
 item('Block',()=>add(new F.Rect({width:140,height:80,fill:pigment.value}),'Block'))
 item('Leopard',async()=>add(await F.FabricImage.fromURL(muralSource),'Leopard'))
 for(let obj of library)item(obj.name,async()=>{for(const [n,s] of Object.entries(obj.fonts||{}))await font(n,s);add((await F.util.enlivenObjects([obj.layer]))[0],obj.name)})
}
findAsset.oninput=paletteList
keepElement.onclick=safe(async()=>{
 const a=get();if(!a)return msg('Select a layer first.')
 const name=prompt('Name your element',describe(a))?.trim();if(!name)return
 const row={id:crypto.randomUUID(),name,layer:a.toObject(['label']),fonts:a.fontFamily&&fonts[a.fontFamily]?{[a.fontFamily]:fonts[a.fontFamily]}:{}}
 await projectStore('put',row,'elements');library.unshift(row);findAsset.value='';paletteList();msg('Element saved on this device.')
})
function init(){
 F=window.fabric;F.FabricObject.ownDefaults.cornerColor='#deff41';F.FabricObject.ownDefaults.cornerSize=13
 c=new F.Canvas('designCanvas',{preserveObjectStacking:true,selection:false})
 c.on('object:modified',commit);c.on('path:created',commit)
 for(const event of ['selection:created','selection:updated','selection:cleared'])c.on(event,refresh)
 c.on('mouse:down',e=>{if(mode==='pan')pan=e.viewportPoint})
 c.on('mouse:move',e=>{if(pan){c.relativePan(e.viewportPoint.subtract(pan));pan=e.viewportPoint}})
 c.on('mouse:up',()=>pan=null)
 c.on('mouse:wheel',({e})=>{e.preventDefault();zoom(e.deltaY>0?.9:1.1)})
 new ResizeObserver(()=>{if(compose.open){c.setDimensions({width:workarea.clientWidth,height:workarea.clientHeight});c.requestRenderAll()}}).observe(workarea)
}
function load(){
 if(!loaded)loaded=new Promise((ok,no)=>{let tag=document.createElement('script');tag.src='https://cdn.jsdelivr.net/npm/fabric@6.7.1/dist/index.min.js';tag.onload=ok;tag.onerror=()=>{loaded=null;no(Error('Canvas unavailable. Check connection.'))};document.head.append(tag)})
 return loaded
}
async function open(blank){
 stopVideo();compose.showModal();msg('Opening canvas…')
 await load();if(!c)init()
 c.setDimensions({width:workarea.clientWidth,height:workarea.clientHeight})
 busy=true;history=[];index=-1;c.clear();fonts={}
 try{
 if(blank){freshTitle('Untitled mural');window.layerDoc=null}
 if(window.layerDoc){
 for(const [n,s] of Object.entries(layerDoc.fonts||{}))await font(n,s)
 await c.loadFromJSON(layerDoc.state)
 }else if(!blank){
 const src=art.src.startsWith('data:')?art.src:await read(await(await fetch(art.src)).blob())
 c.add(await F.FabricImage.fromURL(src))
 }
 }finally{busy=false}
 tool('select');fit();commit();editing=true
 library=await projectStore('getAll',undefined,'elements').catch(()=>[]);paletteList()
 msg('Drag to move. Pull the handles to resize or rotate.')
}
editLayers.onclick=safe(()=>open(false))
blankDesign.onclick=safe(()=>{continueWork.click();return open(true)})
function bake(){
 if(!editing)throw Error('Wait for the canvas to finish opening.')
 const b=bounds();if(!b)throw Error('Add a visible layer first.')
 const viewport=c.viewportTransform.slice();c.discardActiveObject()
 window.layerDoc={state:json(),fonts:{...fonts}}
 c.setViewportTransform([1,0,0,1,0,0])
 try{
 const output=c.toCanvasElement(Math.min(3,2048/Math.max(b.w+4,b.h+4)),{left:b.x-2,top:b.y-2,width:b.w+4,height:b.h+4})
 art.src=output.toDataURL()
 }finally{c.setViewportTransform(viewport)}
}
saveLayers.onclick=safe(async()=>{bake();await saveLocal(false);msg(savedMsg.textContent)})
versionSave.onclick=safe(async()=>{bake();const title=projectTitle.value;projectTitle.value=(title||'Mural').slice(0,75)+' · '+new Date().toLocaleString();await saveLocal(true);projectTitle.value=title;msg('New version · '+savedMsg.textContent)})
backLayers.onclick=safe(()=>{if(bounds())bake();else if(editing&&index>0){window.layerDoc={state:json(),fonts:{...fonts}};art.src=Object.assign(document.createElement('canvas'),{width:1,height:1}).toDataURL()}compose.close()})
compose.oncancel=e=>{e.preventDefault();backLayers.click()}
compose.onclose=()=>editing=false
placeLayers.onclick=safe(()=>{bake();compose.close();wallAR.click()})
outlineLayers.onclick=safe(async()=>{bake();compose.close();await art.decode();editArt.click()})
})()