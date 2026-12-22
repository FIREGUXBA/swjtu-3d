import assert from 'node:assert/strict'
import * as T from 'three'
import {straighten} from '../../src/ground-lines.js'
import {soften,groundTools,pavingCoverage} from '../../src/ground.js'
import {joinPaving} from '../../src/paving.js'
import {partition} from '../../src/partition.js'
import {collectPlan} from '../../src/road-plan.js'
import {makeWorld} from '../../src/kit.js'
import {METRES} from '../../src/scale.js'

const line=[[0,0,4],[2,.04,5],[5,0,5],[9,.04,4],[10,0,4]]
const fit=straighten(line,.1,p=>p===line[3])
assert.deepEqual(fit[1],[2,2/9*.04,5])
assert.equal(fit[3],line[3])
assert.equal(line[1][1],.04)
const arc=soften([[0,0],[6,0],[6,0],[6,6]],2)
assert.deepEqual(arc[0],[0,0]);assert.deepEqual(arc.at(-1),[6,6])
assert(arc.length>4)
for(const [x,z] of arc.slice(1,-1))assert(Math.abs(Math.hypot(x-4,z-2)-2)<1e-9)

// Two abutting fields, a clipped sliver and a deliberate hole. The narrow
// strip along the top is long enough to be a real border.
const scene=new T.Scene(),kit=makeWorld(scene).kit(),{area}=groundTools(kit)
function finish(ground){
  const material=new T.MeshStandardMaterial()
  material.userData={ground,tile:1}
  return material
}
const road=finish('road'),stone=finish('stone'),brick=finish('brick')
area([[0,0],[6,0],[6,6],[0,6]],road,0,[[1,1],[2,1],[2,2],[1,2]]).userData.surface={role:'internal'}
area([[6,0],[8,0],[8,6],[6,6],[6,3]],stone,0).userData.surface={role:'plaza'}
area([[0,6],[8,6],[8,6.04],[0,6.04]],brick,0).userData.surface={role:'inlay'}
area([[3,3],[3.04,3],[3.04,3.04],[3,3.04]],stone,.01).userData.surface={role:'plaza'}
kit.finish()
joinPaving(scene,kit.group)
const covers=m=>pavingCoverage(kit.group.children.filter(o=>o.material===m))
assert(!pavingCoverage(kit.group.children)(1.5,1.5))
assert(covers(road)(3.02,3.02)&&!covers(stone)(3.02,3.02))
assert(covers(brick)(4,6.02))
assert(covers(stone)(6.001,3)&&covers(road)(5.999,3))

// A trapped strip of unassigned terrain closes up. The same outline as a bed stays planted.
{
  const strip=[[1,1],[1.4,1],[1.4,5],[1,5]]
  const court={role:'plaza',material:stone,rings:[[[0,0],[6,0],[6,6],[0,6]],strip]}
  for(const role of ['terrain','green','island']){
    const soil={role,material:finish('lawn'),rings:[strip]}
    const {faces}=partition([court,soil],active=>[...active][0])
    assert.equal(faces.some(f=>f.source===soil),role!=='terrain',role)
  }
}

// The court absorbs the entrance strip, but the tree pit and through walk survive.
{
  const scene=new T.Scene(),k=makeWorld(scene).kit(),{area,roadLine,crosswalk}=groundTools(k)
  area([[0,0],[8,0],[8,8],[0,8]],stone,0,[[2,4],[3,4],[3,6],[2,6]]).userData.surface={role:'courtyard'}
  roadLine([[1,2],[7,2]],1,stone,0,0,{use:'courtyard'})
  roadLine([[9,0],[9,8]],1,brick,0,0,{id:'through'})
  roadLine([[9,4],[11,4]],1,stone,0,0,{role:'access',use:'apron'})
  roadLine([[12,1],[12,7]],1,road,0,0,{use:'parking'})
  crosswalk(9,5,0,3,1)
  k.finish()
  const plan=collectPlan(scene,[])
  assert.deepEqual(plan.routes.map(r=>r.id),['through'])
  assert.deepEqual(plan.links.map(r=>r.use).sort(),['crossing','parking'])
  joinPaving(scene,k.group)
  const slab=k.group.children.find(m=>m.material===stone),positions=slab.geometry.attributes.position
  for(let i=0;i<positions.count;i++)assert(!(positions.getX(i)<8&&positions.getZ(i)>1&&positions.getZ(i)<3),'Internal court seam')
  const onSlab=pavingCoverage([slab])
  assert(onSlab(4,2)&&onSlab(10,4)&&!onSlab(2.5,5))
}

export function checkPaving(meshes){
  const directed=new Set()
  let triangles=0
  for(const mesh of meshes){
    const {index,attributes:{position:p}}=mesh.geometry
    const keys=Array.from({length:p.count},(_,i)=>p.getX(i)+','+p.getZ(i))
    const owner=new Map(),sizes=[]
    function root(i){
      while(sizes[i].parent!==i)i=sizes[i].parent
      return i
    }
    for(let i=0;i<index.count;i+=3){
      const a=index.getX(i),b=index.getX(i+1),c=index.getX(i+2)
      const area=(p.getZ(b)-p.getZ(a))*(p.getX(c)-p.getX(a))-(p.getX(b)-p.getX(a))*(p.getZ(c)-p.getZ(a))
      assert(area>0,'Ground winding')
      const id=sizes.length
      sizes.push({parent:id,area:area*METRES**2/2})
      for(const [u,v] of [[a,b],[b,c],[c,a]]){
        const edge=keys[u]+'|'+keys[v]
        assert(!directed.has(edge),'Repeated ground edge '+edge)
        directed.add(edge)
        const twin=owner.get(v*p.count+u)
        if(twin===undefined)owner.set(u*p.count+v,id)
        else{
          const r=root(twin),s=root(id)
          if(r!==s){sizes[r].parent=s;sizes[s].area+=sizes[r].area}
        }
      }
    }
    sizes.forEach(({parent,area},i)=>{if(parent===i)assert(area>=.01,mesh.material.name+' isolated fragment '+area+' m²')})
    triangles+=sizes.length
  }
  console.log('PASS paving geometry:',triangles,'triangles, no repeated directed edges or sub-0.01 m² islands')
}
checkPaving(kit.group.children)
