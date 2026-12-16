import type maplibregl from 'maplibre-gl'
import lightsPicture from './night-lights.jpg'
import { onGlobe, subsolarPoint } from './sun'

/**
 * Day and night on the globe, as they are now: the side away from the sun is shaded a deep
 * blue, with its towns and cities lit, and the line between fades softly across twilight.
 * A thin glow of air rings the globe on its day side and fades away round the night side.
 *
 * The lights are NASA's Black Marble (2016, public domain), as one picture in the web mercator
 * square: 4096 pixels, its faint land taken down to black so that only the lights are left.
 *
 * A custom WebGL layer over the satellite colours and under the place names. The night is the
 * mercator square as a fine grid, with a row at each pole, drawn through MapLibre's own
 * projection, so it lies on the globe exactly as the satellite tiles do: one pass multiplies
 * what is under it by the shade of night, a second adds the lights. The glow is a shell a
 * little larger than the globe, drawn only while the map is a globe, in place of MapLibre's
 * own air, which this layer turns off.
 */
export function dayAndNight({ strength, now }: {
  /** 1 where the night shows in full, 0 where it is gone: it fades out as the streets come in. */
  strength: (zoom: number) => number
  /** The moment to show. */
  now: () => Date
}): maplibregl.CustomLayerInterface {
  let map: maplibregl.Map
  /** What the layer has made on the GPU: all of it, or nothing before it is added and after it is removed. */
  let gpu: {
    gl: WebGL2RenderingContext
    night: Mesh
    shell: Mesh
    glow: Program<(typeof GLOW_UNIFORMS)[number]>
    /** The night's programs, one for each of MapLibre's projections. */
    nights: Map<string, Program<(typeof NIGHT_UNIFORMS)[number]>>
    lights: WebGLTexture | null
  } | null = null
  let clock: ReturnType<typeof setInterval> | undefined
  const fetchLights = () => { void loadLights() }

  return {
    id: 'day-and-night',
    type: 'custom',
    renderingMode: '2d',
    onAdd(m, gl) {
      map = m
      // MapLibre 5 draws with WebGL 2 where it can. Without it (Safari before 15 has no WebGL 2 at
      // all), the globe stays in daylight with MapLibre's own air round it.
      if (typeof WebGL2RenderingContext === 'undefined' || !(gl instanceof WebGL2RenderingContext)) return
      gpu = { gl, night: mercatorGrid(gl), shell: sphere(gl), glow: compile(gl, GLOW_VERTEX, GLOW_FRAGMENT, GLOW_UNIFORMS), nights: new Map(), lights: null }
      // This layer draws the air itself: MapLibre's, lit by the real sun, would haze the whole globe.
      m.setSky({ ...m.getSky(), 'atmosphere-blend': 0 })
      // The line between day and night moves a quarter of a degree a minute.
      clock = setInterval(() => { if (strength(m.getZoom()) > 0) m.triggerRepaint() }, 60_000)
      // The lights are fetched once the map has settled, so they never hold up the campus.
      m.once('idle', fetchLights)
    },
    onRemove(m) {
      clearInterval(clock)
      m.off('idle', fetchLights)
      if (!gpu) return
      const { gl } = gpu
      for (const program of [...gpu.nights.values(), gpu.glow]) gl.deleteProgram(program.program)
      for (const mesh of [gpu.night, gpu.shell]) {
        gl.deleteVertexArray(mesh.vao)
        for (const buffer of mesh.buffers) gl.deleteBuffer(buffer)
      }
      gl.deleteTexture(gpu.lights)
      gpu = null
    },
    render(_gl, { shaderData, defaultProjectionData: projection }) {
      const amount = strength(map.getZoom())
      if (!gpu || amount <= 0) return
      const { gl, night, shell, glow, nights, lights } = gpu
      const sun = onGlobe(subsolarPoint(now()))
      let nightProgram = nights.get(shaderData.variantName)
      if (!nightProgram) {
        nightProgram = compile(gl, `#version 300 es\n${shaderData.vertexShaderPrelude}\n${shaderData.define}\n${NIGHT_VERTEX}`, NIGHT_FRAGMENT, NIGHT_UNIFORMS)
        nights.set(shaderData.variantName, nightProgram)
      }
      const { uniforms } = nightProgram
      gl.useProgram(nightProgram.program)
      gl.uniformMatrix4fv(uniforms.u_projection_matrix, false, projection.mainMatrix)
      gl.uniformMatrix4fv(uniforms.u_projection_fallback_matrix, false, projection.fallbackMatrix)
      gl.uniform4f(uniforms.u_projection_tile_mercator_coords, ...projection.tileMercatorCoords)
      gl.uniform4f(uniforms.u_projection_clipping_plane, ...projection.clippingPlane)
      gl.uniform1f(uniforms.u_projection_transition, projection.projectionTransition)
      gl.uniform3f(uniforms.u_sun, ...sun)
      gl.uniform1f(uniforms.u_strength, amount)
      gl.activeTexture(gl.TEXTURE0)
      gl.bindTexture(gl.TEXTURE_2D, lights)
      gl.uniform1i(uniforms.u_lights, 0)
      gl.enable(gl.BLEND)
      gl.bindVertexArray(night.vao)
      // Night: multiply the colours under it, leaving the canvas's alpha as it is.
      gl.uniform1i(uniforms.u_pass, 0)
      gl.blendFuncSeparate(gl.ZERO, gl.SRC_COLOR, gl.ZERO, gl.ONE)
      gl.drawElements(gl.TRIANGLES, night.count, gl.UNSIGNED_INT, 0)
      if (lights) {
        gl.uniform1i(uniforms.u_pass, 1)
        gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ZERO, gl.ONE)
        gl.drawElements(gl.TRIANGLES, night.count, gl.UNSIGNED_INT, 0)
      }
      // How far the map has turned into a globe, from 0 (flat) to 1: the glow goes as it flattens.
      const globeness = shaderData.define.includes('GLOBE') ? projection.projectionTransition : 0
      if (globeness > 0) {
        gl.useProgram(glow.program)
        gl.uniformMatrix4fv(glow.uniforms.u_matrix, false, projection.mainMatrix)
        gl.uniform3f(glow.uniforms.u_sun, ...sun)
        gl.uniform1f(glow.uniforms.u_strength, amount * globeness)
        // Added to the colours under it; where there is only space, it is what the stars show through.
        gl.blendFuncSeparate(gl.ONE, gl.ONE, gl.ONE, gl.ONE)
        gl.bindVertexArray(shell.vao)
        gl.drawElements(gl.TRIANGLES, shell.count, gl.UNSIGNED_INT, 0)
      }
      gl.bindVertexArray(null)
    },
  }

  async function loadLights() {
    const picture = new Image()
    picture.src = lightsPicture
    await picture.decode()
    // The layer may have been removed while the picture decoded.
    if (!gpu) return
    const { gl } = gpu
    const lights = gl.createTexture()
    gl.bindTexture(gl.TEXTURE_2D, lights)
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGB, gl.RGB, gl.UNSIGNED_BYTE, picture)
    // Zoomed out, the whole picture is a few hundred pixels across: mipmaps keep the lights from glittering.
    gl.generateMipmap(gl.TEXTURE_2D)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MIN_FILTER, gl.LINEAR_MIPMAP_LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_MAG_FILTER, gl.LINEAR)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_S, gl.REPEAT)
    gl.texParameteri(gl.TEXTURE_2D, gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE)
    gl.bindTexture(gl.TEXTURE_2D, null)
    gpu.lights = lights
    map.triggerRepaint()
  }
}

