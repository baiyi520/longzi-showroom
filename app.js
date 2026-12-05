import {downloadModel} from './download-model.js';
import mobileManifest from './mobile-manifest.js';
import * as THREE from './vendor/three.module.js';
import {OrbitControls} from './vendor/OrbitControls.js';
import {GLTFLoader} from './vendor/GLTFLoader.js';
import {DRACOLoader} from './vendor/DRACOLoader.js';
const $=s=>document.querySelector(s), host=$('#viewport');
const mobile=/Android|iPhone|iPad|iPod|Mobile/i.test(navigator.userAgent)||(navigator.maxTouchPoints>1)||new URLSearchParams(location.search).get('quality')==='mobile';
const renderer=new THREE.WebGLRenderer({antialias:!mobile,alpha:true,preserveDrawingBuffer:true,powerPreference:mobile?'low-power':'high-performance'});renderer.setPixelRatio(Math.min(devicePixelRatio,mobile?1.25:2));renderer.toneMapping=THREE.ACESFilmicToneMapping;renderer.toneMappingExposure=1.2;renderer.shadowMap.enabled=true;renderer.shadowMap.type=THREE.PCFSoftShadowMap;host.append(renderer.domElement);
const scene=new THREE.Scene();scene.background=new THREE.Color('#e9e5dc');const camera=new THREE.PerspectiveCamera(32,1,.001,20);const controls=new OrbitControls(camera,renderer.domElement);controls.enableDamping=true;controls.enablePan=false;controls.minDistance=.22;controls.maxDistance=.95;controls.maxPolarAngle=Math.PI*.53;controls.autoRotateSpeed=.7;
const pmrem=new THREE.PMREMGenerator(renderer);
const studio=new THREE.Scene();studio.background=new THREE.Color('#171d24');
const studioWall=new THREE.Mesh(new THREE.BoxGeometry(10,8,10),new THREE.MeshBasicMaterial({color:'#414851',side:THREE.BackSide}));studio.add(studioWall);
function reflectionCard(x,y,z,w,h,power){const card=new THREE.Mesh(new THREE.PlaneGeometry(w,h),new THREE.MeshBasicMaterial({color:new THREE.Color().setScalar(power),side:THREE.DoubleSide}));card.position.set(x,y,z);card.lookAt(0,0,0);studio.add(card)}
reflectionCard(-3,1,2,1.3,5,5);reflectionCard(3,1,-1,.65,5,7);reflectionCard(0,3,1,4,2,2.5);reflectionCard(-1,0,-4,3,3,1.2);
scene.environment=pmrem.fromScene(studio,.015).texture;scene.environmentIntensity=.85;
const light=new THREE.DirectionalLight(0xffefdc,3);light.position.set(-.3,.5,.4);light.castShadow=true;light.shadow.mapSize.set(mobile?512:2048,mobile?512:2048);light.shadow.camera.left=-.4;light.shadow.camera.right=.4;light.shadow.camera.top=.4;light.shadow.camera.bottom=-.4;light.shadow.camera.near=.01;light.shadow.camera.far=2;light.shadow.bias=-.0001;scene.add(light);const fill=new THREE.DirectionalLight(0xdceaff,1.5);fill.position.set(.3,.2,-.2);scene.add(fill);
const ground=new THREE.Mesh(new THREE.PlaneGeometry(4,4),new THREE.MeshStandardMaterial({color:'#e9e5dc',roughness:.32,metalness:.08}));ground.rotation.x=-Math.PI/2;ground.position.y=-.001;ground.receiveShadow=true;scene.add(ground);
const woodCanvas=document.createElement('canvas');woodCanvas.width=512;woodCanvas.height=512;const woodCtx=woodCanvas.getContext('2d');const pixels=woodCtx.createImageData(512,512);
for(let y=0;y<512;y++)for(let x=0;x<512;x++){const w=x+7*Math.sin(y*.012)+3*Math.sin(y*.033);const grain=.5+.26*Math.sin(w*.27)+.13*Math.sin(w*.89)+.08*Math.sin(w*2.31+y*.013);const k=(y*512+x)*4;pixels.data[k]=110+grain*70;pixels.data[k+1]=66+grain*58;pixels.data[k+2]=33+grain*35;pixels.data[k+3]=255}woodCtx.putImageData(pixels,0,0);
const woodTexture=new THREE.CanvasTexture(woodCanvas);woodTexture.colorSpace=THREE.SRGBColorSpace;woodTexture.wrapS=woodTexture.wrapT=THREE.RepeatWrapping;woodTexture.repeat.set(2,1);
const state={product:'both',view:'all',color:1,body:'glass',cap:'original',metal:'gold',finish:1,light:'studio'};
const productNames={both:'两款同览',chain:'双柱链环款',hat:'僧帽款'};
const colorNames=['','深海蓝','宝蓝','藏红'];
const capNames={original:'原稿材质',gold:'香槟金',silver:'拉丝银',black:'曜石黑',white:'瓷白',wood:'木色'};
let model,roots={},bodies=[],caps=[],metals=[],labels=[],packagePrint=[],packageSides=[];
const packageTextures={},ink=new THREE.Color('#03162e');
controls.minDistance=.12;controls.maxDistance=1.5;
function active(group,value){$(group).querySelectorAll('button').forEach(b=>{const selected=Object.values(b.dataset).includes(String(value));b.classList.toggle('active',selected);b.setAttribute('aria-pressed',String(selected))})}
function summary(){$('#color-name').textContent=colorNames[state.color];$('#summary').textContent=`${productNames[state.product]} · ${colorNames[state.color]} · ${state.body==='glass'?'通透玻璃':'白色陶瓷'} · ${capNames[state.cap]}`;$('#cap-note').textContent=state.product==='chain'?'材质仅作用于右侧旋盖，左侧固定柱与链环保持独立。':state.product==='hat'?'材质仅作用于瓶领内的圆柱旋盖，外侧瓶领保持独立。':'材质仅作用于两款的可旋瓶盖，固定柱、链环与瓶领保持独立。'}
function resetCamera(){
 const both=state.product==='both',box=state.view==='box',cap=state.view==='cap';
 const tx=box?-.15:state.view==='all'?(both?-.035:state.product==='chain'?-.0925:-.0375):both?.02:state.product==='chain'?-.035:.075;
 const width=box?.12:state.view==='all'?(both?.36:state.product==='chain'?.24:.34):both?.23:.13;
 const distance=cap?Math.max(.27,(both?.12:.06)/(Math.tan(Math.PI/11.25)*camera.aspect)):Math.max(camera.aspect<1?.53:.46,width*.57/(Math.tan(Math.PI/11.25)*camera.aspect));
 controls.target.set(tx,cap?.14:.087,0);camera.position.set(tx+distance*.12,cap?.14+distance*.65:.087+distance*.15,distance);controls.update();
}
function visibility(){if(!model)return;roots.chain.visible=state.product!=='hat'&&state.view!=='box';roots.hat.visible=state.product!=='chain'&&state.view!=='box';roots.package.visible=state.view==='all'||state.view==='box';resetCamera();summary()}
function recolorLabel(m){m.onBeforeCompile=shader=>{shader.uniforms.labelInk={value:ink};shader.fragmentShader='uniform vec3 labelInk;\n'+shader.fragmentShader;shader.fragmentShader=shader.fragmentShader.replace('#include <map_fragment>',`#include <map_fragment>
 float blueInk=smoothstep(0.12,0.42,(diffuseColor.b-max(diffuseColor.r,diffuseColor.g))/max(diffuseColor.b,0.001));
 diffuseColor.rgb=mix(diffuseColor.rgb,labelInk*clamp(diffuseColor.b/0.027,0.6,1.5),blueInk);
 `)};m.customProgramCacheKey=()=> 'dec05-label';m.needsUpdate=true}
