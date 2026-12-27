// Draws the helmet and its dial with plain WebGL, made to be light enough for any computer.
// All light, reflections and soft shadows were worked out beforehand and are stored in two small files:
//   helmet.bin         the shape, and how much light reaches every point with the helmet shut and apart
//   helmet-light.webp  every material painted on a ball: the colour for each direction a surface can face
import { MeshoptDecoder } from "meshoptimizer/decoder";
import shapeUrl from "@/assets/helmet/helmet.bin?url";
import lightUrl from "@/assets/helmet/helmet-light.webp";

export const TICKS = 144;
export const DISTANCE = 1.8 / Math.tan(Math.PI / 18); // of the camera
export const MAX_LINES = 6;

export interface Part {
  name: string;
  pivot: [number, number, number];
  /** Some points on its surface (x, y, z, x, y, z...), to measure it and to find what is under the cursor. */
  points: Float32Array;
}

/** Everything that changes from frame to frame. Lengths are in CSS pixels, from the middle of the dial. */
export interface Frame {
  scale: number; // pixels per unit of the model
  shift: [number, number]; // moves the helmet to the middle of the dial
  radius: number; // of the dial
  matrices: Float32Array; // 4 x 4 for each part
  states: Float32Array; // for each part: how far it is out, highlight, how far it has faded, unused
  look: [number, number]; // where the eyes look, -1 to 1
  eyes: [number, number]; // brightness, how wide they are open
  spin: number; // of the ring of ticks, in radians
  heights: Float32Array; // how far each tick has grown
  hand: [number, number, number, number]; // the orange arc: start and length in radians, thickness, how much it fades to its start
  shadow: [number, number]; // width and strength
  lines: Float32Array; // for each line: x, y at the link, x, y at the part
  lineStates: Float32Array; // for each line: opacity, highlight
}

const VERSION = "#version 300 es\nprecision highp float;precision highp int;\n";

const helmetVertex = (parts: number) => `${VERSION}
layout(location=0) in vec3 position;
layout(location=1) in uvec2 ids;
layout(location=2) in vec2 octa;
layout(location=3) in vec2 lights;
uniform mat4 matrices[${parts}];
uniform vec4 states[${parts}];
uniform float size;
uniform vec4 view; // scale and shift
out vec3 vNormal;out vec3 vWorld;out vec3 vHead;out vec4 vState;out float vOut;
flat out int vMaterial;
void main(){
  vec3 n=vec3(octa,1.-abs(octa.x)-abs(octa.y));
  if(n.z<0.) n.xy=(1.-abs(n.yx))*vec2(n.x<0.?-1.:1.,n.y<0.?-1.:1.);
  mat4 m=matrices[ids.x];
  vec4 state=states[ids.x];
  vHead=position*size;
  vec3 p=(m*vec4(vHead,1.)).xyz;
  vNormal=mat3(m)*n;
  vWorld=p;
  vOut=n.x;
  vState=vec4(mix(lights.x,lights.y,clamp(state.x,0.,1.)),state.yzw);
  vMaterial=int(ids.y);
  float w=${DISTANCE.toFixed(4)}-p.z;
  gl_Position=vec4(p.xy*view.xy*${DISTANCE.toFixed(4)}+view.zw*w,3.*w-28.,w); // drawn from 7 to 14 away
}`;

