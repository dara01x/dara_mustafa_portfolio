/** Makes a program for the graphics card. Call check once all of them have been started: that is when it waits. */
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
