// Draws the whole picture behind the hero in one go: the falling code, the brush stroke, the dial, and the robot in
// front of it. For the other pages it draws the robot alone, on nothing.
// The robot is lit by lamps that mirror in its paint; what a mirror would show is worked out once, for every direction
// and for paint from smooth to rough, and only looked up from then on. Its lights spill a little over the robot.
import { MeshoptDecoder } from "meshoptimizer/decoder";
import shapeUrl from "@/assets/helmet/robot.bin?url";
import { createBrush, type Box, type Stroke } from "./brush";
import { build } from "./build";
import { COAT, EYES, LAMP_COUNT, PAINT, SHINE, SKY, drawMarks, lamps } from "./look";
import { createRain, type Weather } from "./rain";

export const TICKS = 144;
export const DISTANCE = 1.8 / Math.tan(Math.PI / 18); // of the camera
export const MAX_LINES = 6;

/** Every part the workshop knows, in its order, and which paint each one wears. */
const PAINT_OF: Record<string, number> = { visor: 0, brow: 0, mask: 0, cheekL: 2, cheekR: 2, jaw: 2, earL: 3, earR: 3, top: 4, sideL: 5, sideR: 5, neck: 6, body: 7 };
export const IDS = 26;

export interface Part {
  name: string;
  /** Its place in the lists of the frame. */
  id: number;
  pivot: [number, number, number];
  /** Some points on its surface (x, y, z, x, y, z...), to measure it and to find what is under the cursor. */
  points: Float32Array;
}

/** Everything that changes from frame to frame. Lengths are in CSS pixels, from the middle of the dial. */
export interface Frame {
  time: number;
  scale: number; // pixels per unit of the model
  shift: [number, number]; // moves the robot to the middle of the dial
  matrices: Float32Array; // 4 x 4 for each part
  states: Float32Array; // for each part: how far it is out, highlight, how far it has faded, unused
  foot: Float32Array; // 4 x 4: where the neck meets the shoulders
  look: [number, number]; // where the eyes look, -1 to 1
  eyes: [number, number]; // brightness, how wide they are open
  light: number; // of the lamps, 0 to 1
  spin: number; // of the ring of ticks, in radians
  heights: Float32Array; // how far each tick has grown
  hand: [number, number, number, number]; // the bright arc: start and length in radians, thickness, how much it fades to its start
  dial: number; // how much of the dial can be seen, 0 to 1
  turn: Float32Array; // 3 x 3: how the lamps have moved around it
  back: [number, number, number]; // light that falls on its edges from behind
  stroke: Stroke;
  lines: Float32Array; // for each line: x, y at the link, x, y at the part
  lineStates: Float32Array; // for each line: opacity, highlight
}

export const createFrame = (): Frame => ({
  time: 0,
  scale: 1,
  shift: [0, 0],
  matrices: new Float32Array(IDS * 16),
  states: new Float32Array(IDS * 4),
  foot: new Float32Array(16),
  look: [0, 0],
  eyes: [0, 1],
  light: 0,
  spin: 0,
  heights: new Float32Array(TICKS),
  hand: [0, 0, 1, 0],
  dial: 0,
  turn: new Float32Array([1, 0, 0, 0, 1, 0, 0, 0, 1]),
  back: [0, 0, 0],
  stroke: { time: 0, grow: 0, open: 0, kick: 0, drift: [0, 0] },
  lines: new Float32Array(MAX_LINES * 4),
  lineStates: new Float32Array(MAX_LINES * 2),
});

/** Where things stand in the window, in CSS pixels. The heights can change from picture to picture, the rest needs a resize. */
export interface Place {
  w: number;
  h: number;
  x: number; // the middle of the dial
  y: number;
  r: number; // its radius
  half: number; // how far the robot reaches to the sides
  shade: [number, number]; // between these heights its shoulders grow pale, so that text can be read on them
  sink: [number, number]; // between these heights they fade away
}