const HELMET_FRAGMENT = `${VERSION}
uniform sampler2D light;
uniform sampler2D print;
uniform vec2 look;
uniform vec2 eyes;
uniform vec3 paper;
in vec3 vNormal;in vec3 vWorld;in vec3 vHead;in vec4 vState;in float vOut;
flat in int vMaterial;
out vec4 color;
void main(){
  vec3 n=normalize(vNormal);
  vec3 v=normalize(vec3(0.,0.,${DISTANCE.toFixed(4)})-vWorld);
  float s=vState.x;
  vec3 c;
  if(vMaterial==6) c=vec3(.25+.75*eyes.x);
  else{
    // the ball point that mirrors the same spot of the studio
    vec3 h=normalize(reflect(-v,n)+vec3(0.,0.,1.0001));
    vec2 cell=vec2(float(vMaterial%3),float(vMaterial/3));
    c=texture(light,(cell+.5+vec2(h.x,-h.y)*.468)/vec2(3.,2.)).rgb;
    c*=c;
    if(vMaterial==1){
      float side=vHead.x<0.?-1.:1.;
      vec2 q=vec2(.5-vHead.z*.45*side,.5-vHead.y*.45)*1024.;
      float a=texture(print,(q-vec2(350.,606.))/vec2(128.,80.)).r*smoothstep(.15,.30,vOut*side);
      c=mix(c,vec3(.9),a);
    }
    float hard=vMaterial>=4?.45:vMaterial==3?.12:.0;
    c*=mix(mix(vec3(.075,.058,.05),vec3(1.),s),vec3(1.),hard);
    if(vMaterial==5){
      // the eyes, and studio windows reflected in the glass: a slanted one on the side, a narrow one around the corner
      vec2 p=vec2(abs(vHead.x-look.x*.05)-.285,vHead.y-.085+look.y*.04);
      p.y-=p.x*.34;
      vec2 w=abs(vec2(p.x-p.y*.6,p.y))-vec2(.098,.0185*eyes.y);
      float d=length(max(w,0.))+min(max(w.x,w.y),0.);
      c+=vec3(1.,.93,.88)*(smoothstep(.006,-.006,d)*1.6+.16*exp(-max(d,0.)*16.))*eyes.x*step(.1,vHead.z);
      float inside=smoothstep(-.153,-.110,vHead.y)*smoothstep(.0,.04,.250+.14*abs(vHead.x)-vHead.y);
      float edge=.30-.42*(vHead.y-.06)+look.x*.10;
      float side=smoothstep(edge+.004,edge-.004,vHead.z)*smoothstep(-.05,.30,vHead.z);
      float at=vHead.x-.30*(vHead.y-.06)+look.x*.12;
      float front=smoothstep(.120,.126,at)*smoothstep(.25,.13,at)*smoothstep(.3,.5,vHead.z);
      c+=vec3(.16*side*side+.26*front)*inside;
    }
  }
  float rim=pow(1.-max(dot(n,v),0.),3.);
  c=c*(1.+.28*vState.y)+vec3(1.,.12,.0)*rim*vState.y*.9;
  color=vec4(mix(sqrt(c),paper,vState.z),1.);
}`;

// Everything flat: 0 the shadow on the ground, 1 the ticks, 2 the arc, 3 the lines, 4 their dots.
// Each shape is a strip that is a little too large, and fades out over its last pixel: smooth without extra work.
const FLAT_VERTEX = `${VERSION}
uniform int mode;
uniform float halfSize;uniform float radius;uniform float thin;
uniform float spin;uniform vec4 heights[${TICKS / 4}];uniform vec4 hand;
uniform vec2 shadow;
uniform vec4 lines[${MAX_LINES}];uniform vec2 lineStates[${MAX_LINES}];
uniform vec3 ink;
out vec2 vAt;out vec2 vHalf;out vec4 vColor;
const float TAU=6.2831853;
void main(){
  vec2 corner=vec2(float(gl_VertexID%2),float(gl_VertexID/2));
  vec2 a,b;
  float w=thin*.5;
  vColor=vec4(ink,1.);
  if(mode==0){
    vec2 r=radius*vec2(shadow.x,.13);
    vAt=corner*2.-1.;
    vHalf=vec2(shadow.y,0.);
    gl_Position=vec4((vec2(0.,radius*.9)+vAt*r)/halfSize*vec2(1.,-1.),0.,1.);
    return;
  }
  if(mode==1){
    int i=gl_InstanceID;
    bool hair=i>=${TICKS};
    float t=hair?float(i-${TICKS})*TAU*.25:float(i)/${TICKS}.*TAU+spin;
    float grow=hair?0.:heights[i/4][i%4];
    float from=.985,to=hair?1.1:i%36==0?.875:i%12==0?.90:.954;
    if(!hair){to-=grow*.055;w*=1.+grow*.5;}
    vec2 d=vec2(sin(t),-cos(t));
    a=d*from*radius;b=d*to*radius;
    vColor=vec4(hair?vec3(.56,.553,.545):vec3(.957,.337,.114),1.);
  }else if(mode==2){
    float along=float(gl_VertexID/2)/96.;
    float side=float(gl_VertexID%2)*2.-1.;
    w=radius*.015*hand.z;
    vHalf=vec2(hand.y*radius,w);
    vAt=vec2(mix(-w-1.,vHalf.x+w+1.,along),side*(w+1.));
    float t=hand.x+vAt.x/radius;
    vColor=vec4(1.,.392,.02,mix(1.,along*along,hand.w));
    gl_Position=vec4(vec2(sin(t),-cos(t))*(radius+vAt.y)/halfSize*vec2(1.,-1.),0.,1.);
    return;
  }else{
    vec4 l=lines[gl_InstanceID];
    vec2 state=lineStates[gl_InstanceID];
    vColor.a=state.x;
    if(mode==3){a=l.xy;b=l.zw;w=thin*(.62+.45*state.y);}
    else{
      float r=clamp(radius*.02,4.,8.)*(1.+.4*state.y);
      vAt=(corner*2.-1.)*(r+2.);
      vHalf=vec2(r,state.y);
      gl_Position=vec4((l.zw+vAt)/halfSize*vec2(1.,-1.),0.,1.);
      return;
    }
  }
  vec2 along=b-a;
  float len=max(length(along),.001);
  along/=len;
  vHalf=vec2(len*.5,w);
  vAt=(corner*2.-1.)*(vHalf+1.);
  vec2 p=(a+b)*.5+along*vAt.x+vec2(-along.y,along.x)*vAt.y;
  gl_Position=vec4(p/halfSize*vec2(1.,-1.),0.,1.);
}`;

