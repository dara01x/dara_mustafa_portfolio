// The code that rains behind the helmet. The graphics card works out where every letter is from the time alone, so it
// moves by fractions of a pixel and costs next to nothing. It parts around the helmet and keeps away from the text.
import { build, parseColor } from "./painter";

/** Everything that changes from frame to frame. Lengths are in CSS pixels, from the top left of the hero. */
export interface Weather {
  time: number;
  fall: number; // how long it has been falling; runs ahead of the time when the rain hurries
  strength: number; // 0 to 1
  helmet: [number, number, number, number]; // the space it leaves: middle, and how far to the sides and up
  ring: [number, number]; // a ring of orange that runs outwards: its radius and strength
  open: number; // 0 to 1: how much the links can be seen, which it then keeps away from too
  sway: [number, number]; // the near letters move this far with the head
}

/** A rectangle to keep clear: left, top, right, bottom. */
export type Box = [number, number, number, number];

const LETTERS = "{}()<>[]/=;:+*#$&%01{}<>/=;01ABCDEFGHKLMNPRSTXYZabcdefhiknorstuvxz234579@~?!|^_-.".slice(0, 64);
const LENGTH = 26; // letters in the longest stream
const MAX_BOXES = 8;

const VERTEX = `#version 300 es
precision highp float;precision highp int;
uniform vec2 view;
uniform float unit;uniform float gap;uniform float density;
uniform float time;uniform float fall;uniform float strength;
uniform vec4 helmet;uniform vec2 ring;uniform vec2 sway;
uniform vec4 boxes[${MAX_BOXES}];uniform vec4 links[${MAX_BOXES}];uniform float open;
flat out vec4 vLetters;flat out vec4 vColor;flat out float vTurn;
float random(uint a,uint b){
  uint h=a*747796405u+b*2891336453u+277803737u;
  h=((h>>((h>>28u)+4u))^h)*277803737u;
  h=(h>>22u)^h;
  return float(h&0xffffffu)/16777216.;
}
vec2 letter(float r){
  float i=floor(r*64.);
  return vec2(mod(i,8.),floor(i/8.));
}
void main(){
  gl_Position=vec4(2.,2.,0.,1.);
  gl_PointSize=1.;
  vLetters=vColor=vec4(0.);
  vTurn=0.;
  uint stream=uint(gl_VertexID/${LENGTH}),k=uint(gl_VertexID%${LENGTH});
  float r=random(stream,1u);
  float near=r<.42?0.:r<.76?.5:1.; // three distances: far ones are smaller, paler and slower
  float size=mix(12.,19.,near)*unit;
  float count=floor(mix(12.,${LENGTH}.,random(stream,2u)));
  if(float(k)>=count) return;
  float row=size*1.32;
  // each stream falls through the window, waits a little, and comes back somewhere else
  float cycle=view.y+count*row+view.y*(.04+.24*random(stream,3u));
  float turn=fall*mix(30.,78.,near)*unit*(.85+.3*random(stream,4u))/cycle+random(stream,5u);
  uint round=uint(turn);
  float y=fract(turn)*cycle-float(k)*row-size;
  if(y<-40.||y>view.y+40.) return;
  float column=(float(stream)+.5+(random(stream,round+100u)-.5)*.3)*gap;
  vec2 p=vec2(column,y)+sway*mix(.25,1.,near);

  // it parts around the helmet: streams beside it bend, and the ones that would hit it fade out
  vec2 q=(p-helmet.xy)/helmet.zw;
  float push=max(0.,1.-q.y*q.y/1.8);
  push*=push;
  float side=abs(q.x);
  float clear=1.-push*smoothstep(.95,.45,side);
  q.x=(column<helmet.x?-1.:1.)*pow(side*side*side+push,1./3.);
  p=helmet.xy+q*helmet.zw;
  clear*=smoothstep(.98,1.16,length(q));
  if(clear<.01) return;
  // the ring lifts the letters that it passes
  vec2 out_=p-helmet.xy;
  float far=length(out_);
  float lit=(far-ring.x)/(105.*unit);
  lit=exp(-lit*lit)*ring.y;
  p+=out_/max(far,1.)*lit*16.*unit;
  // it fades out near the text and at the edges
  for(int i=0;i<${MAX_BOXES};i++){
    vec2 d=max(max(boxes[i].xy-p,p-boxes[i].zw),0.);
    clear*=mix(.14,1.,smoothstep(0.,1.,length(d)/(60.*unit)));
    d=max(max(links[i].xy-p,p-links[i].zw),0.);
    clear*=1.-open*smoothstep(1.,.2,length(d)/(44.*unit));
  }
  clear*=smoothstep(0.,110.*unit,p.y)*smoothstep(0.,70.*unit,view.y-p.y);

  float tail=1.-float(k)/count;
  float warm=random(stream,round+200u)<.3?exp(-float(k)*.5):0.;
  warm=max(warm,min(lit*2.4,1.));
  float a=mix(.2,.42,near)*tail*(k==0u?1.4:1.);
  a=(a*(1.+1.3*warm)+lit*.55*sqrt(tail))*clear*strength;
  vColor=vec4(mix(vec3(.12,.1,.09),vec3(1.,.392,.02),warm),clamp(a,0.,1.));

  if(a<.004) return;

  // now and then a letter turns into another
  uint id=uint(gl_VertexID);
  float beat=time*(.12+.3*random(id,6u))+random(id,7u)*20.;
  uint now=uint(beat);
  vTurn=smoothstep(.86,1.,fract(beat));
  vLetters=vec4(letter(random(id,now+300u)),letter(random(id,now+301u)));
  gl_PointSize=size*1.5*density;
  gl_Position=vec4(p/view*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);
}`;