const VERSION = "#version 300 es\nprecision highp float;precision highp int;precision highp sampler2D;\n";
const ROBOT_VERTEX = `${VERSION}
layout(location=0) in vec3 position;
layout(location=1) in uvec2 ids;
layout(location=2) in vec2 octa;
layout(location=3) in vec2 lights;
uniform mat4 matrices[${IDS}];
uniform vec4 states[${IDS}];
uniform float size;
uniform int paintOf[${IDS}];
uniform vec4 view; // scale and shift
uniform int neck;uniform mat4 foot; // the neck bends to where the shoulders are
centroid out vec3 vNormal;centroid out vec3 vWorld;centroid out vec3 vHead;centroid out float vLight;centroid out vec3 vLocal;
flat out ivec2 vMaterial;flat out vec2 vState;
void main(){
  vec3 n=vec3(octa,1.-abs(octa.x)-abs(octa.y));
  if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);
  int part=int(ids.x);
  mat4 m=matrices[part];
  vHead=position*size;
  vLocal=n;
  vec4 at=vec4(vHead,1.);
  vec3 p=(m*at).xyz;
  vNormal=mat3(m)*n;
  if(part==neck){
    float w=smoothstep(-.68,-1.42,vHead.y);
    p=mix(p,(foot*at).xyz,w);
    vNormal=mix(vNormal,mat3(foot)*n,w);
  }
  vWorld=p;
  vLight=mix(lights.x,lights.y,clamp(states[part].x,0.,1.));
  vState=states[part].yz;
  vMaterial=ivec2(int(ids.y),paintOf[part]);
  float w=${DISTANCE.toFixed(4)}-p.z;
  gl_Position=vec4(p.xy*view.xy*${DISTANCE.toFixed(4)}+view.zw*w,3.*w-28.,w);
}`;
/** Bright colours are squeezed below 1, so that edges stay smooth and small pictures are enough; and back. */
const SQUEEZE = `vec3 squeeze(vec3 c){return sqrt(c/(1.+max(c.r,max(c.g,c.b))));}
vec3 release(vec3 c){c*=c;return c/max(1.-max(c.r,max(c.g,c.b)),.02);}`;
const ROUGHEST = 5; // the step of the light picture for the roughest paint; 0 is a mirror
/** What is seen in a mirror in each direction; rough: how blurred. Below 0: all the light that arrives from everywhere. */
const LIGHT = `${VERSION}${SQUEEZE}
uniform vec4 lamp[${LAMP_COUNT * 4}];uniform vec3 sky[3];
uniform mat3 side;uniform float rough;
in vec2 uv;out vec4 color;
void main(){
  vec3 q=normalize(side*vec3(uv*2.-1.,1.)),c;
  if(rough<0.){
    c=mix(sky[0],sky[1],q.y*.5+.5)*.9+sky[2]*.35*max(-q.z*.6+.4,0.);
    for(int i=0;i<${LAMP_COUNT};i++){
      float h=lamp[i*4+1].w*lamp[i*4+2].w;
      c+=lamp[i*4+3].rgb*h/(1.+h)*max((dot(q,lamp[i*4].xyz)+.22)/1.22,0.)*.62;
    }
  }else{
    c=mix(sky[0],sky[1],smoothstep(-.45-rough,.75+rough,q.y));
    c=mix(c,sky[2],1.-smoothstep(-.75-rough,.15+rough,q.z));
    for(int i=0;i<${LAMP_COUNT};i++){
      vec4 a=lamp[i*4],b=lamp[i*4+1],u=lamp[i*4+2];
      float z=dot(q,a.xyz);
      if(z<.03) continue;
      vec2 s=vec2(dot(q,b.xyz),dot(q,u.xyz))/z,h=vec2(b.w,u.w),e=abs(s)-h;
      float edge=length(max(e,0.))+min(max(e.x,e.y),0.),soft=a.w+rough*1.25;
      c+=lamp[i*4+3].rgb*(1.-smoothstep(-soft,soft,edge))*(h.x*h.y)/(h.x*h.y+rough*rough*.9)*mix(1.,clamp(.5+.5*s.y/h.y,0.,1.),lamp[i*4+3].a);
    }
  }
  color=vec4(squeeze(c),1.);
}`;
const robotFragment = (simple: boolean) => `${VERSION}precision highp samplerCube;${SQUEEZE}
uniform samplerCube mirrors;uniform samplerCube daylight;
uniform float light;
uniform vec3 paint[11];
uniform vec2 coat[11];
uniform float eye[5];
uniform sampler2D marks;
uniform vec3 shine;
uniform vec2 look;uniform vec2 eyes;uniform float time;
uniform mat3 turn;uniform vec3 back;
centroid in vec3 vNormal;centroid in vec3 vWorld;centroid in vec3 vHead;centroid in float vLight;centroid in vec3 vLocal;
flat in ivec2 vMaterial;flat in vec2 vState;
out vec4 color;
// from the front or the side, where, how wide: the number on the shell, the label on the jaw, the number on the shoulder
const vec4 SPOT[3]=vec4[3](vec4(1.,-.225,.565,.25),vec4(1.,.02,-.44,.17),vec4(1.,-.10,-1.70,.30));

/** The eyes on the glass. x: lit, y: the glow around them. */
vec2 lit(float px){
  vec2 q=vec2(abs(vHead.x-look.x*.05)-eye[0],vHead.y-eye[1]+look.y*.04);
  q.y-=q.x*eye[4];
  float tall=eye[3]*eyes.y;
  vec2 w=abs(vec2(q.x-q.y*eye[4]*1.2,q.y))-vec2(eye[2],tall);
  float d=length(max(w,0.))+min(max(w.x,w.y),0.);
  return vec2(smoothstep(px,-px,d),exp(-max(d,0.)*18.));
}
vec3 mirror(vec3 d,vec3 p,float rough){
  return release(textureLod(mirrors,turn*d*4.2+p,${ROUGHEST}.*pow(max(rough-.018,0.)/.982,.625)).rgb)*light;
}
void main(){
  vec3 n=normalize(vNormal),v=normalize(vec3(0.,0.,${DISTANCE.toFixed(4)})-vWorld);
  float px=max(fwidth(vHead.x)+fwidth(vHead.y)+fwidth(vHead.z),.0006)*.6;
  float bend=clamp(length(fwidth(n))*.55,0.,.35); // small round edges: a softer mirror, no sparks
  int m=vMaterial.x,slot=vMaterial.y;
  const vec3 PALE=vec3(.784,.777,.768);
  float seen=.52*vState.y; // the others grow pale while one part is pointed at
  if(m==6){
    vec3 c=shine*2.2*(.4+.6*eyes.x)*(slot==6?.42:1.)*(.55+.45*vLight)*(.9+.1*sin(time*2.+vHead.y*5.))*(1.+.5*vState.x);
    color=vec4(mix(squeeze(c),PALE,seen),1.);
    return;
  }
  vec3 base;float metal=0.,rough=.4,film=0.;
  if(m==2){base=vec3(.014);rough=.46;}
  else if(m==3){base=vec3(.60,.60,.62);metal=1.;rough=.20;}
  else{
    int i=m==0?slot:m==1?8:m==4?9:10;
    base=paint[i];rough=coat[i].x;film=coat[i].y;
  }
  float cut=0.; // the slots in the forehead and the mask: clean edges, and dark inside
  if(slot==0&&m!=5&&vHead.z>0.){
    vec2 q=vec2(abs(vHead.x),vHead.y),a;
    if(q.y>.4){
      const vec2 way=vec2(.8885,.4588);
      float d=9.;
      for(int i=0;i<2;i++){a=q-(i==0?vec2(.217,.604):vec2(.241,.517));float k=clamp(dot(a,way),-.102,.102);d=min(d,length(a-way*k)-.0295);}
      cut=smoothstep(px,-px,d);
    }else if(q.x<.2&&q.y>-.62&&q.y<-.2){
      float y=q.y-q.x*.33+.3005,k=clamp(floor(-y/.0838+.5),0.,3.);
      vec2 e=vec2(q.x-.113,(abs(y+k*.0838)-.0235)*.95);
      cut=smoothstep(px,-px,length(max(e,0.))+min(max(e.x,e.y),0.));
    }
  }
  vec3 c=vec3(0.);
  if(m!=2&&m!=3&&m!=5) for(int i=0;i<3;i++){ // painted on
    vec4 s=SPOT[i];
    if(slot!=(i==0?1:i==1?2:7)) continue;
    float flip=vHead.x<0.?-1.:1.;
    if(vLocal.x*flip<.16) continue;
    vec2 q=vec2((s.y-vHead.z)*flip,s.z-vHead.y)/s.w+.5;
    if(q.x<=0.||q.x>=1.||q.y<=0.||q.y>=1.) continue;
    float a=texture(marks,vec2((q.x+float(i))*.25,q.y)).r;
    float pale=dot(base,vec3(.4));
    base=mix(base,pale>.16?vec3(.02):vec3(.78),a);
    if(pale<=.16) c+=vec3(.075)*a*vLight;
  }
  float nv=max(dot(n,v),.02);
  vec3 r=reflect(-v,n);
  float hide=clamp(pow(nv+vLight,1.+rough*3.)-1.+vLight,0.,1.);
  float graze=pow(1.-nv,5.);
  vec3 f0=mix(vec3(.04),base,metal);
  float br=clamp(rough+bend,.03,1.);
  c+=mirror(r,vWorld,br)*(f0+(max(vec3(1.-br),f0)-f0)*graze*(film>0.?.35:1.))*hide;
  c+=base*(1.-metal)*release(texture(daylight,turn*n).rgb)*light*vLight*vLight;
  if(film>0.){ // the lacquer on top
    float f=(.055+.945*graze)*film;
    c=c*(1.-f)+${simple ? "mirror(r,vWorld,.05)" : "mirror(r,vWorld,clamp(.018+bend*.8,0.,1.))"}*f*hide;
  }
  c+=(base*.17+.004)*shine*vState.x*(.35+.65*nv)*vLight; // the part that is pointed at
  c+=shine*vState.x*pow(1.-nv,3.)*.34*vLight*(m==0||m==1||m==4||m==5?1.:.25);
  if(m==5&&vHead.z>.0&&vLocal.z>-.2){
    vec2 e=lit(px);
    c+=shine*(e.x*2.6+.03*e.y)*eyes.x;
  }
  c=mix(c,vec3(.004),cut);
  c+=back*pow(1.-nv,3.)*vLight*vLight;
  color=vec4(mix(squeeze(min(c,vec3(40.))),PALE,seen),1.);
}`;
const FULL = `${VERSION}
out vec2 uv;
void main(){uv=vec2(gl_VertexID%2,gl_VertexID/2)*2.;gl_Position=vec4(uv*2.-1.,0.,1.);}`;
/** Gathers what is bright, smaller and smaller. */
const DOWN = `${VERSION}${SQUEEZE}
uniform sampler2D from;uniform vec2 dot_;uniform float first;
in vec2 uv;out vec4 color;
vec4 get(vec2 d){vec4 c=texture(from,uv+d*dot_);if(first>.5){c.rgb=release(c.rgb);float l=max(c.r,max(c.g,c.b));c.rgb*=smoothstep(.55,2.2,l);c.rgb=min(c.rgb,vec3(14.));}return c;}
void main(){
  color=(get(vec2(-1.,-1.))+get(vec2(1.,-1.))+get(vec2(-1.,1.))+get(vec2(1.,1.)))*.25;
  if(first<.5) color=color*.7+get(vec2(0.))*.3;
}`;
const UP = `${VERSION}
uniform sampler2D from;uniform sampler2D same;uniform vec2 dot_;
in vec2 uv;out vec4 color;
void main(){
  vec4 s=texture(from,uv)*4.;
  s+=(texture(from,uv+dot_*vec2(1.,0.))+texture(from,uv-dot_*vec2(1.,0.))+texture(from,uv+dot_*vec2(0.,1.))+texture(from,uv-dot_*vec2(0.,1.)))*2.;
  s+=texture(from,uv+dot_)+texture(from,uv-dot_)+texture(from,uv+dot_*vec2(1.,-1.))+texture(from,uv+dot_*vec2(-1.,1.));
  vec4 a=texture(same,uv);
  color=vec4(a.rgb+s.rgb/16.*.92,mix(a.a,s.a/16.,.75));
}`;
const finalFragment = (alone: boolean) => `${VERSION}${SQUEEZE}
uniform sampler2D robot;uniform sampler2D glow;uniform sampler2D behind;
uniform vec2 whole;uniform vec4 crop; // of the robot's picture in this one
uniform vec3 paper;
uniform vec2 shade;uniform vec2 sink; // in pixels from the bottom
uniform float dawn;
in vec2 uv;out vec4 color;
vec3 film(vec3 x){return clamp((x*(2.51*x+.03))/(x*(2.43*x+.59)+.14),0.,1.);}
void main(){
  ${alone ? "color=vec4(0.);" : "vec4 k=texture(behind,uv);\n  vec3 c=paper*(1.-k.a)+k.rgb;"}
  vec2 at=(uv-crop.xy)/crop.zw;
  if(at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.){
    vec4 model=texture(robot,at);
    float y=uv.y*whole.y;
    ${alone ? "" : "c*=1.-.45*dawn*texture(glow,at+vec2(-.014,.026)).a*k.a*(1.-smoothstep(shade.x,mix(shade.x,sink.x,.45),y));"}
    if(model.a>.002){
      vec3 m=film(release(model.rgb/model.a)+texture(glow,at).rgb*${alone ? ".14" : ".45"}),r1=sqrt(m),r2=sqrt(r1);
      m=.662*r1+.6841*r2-.3236*sqrt(r2)-.0225*m; // to the colours of a screen
      ${alone ? "float solid=model.a*(1.-smoothstep(sink.x,sink.y,y))*dawn;" : ""}
      // it turns into paper, and hides the brush stroke behind it until it is gone
      ${alone ? "color=vec4(m,1.)*solid;" : "float gone=smoothstep(sink.x,sink.y,y);\n      c=mix(c,mix(m,paper,max(gone,.5*smoothstep(shade.x,shade.y,y))),model.a*dawn*(1.-smoothstep(.8,1.,gone)));"}
    }
  }
  ${alone ? "" : "color=vec4(c,1.);"}
}`;

