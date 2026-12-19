import {METRES} from '../scale.js'
import {floorHeight} from './layout.js'
import {stairProfile} from './stairs.js'

const {stairFoot,stairHead,stairHalf,bedHalf,run,landing,tread,riser}=stairProfile

// tools/library/bake-entrance.mjs packs 80 horizontal sections into 8 x 10 cells.
// Sample at texel centres and never filter across a neighbouring slice.
export const entranceFunctions=`
  vec3 skySlice(vec2 coord,float layer){
    vec2 cell=vec2(mod(layer,8.),floor(layer/8.));
    return texture2D(entranceLight,(cell+coord)/vec2(8.,10.)).rgb;
  }
  vec3 visibilityAt(vec3 p){
    vec2 coord=clamp(p.xz+vec2(36.,45.),vec2(.25),vec2(71.75,27.75))/vec2(72.,28.);
    float layer=clamp(p.y*4.-.5,0.,79.);
    float i=floor(layer);
    return mix(skySlice(coord,i),skySlice(coord,min(79.,i+1.)),fract(layer));
  }
  float stoneNoise(vec2 uv){
    return texture2D(granite,uv*.33).r-.5;
  }
  float slabTint(vec2 uv){
    vec3 p=fract(floor(uv).xyx*vec3(.1031,.1030,.0973));
    p+=dot(p,p.yzx+33.33);
    return fract((p.x+p.y)*p.z)-.5;
  }
  float jointLine(vec2 uv){
    vec2 w=max(fwidth(uv),vec2(.001));
    vec2 d=.5-abs(fract(uv)-.5);
    vec2 cover=(1.-smoothstep(vec2(0.),w*.67+.008,d))*min(vec2(1.),.026/w);
    return max(cover.x,cover.y);
  }
`