const FLAT_FRAGMENT = `${VERSION}
uniform int mode;uniform float density;
in vec2 vAt;in vec2 vHalf;in vec4 vColor;
out vec4 color;
void main(){
  float a;
  vec3 c=vColor.rgb;
  if(mode==0){
    float d=dot(vAt,vAt);
    a=exp(-d*4.2)*(1.-d*d)*vHalf.x*step(d,1.);
    a+=(fract(sin(dot(gl_FragCoord.xy,vec2(12.9898,78.233)))*43758.5453)-.5)/255.; // hides colour steps
    c=vec3(.16,.11,.08);
  }else if(mode==2){
    float d=length(vec2(max(max(-vAt.x,vAt.x-vHalf.x),0.),vAt.y)); // round at both ends
    a=clamp((vHalf.y-d)*density+.5,0.,1.);
  }else if(mode==4){
    float d=length(vAt);
    a=clamp((vHalf.x+.75-d)*density+.5,0.,1.);
    float edge=clamp((d-vHalf.x+.75)*density+.5,0.,1.);
    c=mix(mix(vec3(1.),vec3(1.,.392,.02),vHalf.y),vec3(.043,.039,.039),edge);
  }else{
    vec2 e=clamp((vHalf-abs(vAt))*density+.5,0.,1.);
    a=e.x*e.y;
  }
  a=clamp(a*vColor.a,0.,1.);
  color=vec4(c*a,a);
}`;

export const build = (gl: WebGL2RenderingContext, vertex: string, fragment: string) => {
  const program = gl.createProgram()!;
  for (const [type, source] of [
    [gl.VERTEX_SHADER, vertex],
    [gl.FRAGMENT_SHADER, fragment],
  ] as const) {
    const shader = gl.createShader(type)!;
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    gl.attachShader(program, shader);
  }
  gl.linkProgram(program);
  const at = new Map<string, WebGLUniformLocation | null>();
  return {
    program,
    check: () => {
      if (gl.getProgramParameter(program, gl.LINK_STATUS)) return;
      const logs = gl.getAttachedShaders(program)!.map((s) => gl.getShaderInfoLog(s));
      throw new Error([gl.getProgramInfoLog(program), ...logs].join("\n"));
    },
    at: (name: string) => {
      if (!at.has(name)) at.set(name, gl.getUniformLocation(program, name));
      return at.get(name)!;
    },
  };
};

const loadImage = async (url: string) => {
  const image = new Image();
  image.src = url;
  await image.decode();
  return image;
};

/** The print on the cheek plate. */
const drawPrint = () => {
  const canvas = document.createElement("canvas");
  canvas.width = 512;
  canvas.height = 320;
  const g = canvas.getContext("2d")!;
  g.fillStyle = "#000";
  g.fillRect(0, 0, 512, 320);
  g.scale(4, 4);
  g.translate(-350, -606);
  g.fillStyle = "#fff";
  g.font = "italic 700 44px 'Albert Sans', Arial, sans-serif";
  g.fillText("DM-01", 366, 648, 110);
  for (let x = 370; x < 458; x += 14) {
    g.beginPath();
    for (const [dx, dy] of [[5, 656], [13, 656], [6, 672], [-2, 672]]) g.lineTo(x + dx, dy);
    g.fill();
  }
  return canvas;
};

