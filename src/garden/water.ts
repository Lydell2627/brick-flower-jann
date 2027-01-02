import {
  AdditiveBlending,
  BufferGeometry,
  CapsuleGeometry,
  Color,
  CylinderGeometry,
  Float32BufferAttribute,
  LineSegments,
  Mesh,
  Points,
  RingGeometry,
  ShaderMaterial,
  Vector3,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seeded } from '../models/pile'
import { air, natural, SKY_TOOLS } from './air'
import { growth } from './growth'
import { ground, inPond, POND, SPOTS, WATER } from './land'
import { instanced } from './nature'

/* What the night brings back: the pond with everything in it, and a bear in the sky. */

const FINISH = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`
/** How far the water still is below where it belongs, while the pond fills. */
const FILLING = /* glsl */ `
  uniform float uPond;
  float missing() { return (1.0 - smoothstep(0.0, 0.85, uPond)) * 0.62; }
`

/** The surface: sky and moon upside down in it, with fish going about underneath. */
export function pond(): Mesh {
  const reach = { left: -10.2, right: -4.3, back: -14, front: -7 }
  const cells = 44
  const positions: number[] = []
  const depths: number[] = []
  const index: number[] = []
  for (let j = 0; j <= cells; j++) {
    for (let i = 0; i <= cells; i++) {
      const x = reach.left + ((reach.right - reach.left) * i) / cells
      const z = reach.back + ((reach.front - reach.back) * j) / cells
      positions.push(x, WATER, z)
      // Nothing outside the rim, however low the grass happens to lie there.
      depths.push(inPond(x, z) > -0.06 ? WATER - ground(x, z) : -1)
      if (i < cells && j < cells) {
        const a = j * (cells + 1) + i
        index.push(a, a + cells + 1, a + 1, a + 1, a + cells + 1, a + cells + 2)
      }
    }
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aDepth', new Float32BufferAttribute(depths, 1))
  geometry.setIndex(index)
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: { ...air, uPond: growth.pond },
      vertexShader: /* glsl */ `
        ${FILLING}
        attribute float aDepth;
        varying float vDepth;
        varying vec3 vPlace;
        void main() {
          vDepth = aDepth - missing();
          vPlace = position - vec3(0.0, missing(), 0.0);
          gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${SKY_TOOLS}
        varying float vDepth;
        varying vec3 vPlace;

        float ring(vec2 at, float every, float seed) {
          float turn = floor(uTime / every + seed);
          float t = fract(uTime / every + seed);
          vec2 middle = vec2(${POND[0].x.toFixed(2)}, ${POND[0].z.toFixed(2)}) + (vec2(fract(sin(turn * 12.9) * 43758.5), fract(sin(turn * 78.2) * 43758.5)) - 0.5) * 3.0;
          float d = length(at - middle);
          return sin((d - t * 1.5) * 34.0) * exp(-pow((d - t * 1.5) * 7.0, 2.0)) * (1.0 - t) * (1.0 - t);
        }
        vec3 above(vec3 look) {
          float up = max(look.y, 0.0);
          float near = max(dot(look, uSun), 0.0);
          vec3 color = mix(mix(uHaze, uHazeSun, pow(near, 3.0)), mix(uSkyLow, uSkyHigh, smoothstep(0.04, 0.6, up)), smoothstep(0.0, 0.21, up));
          color = mix(color, uBand, exp(-pow((up - 0.09) * 9.0, 2.0)) * 0.3 * min(1.0, uBand.r));
          // The sun, or the moon, drawn out into a shaking path of light.
          color += uSunColor * (pow(near, 260.0) * 2.2 + pow(near, 40.0) * 0.16);
          color += vec3(1.0, 0.97, 0.88) * uNight * smoothstep(0.9974, 0.9986, near) * 1.5;
          return color;
        }
        void main() {
          if (vDepth < 0.0) discard;
          vec2 at = vPlace.xz;
          vec3 toEye = normalize(cameraPosition - vPlace);
          vec2 a = texture2D(uClouds, at * 0.16 + vec2(uTime * 0.012, uTime * 0.007)).rg - 0.5;
          vec2 b = texture2D(uClouds, at * 0.41 - vec2(uTime * 0.016, -uTime * 0.011)).ba - 0.5;
          vec2 slope = a * 0.085 + b * 0.06 + vec2(ring(at, 4.3, 0.0) + ring(at, 6.1, 0.4) + ring(at, 7.7, 0.8)) * 0.06;
          vec3 facing = normalize(vec3(slope.x, 1.0, slope.y));
          float fresnel = 0.05 + 0.95 * pow(1.0 - max(dot(facing, toEye), 0.0), 4.0);

          vec3 bed = mix(vec3(0.24, 0.27, 0.13), vec3(0.025, 0.1, 0.11), smoothstep(0.0, 0.42, vDepth));
          // Five of them, going round and round and never quite where you look.
          for (int i = 0; i < 5; i++) {
            float n = float(i);
            float t = uTime * (0.11 + n * 0.017) + n * 2.4;
            vec2 path = vec2(cos(t) * (1.35 - n * 0.13) + 0.3 * sin(t * 2.3), sin(t) * (1.1 - n * 0.09) + 0.2 * cos(t * 1.7));
            vec2 soon = vec2(cos(t + 0.06) * (1.35 - n * 0.13) + 0.3 * sin((t + 0.06) * 2.3), sin(t + 0.06) * (1.1 - n * 0.09) + 0.2 * cos((t + 0.06) * 1.7));
            vec2 way = normalize(soon - path);
            vec2 off = at + slope * 3.0 - vec2(${POND[0].x.toFixed(2)}, ${POND[0].z.toFixed(2)}) - path;
            vec2 along = vec2(dot(off, way), dot(off, vec2(-way.y, way.x)));
            along.y += sin(along.x * 14.0 - uTime * 6.0 + n) * 0.022 * smoothstep(0.1, -0.24, along.x);
            float body = smoothstep(1.0, 0.72, length(along / vec2(0.2, 0.062))) + smoothstep(1.0, 0.6, length((along + vec2(0.22, 0.0)) / vec2(0.07, 0.07)));
            vec3 scales = i == 1 ? vec3(0.95, 0.9, 0.82) : i == 3 ? vec3(0.98, 0.72, 0.22) : vec3(0.96, 0.36, 0.1);
            scales = mix(scales, vec3(0.95, 0.9, 0.84), step(0.56, texture2D(uClouds, along * 0.9 + n * 0.2).r) * 0.8);
            bed = mix(bed, scales * 0.62, min(body, 1.0) * smoothstep(0.1, 0.3, vDepth) * 0.85);
          }
          vec3 light = uSkyColor * 0.7 + uSunColor * 0.5;
          vec3 under = bed * light;
          under = mix(vec3(dot(under, vec3(0.32, 0.55, 0.13))), under, uColour);
          vec3 color = mix(under, above(reflect(-toEye, facing)), clamp(fresnel, 0.0, 1.0));
          // Lamps and sparks of light along the ripples.
          float spark = pow(max(dot(reflect(-toEye, normalize(vec3(slope.x * 3.4, 1.0, slope.y * 3.4))), uSun), 0.0), 320.0);
          color += uSunColor * spark * 1.8;
          // A thin bright line where it meets the grass.
          color += light * 0.16 * smoothstep(0.045, 0.0, vDepth);
          color = throughAir(color, vPlace, toEye);
          gl_FragColor = vec4(color, smoothstep(0.0, 0.03, vDepth) * 0.97);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 1
  return mesh
}

const paint = (geometry: BufferGeometry, hex: string) => {
  const { r, g, b } = new Color(hex)
  const { count } = geometry.attributes.position!
  geometry.deleteAttribute('uv')
  return geometry.setAttribute('color', new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3))
}

