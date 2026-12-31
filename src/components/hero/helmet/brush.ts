// The brush stroke behind the robot: one round of a dry brush in orange, painted while the robot flies in. It turns
// slowly, and draws in a little when the helmet comes apart, so that the links have room.
import { build } from "./build";

export interface Stroke {
  time: number;
  grow: number; // 0 to 1 while it is being painted
  open: number; // how far the helmet has come apart
  kick: number; // the jolt when it closes
  drift: [number, number]; // moves it against the head, in radii
}
export type Box = [number, number, number, number]; // left, top, right, bottom in CSS pixels

const DROPS = 16;
const REACH = 1.9; // nothing is painted further out, in radii
const VERTEX = `#version 300 es
precision highp float;
out vec2 uv;
void main(){uv=vec2(gl_VertexID%2,gl_VertexID/2)*2.;gl_Position=vec4(uv*2.-1.,0.,1.);}`;
const FRAGMENT = `#version 300 es
precision highp float;precision highp int;
uniform vec2 whole;uniform float density;uniform vec2 middle;uniform float radius;
uniform float grow;uniform float open;uniform vec2 drift;
uniform vec4 text;uniform vec4 links[8];
uniform float size;uniform float turn;
uniform vec4 drops[${DROPS}];uniform int count; // the drops that are there: where, how large, black or orange
in vec2 uv;out vec4 color;
const float TAU=6.2831853;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
float away(vec4 box,vec2 p){return length(max(max(box.xy-p,p-box.zw),0.));}
void over(inout vec4 k,vec3 c,float a){a=clamp(a,0.,1.);k=k*(1.-a)+vec4(c*a,a);}
/** v: across the stroke, -1 to 1. k: along it, in turns. */
float stroke(float v,float k,float end){
  float hair=noise(vec2(v*13.+3.,k*3.+3.))*.45+noise(vec2(v*34.+9.,k*7.))*.35+noise(vec2(v*70.,k*16.+3.))*.2;
  float edge=1.; // it is only rough where it ends
  if(abs(v)>.785) edge=1.-abs(v)+(noise(vec2(k*34.+3.,v>0.?1.5:7.5))-.5)*.16+(noise(vec2(k*120.,v>0.?3.5:9.5))-.5)*.07;
  float dry=mix(-.2,.74,smoothstep(.12,1.05,k/end)); // it runs out of paint
  float tip=end+(hair-.5)*.30*smoothstep(0.,.5,k);
  float start=smoothstep(-.012,.012,k-.02*(1.-v*v)-(hair-.4)*.02);
  return smoothstep(0.,.10,edge)*smoothstep(dry-.09,dry+.09,hair+.16*(1.-v*v))*start*smoothstep(0.,.025,tip-k);
}
void main(){
  vec2 at=vec2(uv.x,1.-uv.y)*whole,p=(at-middle)/radius-drift;
  p.y-=.03;
  float far=length(p);
  if(far>${REACH}||far<.6) discard;
  vec4 k=vec4(0.);
  if(far<size*1.05+.22){ // the stroke never reaches further
    float t=fract((atan(p.y,p.x)-turn)/TAU),paint=0.,wet=0.;
    float end=1.10*grow;
    for(int i=0;i<2;i++){ // it goes around a little more than once
      float k=t+float(i);
      if(k>end+.2) continue;
      float line=size*(1.02+.030*sin(k*6.+.8)-.085*k);
      float wide=(.175-.03*open)*(.5+.5*smoothstep(0.,.10,k))*(1.-.42*smoothstep(.45,1.1,k))*(1.+.12*sin(k*9.+1.));
      float v=(far-line)/wide;
      if(abs(v)>1.12) continue;
      float a=stroke(v,k,max(end,.05));
      if(a<=0.) continue;
      wet=mix(wet,noise(vec2(v*20.,k*4.+3.))*.6+.4*k,a);
      paint=max(paint,a);
    }
    over(k,mix(vec3(1.,.42,.05),vec3(.93,.29,.0),wet),paint);
  }
  if(far>1.1) for(int i=0;i<count;i++){ // drops that flew off
    vec4 o=drops[i];
    vec2 d=p-o.xy;
    if(dot(d,d)>o.z*o.z*1.7) continue;
    float id=floor(o.w),r=o.z*(1.+.35*(noise(d/o.z*1.2+id)-.5));
    over(k,o.w-id>.25?vec3(.043,.039,.039):vec3(.98,.37,.02),clamp((r-length(d))*radius*density+.5,0.,1.));
  }
  // it keeps off everything there is to read
  if(k.a<=0.) discard;
  float clear=smoothstep(radius*.02,radius*.42,away(text,at));
  if(open>.01) for(int i=0;i<8;i++) clear*=1.-open*smoothstep(radius*.16,radius*.02,away(links[i],at));
  color=k*clear;
}`;

