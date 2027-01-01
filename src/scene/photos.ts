import {
  BackSide,
  Box3,
  EdgesGeometry,
  Euler,
  LineBasicMaterial,
  LineSegments,
  LinearToneMapping,
  Mesh,
  MathUtils,
  MeshBasicMaterial,
  NoBlending,
  Object3D,
  OrthographicCamera,
  PMREMGenerator,
  Quaternion,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { faded, GLINT, plastic, printed } from '../materials/plastic'
import { isPetal } from '../models/bloom'
import { boundsOf, pieceBounds, stepBounds } from '../models/bounds'
import { blockOf, type Block } from '../models/partsList'
import type { Loose } from '../models/pile'
import type { Bag, FlowerModel, PieceData } from '../models/types'
import { glintGeometry, partDefinition, partGeometry, type PartType } from '../parts/catalog'

/*
 * Pictures for the book and the tray, rendered from the same parts as the game.
 * Each one is taken once and kept.
 */

let studio: { renderer: WebGLRenderer; scene: Scene; camera: OrthographicCamera } | undefined

/** How long the studio stays open after the last picture, in ms. An open one costs a phone dearly. */
const CLOSING_TIME = 9000
let closing: ReturnType<typeof setTimeout> | undefined

function openStudio() {
  clearTimeout(closing)
  closing = setTimeout(() => {
    const { renderer } = studio ?? {}
    studio = undefined
    renderer?.dispose()
    renderer?.forceContextLoss()
  }, CLOSING_TIME)
  if (!studio) {
    const renderer = new WebGLRenderer({ alpha: true, antialias: true })
    // An iPhone may take the graphics away in the background. The next picture opens a new studio.
    renderer.domElement.addEventListener('webglcontextlost', () => {
      studio = undefined
    }, { once: true })
    renderer.toneMapping = LinearToneMapping
    renderer.toneMappingExposure = 0.95
    const scene = new Scene()
    scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.62
    studio = { renderer, scene, camera: new OrthographicCamera() }
  }
  return studio
}

interface Shot {
  meshes: Object3D[]
  bounds: Box3
  /** Points to fit in the picture, if the corners of the bounds would leave too much room. */
  outline?: Vector3[]
  /** Space around the subject, as a multiple of its size on the picture. */
  zoomOut: number
  size: number
  /** Seen from behind. */
  back?: boolean
}

function photograph({ meshes, bounds, outline, zoomOut, size, back = false }: Shot) {
  const { renderer, scene, camera } = openStudio()
  const center = bounds.getCenter(new Vector3())
  camera.position
    .setFromSphericalCoords(60, MathUtils.degToRad(55), MathUtils.degToRad(back ? 205 : 25))
    .add(center)
  camera.lookAt(center)
  camera.updateMatrixWorld()

  // Fit the frame to the subject as the camera sees it.
  const seen = new Box3()
  for (const point of outline ?? cornersOf(bounds)) seen.expandByPoint(point.applyMatrix4(camera.matrixWorldInverse))
  const middle = outline ? seen.getCenter(new Vector3()) : new Vector3()
  const half =
    zoomOut * Math.max(seen.max.x - middle.x, middle.x - seen.min.x, seen.max.y - middle.y, middle.y - seen.min.y)
  Object.assign(camera, {
    left: middle.x - half,
    right: middle.x + half,
    top: middle.y + half,
    bottom: middle.y - half,
    near: 1,
    far: 120,
  })
  camera.updateProjectionMatrix()

  const group = new Object3D().add(...meshes)
  scene.add(group)
  renderer.setSize(size, size, false)
  renderer.render(scene, camera)
  scene.remove(group)
  return { canvas: renderer.domElement, camera }
}

const cornersOf = ({ min, max }: Box3) =>
  [min.x, max.x].flatMap((x) =>
    [min.y, max.y].flatMap((y) => [min.z, max.z].map((z) => new Vector3(x, y, z))),
  )

function meshOf(piece: PieceData, material: Material) {
  const mesh = new Mesh(partGeometry(piece.partType), material)
  mesh.position.set(...piece.position)
  mesh.rotation.set(...piece.rotation)
  const { glint } = partDefinition(piece.partType)
  if (glint && material !== inMask && material !== outOfMask) {
    const light = new Mesh(glintGeometry(), GLINT)
    light.position.set(...glint.at)
    light.scale.setScalar(glint.radius)
    mesh.add(light)
  }
  return mesh
}

/* The book is drawn like a printed booklet: matt colours inside black ink lines. */

const INK = '#16141a'
/** Ink around the outside of each block: its shape swollen slightly, seen from behind. */
const inkAround = new MeshBasicMaterial({ color: INK, side: BackSide, toneMapped: false })
inkAround.onBeforeCompile = (shader) => {
  shader.vertexShader = shader.vertexShader.replace(
    '#include <begin_vertex>',
    'vec3 transformed = position + normalize(normal) * 0.028;',
  )
}
const inkLine = new LineBasicMaterial({ color: INK, toneMapped: false })

/** Sharpest bend, in degrees, that counts as part of a smooth curve. Tiny shapes have coarser curves. */
const SMOOTH = 25
const SMOOTH_WHEN_FINE = 62
const edges = new Map<PartType, EdgesGeometry>()

function edgesOf(partType: PartType): EdgesGeometry {
  let lines = edges.get(partType)
  if (!lines) {
    lines = new EdgesGeometry(partGeometry(partType), partDefinition(partType).fine ? SMOOTH_WHEN_FINE : SMOOTH)
    edges.set(partType, lines)
  }
  return lines
}

/** Adds ink lines to a block as children of its mesh. */
function ink(mesh: Mesh, partType: PartType): Mesh {
  // three.js needs normals to swell the shape along, which every part has.
  mesh.add(new Mesh(mesh.geometry, inkAround), new LineSegments(edgesOf(partType), inkLine))
  return mesh
}

const NEW_BLOCK = '#19a7ea'
/** Thickness of the line around new blocks, as a share of the picture. */
const NEW_LINE = 0.0062

const inMask = new MeshBasicMaterial({ color: 'white', toneMapped: false })
/** Hides what is behind it but leaves no mark. */
const outOfMask = new MeshBasicMaterial({ color: 0, transparent: true, opacity: 0, blending: NoBlending })

/** Draws a blue line round everything `mask` shows. */
function outline(picture: CanvasRenderingContext2D, mask: HTMLCanvasElement) {
  const { width: size } = mask
  const ring = document.createElement('canvas')
  ring.width = ring.height = size
  const paint = ring.getContext('2d')!
  const reach = size * NEW_LINE
  for (let i = 0; i < 20; i++) {
    const angle = (i / 20) * Math.PI * 2
    paint.drawImage(mask, Math.cos(angle) * reach, Math.sin(angle) * reach)
  }
  paint.globalCompositeOperation = 'source-in'
  paint.fillStyle = NEW_BLOCK
  paint.fillRect(0, 0, size, size)
  paint.globalCompositeOperation = 'destination-out'
  paint.drawImage(mask, 0, 0)
  picture.drawImage(ring, 0, 0)
}

const blockPhotos = new Map<string, string>()

/** Radius of the largest block, in units. */
const LARGEST = 3

export function blockPhoto({ partType, color }: Block): string {
  const key = `${partType} ${color}`
  let src = blockPhotos.get(key)
  if (!src) {
    const geometry = partGeometry(partType)
    geometry.computeBoundingBox()
    const bounds = geometry.boundingBox!
    const radius = bounds.getSize(new Vector3()).length() / 2
    // Small blocks look smaller, though not to scale, or a 1x1 would be a dot.
    const zoomOut = 1.08 * Math.max(1, LARGEST / radius) ** 0.35
    const mesh = ink(new Mesh(geometry, printed(color)), partType)
    src = photograph({ meshes: [mesh], bounds, zoomOut, size: 192 }).canvas.toDataURL()
    blockPhotos.set(key, src)
  }
  return src
}

export interface LoosePhoto {
  canvas: HTMLCanvasElement
  /** Whether the block itself, not the empty space around it, is at this point (0 to 1 each way). */
  covers: (x: number, y: number) => boolean
}

const loosePhotos = new WeakMap<Loose, LoosePhoto>()
const LOOSE_SIZE = 208
/** Room left around the block for its shadow. */
const LOOSE_ZOOM = 1.16

/** A block as it lies in the pile, with its shadow on whatever is below. */
export function loosePhoto(loose: Loose): LoosePhoto {
  let photo = loosePhotos.get(loose)
  if (!photo) {
    const [roll, turn] = loose.pose
    const mesh = new Mesh(partGeometry(loose.partType), plastic(loose.color))
    // Pictures are taken from one side, so turn the block rather than the camera.
    mesh.quaternion.copy(new Quaternion().setFromEuler(new Euler(roll, turn, 0, 'YXZ')))
    mesh.updateMatrixWorld()
    const { position } = mesh.geometry.attributes
    const outline = Array.from({ length: position!.count }, (_, i) =>
      new Vector3().fromBufferAttribute(position!, i).applyMatrix4(mesh.matrixWorld),
    )
    const bounds = new Box3().setFromPoints(outline)
    const { canvas: shot } = photograph({ meshes: [mesh], bounds, outline, zoomOut: LOOSE_ZOOM, size: LOOSE_SIZE })

    const canvas = document.createElement('canvas')
    canvas.width = canvas.height = LOOSE_SIZE
    const paint = canvas.getContext('2d', { willReadFrequently: true })!
    paint.drawImage(shot, 0, 0)
    const { data } = paint.getImageData(0, 0, LOOSE_SIZE, LOOSE_SIZE)
    const solid = new Uint8Array(LOOSE_SIZE * LOOSE_SIZE)
    for (let i = 0; i < solid.length; i++) solid[i] = data[i * 4 + 3]!

    paint.clearRect(0, 0, LOOSE_SIZE, LOOSE_SIZE)
    Object.assign(paint, { shadowColor: 'rgb(44 36 48 / 0.34)', shadowBlur: 11, shadowOffsetY: 6, shadowOffsetX: -2 })
    paint.drawImage(shot, 0, 0)

    const at = (n: number) => Math.min(LOOSE_SIZE - 1, Math.max(0, Math.floor(n * LOOSE_SIZE)))
    photo = { canvas, covers: (x, y) => solid[at(y) * LOOSE_SIZE + at(x)]! > 60 }
    loosePhotos.set(loose, photo)
  }
  return photo
}

const realPhotos = new Map<string, string>()

/** A photograph of the real thing as it stands after a step. */
export function realPhoto(model: FlowerModel, step: number, back = false): string {
  const key = `${model.id} ${step} ${back}`
  let src = realPhotos.get(key)
  if (!src) {
    const shown = model.pieces.filter((piece) => piece.step <= step)
    // Close on what is new, with enough of the rest to see where it goes.
    const news = stepBounds(model, step)
    src = photograph({
      meshes: shown.map((piece) => meshOf(piece, plastic(piece.color))),
      bounds: news,
      zoomOut: 1.12,
      size: 640,
      back,
    }).canvas.toDataURL()
    realPhotos.set(key, src)
  }
  return src
}

/** Seen from straight ahead and a little above, unlike everything else. */
function facing(pieces: readonly PieceData[]) {
  const whole = new Object3D().add(...pieces.map((piece) => meshOf(piece, plastic(piece.color))))
  whole.rotation.set(-MathUtils.degToRad(17), MathUtils.degToRad(25), 0, 'YXZ')
  return whole
}

const faces = new WeakMap<FlowerModel, string>()

/** The guide's face, for buttons and speech. */
export function facePhoto(guide: FlowerModel): string {
  let src = faces.get(guide)
  if (!src) {
    const pieces = guide.pieces.filter(({ partType }) => !partType.startsWith('wing'))
    const head = boundsOf(pieces.filter(({ step }) => step > 1))
    src = photograph({ meshes: [facing(pieces)], bounds: head, zoomOut: 0.92, size: 256 }).canvas.toDataURL()
    faces.set(guide, src)
  }
  return src
}

const portraits = new WeakMap<FlowerModel, string>()

/** The whole of a guide, wings and all, looking straight at you. */
export function portrait(guide: FlowerModel): string {
  let src = portraits.get(guide)
  if (!src) {
    // The same frame for everyone, so that nobody looks bigger than they are.
    const frame = new Box3(new Vector3(-4.7, 0.2, -1), new Vector3(4.7, 9, 1))
    src = photograph({ meshes: [facing(guide.pieces)], bounds: frame, zoomOut: 0.9, size: 420 }).canvas.toDataURL()
    portraits.set(guide, src)
  }
  return src
}

const finishedPhotos = new WeakMap<FlowerModel, string>()

/** The finished flower in real, glossy plastic. */
export function flowerPhoto(model: FlowerModel): string {
  let src = finishedPhotos.get(model)
  if (!src) {
    const meshes = model.pieces.map((piece) => meshOf(piece, plastic(piece.color)))
    src = photograph({ meshes, bounds: boundsOf(model.pieces), zoomOut: 1.02, size: 640 }).canvas.toDataURL()
    finishedPhotos.set(model, src)
  }
  return src
}

const bloomPhotos = new WeakMap<FlowerModel, string>()

/** Only the bloom, close up, for flowers used as letters. Things without petals are shown whole. */
export function bloomPhoto(model: FlowerModel): string {
  let src = bloomPhotos.get(model)
  if (!src) {
    const petals = model.pieces.filter(isPetal)
    const low = petals.length > 0 ? Math.min(...petals.map(({ position }) => position[1])) - 1 : 0
    const shown = model.pieces.filter(({ position }) => position[1] >= low)
    const meshes = shown.map((piece) => meshOf(piece, plastic(piece.color)))
    src = photograph({ meshes, bounds: boundsOf(shown), zoomOut: 0.88, size: 192 }).canvas.toDataURL()
    bloomPhotos.set(model, src)
  }
  return src
}

const bagPhotos = new WeakMap<Bag, string>()

/** What a bag makes, in full colour on top of everything built before it. */
export function bagPhoto(model: FlowerModel, bag: Bag): string {
  let src = bagPhotos.get(bag)
  if (!src) {
    const shown = model.pieces.filter(({ step }) => step <= bag.last)
    src = photograph({
      meshes: shown.map((piece) => meshOf(piece, piece.step >= bag.first ? plastic(piece.color) : faded(piece.color))),
      bounds: boundsOf(shown.filter(({ step }) => step >= bag.first)),
      zoomOut: 1.02,
      size: 288,
    }).canvas.toDataURL()
    bagPhotos.set(bag, src)
  }
  return src
}

export interface StepPhoto {
  src: string
  /** Whether the bottom of the build is out of the picture. */
  cropped: boolean
  /** Where each new piece is on the picture, in percent from the top left. */
  tags: { id: string; number: number; left: number; top: number }[]
}

/** Closest two tags may sit, in percent of the picture. */
const TAG_GAP = 9

/** Nudges overlapping tags apart, so every number can be read. */
function spreadOut(tags: StepPhoto['tags']) {
  for (let pass = 0; pass < 8; pass++) {
    tags.forEach((a, i) => {
      for (const b of tags.slice(i + 1)) {
        const x = b.left - a.left
        const y = b.top - a.top
        const distance = Math.hypot(x, y)
        if (distance >= TAG_GAP) continue
        const push = (TAG_GAP - distance) / 2
        // Exactly on top of each other: part them up and down.
        const [dx, dy] = distance > 0.01 ? [x / distance, y / distance] : [0, 1]
        a.left -= dx * push
        a.top -= dy * push
        b.left += dx * push
        b.top += dy * push
      }
    })
  }
}

/** Where to tag a piece: its middle, or a stud that shows if something covers the middle. */
function tagPoint(piece: PieceData, mesh: Mesh, all: Mesh[], camera: OrthographicCamera): Vector3 {
  const middle = pieceBounds(piece).getCenter(new Vector3()).project(camera)
  const studs = partDefinition(piece.partType).studs.map((stud) =>
    new Vector3(...stud).applyMatrix4(mesh.matrixWorld).project(camera),
  )
  const raycaster = new Raycaster()
  const shows = (point: Vector3) => {
    raycaster.setFromCamera(new Vector2(point.x, point.y), camera)
    return raycaster.intersectObjects(all, false)[0]?.object === mesh
  }
  return [middle, ...studs].find(shows) ?? middle
}

const stepPhotos = new Map<string, StepPhoto>()

interface PageLook {
  /** Seen from behind. */
  back?: boolean
  /** Leaves out the line round new blocks. */
  plain?: boolean
}

/** The build at the end of a step, with that step's blocks outlined. Past the last step, all of it. */
export function stepPhoto(model: FlowerModel, step: number, { back = false, plain = false }: PageLook = {}): StepPhoto {
  const key = `${model.id} ${step} ${back} ${plain}`
  let photo = stepPhotos.get(key)
  if (!photo) {
    const shown = model.pieces.filter((piece) => piece.step <= step)
    const bounds = stepBounds(model, step)
    const shot = { bounds, zoomOut: 1.02, size: 640, back }
    const meshes = shown.map((piece) => ink(meshOf(piece, printed(piece.color)), piece.partType))
    const picture = document.createElement('canvas')
    picture.width = picture.height = shot.size
    const paint = picture.getContext('2d')!
    paint.drawImage(photograph({ ...shot, meshes }).canvas, 0, 0)
    const { canvas: mask, camera } = photograph({
      ...shot,
      meshes: shown.map((piece) => meshOf(piece, piece.step === step ? inMask : outOfMask)),
    })
    if (step < model.steps.length && !plain) outline(paint, mask)
    const src = picture.toDataURL()
    const tags = shown
      .filter((piece) => piece.step === step)
      .map((piece) => {
        const point = tagPoint(piece, meshes[shown.indexOf(piece)]!, meshes, camera)
        return {
          id: piece.id,
          number: blockOf(model, piece).number,
          left: ((point.x + 1) / 2) * 100,
          top: ((1 - point.y) / 2) * 100,
        }
      })
    spreadOut(tags)
    photo = { src, cropped: bounds.min.y > 0, tags }
    stepPhotos.set(key, photo)
  }
  return photo
}