const loadShape = async () => {
  const [file] = await Promise.all([fetch(shapeUrl).then((r) => r.arrayBuffer()), MeshoptDecoder.ready]);
  const start = 4 + new DataView(file).getUint32(0, true);
  const head = JSON.parse(new TextDecoder().decode(new Uint8Array(file, 4, start - 4))) as {
    size: number;
    vertices: number;
    triangles: number;
    split: number;
    bytes: [number, number];
    parts: { name: string; pivot: [number, number, number] }[];
  };
  const vertices = new Uint8Array(head.vertices * 16);
  const triangles = new Uint8Array(head.triangles * 2);
  MeshoptDecoder.decodeVertexBuffer(vertices, head.vertices, 16, new Uint8Array(file, start, head.bytes[0]));
  MeshoptDecoder.decodeIndexBuffer(triangles, head.triangles, 2, new Uint8Array(file, start + head.bytes[0], head.bytes[1]));

  const places = new Int16Array(vertices.buffer);
  const found: number[][] = head.parts.map(() => []);
  for (let i = 0; i < head.vertices; i++) found[vertices[i * 16 + 6]].push(i);
  const parts: Part[] = head.parts.map((part, p) => {
    const step = Math.max(1, found[p].length / 160);
    const points: number[] = [];
    for (let i = 0; i < found[p].length; i += step)
      for (let k = 0; k < 3; k++) points.push((places[found[p][Math.floor(i)] * 8 + k] / 32767) * head.size);
    return { ...part, points: new Float32Array(points) };
  });
  return { head, vertices, triangles, parts };
};

/** "#fcf8f5" and the like */
export const parseColor = (hex: string) => [1, 3, 5].map((i) => parseInt(hex.slice(i, i + 2), 16) / 255) as [number, number, number];