type Mesh = { vao: WebGLVertexArrayObject; buffers: WebGLBuffer[]; count: number }

/** Columns and rows across the mercator square: fine enough that its flat triangles follow the globe's curve. */
const CELLS = 256

/**
 * The mercator square as a grid, with a row of points at each pole above and below it: a
 * point is [x, y, pole], where pole is -1 at the North Pole, 1 at the South Pole and 0 elsewhere.
 */
function mercatorGrid(gl: WebGL2RenderingContext): Mesh {
  const rows = CELLS + 3
  return mesh(gl, 3, rows, (column, row) => [
    column / CELLS,
    row === 0 ? 0 : row === rows - 1 ? 1 : (row - 1) / CELLS,
    row === 0 ? -1 : row === rows - 1 ? 1 : 0,
  ])
}

/** A unit sphere, as points on it, for the glow's shell. */
function sphere(gl: WebGL2RenderingContext): Mesh {
  const rows = 65
  return mesh(gl, 3, rows, (column, row) => {
    const lng = (column / CELLS) * 2 * Math.PI
    const lat = (row / (rows - 1) - 0.5) * Math.PI
    return [Math.sin(lng) * Math.cos(lat), Math.sin(lat), Math.cos(lng) * Math.cos(lat)]
  })
}

/** A grid of CELLS columns and `rows` rows of points, made into triangles. */
function mesh(gl: WebGL2RenderingContext, size: number, rows: number, at: (column: number, row: number) => number[]): Mesh {
  const columns = CELLS + 1
  const points = new Float32Array(columns * rows * size)
  for (let row = 0; row < rows; row++) {
    for (let column = 0; column < columns; column++) points.set(at(column, row), (row * columns + column) * size)
  }
  const corners = new Uint32Array((rows - 1) * CELLS * 6)
  let i = 0
  for (let row = 0; row < rows - 1; row++) {
    for (let column = 0; column < CELLS; column++) {
      const a = row * columns + column
      const b = a + columns
      corners.set([a, b, a + 1, a + 1, b, b + 1], i)
      i += 6
    }
  }
  const vao = gl.createVertexArray()
  const buffers = [gl.createBuffer(), gl.createBuffer()]
  gl.bindVertexArray(vao)
  gl.bindBuffer(gl.ARRAY_BUFFER, buffers[0])
  gl.bufferData(gl.ARRAY_BUFFER, points, gl.STATIC_DRAW)
  gl.enableVertexAttribArray(0)
  gl.vertexAttribPointer(0, size, gl.FLOAT, false, size * 4, 0)
  gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, buffers[1])
  gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, corners, gl.STATIC_DRAW)
  gl.bindVertexArray(null)
  return { vao, buffers, count: corners.length }
}

