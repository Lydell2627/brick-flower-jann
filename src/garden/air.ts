import {
  Color,
  DataTexture,
  DoubleSide,
  FrontSide,
  LinearFilter,
  LinearMipmapLinearFilter,
  RepeatWrapping,
  RGBAFormat,
  ShaderMaterial,
  Vector3,
  Vector4,
  type IUniform,
  type MeshStandardMaterial,
} from 'three'
import { mix, SUN } from './land'

/*
 * The light, wind and mist that everything in the garden shares. Plants, ground and
 * trees use one small lighting model, so they belong to the same afternoon.
 */

/** Cloudy noise that tiles, for wind, mist and patches of sunlight. */
function cloudTexture(): DataTexture {
  const size = 128
  const data = new Uint8Array(size * size * 4)
  const lattice = (cells: number, seed: number) => {
    const values = Array.from({ length: cells * cells }, (_, i) => {
      const n = Math.sin((i + 1) * 127.1 + seed * 311.7) * 43758.5453
      return n - Math.floor(n)
    })
    return (x: number, y: number) => {
      const u = (x / size) * cells
      const v = (y / size) * cells
      const [x0, y0] = [Math.floor(u), Math.floor(v)]
      const ease = (t: number) => t * t * (3 - 2 * t)
      const at = (i: number, j: number) => values[(i % cells) + (j % cells) * cells]!
      return mix(
        mix(at(x0, y0), at(x0 + 1, y0), ease(u - x0)),
        mix(at(x0, y0 + 1), at(x0 + 1, y0 + 1), ease(u - x0)),
        ease(v - y0),
      )
    }
  }
  for (let channel = 0; channel < 4; channel++) {
    const layers = [4, 8, 16, 32].map((cells, i) => ({ value: lattice(cells, channel * 10 + i), weight: 0.5 ** (i + 1) }))
    for (let y = 0; y < size; y++) {
      for (let x = 0; x < size; x++) {
        const sum = layers.reduce((total, { value, weight }) => total + value(x, y) * weight, 0)
        data[(y * size + x) * 4 + channel] = Math.min(255, Math.max(0, ((sum / 0.9375 - 0.5) * 1.5 + 0.5) * 255))
      }
    }
  }
  const texture = new DataTexture(data, size, size, RGBAFormat)
  texture.wrapS = texture.wrapT = RepeatWrapping
  texture.magFilter = LinearFilter
  texture.minFilter = LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.needsUpdate = true
  return texture
}

/** Uniforms every garden material points at. Change a value here and it changes everywhere. */
export const air = {
  uTime: { value: 0 },
  uSun: { value: new Vector3(...SUN) },
  uSunColor: { value: new Color('#ffcf8a').multiplyScalar(2.9) },
  uSkyColor: { value: new Color('#b4cbd6').multiplyScalar(0.95) },
  uEarthColor: { value: new Color('#7d8a4a').multiplyScalar(0.6) },
  uHaze: { value: new Color('#cbd3c3') },
  uHazeSun: { value: new Color('#ffd995').multiplyScalar(1.2) },
  /** Sky a little above the horizon, and overhead, with a warm band low down. */
  uSkyLow: { value: new Color(0.4, 0.62, 0.78) },
  uSkyHigh: { value: new Color(0.11, 0.31, 0.55) },
  uBand: { value: new Color(1, 0.74, 0.46) },
  /** Strength of the sun's disc; of its rays; of colour itself; of the dark; of the lamps in it. */
  uDisc: { value: 1 },
  uSunny: { value: 1 },
  uColour: { value: 1 },
  uDark: { value: 0 },
  uLamps: { value: 0 },
  /** How much of the night sky there is, and how many of its stars have been joined up. */
  uNight: { value: 0 },
  uStars: { value: 0 },
  /** How much of the trees' shade is there, as they grow. */
  uWood: { value: 1 },
  /** Rises for a moment when a flower is planted. */
  uGlow: { value: 0 },
  /** A ring running out through the grass: x, z, radius, strength. */
  uRipple: { value: new Vector4(0, 0, 0, 0) },
  uClouds: { value: cloudTexture() },
} satisfies Record<string, IUniform>

