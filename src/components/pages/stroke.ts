// A brush stroke along any path, painted up to any length: the same dry brush as the ring behind the robot.
import { build, compiled } from "../hero/helmet/build";

/** x, y, half of its width. */
export type Knot = [number, number, number];
/** A line through the knots. */
export interface Line {
  /** Its points, a few pixels apart: x, y, length so far. */
  points: [number, number, number][];
  length: number;
  /** Both edges of the stroke, for the graphics card. */
  edges: Float32Array;
}

const SOFT = 1.12; // the drawing is this much wider than the stroke, for its rough edges

export const trace = (knots: Knot[]): Line => {
  const dense: Knot[] = [];
  for (let i = 0; i < knots.length - 1; i++) {
    const [a, b, c, d] = [knots[Math.max(0, i - 1)], knots[i], knots[i + 1], knots[Math.min(knots.length - 1, i + 2)]];
    // the root of the distances: without loops where the knots stand close together
    const [before, here, after] = [
      [a, b],
      [b, c],
      [c, d],
    ].map(([p, q]) => Math.sqrt(Math.max(1, Math.hypot(q[0] - p[0], q[1] - p[1]))));
    const slope = [0, 1].map((q) => {
      const straight = c[q] - b[q];
      return [
        i ? straight + here * ((b[q] - a[q]) / before - (c[q] - a[q]) / (before + here)) : straight,
        i < knots.length - 2 ? straight + here * ((d[q] - c[q]) / after - (d[q] - b[q]) / (here + after)) : straight,
      ];
    });
    const n = Math.max(2, Math.ceil((here * here) / 7));
    for (let j = 0; j < n; j++) {
      const t = j / n;
      const [t2, t3] = [t * t, t * t * t];
      const [x, y] = [0, 1].map((q) => (2 * t3 - 3 * t2 + 1) * b[q] + (t3 - 2 * t2 + t) * slope[q][0] + (3 * t2 - 2 * t3) * c[q] + (t3 - t2) * slope[q][1]);
      dense.push([x, y, b[2] + (c[2] - b[2]) * t2 * (3 - 2 * t)]);
    }
  }
  dense.push(knots[knots.length - 1]);

  const edges: number[] = [];
  let length = 0;
  const points = dense.map(([x, y, half], i): Line["points"][number] => {
    const [p, q] = [dense[Math.max(0, i - 1)], dense[Math.min(dense.length - 1, i + 1)]];
    if (i) length += Math.hypot(x - p[0], y - p[1]);
    const wide = (half * SOFT) / (Math.hypot(q[0] - p[0], q[1] - p[1]) || 1);
    const [nx, ny] = [-(q[1] - p[1]) * wide, (q[0] - p[0]) * wide];
    edges.push(x + nx, y + ny, length, 1, x - nx, y - ny, length, -1);
    return [x, y, length];
  });
  return { points, length, edges: new Float32Array(edges) };
};

const VERTEX = `#version 300 es
precision highp float;
layout(location=0) in vec2 place;layout(location=1) in vec2 along;
uniform vec2 whole;uniform vec2 corner;out vec2 at;
void main(){at=along;gl_Position=vec4((place-corner)/whole*vec2(2.,-2.)+vec2(-1.,1.),0.,1.);}`;
const FRAGMENT = `#version 300 es
precision highp float;
uniform float end;uniform float unit;uniform float last;
in vec2 at;out vec4 color;
float hash(vec2 p){vec3 q=fract(vec3(p.xyx)*.1031);q+=dot(q,q.yzx+33.33);return fract((q.x+q.y)*q.z);}
float noise(vec2 p){vec2 i=floor(p),f=p-i;f=f*f*(3.-2.*f);return mix(mix(hash(i),hash(i+vec2(1.,0.)),f.x),mix(hash(i+vec2(0.,1.)),hash(i+1.),f.x),f.y);}
void main(){
  float v=at.y*${SOFT},k=at.x/unit;
  if(at.x>end+unit*.12) discard;
  float hair=noise(vec2(v*13.+3.,k*3.+3.))*.45+noise(vec2(v*34.+9.,k*7.))*.35+noise(vec2(v*70.,k*16.+3.))*.2;
  float edge=1.-abs(v)+(noise(vec2(k*34.+3.,v>0.?1.5:7.5))-.5)*.16+(noise(vec2(k*120.,v>0.?3.5:9.5))-.5)*.07;
  float dry=mix(-.16,.40,smoothstep(.35,.9,noise(vec2(k*1.7+2.,.5))));
  dry=mix(dry,.78,smoothstep(.72,1.02,at.x/last)); // it runs out of paint at the end
  float tip=end+(hair-.5)*unit*.16;
  float a=smoothstep(0.,.10,edge)*smoothstep(dry-.09,dry+.09,hair+.16*(1.-v*v))*smoothstep(0.,unit*.012,tip-at.x);
  vec3 c=mix(vec3(1.,.42,.05),vec3(.95,.32,.0),noise(vec2(v*20.,k*4.+3.))*.8);
  color=vec4(c*a,a);
}`;

