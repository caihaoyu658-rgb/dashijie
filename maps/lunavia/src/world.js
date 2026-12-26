import {apartments} from './apartments.js'
import {surfaceAt} from './surface.js'
import * as T from 'three'
import { batch, lighting, sky } from './graphics.js'
import { river } from './river.js'
import { landscape } from './landscape.js'
import { landmarks } from './landmarks.js'
import { houses } from './houses.js'
import { bridges } from './bridges.js'

export function createWorld(renderer) {
  const scene=new T.Scene()
  sky(scene)
  const {glow,finish}=lighting(scene)
  const props=[]
  const plots=landscape(scene,glow,props)
  const towers=landmarks(scene,glow)
  const exteriors=houses(scene,plots,glow)
  const rooms=apartments(scene,plots)
  const traffic=bridges(scene,glow)
  batch(scene)
  finish()
  const surface=river(scene,renderer)
  return {scene,plots,props,towers,surfaceAt,update(camera,t,changed){
    if(changed){rooms(camera);exteriors?.(camera)}
    traffic(t)
    surface(camera,t,changed)
  }}
}
