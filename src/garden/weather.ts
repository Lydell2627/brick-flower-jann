import {
  AdditiveBlending,
  BufferGeometry,
  Color,
  Float32BufferAttribute,
  Mesh,
  PlaneGeometry,
  Points,
  ShaderMaterial,
  Vector3,
} from 'three'
import { seeded } from '../models/pile'
import { air, SKY_TOOLS } from './air'
import { fromPath, ground, SUN } from './land'
import { instanced } from './scenery'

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
          vStrength = smoothstep(0.34, 0.68, shimmer) * near * (0.25 + glare) * (1.0 + uGlow * 1.4);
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
          vLight = pow(max(sin(turn), 0.0), 26.0) * smoothstep(17.0, 5.0, -at.z);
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
          vLight = (0.15 + glare) * smoothstep(0.6, 2.5, -at.z) * (0.6 + 0.4 * sin(uTime * 0.8 + aSeed.x * 50.0)) * (1.0 + uGlow);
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
