import {
  CanvasTexture,
  Color,
  DoubleSide,
  Euler,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  Matrix4,
  MeshBasicMaterial,
  PlaneGeometry,
  Quaternion,
  ShaderMaterial,
  SRGBColorSpace,
  Vector3,
} from 'three'
import { seeded } from '../models/pile'
import { air, SKY_TOOLS } from './air'
import { ground } from './land'

/* Butterflies wander between the flowers, and settle on them for a while. */

interface Pattern {
  wing: readonly [string, string]
  edge: string
  spots: string
}

const PATTERNS: readonly Pattern[] = [
  { wing: ['#ffb52e', '#e8620f'], edge: '#2b160c', spots: '#fff4dc' },
  { wing: ['#8fd4ff', '#2b6fd0'], edge: '#0f1c3d', spots: '#e8f6ff' },
  { wing: ['#fffbe6', '#f4d964'], edge: '#7d6a35', spots: '#e58b2c' },
]

/** One pair of right-hand wings, body edge on the left. */
function paintWing({ wing, edge, spots }: Pattern): CanvasTexture {
  const size = 128
  const canvas = document.createElement('canvas')
  canvas.width = canvas.height = size
  const paint = canvas.getContext('2d')!
  const outline = (draw: () => void, fill: CanvasGradient) => {
    paint.beginPath()
    draw()
    paint.closePath()
    paint.fillStyle = fill
    paint.fill()
    paint.lineWidth = 9
    paint.strokeStyle = edge
    paint.save()
    paint.clip()
    paint.stroke()
    paint.restore()
  }
  const glow = (x: number, y: number, r: number) => {
    const gradient = paint.createRadialGradient(x, y, 4, x, y, r)
    gradient.addColorStop(0, wing[0])
    gradient.addColorStop(1, wing[1])
    return gradient
  }
  // Hind wing, then the fore wing over it.
  outline(() => {
    paint.moveTo(2, 66)
    paint.bezierCurveTo(40, 60, 92, 70, 88, 96)
    paint.bezierCurveTo(84, 122, 46, 126, 30, 108)
    paint.bezierCurveTo(16, 94, 6, 82, 2, 66)
  }, glow(8, 70, 90))
  outline(() => {
    paint.moveTo(2, 66)
    paint.bezierCurveTo(14, 34, 62, 4, 118, 6)
    paint.bezierCurveTo(126, 20, 116, 52, 92, 66)
    paint.bezierCurveTo(66, 78, 30, 76, 2, 66)
  }, glow(6, 64, 118))
  paint.strokeStyle = edge
  paint.globalAlpha = 0.55
  paint.lineWidth = 1.8
  for (const [x, y] of [[106, 14], [104, 34], [92, 54], [84, 88], [66, 112], [42, 112]] as const) {
    paint.beginPath()
    paint.moveTo(4, 66)
    paint.quadraticCurveTo(x * 0.5, y < 66 ? y * 0.75 + 16 : y * 0.8 + 8, x, y)
    paint.stroke()
  }
  paint.globalAlpha = 1
  paint.fillStyle = spots
  for (const [x, y, r] of [[111, 15, 3], [111, 26, 2.6], [107, 38, 2.4], [84, 92, 2.8], [76, 106, 2.6], [62, 115, 2.4]] as const) {
    paint.beginPath()
    paint.arc(x, y, r, 0, Math.PI * 2)
    paint.fill()
  }
  const texture = new CanvasTexture(canvas)
  texture.colorSpace = SRGBColorSpace
  texture.anisotropy = 4
  return texture
}

interface Butterfly {
  at: Vector3
  speed: Vector3
  goal: Vector3
  /** Seconds left sitting on a flower; flying when it is zero. */
  rest: number
  heading: number
  phase: number
  size: number
}

export class Butterflies extends Group {
  private readonly flock: Butterfly[]
  private readonly wings: InstancedMesh[]
  private readonly bodies: InstancedMesh
  private perches: readonly Vector3[] = []
  private readonly random = seeded('butterflies')

  constructor(count: number) {
    super()
    const shape = new PlaneGeometry(1, 1).translate(0.5, 0, 0).rotateX(-Math.PI / 2)
    const each = Math.ceil(count / PATTERNS.length)
    this.wings = PATTERNS.map((pattern) => {
      const material = new ShaderMaterial({
        side: DoubleSide,
        uniforms: { ...air, uWing: { value: paintWing(pattern) } },
        vertexShader: /* glsl */ `
          varying vec2 vAt;
          varying vec3 vPlace;
          varying vec3 vFacing;
          void main() {
            vAt = uv;
            vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
            vPlace = at.xyz;
            vFacing = normalize(mat3(instanceMatrix) * normal);
            gl_Position = projectionMatrix * viewMatrix * at;
          }
        `,
        fragmentShader: /* glsl */ `
          ${SKY_TOOLS}
          uniform sampler2D uWing;
          varying vec2 vAt;
          varying vec3 vPlace;
          varying vec3 vFacing;
          void main() {
            vec4 wing = texture2D(uWing, vAt);
            if (wing.a < 0.5) discard;
            vec3 toEye = normalize(cameraPosition - vPlace);
            float lit = abs(dot(normalize(vFacing), uSun));
            float behind = pow(max(dot(-toEye, uSun), 0.0), 2.0);
            vec3 color = wing.rgb * (uSkyColor * 0.9 + uSunColor * (0.16 + lit * 0.26 + behind * 0.34));
            gl_FragColor = vec4(throughAir(color, vPlace, toEye), 1.0);
            #include <tonemapping_fragment>
            #include <colorspace_fragment>
          }
        `,
      })
      const mesh = new InstancedMesh(shape, material, each * 2)
      mesh.frustumCulled = false
      this.add(mesh)
      return mesh
    })
    this.bodies = new InstancedMesh(new IcosahedronGeometry(0.5, 1), new MeshBasicMaterial({ color: new Color('#1d140e') }), count)
    this.bodies.frustumCulled = false
    this.add(this.bodies)

    this.flock = Array.from({ length: count }, () => {
      const x = (this.random() - 0.5) * 9
      const z = 6 - this.random() * 14
      return {
        at: new Vector3(x, ground(x, z) + 0.8 + this.random() * 1.6, z),
        speed: new Vector3(),
        goal: new Vector3(x, 1.4, z),
        rest: 0,
        heading: this.random() * Math.PI * 2,
        phase: this.random() * 100,
        size: 0.105 + this.random() * 0.05,
      }
    })
  }