const NIGHT_UNIFORMS = [
  'u_projection_matrix', 'u_projection_fallback_matrix', 'u_projection_tile_mercator_coords',
  'u_projection_clipping_plane', 'u_projection_transition', 'u_sun', 'u_strength', 'u_lights', 'u_pass',
] as const

/** Follows MapLibre's prelude, which gives `projectTile`. */
const NIGHT_VERTEX = `
layout(location = 0) in vec3 a_point;
out vec3 v_sphere;
out vec2 v_uv;
void main() {
  const float PI_ = 3.141592653589793;
  vec2 mercator = a_point.xy;
  float pole = a_point.z;
  float lng = mercator.x * 2.0 * PI_ - PI_;
  float lat = 2.0 * atan(exp(PI_ - mercator.y * 2.0 * PI_)) - 0.5 * PI_;
  v_sphere = pole < -0.5 ? vec3(0.0, 1.0, 0.0) : pole > 0.5 ? vec3(0.0, -1.0, 0.0) : vec3(sin(lng) * cos(lat), sin(lat), cos(lng) * cos(lat));
  v_uv = mercator;
  // MapLibre's projection reads a raw y beyond +-32767.5 as a pole.
  gl_Position = projectTile(mercator, vec2(0.0, pole * 40000.0));
}`