// The merged batch includes the exposed stone, the inside of the cutouts,
// the ceiling pockets and the 42 steps. Offset out of the solid before
// reading the volume. Keep the already baked lobby floor on its own map.
export const entranceStone=`
  if(localPos.z< -17.2 && side<35.8 && localPos.y<35.){
    vec3 n=inverseTransformDirection(normal,viewMatrix);
    vec3 p=vec3(localPos.x,localPos.y/${METRES},localPos.z);
    vec3 vis=visibilityAt(p+n*.255);
    float sky=vis.r;
    float bounce=mix(vis.g,vis.b,golden);
    float area=smoothstep(17.2,19.,-p.z)*(1.-smoothstep(33.25,35.8,side))*(1.-smoothstep(32.3,35.,localPos.y));
    vec3 lit=outgoingLight*mix(vec3(.38,.42,.49),vec3(1.22,1.24,1.28),sky);
    vec3 sunlit=mix(vec3(.25,.214,.168),vec3(.31,.118,.038),golden);
    float facing=max(0.,dot(n,normalize(vec3(mix(1.,-1.,golden),-.24,-.8))));
    lit+=diffuseColor.rgb*sunlit*bounce*(.12+.88*facing);
    vec2 uv=abs(n.y)>.6?p.xz:vec2(abs(n.z)>.65?p.x:p.z,p.y);
    float grain=stoneNoise(uv)+.6*stoneNoise(uv*.17);
    lit*=1.+.57*grain;

    if(p.z<${stairHead} && side<${stairHalf-.18} && side>${bedHalf}){
      float along=mod(p.z-(${stairFoot}),${run+landing});
      float lip=fract(along/${tread});
      float edge=abs(side-${stairHalf-.17});
      if(along<${run}){
        // Contact darkening in each inside corner, with a lighter nosing.
        float treadShade=.95+.19*exp(-lip*11.)-.37*pow(lip,5.);
        float rise=fract((localPos.y+.0005)/${riser});
        float riserShade=.62+.38*smoothstep(0.,.72,rise);
        lit*=n.y>.5?treadShade:riserShade;
        edge=min(edge,abs(side-${bedHalf}));
      }
      lit*=1.-.38*exp(-edge*3.8);
      lit*=1.+.145*slabTint(vec2(p.x/.92,floor((p.z-(${stairFoot}))/${tread})));
    }else if(abs(localPos.y-${floorHeight})<.015 && side<13.5 && n.y>.9){
      vec2 tile=vec2(p.x/.68,p.z/.48);
      float polish=pow(1.-max(0.,dot(normal,normalize(vViewPosition))),3.);
      lit=(p.z> -27.?outgoingLight:lit)*(1.+grain*.53+.12*slabTint(tile)-.31*jointLine(tile));
      lit+=vec3(.046,.056,.067)*polish*(.16+sky);
    }else if(abs(n.z)>.95){
      // Vary individual stones on the existing graphite sign and pale screen.
      if(abs(p.z+27.96)<.025 && side>15.85 && side<29.06){
        vec2 block=vec2((side-15.85)*16./13.21,(localPos.y-5.27)*14./13.88);
        lit*=vec3(1.08,1.05,1.09)*(1.+.17*slabTint(block));
      }else if(abs(p.z+26.42+.00172*p.x*p.x)<.045 && localPos.y>22.9){
        float row=localPos.y>27.75?(localPos.y-27.75)*4./4.45:(localPos.y-22.9)*2./2.13;
        lit*=1.+.105*slabTint(vec2((p.x+33.1)*73./66.2,row));
      }
    }
    // Spill from the sheltered door lights and the entrance ceiling.
    if(side<12. && p.z> -27. && localPos.y<20.){
      float dist=length(vec2(max(0.,side-5.5),p.z+21.));
      float door=exp(-.58*dist-.29*abs(localPos.y-10.7));
      lit+=diffuseColor.rgb*vec3(1.,.54,.22)*(.15+.57*golden)*door;
      // The narrow panes above the door are part of the vertex-colour batch.
      if(abs(p.z+21.43)<.008 && localPos.y>13.94 && localPos.y<16.2){
        vec3 ray=reflect(-inverseTransformDirection(normalize(vViewPosition),viewMatrix),n);
        ray=normalize(ray+(p-vec3(0.,5.,-29.))/64.);
        vec2 pano=vec2(atan(ray.x,-ray.z)*.159155,asin(ray.y)*.31831)+.5;
        float light=smoothstep(13.94,14.4,localPos.y)*(1.-smoothstep(15.3,16.2,localPos.y));
        lit+=textureLod(plaza,pano,1.45).rgb*mix(vec3(.07,.1,.11),vec3(.13,.062,.035),golden)*(.3+.7*light);
      }
      if(side<6. && abs(localPos.y-19.43)<.015 && p.z< -18.12){
        vec2 cell=mod(p.xz+vec2(6.04,24.12),vec2(3.02,2.))-vec2(1.51,1.);
        float d=length(cell);
        lit+=vec3(1.,.65,.31)*(.08+golden)*(.23*exp(-2.6*d)+2.1*(1.-smoothstep(.054,.091,d)));
      }
    }
    outgoingLight=mix(outgoingLight,lit,area);
  }
`

export const forecourt=`
  vec2 p=localPos.xz;
  float side=abs(p.x);
  float band=1.-smoothstep(.79,.81,min(side,abs(side-6.)));
  float edge=length(max(vec2(side-${stairHalf},${stairFoot}-p.y),vec2(0.)));
  float weight=(1.-smoothstep(17.,27.,side))*smoothstep(-79.,-69.,p.y)*(1.-smoothstep(-29.,-24.,p.y));
  float grain=stoneNoise(p)+.72*stoneNoise(p*.23);
  vec3 graniteColor=mix(vec3(.82,.87,.93),vec3(.49,.54,.59),band);
  graniteColor*=1.+.88*grain+.13*slabTint(p/.75);
  graniteColor*=1.-.64*exp(-2.1*edge);
  outgoingLight*=mix(vec3(1.),graniteColor,weight);
`