const SHARED = /* glsl */ `
  uniform float uTime;
  uniform vec3 uSun;
  uniform vec3 uSunColor;
  uniform vec3 uSkyColor;
  uniform vec3 uEarthColor;
  uniform vec3 uHaze;
  uniform vec3 uHazeSun;
  uniform float uGlow;
  uniform vec3 uSkyLow;
  uniform vec3 uSkyHigh;
  uniform vec3 uBand;
  uniform float uDisc;
  uniform float uSunny;
  uniform float uColour;
  uniform float uDark;
  uniform float uLamps;
  uniform float uNight;
  uniform float uStars;
  uniform float uWood;
  uniform vec4 uRipple;
  uniform sampler2D uClouds;
`

/** Puts distance, low mist and glare between the eye and a point. */
const HAZE = /* glsl */ `
  vec3 throughAir(vec3 color, vec3 place, vec3 toEye) {
    float far = distance(cameraPosition, place);
    float drift = texture2D(uClouds, place.xz * 0.021 + vec2(uTime * 0.0045, uTime * 0.002)).r;
    float low = exp(-max(place.y - 0.1, 0.0) * 0.55);
    float haze = 1.0 - exp(-pow(far * 0.0128, 1.7));
    haze += low * drift * drift * smoothstep(8.0, 30.0, far) * 0.40;
    float glare = pow(max(dot(-toEye, uSun), 0.0), 5.0);
    vec3 tone = mix(uHaze, uHazeSun, glare);
    return mix(color, tone, clamp(haze * (1.0 + glare * 0.35), 0.0, 1.0));
  }
`

const VERTEX_TOOLS = /* glsl */ `
  attribute float aShade;
  varying vec3 vPlace;
  varying vec3 vFacing;
  varying vec3 vTone;
  /** How much light shines through from behind, as it does through a petal. */
  varying float vThrough;
  varying float vShade;

  /** Gusts cross the meadow as moving patches; every stalk also trembles a little. */
  vec2 windAt(vec2 xz, float phase) {
    float gust = texture2D(uClouds, xz * 0.022 - vec2(uTime * 0.030, uTime * 0.013)).g;
    float push = smoothstep(0.32, 0.85, gust);
    vec2 sway = vec2(0.86, 0.5) * (push * 0.62 + 0.05);
    float tremble = sin(uTime * (2.1 + phase) + phase * 40.0 + xz.x * 1.7);
    return sway + vec2(tremble, cos(uTime * 1.7 + phase * 31.0)) * (0.035 + push * 0.07);
  }

  /** Bends stalks away from the ring that runs out when a flower lands. */
  vec2 rippleAt(vec2 xz) {
    vec2 away = xz - uRipple.xy;
    float d = length(away);
    float ring = exp(-pow((d - uRipple.z) * 1.35, 2.0));
    return away / max(d, 0.05) * ring * uRipple.w;
  }

  mat2 turned(float angle) {
    float s = sin(angle);
    float c = cos(angle);
    return mat2(c, -s, s, c);
  }
`

