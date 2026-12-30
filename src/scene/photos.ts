import {
  Box3,
  Mesh,
  MathUtils,
  NeutralToneMapping,
  Object3D,
  OrthographicCamera,
  PMREMGenerator,
  Raycaster,
  Scene,
  Vector2,
  Vector3,
  WebGLRenderer,
  type Material,
} from 'three'
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js'
import { faded, plastic } from '../materials/plastic'
import { pieceBounds, stepBounds } from '../models/bounds'
import { blockOf, type Block } from '../models/partsList'
import type { FlowerModel, PieceData } from '../models/types'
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
  /** Space around the subject, as a multiple of its size on the picture. */
  zoomOut: number
  size: number
}

function photograph({ meshes, bounds, zoomOut, size }: Shot) {
  const { renderer, scene, camera } = openStudio()
  const center = bounds.getCenter(new Vector3())
  camera.position
    .setFromSphericalCoords(60, MathUtils.degToRad(55), MathUtils.degToRad(25))
    .add(center)
  camera.lookAt(center)
  camera.updateMatrixWorld()

  // Fit the frame to the corners of the subject as the camera sees them.
  let half = 0
  for (const x of [bounds.min.x, bounds.max.x])
    for (const y of [bounds.min.y, bounds.max.y])
      for (const z of [bounds.min.z, bounds.max.z]) {
        const corner = new Vector3(x, y, z).applyMatrix4(camera.matrixWorldInverse)
        half = Math.max(half, Math.abs(corner.x), Math.abs(corner.y))
      }
  half *= zoomOut
  Object.assign(camera, { left: -half, right: half, top: half, bottom: -half, near: 1, far: 120 })
  camera.updateProjectionMatrix()

  const group = new Object3D().add(...meshes)
  scene.add(group)
  renderer.setSize(size, size, false)
  renderer.render(scene, camera)
  scene.remove(group)
  return { src: renderer.domElement.toDataURL(), camera }
}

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
    src = photograph({ meshes: [new Mesh(geometry, plastic(color))], bounds, zoomOut, size: 192 }).src
    blockPhotos.set(key, src)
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
    const { src, camera } = photograph({
      meshes,
      bounds,
      zoomOut: 1.02,
      size: 640,
    })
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