  dispose() {
    for (const { geometry, material } of [...this.wings, this.bodies]) {
      geometry.dispose()
      for (const one of [material].flat()) {
        ;(one as ShaderMaterial).uniforms?.uWing?.value.dispose()
        one.dispose()
      }
    }
  }

  /** Flower heads they may settle on. */
  settleOn(perches: readonly Vector3[]) {
    this.perches = perches
  }

  /** Sends some of them to a place, as when a new flower opens. */
  gather(place: Vector3, share: number) {
    this.flock.forEach((one, i) => {
      if (i / this.flock.length >= share) return
      one.rest = 0
      one.goal.copy(place).add(new Vector3((this.random() - 0.5) * 1.8, 0.2 + this.random() * 0.9, (this.random() - 0.5) * 1.8))
    })
  }

  fly(time: number, delta: number) {
    this.flock.forEach((one, i) => {
      if (one.rest > 0) {
        one.rest -= delta
        if (one.rest <= 0) this.chooseGoal(one)
      } else {
        const toGoal = one.goal.clone().sub(one.at)
        const left = toGoal.length()
        if (left < 0.12) {
          // Settle if it is a flower; otherwise carry on somewhere else.
          if (this.perches.length > 0 && one.goal.y < 3) {
            one.at.copy(one.goal)
            one.speed.set(0, 0, 0)
            one.rest = 2.5 + this.random() * 6
          } else this.chooseGoal(one)
        } else {
          // Butterflies never fly straight.
          const wander = Math.min(left, 1.4)
          const pull = toGoal.multiplyScalar(1.5 / left)
          pull.x += Math.sin(time * 1.9 + one.phase) * 0.95 * wander
          pull.z += Math.cos(time * 1.55 + one.phase * 1.3) * 0.95 * wander
          pull.y += Math.sin(time * 3.7 + one.phase * 2.1) * 0.8 * wander
          one.speed.lerp(pull, 1 - Math.exp(-2.4 * delta))
          one.at.addScaledVector(one.speed, delta)
          one.at.y = Math.max(one.at.y, ground(one.at.x, one.at.z) + 0.25)
          const facing = Math.atan2(one.speed.x, one.speed.z)
          one.heading += Math.atan2(Math.sin(facing - one.heading), Math.cos(facing - one.heading)) * (1 - Math.exp(-5 * delta))
        }
      }
      this.pose(one, i, time)
    })
    for (const mesh of [...this.wings, this.bodies]) mesh.instanceMatrix.needsUpdate = true
  }

  private chooseGoal(one: Butterfly) {
    const perch = this.perches[Math.floor(this.random() * this.perches.length)]
    if (perch && this.random() < 0.7) one.goal.copy(perch)
    else {
      const x = (this.random() - 0.5) * 9
      const z = 7 - this.random() * 15
      one.goal.set(x, ground(x, z) + 1 + this.random() * 1.7, z)
    }
  }

  private static readonly matrix = new Matrix4()
  private static readonly hinge = new Matrix4()
  private static readonly turn = new Quaternion()
  private static readonly angles = new Euler()
  private static readonly scale = new Vector3()

  private pose(one: Butterfly, i: number, time: number) {
    const { matrix, hinge, turn, angles, scale } = Butterflies
    const resting = one.rest > 0
    // Slow, half-folded wings while drinking; a quick, uneven beat in the air.
    const beat = resting
      ? 0.95 + Math.sin(time * 1.7 + one.phase) * 0.42
      : 0.35 + Math.sin(time * 19 + one.phase) * 0.85
    turn.setFromEuler(angles.set(resting ? -0.1 : -0.38, one.heading, 0, 'YXZ'))
    matrix.compose(one.at, turn, scale.setScalar(one.size))
    const kind = i % this.wings.length
    const slot = Math.floor(i / this.wings.length) * 2
    const mesh = this.wings[kind]!
    // The wing is drawn with its front edge towards -z, and the butterfly flies towards +z.
    hinge.makeRotationZ(beat).multiply(new Matrix4().makeScale(1, 1, -1))
    mesh.setMatrixAt(slot, hinge.premultiply(matrix))
    hinge.makeRotationZ(-beat).multiply(new Matrix4().makeScale(-1, 1, -1))
    mesh.setMatrixAt(slot + 1, hinge.premultiply(matrix))
    hinge.makeScale(0.09, 0.09, 0.62)
    this.bodies.setMatrixAt(i, hinge.premultiply(matrix))
  }
}
