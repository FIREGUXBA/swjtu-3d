import * as T from 'three'
import {canvasMap,rng} from '../../kit.js'

// The stacked grey facing tiles have continuous vertical joints (design photos 38 and 43).
export function fourthMaterials(){
  const rand=rng(404)
  function repeat(w,h,draw,roughness,metalness=0){
    const map=canvasMap(w,h,draw)
    map.wrapS=map.wrapT=T.RepeatWrapping
    return new T.MeshStandardMaterial({map,roughness,metalness})
  }
  const brick=repeat(512,512,c=>{
    c.fillStyle='#bdb8b1';c.fillRect(0,0,512,512)
    for(let x=0;x<512;x+=32){
      const bias=rand()*10
      for(let y=0;y<512;y+=8){
        const v=Math.floor(116+bias+rand()*22)
        c.fillStyle=`rgb(${v+8},${v+3},${v+1})`
        c.fillRect(x+1,y,30.6,7.4)
      }
    }
  },.84)
  brick.color.setScalar(.68)
  brick.bumpMap=brick.map;brick.bumpScale=.004
  const blockGlass=repeat(512,512,c=>{
    c.fillStyle='#c7ced0';c.fillRect(0,0,512,512)
    for(let i=0;i<512;i+=64) for(let j=0;j<512;j+=64){
      const g=c.createLinearGradient(i,j,i+56,j+62)
      g.addColorStop(0,'#506670');g.addColorStop(.18,'#d7e1dc')
      g.addColorStop(.45,rand()<.4?'#83979f':'#9dabad');g.addColorStop(.84,'#bbcbd1');g.addColorStop(1,'#e0e9e4')
      c.fillStyle='#6b797d';c.fillRect(i+2,j+2,60,60)
      c.fillStyle=g;c.fillRect(i+4,j+4,56,56)
      for(let k=0;k<12;k++){
        c.fillStyle=k%2?'#f8ffff39':'#48565b26'
        c.fillRect(i+6+4.2*k,j+5+rand()*12,2,30+rand()*12)
      }
    }
  },.32,.18)
  blockGlass.bumpMap=blockGlass.map;blockGlass.bumpScale=.009
  // Eight different window groups. Each has two narrow lights above the opening sashes.
  const windows=repeat(2048,512,c=>{
    for(let y=0;y<512;y+=256)for(let x=0;x<2048;x+=256){
      const pane=c.createLinearGradient(0,y,0,y+256)
      pane.addColorStop(0,'#51636a');pane.addColorStop(.1,'#c5d3d6')
      pane.addColorStop(.35,rand()<.5?'#a7babb':'#9caeb0');pane.addColorStop(1,'#556664')
      c.fillStyle=pane;c.fillRect(x,y,256,256)
      for(let i=0;i<4;i++){
        const u=x+i*64
        c.fillStyle=`rgba(8,18,23,${rand()*.32})`;c.fillRect(u,y,64,256)
        if(rand()<.32){
          const w=rand()*51+10
          c.fillStyle='#ded9c3ba';c.fillRect(u,y+89,w,164)
          for(let k=3;k<w;k+=5){c.fillStyle='#534d3b33';c.fillRect(u+k,y+89,2,164)}
        }else if(rand()<.19){c.fillStyle='#152328';c.fillRect(u,y+90,59,162)}
        c.fillStyle='#273338';c.fillRect(u,y,4,256);c.fillRect(u+31,y+86,3,170)
      }
      for(const a of [0,52,88,249]){c.fillStyle='#263237';c.fillRect(x,y+a,256,6)}
      c.fillRect(x+251,y,5,256)
    }
  },.27,.22)
  const roofFinish=repeat(512,512,c=>{
    c.fillStyle='#746f68';c.fillRect(0,0,512,512)
    for(let x=0;x<512;x+=64)for(let y=0;y<512;y+=64){
      const v=Math.floor(143+rand()*12)
      c.fillStyle=`rgb(${v+5},${v+3},${v-1})`;c.fillRect(x,y,63,63)
      for(let j=0;j<60;j++){
        c.fillStyle=rand()<.5?'#695a4e14':'#e9e6d81b'
        c.fillRect(x+rand()*63,y+rand()*63,rand()*6,rand()*5)
      }
    }
  },.91)
  roofFinish.userData.tile=.145
  return {brick,windows,blockGlass,roofFinish}
}

// Intersect the reflected sightline with the real column line in the batched building's local space.
export function museumGlass(pitch,opening,left,right){
  const glass=new T.MeshStandardMaterial({color:'#607481',roughness:.15,metalness:.32})
  glass.onBeforeCompile=shader=>{
    const varyings='varying vec3 wallPoint, sight;\n'
    shader.vertexShader=varyings+shader.vertexShader.replace('#include <begin_vertex>',`
      #include <begin_vertex>
      wallPoint=position;
      sight=position-(inverse(modelMatrix)*vec4(cameraPosition,1.)).xyz;`)
    shader.fragmentShader=varyings+shader.fragmentShader.replace('#include <opaque_fragment>',`
      if(sight.z<-.001 && wallPoint.z>23.){
        vec2 hit=wallPoint.xy+sight.xy*((42.96+.022*wallPoint.x-wallPoint.z)/max(.001,-sight.z-.022*sight.x));
        hit.x+=.078*sin(floor(wallPoint.x/.857)*27.12+floor(wallPoint.y/1.317)*.8);
        float col=hit.x<${opening.toFixed(2)} ? ${left.toFixed(2)}-hit.x : hit.x-(${right.toFixed(2)});
        float d=abs(mod(col+${pitch/2},${pitch})-${pitch/2});
        float pier=(1.-smoothstep(.28,.38,d))*step(-.43,col)*step(-29.,hit.x)*step(hit.x,18.);
        float beam=smoothstep(18.85,19.15,hit.y);
        float shade=max(pier,beam)*(1.-smoothstep(20.15,20.45,hit.y));
        float sky=smoothstep(1.,8.+1.3*sin(hit.x*1.23)+.5*sin(hit.x*5.7),hit.y);
        vec3 view=mix(vec3(.023,.038,.033),vec3(.32,.405,.48),sky);
        view*=1.-.85*shade;
        outgoingLight=mix(outgoingLight,view*(.51+outgoingLight),.80);
      }else if(sight.z>.001 && wallPoint.z<3.5){
        vec2 hit=wallPoint.xy+sight.xy*(34./sight.z);
        float wall=step(hit.y,19.)*step(-17.,hit.x)*step(hit.x,27.);
        float pane=step(.11,fract(hit.x/3.3))*step(.22,fract(hit.y/3.9));
        vec3 view=mix(vec3(.31,.39,.44),vec3(.16,.17,.17)*(1.-.62*pane),wall);
        outgoingLight=mix(outgoingLight,view*(.4+outgoingLight),.6);
      }
      #include <opaque_fragment>`)
  }
  return glass
}