export const createPainter = async (canvas: HTMLCanvasElement, paperColor: string) => {
  // Without a graphics card everything is drawn by the processor: then start with fewer pixels.
  const settings: WebGLContextAttributes = { antialias: true, stencil: true, powerPreference: "high-performance" };
  let gl = canvas.getContext("webgl2", { ...settings, failIfMajorPerformanceCaveat: true }) as WebGL2RenderingContext | null;
  const slow = !gl;
  gl ??= canvas.getContext("webgl2", { ...settings, antialias: false }) as WebGL2RenderingContext | null;
  if (!gl) throw new Error("WebGL 2 is not available");
  const g = gl;

  const flat = build(g, FLAT_VERTEX, FLAT_FRAGMENT);
  const [shape, light] = await Promise.all([
    loadShape(),
    loadImage(lightUrl),
    document.fonts.load("italic 700 44px 'Albert Sans'").catch(() => undefined),
  ]);
  const helmet = build(g, helmetVertex(shape.parts.length), HELMET_FRAGMENT);
  helmet.check();
  flat.check();

  const paper = parseColor(paperColor);
  const helmetShape = g.createVertexArray();
  g.bindVertexArray(helmetShape);
  g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ARRAY_BUFFER, shape.vertices, g.STATIC_DRAW);
  g.vertexAttribPointer(0, 3, g.SHORT, true, 16, 0);
  g.vertexAttribIPointer(1, 2, g.UNSIGNED_BYTE, 16, 6);
  g.vertexAttribPointer(2, 2, g.SHORT, true, 16, 8);
  g.vertexAttribPointer(3, 2, g.UNSIGNED_BYTE, true, 16, 12);
  for (let i = 0; i < 4; i++) g.enableVertexAttribArray(i);
  g.bindBuffer(g.ELEMENT_ARRAY_BUFFER, g.createBuffer());
  g.bufferData(g.ELEMENT_ARRAY_BUFFER, shape.triangles, g.STATIC_DRAW);
  const nothing = g.createVertexArray();

  const texture = (unit: number, source: TexImageSource, format: "RGB8" | "R8", levels: number) => {
    g.activeTexture(g.TEXTURE0 + unit);
    g.bindTexture(g.TEXTURE_2D, g.createTexture());
    g.texImage2D(g.TEXTURE_2D, 0, g[format], format === "R8" ? g.RED : g.RGB, g.UNSIGNED_BYTE, source);
    g.generateMipmap(g.TEXTURE_2D);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MAX_LEVEL, levels);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_S, g.CLAMP_TO_EDGE);
    g.texParameteri(g.TEXTURE_2D, g.TEXTURE_WRAP_T, g.CLAMP_TO_EDGE);
  };
  texture(0, light, "RGB8", 3);
  texture(1, drawPrint(), "R8", 5);

  g.useProgram(helmet.program);
  g.uniform1i(helmet.at("light"), 0);
  g.uniform1i(helmet.at("print"), 1);
  g.uniform1f(helmet.at("size"), shape.head.size);
  g.uniform3fv(helmet.at("paper"), paper);
  g.clearColor(0, 0, 0, 0); // the rain is behind it
  g.enable(g.CULL_FACE);
  g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  g.stencilOp(g.KEEP, g.KEEP, g.REPLACE);

  let size = 1;
  let density = 1;
  const { split, triangles } = shape.head;

  return {
    parts: shape.parts,
    slow,
    /** The canvas is a square; its side in CSS pixels, and how many real pixels each of them gets. */
    resize: (side: number, pixels: number) => {
      size = side;
      const real = Math.max(1, Math.round(side * pixels));
      density = real / side;
      if (canvas.width === real) return;
      canvas.width = canvas.height = real;
      g.viewport(0, 0, real, real);
    },
    draw: (f: Frame) => {
      g.clear(g.COLOR_BUFFER_BIT | g.DEPTH_BUFFER_BIT | g.STENCIL_BUFFER_BIT);

      // behind the helmet: shadow, ticks and arc
      g.useProgram(flat.program);
      g.bindVertexArray(nothing);
      g.enable(g.BLEND);
      g.disable(g.CULL_FACE);
      g.uniform1f(flat.at("halfSize"), size / 2);
      g.uniform1f(flat.at("density"), density);
      g.uniform1f(flat.at("radius"), f.radius);
      g.uniform1f(flat.at("thin"), Math.max(1.4, 1 / density));
      g.uniform1f(flat.at("spin"), f.spin);
      g.uniform4fv(flat.at("heights"), f.heights);
      g.uniform4fv(flat.at("hand"), f.hand);
      g.uniform2fv(flat.at("shadow"), f.shadow);
      g.uniform1i(flat.at("mode"), 0);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 4);
      g.uniform1i(flat.at("mode"), 1);
      g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, TICKS + 4);
      g.uniform1i(flat.at("mode"), 2);
      g.drawArrays(g.TRIANGLE_STRIP, 0, 194);

      // the helmet, which also marks where it is dark
      g.useProgram(helmet.program);
      g.bindVertexArray(helmetShape);
      g.disable(g.BLEND);
      g.enable(g.CULL_FACE);
      g.enable(g.DEPTH_TEST);
      g.enable(g.STENCIL_TEST);
      const zoom = (f.scale * 2) / size;
      g.uniform4f(helmet.at("view"), zoom, zoom, (f.shift[0] * 2) / size, (-f.shift[1] * 2) / size);
      g.uniformMatrix4fv(helmet.at("matrices"), false, f.matrices);
      g.uniform4fv(helmet.at("states"), f.states);
      g.uniform2fv(helmet.at("look"), f.look);
      g.uniform2fv(helmet.at("eyes"), f.eyes);
      g.stencilFunc(g.ALWAYS, 0, 1);
      g.drawElements(g.TRIANGLES, split, g.UNSIGNED_SHORT, 0);
      g.stencilFunc(g.ALWAYS, 1, 1);
      g.drawElements(g.TRIANGLES, triangles - split, g.UNSIGNED_SHORT, split * 2);
      g.disable(g.DEPTH_TEST);

      // in front: the lines, black over the page and the pale plates, white over the dark ones
      if (f.lineStates.some((x, i) => i % 2 === 0 && x > 0.004)) {
        g.useProgram(flat.program);
        g.bindVertexArray(nothing);
        g.enable(g.BLEND);
        g.disable(g.CULL_FACE);
        g.uniform4fv(flat.at("lines"), f.lines);
        g.uniform2fv(flat.at("lineStates"), f.lineStates);
        g.uniform1i(flat.at("mode"), 3);
        for (const dark of [0, 1]) {
          g.stencilFunc(g.EQUAL, dark, 1);
          g.uniform3f(flat.at("ink"), dark || 0.043, dark || 0.039, dark || 0.039);
          g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, MAX_LINES);
        }
        g.disable(g.STENCIL_TEST);
        g.uniform1i(flat.at("mode"), 4);
        g.drawArraysInstanced(g.TRIANGLE_STRIP, 0, 4, MAX_LINES);
      }
      g.disable(g.STENCIL_TEST);
    },
    dispose: () => g.getExtension("WEBGL_lose_context")?.loseContext(),
  };
};
export type Painter = Awaited<ReturnType<typeof createPainter>>;
