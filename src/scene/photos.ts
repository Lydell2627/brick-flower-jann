import {
  Box3,
  Euler,
  Mesh,
  MathUtils,
  NeutralToneMapping,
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
import { faded, plastic } from '../materials/plastic'
import { boundsOf, pieceBounds, stepBounds } from '../models/bounds'
import { blockOf, type Block } from '../models/partsList'
import type { Loose } from '../models/pile'
import type { Bag, FlowerModel, PieceData } from '../models/types'
import { partDefinition, partGeometry } from '../parts/catalog'

/*
 * Pictures for the book and the tray, rendered from the same parts as the game.
 * Each one is taken once and kept.
 */

let studio: { renderer: WebGLRenderer; scene: Scene; camera: OrthographicCamera } | undefined

function openStudio() {
  if (!studio) {
    const renderer = new WebGLRenderer({ alpha: true, antialias: true })
    renderer.toneMapping = NeutralToneMapping
    const scene = new Scene()
    scene.environment = new PMREMGenerator(renderer).fromScene(new RoomEnvironment(), 0.04).texture
    scene.environmentIntensity = 0.62
    studio = { renderer, scene, camera: new OrthographicCamera() }
  }
  return studio
}

interface Shot {
  meshes: Mesh[]
  bounds: Box3
  /** Points to fit in the picture, if the corners of the bounds would leave too much room. */
  outline?: Vector3[]
  /** Space around the subject, as a multiple of its size on the picture. */
  zoomOut: number
  size: number
}

function photograph({ meshes, bounds, outline, zoomOut, size }: Shot) {
  const { renderer, scene, camera } = openStudio()
  const center = bounds.getCenter(new Vector3())
  camera.position
    .setFromSphericalCoords(60, MathUtils.degToRad(55), MathUtils.degToRad(25))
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
  return mesh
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
    src = photograph({ meshes: [new Mesh(geometry, plastic(color))], bounds, zoomOut, size: 192 }).canvas.toDataURL()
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

/** The build at the end of a step, with that step's pieces in full colour. Past the last step, all of it. */
export function stepPhoto(model: FlowerModel, step: number): StepPhoto {
  const key = `${model.id} ${step}`
  let photo = stepPhotos.get(key)
  if (!photo) {
    const shown = model.pieces.filter((piece) => piece.step <= step)
    const finished = step >= model.steps.length
    const bounds = stepBounds(model, step)
    const meshes = shown.map((piece) =>
      meshOf(piece, finished || piece.step === step ? plastic(piece.color) : faded(piece.color)),
    )
    const { canvas, camera } = photograph({ meshes, bounds, zoomOut: 1.02, size: 640 })
    const src = canvas.toDataURL()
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
