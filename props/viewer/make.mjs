import { build } from 'esbuild';
import {execFileSync} from 'node:child_process';
import valid from 'gltf-validator'
import fs from 'node:fs'
import {GLTFLoader} from 'three/addons/loaders/GLTFLoader.js';
import { AnimationMixer, LoopOnce, Box3, Vector3, Matrix4 } from 'three';
import assert from 'node:assert/strict';
global.self=globalThis;global.createImageBitmap=async blob=>({width:512,height:512,close(){}});
const dir='../';
const rows=JSON.parse(fs.readFileSync(dir+'actions.json'));
const frames={};
let nerr=0;
for(const item of rows){
  const raw=fs.readFileSync(dir+item.glb);
  const r=await valid.validateBytes(new Uint8Array(raw),{uri:item.glb});
  const is=r.issues;
  if(is.numErrors+is.numWarnings)console.log(is.messages.filter(x=>x.severity<=1).slice(0,3))
  const {scene,animations}=await new GLTFLoader().parseAsync(raw.buffer.slice(raw.byteOffset,raw.byteOffset+raw.byteLength),'');
  assert.equal(animations.length,1);assert.equal(animations[0].name,'Use');
  const clip=animations[0];
  assert.equal(clip.duration,5)
  const mixer=new AnimationMixer(scene);
  const action=mixer.clipAction(clip);
  action.setLoop(LoopOnce,1);action.clampWhenFinished=true;action.play();
  const bounds=new Box3(),point=new Vector3();
  const forward=new Vector3(...item.view).normalize(),right=new Vector3().crossVectors(new Vector3(0,1,0),forward).normalize(), up=new Vector3().crossVectors(forward,right).normalize();
  const view=new Matrix4().makeBasis(right,up,forward).transpose();
  const mat=new Matrix4();
  const f=[];
  for(let i=0;i<=150;i++){
    mixer.setTime(i/30);
    scene.updateMatrixWorld();
    const box=new Box3();
    scene.traverse(o=>{
      if(!o.isMesh)return;
      const pos=o.geometry.attributes.position;
      mat.multiplyMatrices(view,o.matrixWorld);
      if(mat.getMaxScaleOnAxis()<.001)return;
      for(let j=0;j<pos.count;j++){
        if(o.morphTargetInfluences) o.getVertexPosition(j,point); else point.fromBufferAttribute(pos,j);
        box.expandByPoint(point.applyMatrix4(mat));
      }
    });
    if(box.isEmpty()){f.push(null);continue;}
    assert(Number.isFinite(box.min.x+box.max.y));
    bounds.union(box);f.push([...box.min,...box.max]);
  }
  const fixed=box=>box.getSize(new Vector3()).toArray().map(x=>+x.toFixed(3));
  console.log(item.id, 'errors',is.numErrors,'warnings',is.numWarnings,'channels',clip.tracks.length, 'bbox',fixed(bounds),'empty',f.filter(x=>!x).length);
  nerr+=is.numErrors+is.numWarnings;
  frames[item.id]=f;
}
assert(!nerr)

// A moving window of projected bounds guides the camera. Always include
// the current frame and ease out from the model's original framing.
function fitFrames(all){
  const envelope=all.map((v,i)=>{
    const window=all.slice(Math.max(0,i-24),i+40);
    const lo=[0,1,2].map(j=>Math.min(...window.map(f=>f[j])));
    const hi=[3,4,5].map(j=>Math.max(...window.map(f=>f[j])));
    return lo.map((x,j)=>(x+hi[j])/2).concat(hi[0]-lo[0],hi[1]-lo[1]);
  });
  const start=all[0];
  const first=[0,1,2].map(j=>(start[j]+start[j+3])/2).concat(start[3]-start[0],start[4]-start[1]);
  return all.map((b,i)=>{
    const win=envelope.slice(Math.max(i-12,0),i+13);
    const q=Math.min(i/13,1), t=q*q*(3-2*q);
    const fit=first.map((v,j)=>v*(1-t)+t*win.reduce((sum,it)=>sum+it[j],0)/win.length);
    for(let k=0;k<2;k++){
      fit[3+k]=Math.max(fit[3+k],2*Math.max(b[k+3]-fit[k],fit[k]-b[k]));
    }
    return fit.map(x=>+x.toFixed(5));
  });
}
const base=JSON.parse(fs.readFileSync(dir+'catalog.json'));
for(const item of rows){
  const original=base.find(o=>o.id===item.id);
  item.size_m=original.size_m;
  item.fit=fitFrames(frames[item.id]);
  item.data=fs.readFileSync(dir+item.glb).toString('base64');
  item.thumb='data:image/webp;base64,'+execFileSync('convert',[dir+original.icon,'-resize','360x360','-strip','-quality','91','webp:-']).toString('base64');
}
const {outputFiles}=await build({bundle:true,entryPoints:['main.js'],minify:true,write:false,target:'es2021',legalComments:'none'});
const license=fs.readFileSync('node_modules/three/LICENSE','utf8');
const html=fs.readFileSync('page.html','utf8').replace('__CATALOG__',()=>JSON.stringify(rows)).replace('__CODE__',()=>('/* '+license+'*/\n'+outputFiles[0].text.replaceAll('</script','<\\/script')));
fs.writeFileSync(process.argv[2]||'../props-use.html',html);
