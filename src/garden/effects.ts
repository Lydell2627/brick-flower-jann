import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  IcosahedronGeometry,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector3,
  type IUniform,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { seeded } from '../models/pile'
import { air, natural, SKY_TOOLS } from './air'
import { fromPath, ground, pathX, SPOTS, SUN } from './land'
import { instanced } from './nature'

/* Light and vapour: things with no surface of their own. */

const FINISH = /* glsl */ `
  #include <tonemapping_fragment>
  #include <colorspace_fragment>
`

/** Shafts of sun slanting down past the oak and through the mist. */
export function rays(count: number): Mesh {
  const random = seeded('rays')
  const places: number[] = []
  const looks: number[] = []
  for (let i = 0; i < count; i++) {
    const z = 3 - (i / count) * 18
    const x = -5 + random() * 11.5
    places.push(x, ground(x, z), z)
    looks.push(0.16 + random() ** 2 * 0.75, 15 + random() * 9, random())
  }
  const geometry = instanced(new PlaneGeometry(1, 1, 1, 6), count, {
    iPlace: { size: 3, data: places },
    iLook: { size: 3, data: looks },
  })
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: air,
      side: 2,
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute vec3 iPlace;
        attribute vec3 iLook;
        varying vec2 vAt;
        varying float vStrength;
        void main() {
          vAt = uv;
          float along = uv.y * iLook.y;
          vec3 middle = iPlace + uSun * along;
          // Always turned flat towards the eye, pivoting on its own length.
          vec3 across = normalize(cross(uSun, cameraPosition - middle));
          vec3 place = middle + across * position.x * iLook.x * (1.0 + uv.y * 0.5);
          float shimmer = texture2D(uClouds, vec2(iLook.z, uTime * 0.012 + iLook.z * 3.0)).r;
          float near = smoothstep(1.5, 6.0, distance(cameraPosition, middle));
          float glare = pow(max(dot(normalize(middle - cameraPosition), uSun), 0.0), 1.5);
          vStrength = smoothstep(0.34, 0.68, shimmer) * near * (0.25 + glare) * (1.0 + uGlow * 1.4) * uSunny;
          gl_Position = projectionMatrix * viewMatrix * vec4(place, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${SKY_TOOLS}
        varying vec2 vAt;
        varying float vStrength;
        void main() {
          float across = 1.0 - abs(vAt.x * 2.0 - 1.0);
          float soft = across * across * (3.0 - 2.0 * across);
          float along = smoothstep(0.0, 0.16, vAt.y) * smoothstep(1.0, 0.45, vAt.y);
          gl_FragColor = vec4(uHazeSun * soft * along * vStrength * 0.066, 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  return mesh
}

/** Banks of mist drifting between the flowers. */
export function mist(count: number): Mesh {
  const random = seeded('mist')
  const places: number[] = []
  const looks: number[] = []
  for (let i = 0; i < count; i++) {
    const z = 2 - (i / count) * 21
    const x = (random() - 0.5) * 19
    places.push(x, ground(x, z) + 0.35 + random() * 0.3, z)
    looks.push(7 + random() * 6, 1.3 + random() * 1.1, random())
  }
  const geometry = instanced(new PlaneGeometry(1, 1), count, {
    iPlace: { size: 3, data: places },
    iLook: { size: 3, data: looks },
  })
  const mesh = new Mesh(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      uniforms: air,
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute vec3 iPlace;
        attribute vec3 iLook;
        varying vec2 vAt;
        varying vec3 vPlace;
        varying float vSeed;
        varying float vNear;
        void main() {
          vAt = uv;
          vSeed = iLook.z;
          vec3 middle = iPlace;
          middle.x += sin(uTime * 0.035 + iLook.z * 6.28) * 2.2;
          vec3 across = normalize(vec3(viewMatrix[0][0], 0.0, viewMatrix[2][0]));
          vPlace = middle + across * position.x * iLook.x + vec3(0.0, 1.0, 0.0) * position.y * iLook.y;
          vNear = smoothstep(2.5, 9.0, distance(cameraPosition, middle));
          gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${SKY_TOOLS}
        varying vec2 vAt;
        varying vec3 vPlace;
        varying float vSeed;
        varying float vNear;
        void main() {
          vec2 off = (vAt - 0.5) * 2.0;
          float body = 1.0 - smoothstep(0.1, 1.0, length(off));
          float wisps = texture2D(uClouds, vAt * vec2(0.55, 0.16) + vec2(uTime * 0.006 + vSeed, vSeed)).r;
          float amount = body * smoothstep(0.3, 0.8, wisps) * vNear * 0.42;
          float glare = pow(max(dot(normalize(vPlace - cameraPosition), uSun), 0.0), 4.0);
          gl_FragColor = vec4(mix(uHaze * 1.05, uHazeSun, glare), amount);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 5
  return mesh
}

function points(count: number, place: (i: number) => [number, number, number], random: () => number): BufferGeometry {
  const positions: number[] = []
  const seeds: number[] = []
  for (let i = 0; i < count; i++) {
    positions.push(...place(i))
    seeds.push(random(), random())
  }
  const geometry = new BufferGeometry()
  geometry.setAttribute('position', new Float32BufferAttribute(positions, 3))
  geometry.setAttribute('aSeed', new Float32BufferAttribute(seeds, 2))
  return geometry
}

/** Dew on the grass: pinpricks of light that catch the sun one after another. */
export function sparkles(count: number): Points {
  const random = seeded('sparkles')
  const geometry = points(
    count,
    () => {
      let x = 0
      let z = 0
      do {
        z = 11 - random() ** 1.5 * 24
        x = (random() * 2 - 1) * (5 + (11 - z) * 0.4)
      } while (fromPath(x, z) < 0.8)
      return [x, ground(x, z) + 0.12 + random() * 0.3, z]
    },
    random,
  )
  const mesh = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { ...air, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute vec2 aSeed;
        uniform float uScale;
        varying float vLight;
        void main() {
          vec4 at = viewMatrix * vec4(position, 1.0);
          // Each drop flashes when it, the sun and the eye line up, so they wink as you move.
          float turn = uTime * (0.5 + aSeed.x) + aSeed.y * 40.0 + dot(normalize(cameraPosition - position), vec3(23.0, 11.0, 17.0));
          vLight = pow(max(sin(turn), 0.0), 26.0) * smoothstep(17.0, 5.0, -at.z) * (0.12 + uSunny * 0.88);
          gl_PointSize = uScale * (0.09 + aSeed.x * 0.10) / -at.z * (0.6 + vLight);
          gl_Position = projectionMatrix * at;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vLight;
        void main() {
          vec2 off = abs(gl_PointCoord - 0.5) * 2.0;
          // A four-pointed glint round a hot middle.
          float cross = exp(-off.x * 26.0 - off.y * 3.6) + exp(-off.y * 26.0 - off.x * 3.6);
          float star = (exp(-dot(off, off) * 22.0) * 1.4 + cross * 0.7) * (1.0 - smoothstep(0.7, 1.0, max(off.x, off.y)));
          gl_FragColor = vec4(vec3(1.0, 0.95, 0.82) * star * vLight * 2.1, 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  return mesh
}

/** Pollen hanging in the light. */
export function pollen(count: number): Points {
  const random = seeded('pollen')
  const geometry = points(count, () => [(random() - 0.5) * 17, 0.3 + random() * 3.4, 10 - random() * 24], random)
  const mesh = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { ...air, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute vec2 aSeed;
        uniform float uScale;
        varying float vLight;
        void main() {
          vec3 place = position;
          place.x += sin(uTime * (0.13 + aSeed.x * 0.16) + aSeed.y * 20.0) * 1.1 + uTime * 0.05;
          place.x = mod(place.x + 9.0, 18.0) - 9.0;
          place.y += sin(uTime * (0.2 + aSeed.y * 0.2) + aSeed.x * 30.0) * 0.35;
          vec4 at = viewMatrix * vec4(place, 1.0);
          float glare = pow(max(dot(normalize(place - cameraPosition), uSun), 0.0), 2.0);
          vLight = (0.15 + glare) * smoothstep(0.6, 2.5, -at.z) * (0.6 + 0.4 * sin(uTime * 0.8 + aSeed.x * 50.0)) * (1.0 + uGlow) * (0.15 + uSunny * 0.85);
          gl_PointSize = uScale * (0.014 + aSeed.y * 0.022) / -at.z;
          gl_Position = projectionMatrix * at;
        }
      `,
      fragmentShader: /* glsl */ `
        ${SKY_TOOLS}
        varying float vLight;
        void main() {
          float soft = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0);
          gl_FragColor = vec4(uHazeSun * soft * soft * vLight * 0.9, 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  return mesh
}

/** Loose petals carried on the breeze, in the colours of whatever has been planted. */
export function loosePetals(count: number, colors: readonly string[]): Mesh {
  const random = seeded('petals')
  const places: number[] = []
  const seeds: number[] = []
  const tones: number[] = []
  for (let i = 0; i < count; i++) {
    places.push((random() - 0.5) * 18, random() * 5, 9 - random() * 22)
    seeds.push(random(), random(), random())
    const { r, g, b } = new Color(colors[Math.floor(random() * colors.length)])
    tones.push(r, g, b)
  }
  const shape = new BufferGeometry()
  shape.setAttribute('position', new Float32BufferAttribute([0, 0, 0, -0.34, 0.5, 0.12, 0.34, 0.5, 0.12, 0, 1, 0], 3))
  shape.setIndex([0, 2, 1, 1, 2, 3])
  const mesh = new Mesh(
    instanced(shape, count, {
      iPlace: { size: 3, data: places },
      iSeed: { size: 3, data: seeds },
      iTone: { size: 3, data: tones },
    }),
    new ShaderMaterial({
      side: 2,
      uniforms: air,
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute vec3 iPlace;
        attribute vec3 iSeed;
        attribute vec3 iTone;
        varying vec3 vTone;
        varying vec3 vPlace;
        void main() {
          float t = uTime * (0.28 + iSeed.x * 0.22);
          vec3 middle = iPlace;
          middle.y = mod(iPlace.y - t, 5.0) + 0.1;
          middle.x = mod(iPlace.x + uTime * (0.2 + iSeed.y * 0.3) + sin(t * 3.0 + iSeed.z * 9.0) * 0.5 + 9.0, 18.0) - 9.0;
          float a = t * 5.0 + iSeed.y * 9.0;
          float b = t * 3.4 + iSeed.z * 9.0;
          vec3 p = position * 0.085;
          p.yz = mat2(cos(a), -sin(a), sin(a), cos(a)) * p.yz;
          p.xz = mat2(cos(b), -sin(b), sin(b), cos(b)) * p.xz;
          vPlace = middle + p;
          vTone = iTone * (0.75 + 0.45 * abs(sin(a)));
          gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${SKY_TOOLS}
        varying vec3 vTone;
        varying vec3 vPlace;
        void main() {
          vec3 toEye = normalize(cameraPosition - vPlace);
          float behind = pow(max(dot(-toEye, uSun), 0.0), 2.0);
          vec3 color = vTone * (uSkyColor + uSunColor * (0.16 + behind * 0.4));
          gl_FragColor = vec4(throughAir(color, vPlace, toEye), 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** The beam a new flower comes down in. `uBeam` is where it lands; `uPower` how bright it is. */
export function beam() {
  const uBeam = { value: new Vector3() }
  const uPower = { value: 0 }
  const mesh = new Mesh(
    new PlaneGeometry(1, 1, 1, 1),
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      side: 2,
      uniforms: { ...air, uBeam, uPower },
      vertexShader: /* glsl */ `
        uniform vec3 uBeam;
        varying vec2 vAt;
        void main() {
          vAt = uv;
          vec3 lean = normalize(vec3(${(SUN[0] * 0.35).toFixed(3)}, 1.0, ${(SUN[2] * 0.35).toFixed(3)}));
          vec3 middle = uBeam + lean * uv.y * 13.0;
          vec3 across = normalize(cross(lean, cameraPosition - middle));
          gl_Position = projectionMatrix * viewMatrix * vec4(middle + across * position.x * (2.3 + uv.y * 1.6), 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${SKY_TOOLS}
        uniform float uPower;
        varying vec2 vAt;
        void main() {
          float across = 1.0 - abs(vAt.x * 2.0 - 1.0);
          float threads = 0.65 + 0.5 * texture2D(uClouds, vec2(vAt.x * 0.45 + uTime * 0.01, 0.3)).r;
          float soft = pow(across, 1.7) * threads * smoothstep(0.0, 0.07, vAt.y) * smoothstep(1.0, 0.5, vAt.y);
          gl_FragColor = vec4(uHazeSun * soft * uPower * 0.13, 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 6
  return { mesh, uBeam, uPower }
}

/* What comes back with the story */

/** Birds circling over the wood. `rise` brings them in. */
export function birds(count: number, rise: IUniform<number>): Mesh {
  const random = seeded('birds')
  const orbits: number[] = []
  const seeds: number[] = []
  for (let i = 0; i < count; i++) {
    orbits.push(2 + random() * 9, 9 + random() * 7, 7 + random() * 9)
    seeds.push(random(), random())
  }
  const shape = new BufferGeometry()
  // Two wings, each hinged at the body and again halfway out.
  shape.setAttribute(
    'position',
    new Float32BufferAttribute([0, 0, 0.16, 0, 0, -0.2, 0.45, 0, 0.08, 0.45, 0, -0.14, 1, 0, -0.16, -0.45, 0, 0.08, -0.45, 0, -0.14, -1, 0, -0.16], 3),
  )
  shape.setIndex([0, 1, 2, 2, 1, 3, 2, 3, 4, 0, 5, 1, 5, 6, 1, 5, 7, 6])
  const mesh = new Mesh(
    instanced(shape, count, { iOrbit: { size: 3, data: orbits }, iSeed: { size: 2, data: seeds } }),
    new ShaderMaterial({
      side: 2,
      uniforms: { ...air, uRise: rise },
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute vec3 iOrbit;
        attribute vec2 iSeed;
        uniform float uRise;
        varying vec3 vPlace;
        void main() {
          float a = uTime * (0.16 + iSeed.x * 0.1) + iSeed.y * 6.28;
          float beat = sin(uTime * (7.0 + iSeed.x * 3.0) + iSeed.y * 20.0) * (0.35 + 0.65 * smoothstep(-0.2, 0.5, sin(uTime * 0.6 + iSeed.y * 9.0)));
          float far = abs(position.x);
          vec3 p = position * 0.34;
          p.y += beat * (far * 0.15 + far * far * 0.12);
          vec3 middle = vec3(4.0 + cos(a) * iOrbit.y, iOrbit.z * 0.55 + 3.0 + sin(a * 2.0) * 0.8, -15.0 + sin(a) * iOrbit.x);
          middle = mix(vec3(34.0, 15.0, -44.0), middle, smoothstep(0.0, 1.0, uRise));
          vec2 ahead = normalize(vec2(-sin(a) * iOrbit.y, cos(a) * iOrbit.x));
          vPlace = middle + vec3(ahead.y * p.x + ahead.x * p.z, p.y, -ahead.x * p.x + ahead.y * p.z);
          gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${SKY_TOOLS}
        varying vec3 vPlace;
        void main() {
          gl_FragColor = vec4(throughAir(vec3(0.05, 0.045, 0.05), vPlace, normalize(cameraPosition - vPlace)), 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Honey bees round the hive: striped, blurred and busy. */
export function bees(count: number, rise: IUniform<number>): Mesh {
  const random = seeded('bees')
  const { x, z } = SPOTS.hive
  const orbits: number[] = []
  const seeds: number[] = []
  for (let i = 0; i < count; i++) {
    orbits.push(0.5 + random() * 1.5, 0.35 + random() * 1.1, random() * 6.28)
    seeds.push(random(), random())
  }
  const body = new IcosahedronGeometry(1, 1).scale(0.034, 0.024, 0.024)
  body.deleteAttribute('uv')
  const mesh = new Mesh(
    instanced(body, count, { iOrbit: { size: 3, data: orbits }, iSeed: { size: 2, data: seeds } }),
    new ShaderMaterial({
      uniforms: { ...air, uRise: rise },
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute vec3 iOrbit;
        attribute vec2 iSeed;
        uniform float uRise;
        varying vec3 vPlace;
        varying float vAlong;
        void main() {
          float t = uTime * (0.9 + iSeed.x) + iOrbit.z;
          vec3 off = vec3(cos(t) * iOrbit.x, iOrbit.y + sin(t * 2.3) * 0.16, sin(t * 0.83) * iOrbit.x);
          off += 0.05 * vec3(sin(uTime * 9.0 + iSeed.y * 40.0), sin(uTime * 11.0 + iSeed.x * 40.0), cos(uTime * 8.0 + iSeed.y * 30.0));
          vec2 ahead = normalize(vec2(-sin(t), cos(t * 0.83)));
          vec3 p = position * uRise;
          vAlong = position.x / 0.034;
          vPlace = vec3(${x.toFixed(3)}, ${ground(x, z).toFixed(3)}, ${z.toFixed(3)}) + off + vec3(ahead.x * p.x - ahead.y * p.z, p.y, ahead.y * p.x + ahead.x * p.z);
          gl_Position = projectionMatrix * viewMatrix * vec4(vPlace, 1.0);
        }
      `,
      fragmentShader: /* glsl */ `
        ${SKY_TOOLS}
        varying vec3 vPlace;
        varying float vAlong;
        void main() {
          vec3 tone = mix(vec3(0.95, 0.55, 0.05), vec3(0.05, 0.035, 0.02), step(0.0, sin(vAlong * 9.0)));
          vec3 color = tone * (uSkyColor + uSunColor * 0.4);
          gl_FragColor = vec4(throughAir(color, vPlace, normalize(cameraPosition - vPlace)), 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  return mesh
}

/** Where the twenty-five lanterns hang, either side of the path. */
const LAMPS = Array.from({ length: 25 }, (_, i) => {
  const z = 10.4 - i * 0.985
  const side = i % 2 ? 1 : -1
  const x = pathX(z) + side * (0.92 + ((i * 7) % 5) * 0.05)
  return [x, ground(x, z), z] as const
})

/** Paper lanterns on thin stakes, coming up one by one and glowing once it is dark. */
export function lanterns(rise: IUniform<number>): (Mesh | Points)[] {
  const globe = new IcosahedronGeometry(0.082, 2).scale(1, 1.18, 1).translate(0, 0.62, 0)
  const stake = new IcosahedronGeometry(1, 1).scale(0.012, 0.31, 0.012).translate(0, 0.28, 0)
  const cap = new IcosahedronGeometry(1, 1).scale(0.04, 0.018, 0.04).translate(0, 0.718, 0)
  for (const part of [globe, stake, cap]) part.deleteAttribute('uv')
  const shape = mergeGeometries([globe, stake, cap])
  const paper = [...Array(globe.attributes.position!.count).fill(1), ...Array(stake.attributes.position!.count + cap.attributes.position!.count).fill(0)]
  shape.setAttribute('aPaper', new Float32BufferAttribute(paper as number[], 1))
  const turn = LAMPS.map((_, i) => i / LAMPS.length)
  const body = new Mesh(
    instanced(shape, LAMPS.length, {
      iPlace: { size: 3, data: LAMPS.flat() },
      iTurn: { size: 1, data: turn },
      aShade: { size: 1, data: turn.map(() => 0) },
    }),
    natural({
      vivid: true,
      head: 'attribute vec3 iPlace; attribute float iTurn; attribute float aPaper; uniform float uRise; varying float vPaper;',
      uniforms: { uRise: rise },
      body: /* glsl */ `
        float up = clamp((uRise * 1.5 - iTurn) / 0.4, 0.0, 1.0);
        up = 1.0 - pow(1.0 - up, 3.0);
        // One right in front of the eye would hide everything behind it.
        up *= smoothstep(0.9, 1.9, distance(cameraPosition, iPlace));
        vec2 sway = windAt(iPlace.xz, iTurn) * 0.05 * position.y;
        vPlace = iPlace + position * vec3(up) + vec3(sway.x, 0.0, sway.y);
        vFacing = normal;
        vPaper = aPaper;
        vTone = mix(vec3(0.07, 0.045, 0.03), vec3(0.82, 0.68, 0.47), aPaper);
        vThrough = aPaper * 0.5;
      `,
      tone: 'tone = mix(tone, vec3(1.7, 0.62, 0.12), vPaper * uLamps);',
      fragmentHead: 'varying float vPaper;',
    }),
  )
  body.frustumCulled = false

  const glow = new BufferGeometry()
  glow.setAttribute('position', new Float32BufferAttribute(LAMPS.flatMap(([x, y, z]) => [x, y + 0.62, z]), 3))
  const halo = new Points(
    glow,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { ...air, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        uniform float uScale;
        varying float vLight;
        void main() {
          vec4 at = viewMatrix * vec4(position, 1.0);
          vLight = uLamps * (0.88 + 0.12 * sin(uTime * 2.3 + position.z * 7.0));
          gl_PointSize = uScale * 1.5 / -at.z * step(0.01, uLamps);
          gl_Position = projectionMatrix * at;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vLight;
        void main() {
          float soft = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0);
          gl_FragColor = vec4(vec3(1.0, 0.55, 0.2) * pow(soft, 2.8) * vLight * 0.34, 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  halo.frustumCulled = false
  halo.renderOrder = 7
  return [body, halo]
}

/** Fireflies, out in the dark parts between the lamps. */
export function fireflies(count: number): Points {
  const random = seeded('fireflies')
  const geometry = points(
    count,
    () => {
      const z = 9 - random() * 24
      const x = (random() - 0.5) * 13
      return [x, ground(x, z) + 0.25 + random() * 1.5, z]
    },
    random,
  )
  const mesh = new Points(
    geometry,
    new ShaderMaterial({
      transparent: true,
      depthWrite: false,
      blending: AdditiveBlending,
      uniforms: { ...air, uScale: { value: 1 } },
      vertexShader: /* glsl */ `
        ${SKY_TOOLS}
        attribute vec2 aSeed;
        uniform float uScale;
        varying float vLight;
        void main() {
          vec3 place = position;
          float t = uTime * (0.25 + aSeed.x * 0.2) + aSeed.y * 30.0;
          place += vec3(sin(t) * 0.9, sin(t * 1.7) * 0.35, cos(t * 0.8) * 0.9);
          vec4 at = viewMatrix * vec4(place, 1.0);
          float blink = smoothstep(0.35, 1.0, sin(uTime * (0.9 + aSeed.x) + aSeed.y * 50.0));
          vLight = uDark * blink * smoothstep(0.8, 2.5, -at.z);
          gl_PointSize = uScale * (0.05 + aSeed.y * 0.05) / -at.z * step(0.02, uDark);
          gl_Position = projectionMatrix * at;
        }
      `,
      fragmentShader: /* glsl */ `
        varying float vLight;
        void main() {
          float soft = max(0.0, 1.0 - length(gl_PointCoord - 0.5) * 2.0);
          gl_FragColor = vec4(vec3(0.85, 1.0, 0.35) * (soft * soft + pow(soft, 8.0) * 2.0) * vLight, 1.0);
          ${FINISH}
        }
      `,
    }),
  )
  mesh.frustumCulled = false
  mesh.renderOrder = 7
  return mesh
}
