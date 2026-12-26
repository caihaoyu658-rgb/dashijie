import {coast, height, islandAxis, islandWidth} from './landscape.js'
import {deck, foot, sidewalk as curb} from './bridges.js'

// Broad physical surface for other scene modules. This intentionally ignores
// railings, walls, furniture, stairs, decorative geometry and distant scenery.
export function surfaceAt(x,z){
  const ax=Math.abs(x),az=Math.abs(z)
  if(ax>204||z< -192||z>166)return null
  if(ax<=102&&Math.abs(z-96)<=7.49){
    const sidewalk=Math.abs(z-96)>4.5
    return {kind:sidewalk?'sidewalk':'road',y:deck(x)+(sidewalk?curb(x):0)}
  }
  if(ax>=44&&ax<=91&&az<=2.49)return {kind:'footbridge',y:foot(ax-67.5)-.005}
  if(az<=78&&Math.abs(x-islandAxis(z))<=islandWidth(z))return {kind:'island',y:2.5}
  if(x<=coast(z,-1)||x>=coast(z,1))return {kind:'bank',y:height(x,z)}
  return {kind:'water',y:0}
}
