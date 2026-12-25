import * as T from 'three';
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
const get=id=>document.getElementById(id);
const canvas=get('gl'), flat=get('flat'), bar=get('bar'), act=get('action');
const fmt=n=>n.toString().padStart(2,'0');
const stories=[
  '想着目的地，推开门就能到达。',
  '戴在头顶，螺旋桨一转，就能飞上天空。',
  '从书桌抽屉出发，坐上它去往过去或未来。',
  '用灯光照一照，眼前的东西就会缩小。',
  '把手伸进炮筒，喊一声“砰”，就能发射压缩空气。',
  '把想记住的内容印在面包上，吃下去就能记住。',
  '吃下一块，就能听懂对方的话，也能让对方听懂你。',
  '把物品包起来，一面让时间前进，另一面让时间倒流。',
  '把圆环贴在墙上，环里就会出现一条能穿过去的通道。',
  '拿起听筒，说出一个假设，就能走进那个假想世界。'
];
let renderer, orbit, current=-1, model, mixer, clip, position=0, url;
let playing=false, ready=false, start=0, ticket=0, generation=0, continuing=false;
const seek=get('seek'), list=get('playlist');
const scene=new T.Scene(), loader=new GLTFLoader(), camera=new T.OrthographicCamera(-2,2,2,-2,.003,150);
const group=new T.Group();
scene.add(group);
const center=new T.Vector3(), basis=new T.Quaternion();
const light=(x,y,z,energy,color)=>{
  const l=new T.DirectionalLight(color,energy);
  l.position.set(x,y,z);
  camera.add(l);
};
try{
  renderer=new T.WebGLRenderer({canvas,antialias:true,alpha:true,preserveDrawingBuffer:false});
  renderer.setPixelRatio(Math.min(window.devicePixelRatio,2));
  renderer.toneMapping=T.NeutralToneMapping;
  renderer.toneMappingExposure=.99;
  const room=new RoomEnvironment(),gen=new T.PMREMGenerator(renderer);
  scene.environment=gen.fromScene(room,.04).texture;
  scene.environmentIntensity=.54;
  gen.dispose();room.dispose();
  scene.add(camera);
  light(-3,4,4,2.0,0xfff6eb);
  light(4,1,2,.65,0xe5f7ff);
  light(1,3,-4,2.25,0xffffef);
  scene.add(new T.HemisphereLight(0xfffaff,0xffeee8,.6));
  orbit=new OrbitControls(camera,canvas);
  orbit.enablePan=false;
  orbit.rotateSpeed=.73;
  orbit.minZoom=.50;orbit.maxZoom=4.5;
  orbit.addEventListener('change',()=>{if(ready) renderer.render(scene,camera)});
}catch(error){
  renderer=null;canvas.hidden=true;
  document.querySelector('.controller').hidden=true;
  get('timebar').textContent='当前浏览器不支持 WebGL 2，可观看包内的 MP4。';get('hint').hidden=true;
}
// The GLB root stays in local metres. Fit the preview to the whole action,
// without changing the user's chosen orbit or zoom when seeking.
function resize(){
  if(!model||!renderer||!ready)return;
  const w=canvas.clientWidth,h=canvas.clientHeight;
  if(!w||!h)return;
  renderer.setSize(w,h,false);
  pose(position);
}
function pose(t){
  const item=catalog[current];
  position=Math.max(0,Math.min(item.seconds,t));
  clip.time=position;
  mixer.update(0);
  const f=Math.min(position*30,150), i=Math.floor(f);
  const a=item.fit[i], b=item.fit[Math.min(150,i+1)];
  const [x,y,z,w,h]=a.map((v,j)=>v+(b[j]-v)*(f-i));
  group.position.copy(center.set(x,y,z).applyQuaternion(basis)).negate();
  const ratio=canvas.clientWidth/canvas.clientHeight;
  const height=Math.max(h/.81,w/(ratio*.84));
  camera.left=-height*ratio/2;
  camera.right=-camera.left;
  camera.top=height/2;
  camera.bottom=-camera.top;
  camera.updateProjectionMatrix();
  seek.value=position;
  seek.style.setProperty('--done',100*position/item.seconds+'%');
  get('clock').textContent=position.toFixed(1)+' / '+item.seconds.toFixed(1)+' 秒';
  renderer.render(scene,camera);
}
function label(){
  get('actionLabel').textContent=playing?'暂停':position>=5?'再看一次':position>.001?'继续播放':catalog[current].label;
  get('playIcon').setAttribute('d',playing?'M2 2H6V14H2ZM10 2H14V14H10Z':'M3 1L15 8L3 15Z');
}
function pause(){
  cancelAnimationFrame(ticket);
  playing=false;
  label();
}
function tick(now){
  if(!ready||!playing)return;
  pose(Math.max(0,now-start)/1000);
  if(position>=5){
    pause();
    if(continuing)select((current+1)%catalog.length,true);
  }else ticket=requestAnimationFrame(tick);
}
function play(){
  if(playing||!ready)return;
  if(position>=5)pose(0);
  start=performance.now()-position*1000;
  playing=true;label();ticket=requestAnimationFrame(tick);
}
function reset(){
  if(!model||!renderer)return;
  pause();
  ready=false;
  camera.position.set(...catalog[current].view).normalize().multiplyScalar(12);
  camera.zoom=1;
  orbit.target.set(0,0,0);
  orbit.update();basis.copy(camera.quaternion);
  ready=true;
  position=0;resize();label();
}
act.onclick=()=>playing?pause():play();
seek.oninput=()=>{if(!ready)return;pause();pose(+seek.value);label()};
list.onclick=()=>{
  continuing=!continuing;
  list.setAttribute('aria-pressed',String(continuing));
  if(continuing)play();
};
get('reset').onclick=reset;
const packs=[];
async function select(i,run=true){
  const currentLoad=++generation;
  current=i;pause();ready=false;
  act.disabled=seek.disabled=get('reset').disabled=true;
  const item=catalog[i];
  const tiles=[...bar.children];
  tiles.forEach((el,k)=>el.setAttribute('aria-pressed',String(i===k)));
  tiles[i].scrollIntoView({block:'nearest',inline:'nearest'});
  get('number').textContent='No. '+fmt(i+1);
  get('title').textContent=item.name;
  get('title').classList.toggle('long',item.name.length>4);
  get('story').textContent=stories[i];
  get('size').textContent='宽 × 高 × 深　'+item.size_m.map(v=>Number((v*100).toFixed(1))).join(' × ')+' cm';
  flat.src=item.thumb;flat.alt=item.name;flat.hidden=false;
  canvas.style.visibility='hidden';
  if(url)URL.revokeObjectURL(url);
  const data=Uint8Array.from(atob(item.data),c=>c.charCodeAt(0));
  url=URL.createObjectURL(new Blob([data],{type:'model/gltf-binary'}));
  get('download').href=url;get('download').download=item.id+'_use.glb';
  if(!renderer)return;
  const pack=await(packs[i]??=loader.parseAsync(data.buffer,''));
  if(currentLoad!==generation)return;
  group.clear();
  model=pack.scene;group.add(model);
  mixer=new T.AnimationMixer(model);
  clip=mixer.clipAction(T.AnimationClip.findByName(pack.animations,'Use'));
  clip.play();clip.paused=true;clip.clampWhenFinished=true;clip.setLoop(T.LoopOnce,1);
  reset();
  act.disabled=seek.disabled=get('reset').disabled=false;
  flat.hidden=true;canvas.style.visibility='visible';
  if(run)play();
}
catalog.forEach((item,i)=>{
  const button=document.createElement('button');
  button.className='tile';
  const img=document.createElement('img');img.src=item.thumb;img.alt='';button.append(img,item.name);
  button.addEventListener('click',()=>select(i));
  bar.append(button);
});
get('next').onclick=()=>select((current+1)%catalog.length);
get('prev').onclick=()=>select((current+catalog.length-1)%catalog.length);
addEventListener('keydown',e=>{
  if(e.altKey||e.metaKey||e.ctrlKey||e.target===seek)return;
  if(e.key==='ArrowRight')get('next').click();
  if(e.key==='ArrowLeft')get('prev').click();
  if(e.code==='Space'&&e.target===document.body){e.preventDefault();act.click()}
});
document.addEventListener('visibilitychange',()=>{if(document.hidden&&playing)pause()});
new ResizeObserver(resize).observe(canvas);
select(0,!matchMedia('(prefers-reduced-motion: reduce)').matches);