/** Lily pads that came with the water, some of them in flower. */
export function pads(count: number): Mesh {
  const random = seeded('lily pads')
  const leaf = paint(new RingGeometry(0.02, 1, 22, 1, 0.22, Math.PI * 2 - 0.44).rotateX(-Math.PI / 2), '#4f8a3a')
  const places: number[] = []
  const looks: number[] = []
  const taken = [SPOTS['water-lily'], SPOTS.frog].map(({ x, z }) => ({ x, z, size: 0.62 }))
  for (let tries = 0; places.length < count * 3 && tries < count * 90; tries++) {
    const x = -10 + random() * 5.6
    const z = -13.8 + random() * 6.6
    const size = 0.13 + random() * 0.17
    const inside = inPond(x, z)
    // They gather along the edge, and leave the middle open for the moon.
    if (inside < 0.1 || random() < inside * 1.5 || taken.some((one) => Math.hypot(one.x - x, one.z - z) < one.size + size)) continue
    taken.push({ x, z, size })
    places.push(x, z, size)
    looks.push(random() * Math.PI * 2, random())
  }
  const made = places.length / 3
  const mesh = new Mesh(
    instanced(leaf, made, { iPlace: { size: 3, data: places }, iLook: { size: 2, data: looks }, aShade: { size: 1, data: new Array<number>(made).fill(0.1) } }),
    natural({
      twoSided: true,
      head: /* glsl */ `
        ${FILLING}
        attribute vec3 iPlace;
        attribute vec2 iLook;
        attribute vec3 color;
      `,
      uniforms: { uPond: growth.pond },
      body: /* glsl */ `
        float open = smoothstep(0.55 + iLook.y * 0.25, 0.75 + iLook.y * 0.25, uPond);
        float out1 = length(position.xz);
        vec2 flat1 = turned(iLook.x + sin(uTime * 0.3 + iLook.y * 20.0) * 0.07) * position.xz * iPlace.z * open;
        vPlace = vec3(iPlace.x + flat1.x + sin(uTime * 0.21 + iLook.y * 9.0) * 0.02, ${(WATER + 0.012).toFixed(4)} - missing() + pow(out1, 4.0) * 0.018 * open, iPlace.y + flat1.y);
        vFacing = normalize(vec3(-flat1.x * 0.5, 1.0, -flat1.y * 0.5));
        vTone = color * mix(1.15, 0.8, out1) * (0.85 + iLook.y * 0.35);
        vThrough = 0.25;
      `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 2
  return mesh
}

/** Bulrushes round the far side, nodding. */
export function rushes(count: number): Mesh {
  const random = seeded('rushes')
  const plant = mergeGeometries([
    paint(new CylinderGeometry(0.008, 0.013, 1, 5, 4).translate(0, 0.5, 0).toNonIndexed(), '#6d8a42'),
    paint(new CapsuleGeometry(0.032, 0.13, 3, 8).translate(0, 0.9, 0).toNonIndexed(), '#5c3820'),
    ...[0, 1, 2].map((i) => {
      const angle = i * 2.1
      return paint(new CylinderGeometry(0.002, 0.016, 0.85, 3, 4).translate(0, 0.42, 0).rotateZ(0.16 + i * 0.05).rotateY(angle).toNonIndexed(), i % 2 ? '#7c9a4c' : '#5d7c38')
    }),
  ])
  const places: number[] = []
  const looks: number[] = []
  for (let tries = 0; places.length < count * 4 && tries < count * 200; tries++) {
    const x = -10.6 + random() * 6.6
    const z = -14.2 + random() * 5.6
    const inside = inPond(x, z)
    // Not in front of the water, nor in the way of the bridge.
    if (inside < -0.12 || inside > 0.1 || z > -9.4 || Math.hypot(x - SPOTS.bridge.x, z - SPOTS.bridge.z) < 1.5) continue
    places.push(x, ground(x, z), z, 0.55 + random() * 0.55)
    looks.push(random() * Math.PI * 2, random())
  }
  const made = places.length / 4
  const mesh = new Mesh(
    instanced(plant, made, { iPlace: { size: 4, data: places }, iLook: { size: 2, data: looks }, aShade: { size: 1, data: new Array<number>(made).fill(0.15) } }),
    natural({
      head: /* glsl */ `
        uniform float uPond;
        attribute vec4 iPlace;
        attribute vec2 iLook;
        attribute vec3 color;
      `,
      uniforms: { uPond: growth.pond },
      body: /* glsl */ `
        float grown = smoothstep(0.3 + iLook.y * 0.3, 0.7 + iLook.y * 0.3, uPond);
        vec3 p = position * vec3(1.0, grown, 1.0) * mix(0.4, 1.0, grown);
        p.xz = turned(iLook.x) * p.xz;
        vec2 push = windAt(iPlace.xz, iLook.y) * 0.24 * p.y * p.y;
        vPlace = iPlace.xyz + p * vec3(1.0, iPlace.w, 1.0) + vec3(push.x, 0.0, push.y);
        vec3 n = normal;
        n.xz = turned(iLook.x) * n.xz;
        vFacing = normalize(n + vec3(0.0, 0.35, 0.0));
        vTone = color * mix(0.7, 1.25, position.y);
        vThrough = 0.3;
      `,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/* The Small Bear */

/** Its seven stars: how far across and up, in degrees, and how bright. The first is the North Star. */
const BEAR = [[9.4, 25.5, 1], [7.1, 23.6, 0.55], [5.6, 20.9, 0.5], [5.1, 17.9, 0.5], [3.4, 15.2, 0.5], [7.4, 12.6, 0.75], [8.9, 15.4, 0.95]] as const
const THREADS = [[0, 1], [1, 2], [2, 3], [3, 4], [4, 5], [5, 6], [6, 3]] as const
const AWAY = 150
const DEGREE = Math.PI / 180

const onSky = ([across, up]: readonly [number, number, number]) => {
  // Small enough, and low enough, to be seen whole from the gate on a phone, with the moon beside it.
  const [a, b] = [((across - 6.5) * 0.62 - 4.6) * DEGREE, ((up - 19) * 0.62 + 15.2) * DEGREE]
  return new Vector3(Math.sin(a) * Math.cos(b), Math.sin(b), -Math.cos(a) * Math.cos(b)).multiplyScalar(AWAY)
}

/** The bear the two of them put together, drawn one thread after another as it comes back. */
export function bear(): [Points, LineSegments] {
  const stars = new BufferGeometry()
  stars.setAttribute('position', new Float32BufferAttribute(BEAR.flatMap((one) => onSky(one).toArray()), 3))
  stars.setAttribute('aBright', new Float32BufferAttribute(BEAR.map(([, , bright]) => bright), 1))
  const points = new Points(
    stars,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { ...air, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute float aBright;
        uniform float uScale;
        varying float vLight;
        void main() {
          // As far off as the sky itself, wherever anybody stands.
          vec4 at = viewMatrix * vec4(position + cameraPosition, 1.0);
          vLight = aBright * uNight * smoothstep(0.0, 0.3, uStars) * (0.85 + 0.15 * sin(uTime * 2.1 + aBright * 30.0));
          gl_PointSize = uScale * (2.6 + aBright * 2.6) / -at.z;
          gl_Position = projectionMatrix * at;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vLight;
        void main() {
          vec2 off = abs(gl_PointCoord - 0.5) * 2.0;
          float soft = exp(-dot(off, off) * 26.0) * 1.7 + exp(-dot(off, off) * 5.0) * 0.25;
          float cross = exp(-off.x * 30.0 - off.y * 4.5) + exp(-off.y * 30.0 - off.x * 4.5);
          gl_FragColor = vec4(vec3(0.92, 0.95, 1.0) * (soft + cross * 0.6) * (1.0 - smoothstep(0.7, 1.0, max(off.x, off.y))) * vLight, 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  const threads = new BufferGeometry()
  // Stops short of the stars, so that they stay points of light.
  const ends = THREADS.flatMap(([a, b]) => {
    const [from, to] = [onSky(BEAR[a]!), onSky(BEAR[b]!)]
    return [from.clone().lerp(to, 0.14), from.clone().lerp(to, 0.86)]
  })
  threads.setAttribute('position', new Float32BufferAttribute(ends.flatMap((end) => end.toArray()), 3))
  threads.setAttribute('aTurn', new Float32BufferAttribute(THREADS.flatMap((_, i) => [i, i]), 1))
  const lines = new LineSegments(
    threads,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: air,
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute float aTurn;
        varying float vLight;
        void main() {
          vLight = uNight * smoothstep(0.3 + aTurn * 0.085, 0.38 + aTurn * 0.085, uStars) * 0.42;
          gl_Position = projectionMatrix * viewMatrix * vec4(position + cameraPosition, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vLight;
        void main() {
          gl_FragColor = vec4(vec3(0.66, 0.76, 1.0) * vLight, 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  for (const one of [points, lines]) {
    one.frustumCulled = false
    one.renderOrder = -9
  }
  return [points, lines]
}