async function loadPackage(i){if(packageTextures[i])return packageTextures[i];const tl=new THREE.TextureLoader();const ts=await Promise.all(['','-orm','-normal'].map((suffix,j)=>tl.loadAsync(`./assets/package-${i}${j===0?'-dec05':suffix}${mobile?'-mobile.png':'.webp'}`)));ts.forEach((t,j)=>{t.flipY=false;t.colorSpace=j===0?THREE.SRGBColorSpace:THREE.NoColorSpace;t.anisotropy=mobile?2:renderer.capabilities.getMaxAnisotropy()});return packageTextures[i]=ts}
async function applyColor(i){state.color=Number(i);ink.set({1:'#03162e',2:'#061d52',3:'#97051c'}[i]);packageSides.forEach(m=>m.color.copy(ink));summary();try{const ts=await loadPackage(i);if(state.color!==Number(i))return;packagePrint.forEach(m=>{ts.forEach(t=>t.channel=m.userData.uvChannel);m.map=ts[0];m.metalnessMap=m.roughnessMap=ts[1];m.normalMap=ts[2];m.needsUpdate=true})}catch(e){$('#notice').textContent='包装贴图加载失败，请重新选择颜色重试。';console.error(e)}}
function applyBody(){bodies.forEach(m=>{const g=state.body==='glass';m.color.set(g?'#ffffff':'#fffaf1');m.side=THREE.FrontSide;m.metalness=0;m.roughness=g?.06:.24;m.transmission=g?1:0;m.thickness=g?.003:0;m.ior=1.52;m.attenuationColor.set('#bdd4c7');m.attenuationDistance=.5;m.envMapIntensity=g?.9:1;m.clearcoat=g?0:1;m.clearcoatRoughness=.12;m.needsUpdate=true});summary()}
function applyCap(){caps.forEach(m=>{if(state.cap==='original'){m.color.copy(m.userData.originalColor);m.metalness=m.userData.originalMetal;m.roughness=m.userData.originalRough;m.map=null;}else{const k=state.cap;m.map=k==='wood'?woodTexture:null;m.color.set({gold:'#cbbb8c',silver:'#d5d8dd',black:'#151719',white:'#fffaf1',wood:'#ffffff'}[k]);m.metalness=['gold','silver'].includes(k)?.88:0;m.roughness=k==='wood'?.43:.25}m.needsUpdate=true});summary()}
function applyMetal(){metals.forEach(m=>{m.anisotropy=0;m.color.set(state.metal==='gold'?'#cbbb8c':'#d5d8dd');m.metalness=.88;m.roughness=.3});summary()}
const draco=new DRACOLoader().setDecoderPath('./vendor/draco/').setDecoderConfig({type:'wasm'}).setWorkerLimit(mobile?1:2);
const loader=new GLTFLoader().setDRACOLoader(draco);
async function loadModel(){
 if(!mobile)return loader.loadAsync('./assets/bottles-dec05.glb',e=>{if(e.total)$('#loading').textContent=`正在下载模型 ${Math.round(e.loaded/e.total*100)}%`});
 const buffer=await downloadModel(mobileManifest,{onProgress:(loaded,total,retrying)=>{$('#loading').textContent=`正在下载模型 ${Math.round(loaded/total*100)}%${retrying?' · 连接中断，自动重试中…':''}`}});
 $('#loading').textContent='下载完成，正在生成三维模型…';
 return loader.parseAsync(buffer,'./assets/');
}
loadModel().then(async g=>{
 model=g.scene;scene.add(model);['chain','hat','package'].forEach(k=>roots[k]=model.getObjectByName(k));roots.chain.rotation.y=-Math.PI/2;roots.hat.rotation.y=-Math.PI/2;
 model.traverse(o=>{if(!o.isMesh)return;o.castShadow=true;let p=o;while(p&&!p.userData.role)p=p.parent;const role=p?.userData.role;
 const ms=Array.isArray(o.material)?o.material:[o.material];const copies=ms.map(original=>{let m=original.clone();
 if(role==='body'){if(!m.isMeshPhysicalMaterial)m=new THREE.MeshPhysicalMaterial({color:'#ffffff',transmission:1});bodies.push(m)}
 else if(role==='cap'){m.userData={originalColor:m.color.clone(),originalMetal:m.metalness,originalRough:m.roughness};caps.push(m);const a=o.geometry.attributes.position;const uv=new Float32Array(a.count*2);o.geometry.computeBoundingBox();const b=o.geometry.boundingBox;for(let i=0;i<a.count;i++){uv[i*2]=Math.atan2(a.getY(i),a.getX(i))/(2*Math.PI)+.5;uv[i*2+1]=(a.getZ(i)-b.min.z)/Math.max(.0001,b.max.z-b.min.z)}o.geometry.setAttribute('uv',new THREE.BufferAttribute(uv,2))}
 else if(role==='label'){o.scale.x=1.055;o.scale.z=1.055;labels.push(m);m.alphaTest=.45;m.transparent=true;o.renderOrder=3;m.side=THREE.FrontSide;m.metalness=1;m.roughness=1;recolorLabel(m)}
 else if(m.name.includes('原稿印刷')){m.userData.uvChannel=m.map?.channel||0;packagePrint.push(m);m.metalness=1;m.roughness=1}
 else if(m.name.includes('藏蓝包纸'))packageSides.push(m);
 else if(/香槟金|保留光面|编织|拉丝银/.test(m.name))metals.push(m);
 if(m.map)m.map.anisotropy=mobile?2:renderer.capabilities.getMaxAnisotropy();return m});o.material=Array.isArray(o.material)?copies:copies[0];
 });applyBody();applyMetal();applyCap();visibility();$('#loading').hidden=true;window.showroomReady=true;draco.dispose();applyColor(state.color);
}).catch(e=>{draco.dispose();window.showroomFailure(e,'model');console.error(e)});
function bind(id,key,fn){$(id).onclick=e=>{const b=e.target.closest('button');if(!b)return;state[key]=b.dataset[key];active(id,state[key]);fn(state[key])}}
bind('#products','product',visibility);bind('#view','view',visibility);bind('#colors','color',applyColor);bind('#body-material','body',applyBody);bind('#caps','cap',applyCap);bind('#metals','metal',applyMetal);
bind('#finish','finish',v=>{labels.forEach(m=>m.roughness=Number(v));summary()});
bind('#lighting','light',v=>{scene.background.set(v==='dark'?'#26313e':v==='warm'?'#e9ddc8':'#e9e5dc');ground.material.color.copy(scene.background);document.body.classList.toggle('dark',v==='dark');light.color.set(v==='warm'?0xffcf8b:0xffefdc);renderer.toneMappingExposure=v==='dark'?.95:1.2});
$('#rotate').onclick=()=>{controls.autoRotate=!controls.autoRotate;$('#rotate').classList.toggle('active',controls.autoRotate);$('#rotate').setAttribute('aria-pressed',String(controls.autoRotate))};$('#reset').onclick=resetCamera;
$('#fullscreen').onclick=async()=>{try{if(document.fullscreenElement)await document.exitFullscreen();else await document.documentElement.requestFullscreen()}catch{$('#notice').textContent='请在独立浏览器中使用全屏。'}};
$('#restore').onclick=()=>{['#products','#colors','#body-material','#finish','#metals','#caps','#view','#lighting'].forEach(id=>$(id).querySelector('button').click());controls.autoRotate=false;$('#rotate').classList.remove('active');$('#rotate').setAttribute('aria-pressed','false');$('#notice').textContent='已恢复初始方案'};
$('#save').onclick=()=>{if(!model){$('#notice').textContent='请等待模型加载完成';return}renderer.render(scene,camera);const a=document.createElement('a');a.download=`扎日藏白酒-${productNames[state.product]}-${colorNames[state.color]}.png`;a.href=renderer.domElement.toDataURL('image/png');a.click();$('#notice').textContent='方案图片已导出'};
renderer.domElement.addEventListener('webglcontextlost',e=>{e.preventDefault();renderer.setAnimationLoop(null);window.showroomFailure(new Error('手机图形资源不足'),'graphics')});
new ResizeObserver(()=>{const w=host.clientWidth,h=host.clientHeight;renderer.setSize(w,h);camera.aspect=w/h;camera.updateProjectionMatrix();resetCamera()}).observe(host);resetCamera();summary();renderer.setAnimationLoop(()=>{controls.update();renderer.render(scene,camera)});