export type Stroke = NonNullable<ReturnType<typeof createStroke>>;
/** Starts the brush of a canvas. Null: not possible here. */
export const startStroke = (canvas: HTMLCanvasElement) => {
  const g = canvas.getContext("webgl2", { antialias: false, premultipliedAlpha: true });
  return g && { g, brush: build(g, VERTEX, FRAGMENT) };
};
/** The same as createStroke, but nothing on the page has to wait for it. */
export const prepareStroke = async (canvas: HTMLCanvasElement, onBack: () => void) => {
  const started = startStroke(canvas);
  if (started) await compiled(started.g, started.brush.program);
  return createStroke(canvas, onBack, started);
};
/** Paints on this canvas. Null: not possible here. `onBack`: the graphics card had dropped it, and it must be laid again. */
export const createStroke = (canvas: HTMLCanvasElement, onBack: () => void, started = startStroke(canvas)) => {
  if (!started) return null;
  const { g } = started;
  const card = g.getExtension("WEBGL_debug_renderer_info");
  let { brush } = started;
  let count = 0;
  const setUp = () => {
    brush.check();
    g.useProgram(brush.program);
    g.bindBuffer(g.ARRAY_BUFFER, g.createBuffer());
    for (const i of [0, 1]) {
      g.enableVertexAttribArray(i);
      g.vertexAttribPointer(i, 2, g.FLOAT, false, 16, i * 8);
    }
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
    /** Drawn without a graphics card: it needs fewer pixels to move smoothly. */
    slow: /swiftshader|llvmpipe|software|basic render/i.test(String(g.getParameter(card ? card.UNMASKED_RENDERER_WEBGL : g.RENDERER))),
    /** The canvas is a window of this size on the line. `unit`: the length after which the hairs of the brush change. */
    lay: (line: Line, width: number, height: number, density: number, unit: number) => {
      canvas.width = Math.round(width * density);
      canvas.height = Math.round(height * density);
      count = line.points.length * 2;
      g.viewport(0, 0, canvas.width, canvas.height);
      g.bufferData(g.ARRAY_BUFFER, line.edges, g.STATIC_DRAW);
      g.uniform2f(brush.at("whole"), width, height);
      g.uniform1f(brush.at("unit"), unit);
      g.uniform1f(brush.at("last"), line.length);
    },
    /** Paints up to this length; left and top: where the window stands. */
    draw: (end: number, left: number, top: number) => {
      g.uniform1f(brush.at("end"), end);
      g.uniform2f(brush.at("corner"), left, top);
      g.clear(g.COLOR_BUFFER_BIT);
      g.drawArrays(g.TRIANGLE_STRIP, 0, count);
    },
    dispose: () => {
      canvas.removeEventListener("webglcontextlost", onLost);
      canvas.removeEventListener("webglcontextrestored", onRestored);
      g.getExtension("WEBGL_lose_context")?.loseContext();
    },
  };
};