// Everything flat: 1 the ticks, 2 the arc, 3 the lines, 4 their dots.
// Each shape is a strip that is a little too large, and fades out over its last pixel: smooth without extra work.
const FLAT_VERTEX = `${VERSION}
uniform int mode;
uniform vec2 whole;uniform vec2 middle;uniform float radius;uniform float thin;uniform float seen;
uniform float spin;uniform vec4 heights[${TICKS / 4}];uniform vec4 hand;
uniform vec4 lines[${MAX_LINES}];uniform vec2 lineStates[${MAX_LINES}];
out vec2 vAt;out vec2 vHalf;out vec4 vColor;
const float TAU=6.2831853;
void put(vec2 p){gl_Position=vec4((p+middle)/whole*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}
void main(){
  vec2 corner=vec2(float(gl_VertexID%2),float(gl_VertexID/2));
  vec2 a,b;
  float w=thin*.5;
  vColor=vec4(.043,.039,.039,1.);
  if(mode==1){
    int i=gl_InstanceID;
    bool hair=i>=${TICKS};
    float t=hair?float(i-${TICKS})*TAU*.25:float(i)/${TICKS}.*TAU+spin;
    float grow=hair?0.:heights[i/4][i%4];
    float from=.985,to=hair?1.1:i%36==0?.875:i%12==0?.90:.954;
    if(!hair){to-=grow*.055;w*=1.+grow*.5;}
    vec2 d=vec2(sin(t),-cos(t));
    a=d*from*radius;b=d*to*radius;
    vColor=vec4(hair?vec3(.56,.553,.545):vec3(.957,.337,.114),seen);
  }else if(mode==2){
    float along=float(gl_VertexID/2)/96.;
    float side=float(gl_VertexID%2)*2.-1.;
    w=radius*.015*hand.z;
    float halo=1.;
    vHalf=vec2(hand.y*radius,w);
    vAt=vec2(mix(-halo,vHalf.x+halo,along),side*(w+halo));
    float t=hand.x+vAt.x/radius;
    vColor=vec4(1.,.392,.02,mix(1.,along*along,hand.w)*seen);
    put(vec2(sin(t),-cos(t))*(radius+vAt.y));
    return;
  }else{
    vec4 l=lines[gl_InstanceID];
    vec2 state=lineStates[gl_InstanceID];
    vColor.a=state.x;
    if(mode==3){
      a=l.xy;b=l.zw;w=thin*(.62+.45*state.y);
    }else{
      float r=clamp(radius*.02,4.,8.)*(1.+.4*state.y);
      vAt=(corner*2.-1.)*(r+2.);
      vHalf=vec2(r,state.y);
      put(l.zw+vAt);
      return;
    }
  }
  vec2 along=b-a;
  float len=max(length(along),.001);
  along/=len;
  vHalf=vec2(len*.5,w);
  vAt=(corner*2.-1.)*(vHalf+1.);
  put((a+b)*.5+along*vAt.x+vec2(-along.y,along.x)*vAt.y);
}`;
const FLAT_FRAGMENT = `${VERSION}
uniform int mode;uniform float density;
uniform sampler2D robot;uniform vec2 whole;uniform vec4 crop;uniform vec2 shade;
in vec2 vAt;in vec2 vHalf;in vec4 vColor;
out vec4 color;
void main(){
  float a;
  vec3 c=vColor.rgb;
  if(mode==2){
    float d=length(vec2(max(max(-vAt.x,vAt.x-vHalf.x),0.),vAt.y))-vHalf.y; // round at both ends
    a=clamp(.5-d*density,0.,1.);
  }else if(mode==4){
    float d=length(vAt);
    a=clamp((vHalf.x+.75-d)*density+.5,0.,1.);
    float edge=clamp((d-vHalf.x+.75)*density+.5,0.,1.);
    c=mix(mix(vec3(1.),vec3(1.,.392,.02),vHalf.y),vec3(.043,.039,.039),edge);
  }else{
    vec2 e=clamp((vHalf-abs(vAt))*density+.5,0.,1.);
    a=e.x*e.y;
    if(mode==3){ // black over the page and the pale plates, white over the dark ones
      vec2 at=(gl_FragCoord.xy/density/whole-crop.xy)/crop.zw,d=vec2(5.)/whole/crop.zw;
      if(at.x>0.&&at.x<1.&&at.y>0.&&at.y<1.){
        vec4 m=texture(robot,at)*.4+(texture(robot,at+d)+texture(robot,at-d)+texture(robot,at+d*vec2(1.,-1.))+texture(robot,at+d*vec2(-1.,1.)))*.15;
        c=mix(c,vec3(1.),m.a*(1.-smoothstep(.37,.47,dot(m.rgb,vec3(.3333))/max(m.a,.01)))*(1.-smoothstep(shade.x,mix(shade.x,shade.y,.4),gl_FragCoord.y/density)));
      }
    }
  }
  a=clamp(a*vColor.a,0.,1.);
  color=vec4(c*a,a);
}`;

