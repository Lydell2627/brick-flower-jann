import {
  Color,
  Float32BufferAttribute,
  Group,
  IcosahedronGeometry,
  InstancedMesh,
  LOD,
  Mesh,
  MeshStandardMaterial,
  Object3D,
  ShaderMaterial,
  Vector3,
  type BufferGeometry,
} from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
import { PALETTE } from '../materials/palette'
import { placementMatrix } from '../models/bounds'
import { seeded } from '../models/pile'
import type { FlowerModel, PieceData } from '../models/types'
import { glintGeometry, partDefinition, simplePartGeometry } from '../parts/catalog'
import { air, inTheAir, SKY_TOOLS } from './air'

/** Metres per stud: the tallest builds stand a little higher than a person. */
export const STUD = 0.1

/** One material for every brick flower; each brings its own colours. */
let glossy: MeshStandardMaterial | undefined

/** Share of the usual curve steps, for looking at closely and from across the garden. */
export const NEAR = 0.42
const FAR = 0.2
/** Distance in metres at which one takes over from the other. */
const FAR_FROM = 6.5

function painted(geometry: BufferGeometry, { r, g, b }: Color): BufferGeometry {
  const { count } = geometry.attributes.position!
  return geometry.setAttribute(
    'color',
    new Float32BufferAttribute(Array.from({ length: count }, () => [r, g, b]).flat(), 3),
  )
}

/** Several pieces as one mesh, scaled to `stud` metres. */
export function whole(pieces: readonly PieceData[], detail: number, stud = STUD): Mesh<BufferGeometry, MeshStandardMaterial> {
  const shapes = new Map(
    [...new Set(pieces.map(({ partType }) => partType))].map((type) => [type, simplePartGeometry(type, detail)]),
  )
  const parts = pieces.map((piece) => {
    const placed = placementMatrix(piece)
    const geometry = painted(shapes.get(piece.partType)!.clone().applyMatrix4(placed), new Color(PALETTE[piece.color]))
    const { glint } = partDefinition(piece.partType)
    if (!glint) return geometry
    const { radius, at } = glint
    const light = glintGeometry().clone().scale(radius, radius, radius).translate(...at).applyMatrix4(placed)
    light.deleteAttribute('uv')
    // Brighter than white, so it still shines in the grey.
    return mergeGeometries([geometry, painted(light, new Color(2.4, 2.4, 2.4))])
  })
  const geometry = mergeGeometries(parts).scale(stud, stud, stud)
  glossy ??= inTheAir(new MeshStandardMaterial({ vertexColors: true, roughness: 0.44, envMapIntensity: 0.9 }))
  return new Mesh(geometry, glossy)
}

/** A build standing in the garden: finer, and beaded with dew, for anyone who comes close. */
export function brickFlower(model: FlowerModel, drops: number, stud = STUD): LOD {
  const near = whole(model.pieces, NEAR, stud)
  const flower = new LOD()
  flower.addLevel(new Group().add(near, dew(near, drops, model.id)), 0)
  flower.addLevel(whole(model.pieces, FAR, stud), FAR_FROM)
  return flower
}

/** Beads of dew on the upward faces of a brick flower. */
function dew(flower: Mesh, count: number, seed: string): InstancedMesh {
  const random = seeded(`dew ${seed}`)
  const { position, normal } = flower.geometry.attributes
  flower.geometry.computeBoundingBox()
  const { min, max } = flower.geometry.boundingBox!
  const material = new ShaderMaterial({
    transparent: true,
    depthWrite: false,
    uniforms: air,
    vertexShader: /* glsl */ `
      varying vec3 vPlace;
      varying vec3 vFacing;
      void main() {
        vec4 at = modelMatrix * instanceMatrix * vec4(position, 1.0);
        vPlace = at.xyz;
        vFacing = normalize(mat3(modelMatrix) * mat3(instanceMatrix) * normal);
        gl_Position = projectionMatrix * viewMatrix * at;
      }
    `,
    fragmentShader: /* glsl */ `
      ${SKY_TOOLS}
      varying vec3 vPlace;
      varying vec3 vFacing;
      void main() {
        vec3 facing = normalize(vFacing);
        vec3 toEye = normalize(cameraPosition - vPlace);
        float rim = pow(1.0 - max(dot(facing, toEye), 0.0), 2.2);
        // A drop is a tiny lens: the sun sits at one edge and gathers at the other.
        float spark = pow(max(dot(reflect(-uSun, facing), toEye), 0.0), 60.0);
        float gathered = pow(max(dot(refract(-toEye, facing, 0.75), uSun), 0.0), 7.0);
        vec3 color = uSkyColor * 0.9 + uHazeSun * (gathered * 1.5 + spark * 6.0);
        gl_FragColor = vec4(color, clamp(0.16 + rim * 0.6 + gathered * 0.45 + spark, 0.0, 1.0));
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  const mesh = new InstancedMesh(new IcosahedronGeometry(1, 1), material, count)
  const place = new Object3D()
  const up = new Vector3(0, 1, 0)
  const facing = new Vector3()
  let made = 0
  for (let tries = 0; made < count && tries < count * 60; tries++) {
    const i = Math.floor(random() * position!.count)
    facing.fromBufferAttribute(normal!, i)
    const y = position!.getY(i)
    // Mostly on the petals and leaves, where it shows.
    if (facing.y < 0.12 || y < min.y + (max.y - min.y) * (random() < 0.8 ? 0.45 : 0.1)) continue
    place.position.fromBufferAttribute(position!, i)
    place.quaternion.setFromUnitVectors(up, facing)
    const size = 0.0075 + random() ** 3 * 0.019
    place.scale.set(size, size * 0.62, size)
    place.updateMatrix()
    mesh.setMatrixAt(made++, place.matrix)
  }
  mesh.count = made
  mesh.renderOrder = 2
  mesh.computeBoundingSphere()
  return mesh
}
