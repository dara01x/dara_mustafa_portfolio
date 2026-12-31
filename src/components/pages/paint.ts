// Brush strokes on one canvas: any number of lines, each painted from here to there, in any colour.
import { build, compiled } from "../hero/helmet/build";
import { trace, type Knot, type Line } from "./stroke";

const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec2 place;layout(location=1) in vec2 along;
uniform vec2 whole;uniform float move;out vec2 at;out vec2 spot;
void main(){at=along;spot=place+vec2(move,0.);gl_Position=vec4(spot/whole*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform float from;uniform float to;uniform float unit;uniform float shift;uniform float full;
uniform sampler2D pic;uniform vec4 box;uniform float level;
in vec2 at;in vec2 spot;out vec4 color;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){
  float v=at.y*1.12,k=(at.x+shift)/unit;
  if(at.x>to+unit*.12||at.x<from-unit*.12) discard;
  // the fine drawing only where it is seen: at the edges, at both ends and where the brush runs dry
  bool solid=full>.5,tip=at.x>to-unit*.16||at.x<from+unit*.16;
  float hair=.5,edge=1.,wet=1.,rough=0.;
  if(tip||!solid) hair=noise(vec2(v*13.+3.,k*3.+3.))*.45+noise(vec2(v*34.+9.,k*7.))*.35+noise(vec2(v*70.,k*16.+3.))*.2;
  if(abs(v)>.74) edge=1.-abs(v)+(noise(vec2(k*34.+3.,v>0.?1.5:7.5))-.5)*.16+(noise(vec2(k*120.,v>0.?3.5:9.5))-.5)*.07;
  if(!solid){
    float dry=mix(-.16,.40,smoothstep(.35,.9,noise(vec2(k*1.7+2.,.5))));
    dry-=full;
    wet=smoothstep(dry-.09,dry+.09,hair+.16*(1.-v*v));
  }
  if(tip) rough=((hair-.5)*.10+(noise(vec2(v*3.4+shift*.13,2.5))-.5)*.10+(noise(vec2(v*9.+shift*.31,5.5))-.5)*.06)*unit;
  float a=smoothstep(0.,.10,edge)*wet*smoothstep(0.,unit*.012,to+rough-at.x)*smoothstep(0.,unit*.012,at.x-from-rough);
  if(a<.003) discard;
  vec3 c;
  if(box.z>0.) c=textureLod(pic,clamp((spot-box.xy)/box.zw,.003,.997),level).rgb;
  else c=mix(vec3(1.,.42,.05),vec3(.95,.32,.0),noise(vec2(v*20.,k*4.+3.))*.8);
  color=vec4(c*a,a);
}`;
export interface Stroke {
  line: Line;
  length: number;
  shape: WebGLVertexArrayObject;
  buffer: WebGLBuffer;
  /** The length after which the hairs of the brush change: more for a wider brush. */
  unit: number;
}
export interface Picture {
  texture: WebGLTexture;
  w: number;
  h: number;
}
export type Box = [number, number, number, number];
/** Where a picture goes so that it fills this box, from its top on; "left" shows its left side where it is too wide. */
export const cover = (p: Picture, [x, y, w, h]: Box, left = false): Box => {
  const k = Math.max(w / p.w, h / p.h);
  return [left ? x : x + (w - p.w * k) / 2, y, p.w * k, p.h * k];
};
interface Look {
  /** Paints this picture, at this place, in place of orange. */
  picture?: Picture | null;
  box?: Box;
  from?: number;
  to?: number;
  /** Moves the hairs along the line. */
  shift?: number;
  /** 0: dry brush; 0.4: hardly any gaps. */
  full?: number;
  /** Moves the whole stroke sideways. */
  x?: number;
}
export type Paint = NonNullable<ReturnType<typeof createPaint>>;
/** Starts the brush of a canvas. Null: not possible here. */
export const startPaint = (canvas: HTMLCanvasElement) => {
  const g = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  return g && { g, brush: build(g, VERTEX, FRAGMENT) };
};
/** The same as createPaint, but nothing on the page has to wait for it. */
export const preparePaint = async (canvas: HTMLCanvasElement, onBack: () => void) => {
  const started = startPaint(canvas);
  if (started) await compiled(started.g, started.brush.program);
  return createPaint(canvas, onBack, started);
};
/** Paints on this canvas. Null: not possible here. `onBack`: the graphics card had dropped everything, so strokes and
 * pictures must be made again. */
export const createPaint = (canvas: HTMLCanvasElement, onBack: () => void, started = startPaint(canvas)) => {
  if (!started) return null;
  const { g } = started;
  const card = g.getExtension("WEBGL_debug_renderer_info");
  let { brush } = started;
  let whole = [1, 1];
  const setUp = () => {
    brush.check();
    g.useProgram(brush.program);
    g.enable(g.BLEND);
    g.blendFunc(g.ONE, g.ONE_MINUS_SRC_ALPHA);
  };
  setUp();
  const onLost = (e: Event) => e.preventDefault(); // so that it may come back
  const onRestored = () => {
    brush = build(g, VERTEX, FRAGMENT);
    setUp();
    onBack();
  };
  canvas.addEventListener("webglcontextlost", onLost);
  canvas.addEventListener("webglcontextrestored", onRestored);
  return {
    canvas,
    /** Drawn without a graphics card: it needs fewer pixels to move smoothly. */
    slow: /swiftshader|llvmpipe|software|basic render/i.test(String(g.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : g.RENDERER))),
    isLost: () => g.isContextLost(),
    /** The size on the page, and at most how many pixels it is drawn with; `slowly`: without a graphics card. */
    size(w: number, h: number, most = 6e6, slowly = 3e5) {
      const density = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt((this.slow ? slowly : most) / (w * h)));
      canvas.width = Math.round(w * density);
      canvas.height = Math.round(h * density);
      g.viewport(0, 0, canvas.width, canvas.height);
      whole = [w, h];
      g.uniform2f(brush.at("whole"), w, h);
    },
    /** Loads a picture for painting with. */
    async picture(src: string): Promise<Picture | null> {
      try {
        const answer = await fetch(src);
        if (!answer.ok) return null;
        const image = await createImageBitmap(await answer.blob());
        if (g.isContextLost()) return null;
        const texture = g.createTexture()!;
        g.bindTexture(g.TEXTURE_2D, texture);
        g.texImage2D(g.TEXTURE_2D, 0, g.RGBA, g.RGBA, g.UNSIGNED_BYTE, image);
        g.generateMipmap(g.TEXTURE_2D);
        g.texParameteri(g.TEXTURE_2D, g.TEXTURE_MIN_FILTER, g.LINEAR_MIPMAP_LINEAR);
        for (const side of [g.TEXTURE_WRAP_S, g.TEXTURE_WRAP_T]) g.texParameteri(g.TEXTURE_2D, side, g.CLAMP_TO_EDGE);
        const { width: w, height: h } = image;
        image.close();
        return { texture, w, h };
      } catch {
        return null;
      }
    },
    /** `unit`: the length after which the hairs of the brush change; more for a wider brush. */
    lay(knots: Knot[], unit = Math.max(...knots.map((k) => k[2])) * 47): Stroke {
      const line = trace(knots);
      const [shape, buffer] = [g.createVertexArray()!, g.createBuffer()!];
      g.bindVertexArray(shape);
      g.bindBuffer(g.ARRAY_BUFFER, buffer);
      g.bufferData(g.ARRAY_BUFFER, line.edges, g.STATIC_DRAW);
      for (const i of [0, 1]) {
        g.enableVertexAttribArray(i);
        g.vertexAttribPointer(i, 2, g.FLOAT, false, 16, i * 8);
      }
      return { line, length: line.length, shape, buffer, unit };
    },
    drop(strokes: Stroke[]) {
      for (const { shape, buffer } of strokes) {
        g.deleteVertexArray(shape);
        g.deleteBuffer(buffer);
      }
    },
    clear: () => g.clear(g.COLOR_BUFFER_BIT),
    draw(s: Stroke, { from = -1e6, to = 1e6, shift = 0, full = 0, x = 0, picture, box }: Look = {}) {
      if (to <= from) return;
      g.bindVertexArray(s.shape);
      for (const [name, value] of Object.entries({ from, to, unit: s.unit, shift, full, move: x })) g.uniform1f(brush.at(name), value);
      const place: Box = picture && box ? box : [0, 0, 0, 0];
      g.uniform4f(brush.at("box"), ...place);
      if (picture && box) {
        g.uniform1f(brush.at("level"), Math.max(0, Math.log2((picture.w / box[2]) * (whole[0] / canvas.width)) - 0.35));
        g.bindTexture(g.TEXTURE_2D, picture.texture);
      }
      g.drawArrays(g.TRIANGLE_STRIP, 0, s.line.points.length * 2);
    },
    dispose: () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      g.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
};

/** Rows of strokes that together cover a box: each a little slanted, the outer edges rough. */
export const rows = (paint: Paint, [x, y, w, h]: Box, n: number, { slant = 0.035, over = 0.62, out = 0, unit = 1000 } = {}) =>
  Array.from({ length: n }, (_, i) => {
    const step = h / n;
    const [half, rise] = [step * over, w * slant];
    const [a, b] = [x - out, x + w + out];
    const mid = y + step * (i + 0.5);
    // the first and the last row end where the box ends
    const top = i === 0 ? half - step / 2 : i === n - 1 ? step / 2 - half : 0;
    const knots: Knot[] = [
      [a, mid + top + rise / 2, half],
      [a + w * 0.33, mid + top + rise * 0.3, half * 1.02],
      [a + w * 0.68, mid + top - rise * 0.18, half],
      [b, mid + top - rise / 2, half],
    ];
    return paint.lay(knots, unit);
  });
