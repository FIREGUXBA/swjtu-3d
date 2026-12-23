import {Box3,StaticDrawUsage} from 'three'
import {libraryInverse,libraryLocal,libraryScale} from './placement.js'

// Below the reading-room floor the lobby base and the opaque ground-floor
// wings span the section at Z=-8. Only skip the water pass if *all four*
// corner rays cross that span. Any sideways view, higher eye or view back
// towards the south pond immediately falls back to normal water visibility.
export function lakeBehindEntrance(camera){
  const m=camera.matrixWorld.elements,p=camera.projectionMatrix.elements
  const [x,z]=libraryLocal(m[12],m[14]),y=m[13]/libraryScale
  if(!camera.isPerspectiveCamera||Math.abs(x)>12||z< -78||z> -28||y>3.38||y<.2||p[8]||p[9])return false
  for(let i=-1;i<=1;i+=2)for(let j=-1;j<=1;j+=2){
    const u=i/p[0],v=j/p[5]
    const a=m[0]*u+m[4]*v-m[8],b=m[2]*u+m[6]*v-m[10],inv=libraryInverse.elements
    const dx=inv[0]*a+inv[8]*b,dz=inv[2]*a+inv[10]*b
    if(dz<=0||Math.abs(x+dx*(-8-z)/dz)>39)return false
  }
  return true
}

// From the lake the two solid wings hide much of the far campus. Project
// complete, static bounds onto the cross section at Z=0. Keep the centre
// clear for the transparent reading room and views through both doors.
export function libraryOcclusion(scene){
  scene.updateMatrixWorld(true)
  const candidates=[],hidden=[],details=[],omitted=[],nearEntrance=[]
  for(const area of scene.children){
    if(area.name==='3 教')nearEntrance.push(area)
    if(area.userData.dynamic||area.name==='图书馆')continue
    for(const mesh of area.isGroup?area.children:[area]){
      if(!mesh.isMesh||mesh.isSkinnedMesh||mesh.isInstancedMesh&&mesh.instanceMatrix.usage!==StaticDrawUsage)continue
      if(mesh.material.userData.ground)nearEntrance.push(mesh)
      const box=new Box3().setFromObject(mesh),{min,max}=box
      if(box.isEmpty())continue
      if(!mesh.isInstancedMesh){
        const local=box.clone().applyMatrix4(libraryInverse)
        if(local.max.z< -32)candidates.push({mesh,min:local.min,max:local.max})
      }
      // Keep the skyline. Flat tree shadows, narrow trunks and small signs
      // cease to contribute useful detail through the distant ripples.
      const height=max.y-min.y
      const range=height<.1?16:height<3?80:height<7?130:height<14?260:Infinity
      if(Number.isFinite(range))details.push({mesh,box,range})
    }
  }
  function hide(eye){
    const [x,z]=libraryLocal(eye.x,eye.z),y=eye.y/libraryScale
    if(z<3||z>118||Math.abs(x)>73||y>21)return
    for(const {mesh,min,max} of candidates){
      if(!mesh.visible)continue
      const near=z/(z-max.z),far=z/(z-min.z)
      const left=x+(min.x-x)*(min.x<x?near:far)
      const right=x+(max.x-x)*(max.x>x?near:far)
      if(left< -46||right>42)continue
      const top=y+(max.y-y)*(max.y>y?near:far)
      if(top>13.6||(top>2.2&&left<10.5&&right> -10.5))continue
      mesh.visible=false;hidden.push(mesh)
    }
  }
  function restore(){
    for(const mesh of hidden)mesh.visible=true
    hidden.length=0
  }
  function restoreMirror(){
    for(const mesh of omitted)mesh.visible=true
    omitted.length=0
  }
  function filterMirror(eye,distantLake){
    // The entrance is behind the reflected sightline. Flat paving faces away
    // from the submerged mirror camera and cannot contribute to the image.
    if(distantLake)for(const mesh of nearEntrance){
      if(mesh.visible){mesh.visible=false;omitted.push(mesh)}
    }
    for(const {mesh,box,range} of details){
      if(!mesh.visible||box.distanceToPoint(eye)<=range)continue
      mesh.visible=false;omitted.push(mesh)
    }
    return restoreMirror
  }
  return {hide,restore,filterMirror,atriumMirror:eye=>filterMirror(eye,true)}
}