const NIGHT_FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 u_sun;
uniform float u_strength;
uniform sampler2D u_lights;
uniform int u_pass;
in vec3 v_sphere;
in vec2 v_uv;
out vec4 fragColor;
void main() {
  // The sun's height in the sky, as a sine: night once it is about 7 degrees below the horizon.
  float height = dot(normalize(v_sphere), u_sun);
  float dark = smoothstep(0.06, -0.12, height);
  float night = dark * u_strength;
  if (u_pass == 0) {
    // A deep blue night that still lets the land show through, and a little dusk on the day side.
    float dusk = mix(1.0, mix(0.82, 1.0, smoothstep(0.0, 0.35, height)), u_strength);
    fragColor = vec4(mix(vec3(dusk), vec3(0.13, 0.16, 0.29), night), 1.0);
  } else {
    float light = texture(u_lights, v_uv).r;
    vec3 warm = vec3(1.0, 0.86, 0.55);
    fragColor = vec4(warm * pow(light, 1.15) * 1.6 * smoothstep(0.35, 0.9, dark) * u_strength, 0.0);
  }
}`

const GLOW_UNIFORMS = ['u_matrix', 'u_sun', 'u_strength'] as const
/** How far the glow reaches beyond the globe, as a share of its radius. */
const GLOW_REACH = 1.08

const GLOW_VERTEX = `#version 300 es
uniform mat4 u_matrix;
layout(location = 0) in vec3 a_point;
out vec3 v_point;
flat out vec3 v_eye;
void main() {
  v_point = a_point * ${GLOW_REACH};
  // Where the camera is, round the unit globe: the point the projection sends to infinity.
  vec4 eye = inverse(u_matrix) * vec4(0.0, 0.0, 1.0, 0.0);
  v_eye = eye.xyz / eye.w;
  gl_Position = u_matrix * vec4(v_point, 1.0);
}`

const GLOW_FRAGMENT = `#version 300 es
precision highp float;
uniform vec3 u_sun;
uniform float u_strength;
in vec3 v_point;
flat in vec3 v_eye;
out vec4 fragColor;
void main() {
  vec3 ray = normalize(v_point - v_eye);
  // Only the near side of the shell, so that each line of sight counts once.
  if (dot(ray, v_point) > 0.0) discard;
  // How close the line of sight passes to the centre of the globe: 1 at its edge.
  vec3 nearest = v_eye + ray * dot(-v_eye, ray);
  float reach = length(nearest);
  float glow = reach >= 1.0
    ? exp(-(reach - 1.0) / 0.018) * 0.85 + exp(-(reach - 1.0) / 0.05) * 0.25
    // Over the globe, a haze that only thickens close to its edge.
    : exp(-(1.0 - reach) / 0.02) * 0.6;
  float day = smoothstep(-0.25, 0.4, dot(normalize(nearest), u_sun));
  vec3 colour = vec3(0.55, 0.76, 1.0) * glow * day * u_strength;
  fragColor = vec4(colour, max(colour.r, max(colour.g, colour.b)));
}`

type Program<U extends string> = { program: WebGLProgram; uniforms: Record<U, WebGLUniformLocation | null> }

function compile<U extends string>(gl: WebGL2RenderingContext, vertex: string, fragment: string, names: readonly U[]): Program<U> {
  const program = gl.createProgram()
  const shaders = ([[gl.VERTEX_SHADER, vertex], [gl.FRAGMENT_SHADER, fragment]] as const).map(([type, source]) => {
    const shader = gl.createShader(type)!
    gl.shaderSource(shader, source)
    gl.compileShader(shader)
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) throw new Error(`Day and night shader: ${gl.getShaderInfoLog(shader)}`)
    gl.attachShader(program, shader)
    return shader
  })
  gl.linkProgram(program)
  // Once linked, the program keeps what it needs: the shaders can go.
  for (const shader of shaders) {
    gl.detachShader(program, shader)
    gl.deleteShader(shader)
  }
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) throw new Error(`Day and night shader: ${gl.getProgramInfoLog(program)}`)
  const uniforms = Object.fromEntries(names.map((name) => [name, gl.getUniformLocation(program, name)])) as Program<U>['uniforms']
  return { program, uniforms }
}