/** Always the same drops: the angle on the stroke, how far out, its size, black or orange. */
const chance = (i: number, k: number) => {
  const x = Math.sin(i * 127.1 + k * 311.7) * 43758.5453;
  return x - Math.floor(x);
};
const DROP = Array.from({ length: DROPS }, (_, i) => ({
  at: 0.1 + 0.95 * chance(i, 3),
  out: 0.3 + 0.42 * chance(i, 8) ** 2,
  size: 0.006 + 0.04 * chance(i, 5) ** 4,
  look: i + (i % 4 ? 0 : 0.5), // its number, and a half more if it is black
}));

export const createBrush = (g: WebGL2RenderingContext) => {
  const { program, check, at } = build(g, VERTEX, FRAGMENT);
  const drops = new Float32Array(DROPS * 4);
  let box = [0, 0, 1, 1]; // the part of the window it is painted in, in real pixels
  return {
    program,
    check,
    /** pixels: how many real pixels each CSS pixel gets. text and links: what it keeps off. */
    resize: (w: number, h: number, pixels: number, [x, y, r]: [number, number, number], text: Box, links: Box[]) => {
      g.useProgram(program);
      g.uniform2f(at("whole"), w, h);
      g.uniform1f(at("density"), pixels);
      g.uniform2f(at("middle"), x, y);
      g.uniform1f(at("radius"), r);
      g.uniform4fv(at("text"), text);
      const all = new Float32Array(32).fill(-9999);
      all.set(links.slice(0, 8).flat());
      g.uniform4fv(at("links"), all);
      const reach = (REACH + 0.1) * r;
      const [left, low] = [Math.max(0, x - reach), Math.max(0, h - y - reach)];
      box = [left, low, x + reach - left, h - y + reach - low].map((v) => Math.ceil(v * pixels));
    },
    draw: (s: Stroke) => {
      if (s.grow < 0.001) return;
      g.useProgram(program);
      const size = 0.965 * (1 - 0.09 * s.open + s.kick * 0.08);
      const turn = 2.35 + s.open * 1.5 + (s.time % 3600) * 0.018;
      let count = 0;
      for (const { at, out, size: own, look } of DROP) {
        if (at > 1.1 * s.grow) continue;
        const angle = turn + at * Math.PI * 2;
        drops.set([Math.cos(angle) * (size + out), Math.sin(angle) * (size + out), own, look], count++ * 4);
      }
      g.uniform4fv(at("drops"), drops);
      g.uniform1i(at("count"), count);
      g.uniform1f(at("size"), size);
      g.uniform1f(at("turn"), turn);
      g.uniform1f(at("grow"), s.grow);
      g.uniform1f(at("open"), s.open);
      g.uniform2fv(at("drift"), s.drift);
      g.enable(g.SCISSOR_TEST);
      g.scissor(box[0], box[1], box[2], box[3]);
      g.drawArrays(g.TRIANGLES, 0, 3);
      g.disable(g.SCISSOR_TEST);
    },
  };
};
