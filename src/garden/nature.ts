import {
  BackSide,
  BufferAttribute,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  IcosahedronGeometry,
  InstancedBufferAttribute,
  InstancedBufferGeometry,
  InstancedMesh,
  Mesh,
  Object3D,
  ShaderMaterial,
  SphereGeometry,
  Vector3,
  type IUniform,
} from 'three'
import { mergeGeometries, mergeVertices } from 'three/addons/utils/BufferGeometryUtils.js'
import { seeded, type Random } from '../models/pile'
import { air, natural, SKY_TOOLS } from './air'
import { beds, between, fromPath, ground, inPond, mix, noise, onSpot, pathPoints, rough, shade, SPOT_NAMES, SPOTS, STONE, TREES, type TreeSpot } from './land'
import { bedPlot, growth, PATH_PLOT, PLOTS, POND_PLOT, spotPlot, uGone } from './growth'

/* Everything in the garden that was there before the flowers. */

const tone = (hex: string) => new Color(hex)
const blend = (a: Color, b: Color, t: number) => a.clone().lerp(b, t)

/* Sky */

export function sky(): Mesh {
  const material = new ShaderMaterial({
    side: BackSide,
    depthWrite: false,
    uniforms: air,
    vertexShader: /* glsl */ `
      varying vec3 vLook;
      void main() {
        vLook = position;
        gl_Position = projectionMatrix * modelViewMatrix * vec4(position, 1.0);
      }
    `,
    fragmentShader: /* glsl */ `
      ${SKY_TOOLS}
      varying vec3 vLook;

      float chance(float n) { return fract(sin(n * 127.1) * 43758.5453); }

      /** A full moon, far more and smaller stars, the Milky Way, and now and then one that falls. */
      vec3 nightSky(vec3 look, vec2 across, float above, float clear) {
        vec3 light = vec3(0.0);
        float near = dot(look, uSun);
        // The moon: seas on its face, and a ring of light in the damp air round it.
        vec3 side = normalize(cross(uSun, vec3(0.0, 1.0, 0.0)));
        vec2 face = vec2(dot(look, side), dot(look, cross(side, uSun))) / 0.05;
        float disc = smoothstep(1.0, 0.94, length(face)) * step(0.0, near);
        float seas = texture2D(uClouds, face * 0.11 + 0.37).r * 0.6 + texture2D(uClouds, face * 0.3 + 0.1).b * 0.4;
        light += vec3(1.0, 0.97, 0.88) * disc * mix(1.25, 0.72, smoothstep(0.42, 0.68, seas)) * (1.0 - 0.18 * dot(face, face));
        float halo = pow(max(near, 0.0), 700.0) * 0.34 + pow(max(near, 0.0), 90.0) * 0.15 + pow(max(near, 0.0), 12.0) * 0.07;
        light += vec3(0.62, 0.72, 1.0) * halo;
        // Dust between thousands of stars, in a band from one side of the sky to the other.
        float along = dot(look, normalize(vec3(0.62, 0.72, 0.32)));
        float lane = exp(-pow(along * 3.3, 2.0));
        float dust = texture2D(uClouds, across * 0.21).r * 0.6 + texture2D(uClouds, across * 0.55 + 0.4).b * 0.4;
        light += mix(vec3(0.16, 0.17, 0.34), vec3(0.34, 0.26, 0.38), dust) * lane * smoothstep(0.3, 0.75, dust) * (0.35 + uStars * 0.65) * above * clear;
        vec2 cell = floor(across * 96.0);
        float pick = fract(sin(dot(cell, vec2(269.5, 183.3))) * 43758.5453);
        float speck = smoothstep(0.26, 0.0, length(fract(across * 96.0) - 0.5)) * step(0.972 - lane * 0.05 - uStars * 0.016, pick);
        light += mix(vec3(0.7, 0.8, 1.0), vec3(1.0, 0.86, 0.7), fract(pick * 91.0)) * speck * above * clear * (0.35 + 0.4 * uStars) * (1.0 - disc);
        // A falling star every few seconds, once somebody has put the stars in order.
        float turn = floor(uTime / 5.5);
        float t = fract(uTime / 5.5) * 5.5;
        vec2 here = vec2(atan(look.x, -look.z), look.y);
        vec2 from = vec2(chance(turn) * 1.1 - 0.55, 0.3 + chance(turn + 9.0) * 0.16);
        vec2 heading = normalize(vec2(chance(turn + 4.0) - 0.5, -0.34));
        float gone = t * 0.55;
        vec2 off = here - from;
        float behind = gone - dot(off, heading);
        float trail = exp(-pow(dot(off, vec2(-heading.y, heading.x)) * 420.0, 2.0)) * smoothstep(0.0, 0.004, behind) * exp(-behind * 16.0);
        light += vec3(0.9, 0.95, 1.0) * trail * step(0.45, chance(turn + 2.0)) * smoothstep(0.85, 0.15, t) * uStars * step(0.0, -look.z);
        return light * uNight;
      }

      void main() {
        vec3 look = normalize(vLook);
        float up = max(look.y, 0.0);
        float near = max(dot(look, uSun), 0.0);
        vec3 color = mix(uSkyLow, uSkyHigh, smoothstep(0.04, 0.6, up));
        vec3 horizon = mix(uHaze, uHazeSun, pow(near, 3.0));
        color = mix(horizon, color, smoothstep(0.0, 0.21, up));
        // A warm band low in the sky, strongest under the sun.
        color = mix(color, uBand, exp(-pow((up - 0.09) * 9.0, 2.0)) * (0.16 + 0.4 * pow(near, 1.5)) * min(1.0, uBand.r));
        color += vec3(1.0, 0.78, 0.45) * uDisc * (pow(near, 9.0) * 0.45 + pow(near, 90.0) * 0.8 + pow(near, 1400.0) * 8.0);

        // Long, soft, slow clouds, thinner overhead and lit from the side of the sun.
        vec2 across = look.xz / (look.y + 0.22);
        vec2 at = across * vec2(0.075, 0.13) + vec2(uTime * 0.0011, 0.0);
        float body = texture2D(uClouds, at).r * 0.65 + texture2D(uClouds, at * 2.7 + 0.31).g * 0.35;
        float cloud = smoothstep(0.42, 0.68, body) * smoothstep(0.03, 0.2, up) * (1.0 - smoothstep(0.55, 0.95, up) * 0.6);
        vec3 lit = mix(uHaze * 1.12, uHazeSun * 1.18, pow(near, 1.6));
        color = mix(color, lit, cloud * 0.88);
        // Stars, once it is dark enough.
        vec2 cell = floor(across * 46.0);
        float pick = fract(sin(dot(cell, vec2(127.1, 311.7))) * 43758.5453);
        vec2 inCell = fract(across * 46.0) - 0.5;
        float clear = 1.0 - cloud * (1.0 - uNight * 0.55);
        float above = smoothstep(0.12 - uNight * 0.08, 0.5 - uNight * 0.28, up);
        color += vec3(0.95, 0.95, 1.0) * uDark * step(0.965, pick) * smoothstep(0.16, 0.0, length(inCell))
          * above * clear * (0.55 + 0.45 * sin(uTime * (1.0 + pick * 2.0) + pick * 90.0)) * (1.0 + uNight * 0.5 + uStars * 0.5);
        if (uNight > 0.01) color += nightSky(look, across, above, clear);
        gl_FragColor = vec4(color * (1.0 + uGlow * 0.12), 1.0);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new Mesh(new SphereGeometry(170, 32, 20), material)
  mesh.frustumCulled = false
  mesh.renderOrder = -10
  return mesh
}

/* Hills, each line paler than the one in front */

export function hills(): Mesh {
  const positions: number[] = []
  const colors: number[] = []
  const index: number[] = []
  const lines = [
    { radius: 58, height: 9, color: tone('#4d6a34'), bumps: 3.2 },
    { radius: 84, height: 16, color: tone('#56704a'), bumps: 3 },
    { radius: 118, height: 25, color: tone('#7f8f78'), bumps: 0.7 },
  ]
  const around = 220
  lines.forEach(({ radius, height, color, bumps }, line) => {
    const start = positions.length / 3
    for (let i = 0; i <= around; i++) {
      const angle = ((i % around) / around) * Math.PI * 2
      const x = Math.cos(angle)
      const z = Math.sin(angle)
      const ridge = rough(x * 3.2 + line * 9, z * 3.2 + 3, 3) * height
      // A ragged line of far-off trees along the top.
      const trees = rough(x * 34 + line * 5, z * 34, 2) * bumps
      positions.push(x * radius, -6, z * radius, x * radius, ridge * 0.55 + height * 0.18 + trees, z * radius)
      const c = blend(color, tone('#3d5230'), rough(x * 12, z * 12, 2) * 0.5)
      colors.push(c.r, c.g, c.b, c.r, c.g, c.b)
      if (i < around) {
        const a = start + i * 2
        index.push(a, a + 1, a + 2, a + 2, a + 1, a + 3)
      }
    }
  })
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setIndex(index)
  const material = natural({
    twoSided: true,
    head: 'attribute vec3 color;',
    body: 'vPlace = position; vFacing = vec3(0.0, 1.0, 0.0); vTone = color;',
  })
  const mesh = new Mesh(geometry, material)
  mesh.frustumCulled = false
  return mesh
}

/* Ground */

const TURF = tone('#5a7a2c')
const DRY = tone('#97964a')
const LUSH = tone('#3f6a2a')
const EARTH = tone('#85623e')
const LITTER = tone('#5a4a2a')

/** The colour of the turf at a place, shared by the ground and the grass on it. */
function turf(x: number, z: number): Color {
  const patch = rough(x * 0.16 + 30, z * 0.16, 3)
  return patch < 0.5 ? blend(LUSH, TURF, between(patch, 0.3, 0.5)) : blend(TURF, DRY, between(patch, 0.52, 0.78) * 0.8)
}

export function land(): Mesh {
  const cells = 120
  const reach = 74
  const spread = (i: number) => {
    const u = (i / cells) * 2 - 1
    return Math.sign(u) * Math.abs(u) ** 1.75 * reach
  }
  const positions: number[] = []
  const normals: number[] = []
  const colors: number[] = []
  const shades: number[] = []
  const paths: number[] = []
  const index: number[] = []
  const step = 0.2
  for (let j = 0; j <= cells; j++) {
    for (let i = 0; i <= cells; i++) {
      const x = spread(i)
      const z = spread(j) - 3
      positions.push(x, ground(x, z), z)
      const normal = new Vector3(
        ground(x - step, z) - ground(x + step, z),
        step * 2,
        ground(x, z - step) - ground(x, z + step),
      ).normalize()
      normals.push(normal.x, normal.y, normal.z)
      const dark = shade(x, z)
      const worn = 1 - between(fromPath(x, z) + (rough(x * 1.3, z * 1.3, 2) - 0.5) * 0.7, 0.45, 1.05)
      const c = blend(turf(x, z).multiplyScalar(0.5), LITTER, dark * 0.3)
      paths.push(worn * 0.85)
      colors.push(c.r, c.g, c.b)
      shades.push(dark)
      if (i < cells && j < cells) {
        const a = j * (cells + 1) + i
        index.push(a, a + cells + 1, a + 1, a + 1, a + cells + 1, a + cells + 2)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('normal', new Float32BufferAttribute(normals, 3))
  geometry.setAttribute('color', new Float32BufferAttribute(colors, 3))
  geometry.setAttribute('aShade', new Float32BufferAttribute(shades, 1))
  geometry.setAttribute('aPath', new Float32BufferAttribute(paths, 1))
  geometry.setIndex(index)
  return new Mesh(
    geometry,
    natural({
      head: 'attribute vec3 color; attribute float aPath; uniform float uPath;',
      // Worn from the gate onwards, just ahead of the stones.
      body: /* glsl */ `
        vPlace = position;
        vFacing = normal;
        float walked = smoothstep(0.0, 0.12, uPath * 1.3 - (13.0 - position.z) / 28.5);
        vTone = mix(color, vec3(${EARTH.r.toFixed(3)}, ${EARTH.g.toFixed(3)}, ${EARTH.b.toFixed(3)}), aPath * walked);
      `,
      uniforms: { uPath: growth.path },
      tone: 'tone *= 0.66 + 0.5 * texture2D(uClouds, vPlace.xz * 0.43).r + 0.22 * texture2D(uClouds, vPlace.xz * 2.1).g;',
    }),
  )
}

/* Grass */

/** Fills instanced attributes from a list of rows, one array per attribute. */
export function instanced(
  shape: BufferGeometry,
  count: number,
  attributes: Record<string, { size: number; data: number[] }>,
): InstancedBufferGeometry {
  const geometry = new InstancedBufferGeometry()
  geometry.index = shape.index
  for (const [name, attribute] of Object.entries(shape.attributes)) geometry.setAttribute(name, attribute)
  for (const [name, { size, data }] of Object.entries(attributes)) {
    geometry.setAttribute(name, new InstancedBufferAttribute(new Float32Array(data), size))
  }
  geometry.instanceCount = count
  return geometry
}

/** One blade: `position.x` is across, `position.y` is 0 at the root and 1 at the tip. */
function blade(fine: boolean): BufferGeometry {
  const geometry = new BufferGeometry()
  if (!fine) {
    geometry.setAttribute('position', new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.72, 0.55, 0, 0.72, 0.55, 0, 0, 1, 0], 3))
    geometry.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4])
    return geometry
  }
  geometry.setAttribute(
    'position',
    new Float32BufferAttribute([-1, 0, 0, 1, 0, 0, -0.82, 0.38, 0, 0.82, 0.38, 0, -0.5, 0.74, 0, 0.5, 0.74, 0, 0, 1, 0], 3),
  )
  geometry.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 4, 3, 5, 4, 5, 6])
  return geometry
}

/** Grass and what stands in it both keep clear of the beds' middles. */
export function grass(count: number, bedCount: number, width: number, fine: boolean): Mesh {
  const random = seeded('grass')
  const places: number[] = []
  const looks: number[] = []
  const tones: number[] = []
  const shades: number[] = []
  const plots: number[] = []
  const homes = beds(bedCount)
  let made = 0
  while (made < count) {
    // Thickest close to where the view stands, thinning into the distance.
    const z = 12.5 - random() ** 1.7 * 40
    const x = (random() * 2 - 1) * (7.5 + (12.5 - z) * 0.52)
    const off = fromPath(x, z)
    const edge = between(off + (noise(x * 2.4, z * 2.4) - 0.5) * 0.5, 0.42, 1.0)
    // Everything starts as grass. What stands on the path or a bed goes when they come back.
    const home = homes.findIndex((bed) => Math.hypot(x - bed.x, z - bed.z) < 0.5)
    const spot = SPOT_NAMES.findIndex((name) => onSpot(name, x, z))
    const plot = inPond(x, z) > -0.02 ? POND_PLOT : random() > edge ? PATH_PLOT : home >= 0 ? bedPlot(home) : spot >= 0 ? spotPlot(spot) : -1
    const tuft = rough(x * 0.5 + 7, z * 0.5, 2)
    const height = (0.2 + tuft * 0.42 + random() * 0.14) * mix(0.62, 1, edge)
    plots.push(plot)
    places.push(x, ground(x, z) - 0.02, z, height)
    looks.push(random() * Math.PI * 2, 0.2 + random() * 0.55, random(), width * (0.7 + random() * 0.6))
    const c = turf(x, z)
    // A few straw-coloured blades among the green.
    if (random() < 0.07) c.lerp(DRY, 0.7)
    c.multiplyScalar(0.85 + random() * 0.35)
    tones.push(c.r, c.g, c.b)
    shades.push(shade(x, z))
    made++
  }
  const geometry = instanced(blade(fine), count, {
    iPlace: { size: 4, data: places },
    iLook: { size: 4, data: looks },
    iTone: { size: 3, data: tones },
    iPlot: { size: 1, data: plots },
    aShade: { size: 1, data: shades },
  })
  const material = natural({
    twoSided: true,
    head: /* glsl */ `
      attribute vec4 iPlace;
      attribute vec4 iLook;
      attribute vec3 iTone;
      attribute float iPlot;
      uniform float uGone[${PLOTS}];
    `,
    uniforms: { uGone },
    body: /* glsl */ `
      float up = position.y;
      float gone = 0.0;
      if (iPlot > 0.5) gone = uGone[int(iPlot + 0.5)];
      else if (iPlot > -0.5) gone = smoothstep(0.0, 0.1, uGone[0] * 1.3 - (13.0 - iPlace.z) / 28.5);
      float height = iPlace.w * (1.0 - gone);
      vec2 out2 = turned(iLook.x) * vec2(0.0, 1.0);
      vec2 side = vec2(out2.y, -out2.x);
      vec2 push = windAt(iPlace.xz, iLook.z) * 0.95 + rippleAt(iPlace.xz);
      vec2 bend = (out2 * iLook.y + push) * height * up * up;
      vPlace = iPlace.xyz;
      vPlace.xz += side * position.x * iLook.w * (1.0 - up * 0.35) + bend;
      // Bending takes height away, so blades keep their length.
      vPlace.y += height * up * (1.0 - 0.38 * min(dot(push, push) + iLook.y * iLook.y, 1.4) * up);
      vFacing = normalize(vec3(out2.x * 0.55, 0.85, out2.y * 0.55));
      vTone = iTone * mix(0.62, 1.55, up);
      vThrough = up * (0.35 + up * 0.75);
    `,
  })
  const mesh = new Mesh(geometry, material)
  mesh.name = 'grass'
  mesh.frustumCulled = false
  return mesh
}

/* Trees */

interface Growth {
  positions: number[]
  normals: number[]
  index: number[]
  /** Ends of twigs, where leaves gather. */
  crowns: { center: Vector3; size: number }[]
}

const UP = new Vector3(0, 1, 0)

/** Grows one limb, and the limbs that fork from it. */
function limb(growth: Growth, from: Vector3, heading: Vector3, length: number, radius: number, forks: number, random: Random) {
  const pieces = forks > 2 ? 5 : 3
  const sides = forks > 1 ? 8 : 5
  const start = growth.positions.length / 3
  const at = from.clone()
  const going = heading.clone()
  // Carried along the limb and only ever tipped, so the bark never twists.
  const across = new Vector3().crossVectors(going, Math.abs(going.y) > 0.9 ? new Vector3(1, 0, 0) : UP).normalize()
  for (let i = 0; i <= pieces; i++) {
    const t = i / pieces
    across.addScaledVector(going, -across.dot(going)).normalize()
    const other = new Vector3().crossVectors(going, across).normalize()
    // Roots flare where the trunk meets the ground.
    const flare = from.y < 0.5 && i === 0 ? 1.7 : 1
    // Every limb tapers, and the last twigs run out to nothing.
    const r = radius * (1 - t * (forks === 0 ? 0.94 : 0.42)) * flare
    for (let s = 0; s < sides; s++) {
      const a = (s / sides) * Math.PI * 2
      const knots = 0.86 + random() * 0.28
      const normal = across.clone().multiplyScalar(Math.cos(a)).addScaledVector(other, Math.sin(a))
      growth.positions.push(at.x + normal.x * r * knots, at.y + normal.y * r * knots, at.z + normal.z * r * knots)
      growth.normals.push(normal.x, normal.y, normal.z)
      if (i < pieces) {
        const a0 = start + i * sides + s
        const a1 = start + i * sides + ((s + 1) % sides)
        growth.index.push(a0, a1, a0 + sides, a1, a1 + sides, a0 + sides)
      }
    }
    if (i === pieces) break
    // Limbs wander, and lift towards the light.
    going.add(new Vector3(random() - 0.5, random() * 0.32 - 0.04, random() - 0.5).multiplyScalar(0.42)).normalize()
    at.addScaledVector(going, length / pieces)
    if (forks <= 1 && i > 0) growth.crowns.push({ center: at.clone(), size: forks === 0 ? 1 : 0.7 })
  }
  if (forks === 0) return
  const count = forks > 2 ? 4 : 3
  const swing = random() * Math.PI * 2
  for (let i = 0; i < count; i++) {
    const angle = swing + (i / count) * Math.PI * 2 + random() * 0.6
    const out = new Vector3(Math.cos(angle), 0.22 + random() * 0.5, Math.sin(angle))
    const next = going.clone().multiplyScalar(0.62).add(out.multiplyScalar(0.92)).normalize()
    limb(growth, at, next, length * (0.6 + random() * 0.18), radius * 0.54, forks - 1, random)
  }
  growth.crowns.push({ center: at.clone(), size: 1 })
}

/**
 * Grows a plant from its root: up first, then out, nearest ones earliest. Needs `uRise`,
 * and a root for ROOT.
 */
const RISE = /* glsl */ `
  float wait = clamp(length(ROOT.xz - vec2(0.0, 8.0)) / 62.0, 0.0, 0.62);
  float risen = clamp((uRise - wait) / 0.38, 0.0, 1.0);
  risen = 1.0 - pow(1.0 - risen, 2.4);
  vPlace = ROOT + (vPlace - ROOT) * vec3(risen * risen, risen, risen * risen);
`

/** A leaf: base, two sides folded up a little, and tip. */
function leafShape(): BufferGeometry {
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute([0, 0, 0, -0.36, 0.5, 0.1, 0.36, 0.5, 0.1, 0, 1, -0.05], 3))
  geometry.setIndex([0, 2, 1, 1, 2, 3])
  return geometry
}

export interface Leaf {
  at: Vector3
  /** Away from the middle of its clump, so a crown is lit as one soft shape. */
  facing: Vector3
  size: number
  color: Color
  /** Foot of the plant it belongs to, which it grows up from. */
  root?: readonly [x: number, z: number]
}

/** Thousands of leaves in one draw. */
export function foliage(leaves: readonly Leaf[], random: Random, rise: IUniform<number>): Mesh {
  const roots: number[] = []
  const places: number[] = []
  const facings: number[] = []
  const turns: number[] = []
  const tones: number[] = []
  for (const { at, facing, size, color, root = [at.x, at.z] } of leaves) {
    roots.push(root[0], ground(root[0], root[1]), root[1])
    places.push(at.x, at.y, at.z, size)
    facings.push(facing.x, facing.y, facing.z)
    turns.push(random() * Math.PI * 2, random() * 2 - 1, random())
    tones.push(color.r, color.g, color.b)
  }
  const geometry = instanced(leafShape(), leaves.length, {
    iPlace: { size: 4, data: places },
    iFacing: { size: 3, data: facings },
    iTurn: { size: 3, data: turns },
    iRoot: { size: 3, data: roots },
    iTone: { size: 3, data: tones },
  })
  const mesh = new Mesh(
    geometry,
    natural({
      twoSided: true,
      head: /* glsl */ `
        attribute vec4 iPlace;
        attribute vec3 iFacing;
        attribute vec3 iTurn;
        attribute vec3 iRoot;
        attribute vec3 iTone;
        uniform float uRise;
      `,
      uniforms: { uRise: rise },
      body: /* glsl */ `
        float flat2 = sqrt(1.0 - iTurn.y * iTurn.y);
        vec3 along = vec3(cos(iTurn.x) * flat2, iTurn.y, sin(iTurn.x) * flat2);
        vec3 across = normalize(cross(along, vec3(0.13, 1.0, 0.21)));
        vec3 lift = cross(across, along);
        vec2 wind = windAt(iPlace.xz, iTurn.z);
        float flutter = sin(uTime * (3.0 + iTurn.z * 3.0) + iTurn.x * 9.0) * 0.16;
        along = normalize(along + lift * flutter);
        vPlace = iPlace.xyz + (across * position.x + along * position.y + lift * position.z) * iPlace.w;
        vPlace.xz += wind * (0.05 + iPlace.y * 0.016);
        ${RISE.replaceAll('ROOT', 'iRoot')}
        vFacing = normalize(iFacing + lift * 0.25);
        vTone = iTone;
        vThrough = 0.42;
      `,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

const OAK = [tone('#2f4a17'), tone('#587a26'), tone('#8d9a36')] as const
const WOOD = [tone('#2c4720'), tone('#4b6b2b'), tone('#7b8a3c')] as const

function leavesOf(growth: Growth, spot: TreeSpot, count: number, random: Random): Leaf[] {
  const palette = spot.grand ? OAK : WOOD
  const middle = new Vector3(0, spot.height * 0.68, 0)
  const total = growth.crowns.reduce((sum, { size }) => sum + size, 0)
  return growth.crowns.flatMap(({ center, size }) => {
    const reach = spot.height * (spot.grand ? 0.115 : 0.16) * (0.8 + size * 0.3)
    return Array.from({ length: Math.round((count * size) / total) }, () => {
      const out = new Vector3(random() - 0.5, (random() - 0.5) * 0.8, random() - 0.5).normalize()
      const far = 0.35 + 0.65 * Math.sqrt(random())
      const at = center.clone().addScaledVector(out, reach * far)
      const facing = out.clone().multiplyScalar(0.7).add(at.clone().sub(middle).normalize()).normalize()
      const lit = between(far + facing.y * 0.35, 0.35, 1.25)
      const color = lit < 0.5 ? blend(palette[0], palette[1], lit * 2) : blend(palette[1], palette[2], (lit - 0.5) * 2)
      return {
        at: at.add(new Vector3(spot.x, ground(spot.x, spot.z), spot.z)),
        root: [spot.x, spot.z] as const,
        facing,
        size: (spot.grand ? 0.25 : 0.4) * (0.7 + random() * 0.6),
        color: color.multiplyScalar(0.45 + far * 0.5),
      }
    })
  })
}

/** Low bushes that soften the edge of the garden, where turf turns to hillside. */
function bushes(density: number, random: Random): Leaf[] {
  return Array.from({ length: 34 }, (_, i) => {
    const angle = (i / 34) * Math.PI * 2 + random() * 0.15
    const far = 17 + random() * 13
    const x = Math.cos(angle) * far
    const z = -4 + Math.sin(angle) * far
    const size = 0.8 + random() * 1.3
    // Nothing right behind the opening view, or across the arch.
    if (z > 9 || (Math.abs(x) < 3 && z < 0)) return []
    return Array.from({ length: Math.round(230 * density) }, () => {
      const out = new Vector3(random() - 0.5, random() * 0.62, random() - 0.5).normalize()
      const far2 = 0.5 + random() * 0.5
      const lit = between(far2 + out.y * 0.5, 0.5, 1.4)
      return {
        at: new Vector3(x + out.x * size * far2 * 1.35, ground(x, z) + out.y * size * far2, z + out.z * size * far2 * 1.35),
        root: [x, z] as const,
        facing: out,
        size: 0.32 * (0.7 + random() * 0.6),
        color: blend(WOOD[0], WOOD[2], lit).multiplyScalar(0.5 + lit * 0.45),
      }
    })
  }).flat()
}

/** Woods on the far slopes: whole trees in a few dozen big leaves each. */
function woods(density: number, random: Random): Leaf[] {
  return Array.from({ length: 64 }, () => {
    const angle = random() * Math.PI * 2
    const far = 31 + random() * 21
    const x = Math.cos(angle) * far
    const z = -4 + Math.sin(angle) * far
    // They gather in copses rather than standing evenly.
    if (rough(x * 0.09, z * 0.09, 2) < 0.44) return []
    const tall = 3.4 + random() * 3.2
    const wide = tall * (0.36 + random() * 0.2)
    const hue = random()
    return Array.from({ length: Math.round(300 * density) }, () => {
      const out = new Vector3(random() - 0.5, random() - 0.5, random() - 0.5).normalize().multiplyScalar(0.55 + random() * 0.45)
      const lit = between(out.y, -0.7, 0.9)
      return {
        at: new Vector3(x + out.x * wide, ground(x, z) + tall * 0.55 + out.y * tall * 0.5, z + out.z * wide),
        root: [x, z] as const,
        facing: out,
        size: 0.72 * (0.7 + random() * 0.6),
        color: blend(WOOD[0], hue < 0.75 ? WOOD[1] : WOOD[2], lit).multiplyScalar(0.45 + lit * 0.45),
      }
    })
  }).flat()
}

/** The great oak on its own, or every other tree with the bushes and woods. */
export function trees(density: number, grand: boolean): Mesh[] {
  const trunks: BufferGeometry[] = []
  const leaves: Leaf[] = []
  const random = seeded('trees')
  const rise = grand ? growth.oak : growth.orchard
  for (const spot of TREES.filter((tree) => !!tree.grand === grand)) {
    const own = seeded(`tree ${spot.seed}`)
    const growing: Growth = { positions: [], normals: [], index: [], crowns: [] }
    limb(
      growing,
      new Vector3(0, -0.25, 0),
      new Vector3((own() - 0.5) * 0.2, 1, (own() - 0.5) * 0.2).normalize(),
      spot.height * (grand ? 0.34 : 0.4),
      spot.height * (grand ? 0.062 : 0.032),
      grand ? 3 : 2,
      own,
    )
    const trunk = new BufferGeometry()
    const count = growing.positions.length / 3
    const foot = [spot.x, ground(spot.x, spot.z), spot.z] as const
    trunk.setAttribute('position', new Float32BufferAttribute(growing.positions, 3))
    trunk.setAttribute('normal', new Float32BufferAttribute(growing.normals, 3))
    trunk.setAttribute('aRoot', new Float32BufferAttribute(Array.from({ length: count }, () => foot).flat(), 3))
    trunk.setIndex(growing.index)
    trunks.push(trunk.translate(...foot))
    leaves.push(...leavesOf(growing, spot, (grand ? 15000 : 3000) * density, own))
  }
  const bark = new Mesh(
    mergeGeometries(trunks),
    natural({
      head: 'attribute vec3 aRoot; uniform float uRise;',
      uniforms: { uRise: rise },
      body: `vPlace = position; ${RISE.replaceAll('ROOT', 'aRoot')} vFacing = normal; vTone = vec3(0.115, 0.08, 0.052);`,
      tone: /* glsl */ `
        float grain = texture2D(uClouds, vec2(atan(facing.x, facing.z) * 0.9, vPlace.y * 0.16)).r;
        float moss = smoothstep(0.42, 0.72, texture2D(uClouds, vPlace.xy * 0.16 + vPlace.z * 0.1).g) * smoothstep(5.5, 0.4, vPlace.y);
        tone = mix(tone * (0.5 + grain * 1.1), vec3(0.11, 0.15, 0.035), moss * 0.8);
      `,
    }),
  )
  bark.frustumCulled = false
  if (!grand) leaves.push(...bushes(density, random), ...woods(density, random))
  return [bark, foliage(leaves, random, rise)]
}

/* Stones */

/** A lumpy boulder, roughly one unit across. */
function rock(seed: number, detail: number): BufferGeometry {
  const geometry = new IcosahedronGeometry(0.5, detail)
  const position = geometry.attributes.position as BufferAttribute
  const point = new Vector3()
  for (let i = 0; i < position.count; i++) {
    point.fromBufferAttribute(position, i)
    const lump = rough(point.x * 2.6 + seed * 7, point.y * 2.6 + point.z * 3.1 + seed, 3)
    point.multiplyScalar(0.72 + lump * 0.56)
    position.setXYZ(i, point.x, point.y, point.z)
  }
  geometry.deleteAttribute('uv')
  geometry.deleteAttribute('normal')
  const whole = mergeVertices(geometry)
  whole.computeVertexNormals()
  return whole
}

function stones(shape: BufferGeometry, places: readonly Object3D[], moss: number, rise?: IUniform<number>): InstancedMesh {
  const material = natural({
    head: 'attribute vec3 iTone; uniform float uRise;',
    uniforms: { uRise: rise ?? { value: 1 } },
    body: /* glsl */ `
      vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
      vPlace = at.xyz;
      ${
        rise
          ? `// Stepping stones push up through the turf one after another, from the gate.
             float turn = uRise * 1.3 - (13.0 - instanceMatrix[3][2]) / 28.5;
             float up = clamp(turn / 0.09, 0.0, 1.0);
             vPlace.y -= 0.5 * (1.0 - up) - 0.12 * sin(up * 3.14159);`
          : ''
      }
      vFacing = normalize(mat3(instanceMatrix) * normal);
      vTone = iTone;
    `,
    tone: /* glsl */ `
      float speckle = texture2D(uClouds, vPlace.xz * 1.3 + vPlace.y).r;
      float soft = texture2D(uClouds, vPlace.xz * 0.35 + vPlace.y * 0.2).g;
      tone *= 0.62 + speckle * 0.75;
      tone = mix(tone, vec3(0.13, 0.185, 0.035), smoothstep(0.42, 0.75, soft + facing.y * 0.24) * ${moss.toFixed(2)});
    `,
  })
  const geometry = shape.clone()
  const mesh = new InstancedMesh(geometry, material, places.length)
  const random = seeded(`stones ${places.length}`)
  const tones: number[] = []
  const shades: number[] = []
  places.forEach((place, i) => {
    place.updateMatrix()
    mesh.setMatrixAt(i, place.matrix)
    const c = blend(tone('#8d8577'), tone('#a99a80'), random()).multiplyScalar(0.8 + random() * 0.35)
    tones.push(c.r, c.g, c.b)
    shades.push(shade(place.position.x, place.position.z))
  })
  geometry.setAttribute('iTone', new InstancedBufferAttribute(new Float32Array(tones), 3))
  geometry.setAttribute('aShade', new InstancedBufferAttribute(new Float32Array(shades), 1))
  mesh.frustumCulled = false
  return mesh
}

function laid(x: number, y: number, z: number, scale: [number, number, number], random: Random, tip = 0.1): Object3D {
  const place = new Object3D()
  place.position.set(x, y, z)
  place.rotation.set((random() - 0.5) * tip, random() * Math.PI * 2, (random() - 0.5) * tip)
  place.scale.set(...scale)
  return place
}

/** Stepping stones down the path, a tumbledown wall behind, and boulders in the grass. */
export function stonework(bedCount: number): Mesh[] {
  const random = seeded('stonework')
  const homes = beds(bedCount)
  const steps = pathPoints(27).flatMap(({ x, z }, i) => {
    const wander = (i % 2 ? 1 : -1) * (0.12 + random() * 0.14)
    const size = 0.72 + random() * 0.38
    const main = laid(x + wander, ground(x, z) + 0.02, z, [size, 0.2, size * (0.72 + random() * 0.25)], random, 0.08)
    const chip = laid(x - wander * 3.4, ground(x, z) + 0.01, z + 0.42, [0.34, 0.14, 0.28], random, 0.1)
    // No stone where a flower will stand.
    return (random() < 0.6 ? [main, chip] : [main]).filter(({ position }) =>
      homes.every((bed) => Math.hypot(position.x - bed.x, position.z - bed.z) > 0.95),
    )
  })

  const wall: Object3D[] = []
  for (const [from, to] of [
    [-13, -2.6],
    [2.4, 6.2],
  ] as const) {
    for (let x = from; x < to; ) {
      const width = 0.5 + random() * 0.45
      const z = -16.6 - Math.abs(x) * 0.12 + Math.sin(x * 0.9) * 0.25
      const y = ground(x, z)
      // Time has had more of some stretches than others.
      const courses = 1 + Math.round(noise(x * 0.55 + 3, 1) * 2.4)
      for (let c = 0; c < courses; c++) {
        wall.push(laid(x + random() * 0.2, y + 0.16 + c * 0.3, z + (random() - 0.5) * 0.14, [width * 1.25, 0.44, 0.62], random, 0.22))
      }
      x += width * 0.86
    }
  }

  const boulders = [
    [-4.6, 3.4, 0.9], [5.6, 1.2, 1.15], [-6.4, -5.2, 1.3], [6.9, -9.4, 1.5], [7.6, -12.6, 1.0], [-5.8, -12.9, 0.95], [STONE.x, STONE.z, STONE.size],
  ].map(([x, z, size]) => laid(x!, ground(x!, z!) + size! * 0.12, z!, [size! * 1.2, size! * 0.78, size!], random, 0.4))

  return [
    stones(rock(1, 2), steps, 0.55, growth.path),
    stones(rock(2, 1), wall, 0.95),
    stones(rock(3, 3), boulders, 0.95),
  ]
}

/** The climber that runs up the rose arch once it stands, and spills over the top. */
export function climber(density: number): Mesh {
  const random = seeded('archway')
  const { x: middle, z } = SPOTS['rose-arch']
  const base = ground(middle, z)
  const [wide, tall] = [1.02, 2.85]
  const route = (t: number) => {
    const along = t * (2 * tall + 2 * wide)
    if (along < tall) return new Vector3(-wide, along, 0)
    if (along < tall + 2 * wide) return new Vector3(-wide + along - tall, tall + 0.08, 0)
    return new Vector3(wide, tall - (along - tall - 2 * wide), 0)
  }
  const leaves: Leaf[] = Array.from({ length: Math.round(1300 * density) }, () => {
    const t = random()
    const center = route(t)
    const thick = 0.2 + 0.26 * between(Math.sin(t * Math.PI), 0.2, 1) * (0.5 + noise(t * 13, 4))
    const out = new Vector3(random() - 0.5, random() - 0.45, random() - 0.5).normalize()
    const at = center.addScaledVector(out, thick * (0.6 + random() * 0.8))
    at.z += (random() - 0.5) * 0.5
    if (center.y > tall - 0.1) at.y -= random() ** 3 * 0.5
    const bloom = random() < 0.16
    return {
      at: at.add(new Vector3(middle, base, z)),
      root: [middle, z] as const,
      facing: out,
      size: bloom ? 0.15 : 0.16 + random() * 0.08,
      color: bloom ? blend(tone('#f7dfe0'), tone('#e9a7b4'), random()) : blend(tone('#3f5f26'), tone('#83a03f'), random()),
    }
  })
  return foliage(leaves, random, growth.arch)
}

/** The bag Pip comes in, leaning on the stone: the one warm thing in a grey field. */
export function paperBag(): Mesh {
  const shape = new BufferGeometry()
  const [w, h, d] = [0.17, 0.4, 0.1]
  const rings = [0, 0.5, 0.86, 1].map((t, i) => {
    const pinch = [1, 1.06, 0.92, 0.98][i]!
    const thin = [1, 1, 0.42, 0.14][i]!
    const crumple = [0, 0.008, 0.012, 0][i]!
    return [
      [-w * pinch, h * t, -d * thin + crumple],
      [w * pinch, h * t + crumple, -d * thin],
      [w * pinch, h * t, d * thin],
      [-w * pinch, h * t - crumple, d * thin + crumple],
    ]
  })
  const positions: number[] = []
  const quad = (a: number[], b: number[], c: number[], e: number[]) => positions.push(...a, ...b, ...c, ...a, ...c, ...e)
  for (let i = 0; i < 3; i++) {
    for (let s = 0; s < 4; s++) quad(rings[i]![(s + 1) % 4]!, rings[i]![s]!, rings[i + 1]![s]!, rings[i + 1]![(s + 1) % 4]!)
  }
  shape.setAttribute('position', new Float32BufferAttribute(positions, 3))
  shape.computeVertexNormals()
  shape.setAttribute('aShade', new Float32BufferAttribute(new Array(positions.length / 3).fill(0) as number[], 1))
  const { x, z } = STONE
  shape.rotateX(-0.2).rotateY(-0.35).translate(x - 0.3, ground(x - 0.3, z + 0.32) + 0.06, z + 0.32)
  return new Mesh(
    shape,
    natural({
      vivid: true,
      twoSided: true,
      body: 'vPlace = position; vFacing = normal; vTone = vec3(0.78, 0.5, 0.24);',
      tone: 'tone *= 0.82 + 0.35 * texture2D(uClouds, vPlace.xy * 1.9).r;',
    }),
  )
}
