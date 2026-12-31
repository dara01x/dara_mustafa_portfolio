/** COMPLETION_STATUS_KHR: tells whether the graphics card has read a program, without waiting for it. */
const DONE = 0x91b1;
/**
 * Waits for programs beside the page: asking for anything else of them would hold up everything until they are ready.
 * Browsers that cannot tell go on at once.
 */
export const compiled = async (gl: WebGL2RenderingContext, ...programs: WebGLProgram[]) => {
  if (!gl.getExtension("KHR_parallel_shader_compile")) return;
  const start = performance.now();
  while (!gl.isContextLost() && programs.some((p) => !gl.getProgramParameter(p, DONE)) && performance.now() - start < 8000)
    await new Promise((next) => setTimeout(next, 12));
};

/** Calls `then` once, as soon as this is less than `margin` away from the window. Gives what ends the waiting. */
export const whenNear = (el: Element, margin: string, then: () => void) => {
  const watch = new IntersectionObserver(
    (entries) => {
      if (!entries.some((e) => e.isIntersecting)) return;
      watch.disconnect();
      then();
    },
    { rootMargin: `${margin} 0px` },
  );
  watch.observe(el);
  return () => watch.disconnect();
};

/** Makes a program for the graphics card. Wait for `compiled` before `check`, once all of them have been started. */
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