/** The hero and the about page both need it, at about the same time: it is downloaded once. */
let download: Promise<ArrayBuffer> | undefined;
const loadFile = () =>
  (download ??= fetch(shapeUrl)
    .then((r) => (r.ok ? r.arrayBuffer() : Promise.reject(new Error(`${r.status}`))))
    .catch((error) => {
      download = undefined; // the next one may try again
      throw error;
    }));

const loadShape = async () => {
  const [file] = await Promise.all([loadFile(), MeshoptDecoder.ready]);
  const start = 4 + new DataView(file).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, start - 4))) as {
    size: number;
    vertices: number;
    triangles: number;
    wide: number;
    bytes: [number, number];
    parts: { name: string; id: number; pivot: [number, number, number] }[];
  };
  const vertices = new Uint8Array(head.vertices * 16);
  const triangles = new Uint8Array(head.triangles * head.wide);
  MeshoptDecoder.decodeVertexBuffer(vertices, head.vertices, 16, new Uint8Array(file, start, head.bytes[0]));
  MeshoptDecoder.decodeIndexBuffer(triangles, head.triangles, head.wide, new Uint8Array(file, start + head.bytes[0], head.bytes[1]));
  const places = new Int16Array(vertices.buffer);
  const found: number[][] = Array.from({ length: IDS }, () => []);
  for (let i = 0; i < head.vertices; i++) found[vertices[i * 16 + 6]].push(i);
  const parts: Part[] = head.parts.map((part) => {
    const mine = found[part.id];
    const step = Math.max(1, mine.length / 160);
    const points: number[] = [];
    for (let i = 0; i < mine.length; i += step) for (let k = 0; k < 3; k++) points.push((places[mine[Math.floor(i)] * 8 + k] / 32767) * head.size);
    return { ...part, points: new Float32Array(points) };
  });
  return { head, vertices, triangles, parts };
};