const FRAGMENT = /* glsl */ `
  varying vec3 vPlace;
  varying vec3 vFacing;
  varying vec3 vTone;
  varying float vThrough;
  varying float vShade;

  void main() {
    vec3 tone = vTone;
    vec3 facing = normalize(vFacing);
    #ifdef TWO_SIDED
      if (!gl_FrontFacing) facing = -facing;
    #endif
    TONE
    vec3 toEye = normalize(cameraPosition - vPlace);
    // Slow cloud shadows everywhere, and small dancing spots of sun under the trees.
    float cloud = texture2D(uClouds, vPlace.xz * 0.012 + uTime * 0.0035).b;
    float spots = texture2D(uClouds, vPlace.xz * 0.115 + vec2(sin(uTime * 0.35), cos(uTime * 0.28)) * 0.012).a;
    float sunlit = mix(0.62, 1.12, smoothstep(0.3, 0.62, cloud));
    sunlit *= mix(1.0, 0.1 + 1.15 * smoothstep(0.56, 0.74, spots), vShade * uWood);
    float front = max(dot(facing, uSun) * 0.62 + 0.38, 0.0);
    float behind = pow(max(dot(-toEye, uSun), 0.0), 2.5) * vThrough;
    vec3 ambient = mix(uEarthColor, uSkyColor, facing.y * 0.5 + 0.5);
    vec3 color = tone * (ambient + uSunColor * (front * front + behind) * sunlit * (1.0 + uGlow * 0.32));
    // Lamps throw warm pools along the path.
    float off = vPlace.x - (1.5 * sin(vPlace.z * 0.23 + 0.9) + 0.45 * sin(vPlace.z * 0.57));
    float pools = 0.55 + 0.45 * sin(vPlace.z * 2.9);
    color += tone * vec3(1.35, 0.66, 0.22) * uLamps * pools * exp(-off * off * 0.16) * exp(-max(vPlace.y, 0.0) * 0.45) * smoothstep(-19.0, -13.0, vPlace.z);
    #ifndef KEEPS_COLOUR
      color = mix(vec3(dot(color, vec3(0.32, 0.55, 0.13))), color, uColour);
    #endif
    color = throughAir(color, vPlace, toEye);
    gl_FragColor = vec4(color, 1.0);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }
`

interface Natural {
  /** Attributes and helpers for the vertex shader. */
  head?: string
  /** Sets vPlace, vFacing and vTone; may set vThrough. */
  body: string
  /** Extra declarations for the fragment shader. */
  fragmentHead?: string
  /** Fragment code that may change `tone` or `facing`, using vPlace. */
  tone?: string
  twoSided?: boolean
  /** Stays bright while the rest of the garden is grey. */
  vivid?: boolean
  uniforms?: Record<string, IUniform>
}

/** A matt, sunlit surface out in the garden air. */
export function natural({ head = '', body, tone = '', twoSided = false, vivid = false, fragmentHead = '', uniforms = {} }: Natural): ShaderMaterial {
  return new ShaderMaterial({
    uniforms: { ...air, ...uniforms },
    side: twoSided ? DoubleSide : FrontSide,
    defines: { ...(twoSided && { TWO_SIDED: '' }), ...(vivid && { KEEPS_COLOUR: '' }) },
    vertexShader: /* glsl */ `
      ${SHARED}
      ${VERTEX_TOOLS}
      ${head}
      void main() {
        vThrough = 0.0;
        vShade = aShade;
        ${body}
        gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
      }
    `,
    fragmentShader: `${SHARED}${HAZE}${fragmentHead}${FRAGMENT.replace('TONE', tone)}`,
  })
}

/** For things drawn as light or vapour: sky, rays, mist, sparkles. */
export const SKY_TOOLS = `${SHARED}${HAZE}`

/** Sets an ordinary shiny material in the same haze as everything else. */
export function inTheAir(material: MeshStandardMaterial): MeshStandardMaterial {
  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, air)
    shader.vertexShader = shader.vertexShader
      .replace('#include <common>', '#include <common>\nvarying vec3 vPlace;')
      .replace('#include <project_vertex>', '#include <project_vertex>\nvPlace = (modelMatrix * vec4(transformed, 1.0)).xyz;')
    shader.fragmentShader = shader.fragmentShader
      .replace('#include <common>', `#include <common>\nvarying vec3 vPlace;\n${SHARED}${HAZE}`)
      .replace(
        '#include <tonemapping_fragment>',
        'gl_FragColor.rgb = throughAir(gl_FragColor.rgb, vPlace, normalize(cameraPosition - vPlace));\n#include <tonemapping_fragment>',
      )
  }
  return material
}