const FRAGMENT = `#version 300 es
precision highp float;
uniform sampler2D letters;
flat in vec4 vLetters;flat in vec4 vColor;flat in float vTurn;
out vec4 color;
void main(){
  float a=texture(letters,(vLetters.xy+gl_PointCoord)/8.).r;
  if(vTurn>0.) a=mix(a,texture(letters,(vLetters.zw+gl_PointCoord)/8.).r,vTurn);
  a*=vColor.a;
  color=vec4(vColor.rgb*a,a);
}`;

/** All the letters in one picture, eight in a row. */
const drawLetters = () => {
  const canvas = document.createElement("canvas");
  canvas.width = canvas.height = 512;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 512, 512);
  g.fillStyle = "#fff";
  g.font = "500 42px 'JetBrains Mono', ui-monospace, Menlo, Consolas, monospace";
  g.textAlign = "center";
  g.textBaseline = "middle";
  [...LETTERS].forEach((letter, i) => g.fillText(letter, (i % 8) * 64 + 32, Math.floor(i / 8) * 64 + 33));
  return canvas;
};

export const createRain = async (canvas: HTMLCanvasElement, paperColor: string) => {
  await document.fonts.load("500 42px 'JetBrains Mono'").catch(() => undefined);
  const g = canvas.getContext("webgl2", { alpha: false, antialias: false, depth: false, powerPreference: "high-performance" });
  if (!g) throw new Error("WebGL 2 is not available");
  const { program, check, at } = build(g, VERTEX, FRAGMENT);
  check();
  g.useProgram(program);
  g.bindVertexArray(g.createVertexArray());
  g.bindTexture(g.TEXTURE_2D, g.createTexture());
  g.texImage2D(g.TEXTURE_2D, 0, g.R8, g.RED, g.UNSIGNED_BYTE, drawLetters());
  g.generateMipmap(g.TEXTURE_2D);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAX_LEVEL, 3);
  g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
  g.clearColor(...parseColor(paperColor), 1);
  g.enable(g.BLEND);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);

  let count = 0;
  return {
    resize: (width: number, height: number, pixels: number, boxes: Box[], links: Box[]) => {
      const [w, h] = [Math.max(1, Math.round(width * pixels)), Math.max(1, Math.round(height * pixels))];
      if (canvas.width !== w || canvas.height !== h) {
        canvas.width = w;
        canvas.height = h;
        g.viewport(0, 0, w, h);
      }
      const unit = Math.min(1.7, Math.max(0.86, width / 1440));
      const streams = Math.ceil(width / (22 * unit));
      count = streams * LENGTH;
      g.uniform2f(at("view"), width, height);
      g.uniform1f(at("density"), w / width);
      g.uniform1f(at("unit"), unit);
      g.uniform1f(at("gap"), width / streams);
      for (const [name, list] of [["boxes", boxes], ["links", links]] as const) {
        const all = new Float32Array(MAX_BOXES * 4).fill(-9999);
        all.set(list.slice(0, MAX_BOXES).flat());
        g.uniform4fv(at(name), all);
      }
    },
    draw: (w: Weather) => {
      g.clear(g.COLOR_BUFFER_BIT);
      g.uniform1f(at("time"), w.time);
      g.uniform1f(at("fall"), w.fall);
      g.uniform1f(at("strength"), w.strength);
      g.uniform4fv(at("helmet"), w.helmet);
      g.uniform2fv(at("ring"), w.ring);
      g.uniform1f(at("open"), w.open);
      g.uniform2fv(at("sway"), w.sway);
      g.drawArrays(g.POINTS, 0, count);
      canvas.style.visibility = "visible";
    },
    dispose: () => {
      canvas.style.visibility = "";
      g.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
};
export type Rain = Awaited<ReturnType<typeof createRain>>;