const parseColor = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255);

/** paper: the colour of the page. Without it, the robot is drawn alone: no dial, no code and nothing behind it. */
export const createPainter = async (canvas: HTMLCanvasElement, paper?: string) => {
  // Without a graphics card everything is drawn by the processor: then start with fewer pixels.
  const settings: WebGLContextAttributes = { antialias: false, alpha: !paper, depth: false, powerPreference: "high-performance" };
  let gl = canvas.getContext("webgl2", { ...settings, failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null;
  let slow = !gl;
  gl ??= canvas.getContext("webgl2", settings) as WebGL2RenderingContext | null;
  if (!gl) throw new Error("WebGL 2 is not available");
  const g = gl;
  const card = g.getExtension("WEBGL_debug_renderer_info");
  slow ||= /swiftshader|llvmpipe|software|basic render/i.test(String(g.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : g.RENDERER)));
  const deep = g.getExtension("EXT_color_buffer_float") || g.getExtension("EXT_color_buffer_half_float");
  g.getExtension("OES_texture_float_linear");
  const FORMAT = deep ? g.RGBA16F : g.RGBA8;
  const samples = slow ? 0 : Math.min(4, g.getInternalformatParameter(g.RENDERBUFFER, g.RGBA8, g.SAMPLES)?.[0] ?? 0);

  // the graphics card reads all programs while the robot loads
  const robot = build(g, ROBOT_VERTEX, robotFragment(slow));
  const [lightOnce, down, up, final] = [LIGHT, DOWN, UP, finalFragment(!paper)].map((f) => build(g, FULL, f));
  const flat = build(g, FLAT_VERTEX, FLAT_FRAGMENT);
  const [shape] = await Promise.all([loadShape(), document.fonts.load("italic 800 44px 'Albert Sans'").catch(() => undefined)]);
  const rain = paper ? await createRain(g) : null;
  const brush = paper ? createBrush(g) : null;
  for (const p of [robot, lightOnce, down, up, final, flat, ...(brush ? [brush] : [])]) p.check();

  const nothing = g.createVertexArray();
  const body = g.createVertexArray();
  g.bindVertexArray(body);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, shape.vertices, g.STATIC_DRAW);
  g.vertexAttribPointer(0, 3, g.SHORT, true, 16, 0);
  g.vertexAttribIPointer(1, 2, g.UNSIGNED_BYTE, 16, 6);
  g.vertexAttribPointer(2, 2, g.SHORT, true, 16, 8);
  g.vertexAttribPointer(3, 2, g.UNSIGNED_BYTE, true, 16, 12);
  for (let i = 0; i < 4; i++) g.enableVertexAttribArray(i);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ELEMENT_ARRAY_BUFFER, shape.triangles, g.STATIC_DRAW);
  g.bindVertexArray(null);

  g.activeTexture(g.TEXTURE7);
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, drawMarks());
  g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAX_LEVEL, 5);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);

  g.useProgram(robot.program);
  g.uniform1i(robot.at("marks"), 7);
  g.uniform1f(robot.at("size"), shape.head.size);
  g.uniform1iv(robot.at("paintOf"), Array.from({ length: IDS }, (_, id) => PAINT_OF[shape.parts.find((p) => p.id === id)?.name ?? ""] ?? 1));
  g.uniform1i(robot.at("neck"), shape.parts.find((p) => p.name === "neck")!.id);
  g.uniform1i(robot.at("mirrors"), 5);
  g.uniform1i(robot.at("daylight"), 4);
  g.uniform3fv(robot.at("paint"), PAINT);
  g.uniform2fv(robot.at("coat"), COAT);
  g.uniform3fv(robot.at("shine"), SHINE);
  g.uniform1fv(robot.at("eye"), EYES);
  g.clearColor(0, 0, 0, 0);
  g.cullFace(g.BACK);
  g.depthFunc(g.LEQUAL);

  // ---- the light, once: a cube of pictures around the robot
  const SIDES = [
    [0, 0, -1, 0, -1, 0, 1, 0, 0],
    [0, 0, 1, 0, -1, 0, -1, 0, 0],
    [1, 0, 0, 0, 0, 1, 0, 1, 0],
    [1, 0, 0, 0, 0, -1, 0, -1, 0],
    [1, 0, 0, 0, -1, 0, 0, 0, 1],
    [-1, 0, 0, 0, -1, 0, 0, 0, -1],
  ];
  const surround = (unit: number, size: number, steps: number, rough: (step: number) => number) => {
    g.activeTexture(g.TEXTURE0 + unit);
    const texture = g.createTexture();
    g.bindTexture(g.TEXTURE_CUBE_MAP, texture);
    g.texStorage2D(g.TEXTURE_CUBE_MAP, steps, slow ? g.RGBA8 : FORMAT, size, size);
    g.texParameteri(g.TEXTURE_CUBE_MAP, g.TEXTURE_MIN_FILTER, steps < 2 ? g.LINEAR : slow ? g.LINEAR_MIPMAP_NEAREST : g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_CUBE_MAP, g.TEXTURE_MAG_FILTER, g.LINEAR);
    const frame = g.createFramebuffer();
    g.bindFramebuffer(g.FRAMEBUFFER, frame);
    g.useProgram(lightOnce.program);
    g.uniform4fv(lightOnce.at("lamp"), lamps());
    g.uniform3fv(lightOnce.at("sky"), SKY);
    g.bindVertexArray(nothing);
    for (let step = 0; step < steps; step++) {
      g.viewport(0, 0, size >> step, size >> step);
      g.uniform1f(lightOnce.at("rough"), rough(step));
      SIDES.forEach((side, i) => {
        g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_CUBE_MAP_POSITIVE_X + i, texture, step);
        g.uniformMatrix3fv(lightOnce.at("side"), false, side);
        g.drawArrays(g.TRIANGLES, 0, 3);
      });
    }
    g.deleteFramebuffer(frame);
  };
  surround(5, 128, ROUGHEST + 1, (step) => 0.018 + 0.982 * (step / ROUGHEST) ** 1.6);
  surround(4, 16, 1, () => -1);

  // ---- places to draw into
  interface Sheet {
    texture: WebGLTexture;
    frame: WebGLFramebuffer;
    w: number;
    h: number;
  }
  const sheet = (w: number, h: number, format: number): Sheet => {
    const texture = g.createTexture()!;
    g.activeTexture(g.TEXTURE0);
    g.bindTexture(g.TEXTURE_2D, texture);
    g.texStorage2D(g.TEXTURE_2D, 1, format, w, h);
    for (const k of [g.TEXTURE_MIN_FILTER, g.TEXTURE_MAG_FILTER]) g.texParameteri(g.TEXTURE_2D, k, g.LINEAR);
    for (const k of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, k, g.CLAMP_TO_EDGE);
    const frame = g.createFramebuffer()!;
    g.bindFramebuffer(g.FRAMEBUFFER, frame);
    g.framebufferTexture2D(g.FRAMEBUFFER, g.COLOR_ATTACHMENT0, g.TEXTURE_2D, texture, 0);
    return { texture, frame, w, h };
  };
  const drop = (s?: Sheet) => {
    if (!s) return;
    g.deleteTexture(s.texture);
    g.deleteFramebuffer(s.frame);
  };
  let behind: Sheet | undefined;
  interface Stage {
    frame: WebGLFramebuffer;
    buffers: WebGLRenderbuffer[];
    scene: Sheet;
    small: Sheet[];
    large: Sheet[];
  }
  let stage: Stage | undefined;
  const stages: Stage[] = []; // the latest sizes. Alone, two of them take turns without being made again
  const makeStage = (w: number, h: number) => {
    const known = stages.findIndex(({ scene }) => scene.w === w && scene.h === h);
    if (known >= 0) {
      stages.push(...stages.splice(known, 1));
      stage = stages[stages.length - 1];
      return;
    }
    while (stages.length >= (paper ? 1 : 2)) {
      const old = stages.shift()!;
      [old.scene, ...old.small, ...old.large].forEach(drop);
      g.deleteFramebuffer(old.frame);
      old.buffers.forEach((b) => g.deleteRenderbuffer(b));
    }
    const frame = g.createFramebuffer()!;
    g.bindFramebuffer(g.FRAMEBUFFER, frame);
    const buffers = (
      [
        [g.RGBA8, g.COLOR_ATTACHMENT0],
        [g.DEPTH_COMPONENT24, g.DEPTH_ATTACHMENT],
      ] as const
    ).map(([format, at]) => {
      const b = g.createRenderbuffer()!;
      g.bindRenderbuffer(g.RENDERBUFFER, b);
      g.renderbufferStorageMultisample(g.RENDERBUFFER, samples, format, w, h);
      g.framebufferRenderbuffer(g.FRAMEBUFFER, at, g.RENDERBUFFER, b);
      return b;
    });
    stage = { frame, buffers, scene: sheet(w, h, g.RGBA8), small: [], large: [] };
    stages.push(stage);
    let [a, b] = [w >> 1, h >> 1]; // starts at a quarter
    for (let i = 0; i < 5 && Math.min(a, b) > 12; i++) {
      [a, b] = [Math.max(2, a >> 1), Math.max(2, b >> 1)];
      stage.small.push(sheet(a, b, FORMAT));
      stage.large.push(sheet(a, b, FORMAT));
    }
  };
  const pass = (p: typeof down, to: Sheet | null, inputs: Record<string, Sheet>, more?: (at: typeof down.at) => void) => {
    g.useProgram(p.program);
    g.bindFramebuffer(g.FRAMEBUFFER, to?.frame ?? null);
    if (to) g.viewport(0, 0, to.w, to.h);
    Object.entries(inputs).forEach(([name, s], unit) => {
      g.activeTexture(g.TEXTURE0 + unit);
      g.bindTexture(g.TEXTURE_2D, s.texture);
      g.uniform1i(p.at(name), unit);
    });
    more?.(p.at);
    g.drawArrays(g.TRIANGLES, 0, 3);
  };

  let spot: Place = { w: 1, h: 1, x: 0, y: 0, r: 1, half: 1, shade: [0, 1], sink: [0, 1] };
  let density = 1;
  let size = [1, 1]; // of the picture, in real pixels
  let crop = { x: 0, w: 1, h: 1 }; // the part of the window with the robot in it, from the top

  return {
    parts: shape.parts,
    slow,
    rain,
    brush,
    /** pixels: how many real pixels each CSS pixel gets. Alone, the picture is in the top left corner of the canvas. */
    resize: (place: Place, pixels: number) => {
      spot = place;
      const [w, h] = (size = [place.w, place.h].map((x) => Math.max(2, Math.round(x * pixels))));
      density = w / place.w;
      if (paper && (behind?.w !== w || behind?.h !== h)) {
        drop(behind);
        behind = sheet(w, h, g.RGBA8);
      }
      const half = Math.min(place.w / 2, place.half);
      crop = { x: place.x - half, w: half * 2, h: Math.min(place.h, place.sink[1] + 2) };
      makeStage(Math.max(2, Math.round(crop.w * density)), Math.max(2, Math.round(crop.h * density)));
      const all = paper ? [] : stages;
      const [wide, tall] = [Math.max(w, ...all.map(({ scene }) => scene.w)), Math.max(h, ...all.map(({ scene }) => scene.h))];
      if (canvas.width !== wide || canvas.height !== tall) [canvas.width, canvas.height] = [wide, tall];
    },
    draw: (f: Frame, weather?: Weather | null) => {
      const s = stage!;
      const { w, h } = s.scene;
      // the robot, by itself
      g.bindFramebuffer(g.FRAMEBUFFER, s.frame);
      g.viewport(0, 0, w, h);
      g.disable(g.BLEND);
      g.enable(g.CULL_FACE);
      g.enable(g.DEPTH_TEST);
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT);
      g.useProgram(robot.program);
      g.bindVertexArray(body);
      const zoom = f.scale * 2;
      const [x, y] = [spot.x - crop.x + f.shift[0], spot.y + f.shift[1]];
      g.uniform4f(robot.at("view"), zoom / crop.w, zoom / crop.h, (x * 2) / crop.w - 1, 1 - (y * 2) / crop.h);
      g.uniformMatrix4fv(robot.at("matrices"), false, f.matrices);
      g.uniformMatrix4fv(robot.at("foot"), false, f.foot);
      g.uniform4fv(robot.at("states"), f.states);
      g.uniform1f(robot.at("light"), f.light);
      g.uniform1f(robot.at("time"), f.time % 1000);
      g.uniform2fv(robot.at("look"), f.look);
      g.uniform2fv(robot.at("eyes"), f.eyes);
      g.uniformMatrix3fv(robot.at("turn"), false, f.turn);
      g.uniform3fv(robot.at("back"), f.back);
      g.drawElements(g.TRIANGLES, shape.head.triangles, shape.head.wide > 2 ? g.UNSIGNED_INT : g.UNSIGNED_SHORT, 0);
      g.bindFramebuffer(g.READ_FRAMEBUFFER, s.frame);
      g.bindFramebuffer(g.DRAW_FRAMEBUFFER, s.scene.frame);
      g.blitFramebuffer(0, 0, w, h, 0, 0, w, h, g.COLOR_BUFFER_BIT, g.NEAREST);
      g.bindFramebuffer(g.FRAMEBUFFER, s.frame);
      g.invalidateFramebuffer(g.FRAMEBUFFER, [g.COLOR_ATTACHMENT0, g.DEPTH_ATTACHMENT]);

      // its light spills over
      g.bindVertexArray(nothing);
      g.disable(g.CULL_FACE);
      g.disable(g.DEPTH_TEST);
      s.small.forEach((to, i) => {
        const from = i ? s.small[i - 1] : s.scene;
        pass(down, to, { from }, (at) => {
          g.uniform2f(at("dot_"), 1 / from.w, 1 / from.h);
          g.uniform1f(at("first"), i ? 0 : 1);
        });
      });
      let last = s.small[s.small.length - 1];
      for (let i = s.small.length - 2; i >= 0; i--) {
        const from = last;
        pass(up, s.large[i], { from, same: s.small[i] }, (at) => g.uniform2f(at("dot_"), 1 / from.w, 1 / from.h));
        last = s.large[i];
      }

      // what is behind it
      if (behind) {
        g.bindFramebuffer(g.FRAMEBUFFER, behind.frame);
        g.viewport(0, 0, behind.w, behind.h);
        g.clear(g.COLOR_BUFFER_BIT);
        g.enable(g.BLEND);
        g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
        if (weather) rain!.draw(weather);
        brush!.draw(f.stroke);
        g.useProgram(flat.program);
        g.uniform2f(flat.at("whole"), spot.w, spot.h);
        g.uniform2f(flat.at("middle"), spot.x, spot.y);
        g.uniform1f(flat.at("density"), density);
        g.uniform1f(flat.at("radius"), spot.r);
        g.uniform1f(flat.at("thin"), Math.max(1.4, 1 / density));
        g.uniform1f(flat.at("seen"), f.dial);
        g.uniform1f(flat.at("spin"), f.spin);
        g.uniform4fv(flat.at("heights"), f.heights);
        g.uniform4fv(flat.at("hand"), f.hand);
        g.uniform1i(flat.at("mode"), 1);
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, TICKS + 4);
        g.uniform1i(flat.at("mode"), 2);
        g.drawArrays(g.TRIANGLE_STRIP, 0, 194);
        g.disable(g.BLEND);
      }

      // everything together
      g.viewport(0, canvas.height - size[1], size[0], size[1]);
      const cut = [crop.x / spot.w, 1 - crop.h / spot.h, crop.w / spot.w, crop.h / spot.h];
      pass(final, null, { robot: s.scene, glow: last, ...(behind && { behind }) }, (at) => {
        g.uniform2f(at("whole"), spot.w, spot.h);
        g.uniform4fv(at("crop"), cut);
        if (paper) g.uniform3fv(at("paper"), parseColor(paper));
        g.uniform2f(at("shade"), spot.h - spot.shade[0], spot.h - spot.shade[1]);
        g.uniform2f(at("sink"), spot.h - spot.sink[0], spot.h - spot.sink[1]);
        g.uniform1f(at("dawn"), Math.min(1, f.light * 1.6));
      });

      // in front: the lines from the parts to the links
      if (f.lineStates.some((x, i) => i % 2 === 0 && x > 0.004)) {
        g.useProgram(flat.program);
        g.enable(g.BLEND);
        g.uniform4fv(flat.at("lines"), f.lines);
        g.uniform2fv(flat.at("lineStates"), f.lineStates);
        g.uniform1i(flat.at("mode"), 3);
        g.uniform4fv(flat.at("crop"), cut);
        g.uniform2f(flat.at("shade"), spot.h - spot.shade[0], spot.h - spot.shade[1]);
        g.activeTexture(g.TEXTURE0);
        g.bindTexture(g.TEXTURE_2D, s.scene.texture);
        g.uniform1i(flat.at("robot"), 0);
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, MAX_LINES);
        g.uniform1i(flat.at("mode"), 4);
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, MAX_LINES);
      }
    },
    dispose: () => g.getExtension("WEBGL_lose_context")?.loseContext(),
  };
};
export type Painter = Awaited<ReturnType<typeof createPainter>>;
