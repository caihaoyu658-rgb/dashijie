import * as T from 'three'

// Each texel carries one floor's switch state. Both the outside reveals
// and the indoor furniture see it, even after a room is unloaded/rebuilt.
const table=new Uint8Array(128*8).fill(255)
export const switches=new T.DataTexture(table,128,8,T.RedFormat)
switches.needsUpdate=true
export const address=(house,floor)=>128*floor+house.index
export function lit(h,f){return table[address(h,f)]>0}
export function toggleRoom(h,f){
  table[address(h,f)]=lit(h,f)?0:255
  switches.needsUpdate=true
}
export const roomLighting=/* glsl */`
  uniform sampler2D switches;
  varying float powerLevel;
  // The low four bits are the finish code. Room ID occupies the high bits.
  float withLight(float code){
    float id=floor(code/16.);
    vec2 p=vec2(mod(id,128.),floor(id/128.));
    powerLevel=texture2D(switches,(p+.5)/vec2(128.,8.)).r;
    return mod(code,16.);
  }
`
