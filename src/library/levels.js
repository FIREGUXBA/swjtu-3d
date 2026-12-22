import {makeWorld} from '../kit.js'
import {hallHalfWidth} from './layout.js'
import {libraryLocal,libraryScale} from './placement.js'

// Only the central terrace has overlapping walkable decks. Use the same
// collision grids and capsule padding as the campus, one grid per level.
const terraces=new WeakMap()

export function registerDecks(kit,mid,height){
  const lower=makeWorld(),upper=makeWorld()
  kit.floor(height,[-hallHalfWidth,0,hallHalfWidth,13])
  terraces.set(kit.group,{mid,height,lower,upper})
  return {below:lower.obstruct,above:upper.obstruct}
}

export function libraryNavigation(scene,world){
  const decks=terraces.get(scene.getObjectByName('图书馆'))
  if(!decks)return world
  const {height,mid,lower,upper}=decks
  return {
    height(x,z,from){
      const h=height(...libraryLocal(x,z),from==null?undefined:from/libraryScale)
      return h==null?world.height(x,z,from):h*libraryScale
    },
    blocked(x,z,feet){
      if(world.blocked(x,z,feet))return true
      const [u,v]=libraryLocal(x,z)
      if(Math.abs(u)>hallHalfWidth+.5||v<-.5||v>13)return false
      const grid=(feet??world.height(x,z))<mid*libraryScale?lower:upper
      return grid.blocked(u,v)
    }
  }
}
