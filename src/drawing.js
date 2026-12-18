import * as T from 'three'

// The drafting view shares all the world transforms and uses the building faces
// to hide edges on the far side. Extract creases lazily, leaving normal visits cheap.
export function drawing(scene){
  const draft=new T.Scene()
  draft.background=new T.Color('#0a1b28')
  draft.fog=new T.FogExp2('#0b1f2a',.004)
  const body=new T.MeshBasicMaterial({color:'#153549',side:T.DoubleSide,polygonOffset:true,polygonOffsetFactor:1,polygonOffsetUnits:2})
  const ink=new T.LineBasicMaterial({color:'#86d7ec',transparent:true,opacity:.79,depthWrite:false})
  const dim=new T.LineBasicMaterial({color:'#46859a',transparent:true,opacity:.66,depthWrite:false})
  const grid=new T.GridHelper(1650,330,'#325467','#1b394c')
  grid.position.y=-.062
  draft.add(grid)
  let built=false,visible=false
  function toggle(){
    if(!built){
      scene.updateMatrixWorld(true)
      for(const area of scene.children){
        if(!area.isGroup||area.name==='远景'||area.userData.dynamic)continue
        const lines=area.name==='道路与绿化'?dim:ink
        for(const m of area.children){
          if(!m.isMesh||m.material.transparent||m.material.alphaTest)continue
          const solid=new T.Mesh(m.geometry,body)
          solid.matrix.copy(m.matrixWorld)
          solid.matrixAutoUpdate=false
          const edges=new T.LineSegments(new T.EdgesGeometry(m.geometry,20),lines)
          solid.add(edges)
          draft.add(solid)
        }
      }
      built=true
    }
    visible=!visible
    return visible
  }
  function view(camera) {
    if(!visible) return scene
    draft.fog.density=.0032/(1+Math.max(0,camera.position.y-40)*.008)
    return draft
  }
  return {toggle,view,get visible(){return visible}}
}
