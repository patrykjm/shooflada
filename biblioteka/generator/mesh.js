// Sweep both height fields. Keep only the exposed faces and merge adjacent
// coplanar pixels of the same colour into one rectangle (two GLB triangles).
import { Document, NodeIO } from '@gltf-transform/core'
import { tone, surfaces } from './surface.js'

function planesFor(recipe) {
  const { width: w, height: h, depth: d, sideSwitch, hinge, tiltPanel } = recipe.body
  const fold = hinge?.y ?? tiltPanel?.height ?? 0
  const base = parseInt(recipe.body.color.slice(1), 16)
  const { front, rear, frontHeight: fh, rearHeight: bh } = surfaces(recipe)
  const max = (arr) => arr.reduce((a, b) => Math.max(a, b), 0)
  const offset = max(bh),
    size = [w, h, d + offset + max(fh)]
  const planes = new Map()
  function pixel(axis, sign, x, y, z, c) {
    const xyz = [x, y, z + offset],
      u = (axis + 1) % 3,
      v = (axis + 2) % 3
    const n = xyz[axis],
      // Never merge a face across the fold, including the thin side walls.
      lid = y < fold,
      key = axis + '/' + sign + '/' + n + (lid ? '/lid' : '')
    let plane = planes.get(key)
    if (!plane) {
      const W = size[u],
        H = size[v]
      plane = { axis, sign, n, lid, W, H, pixels: new Uint32Array(W * H) }
      planes.set(key, plane)
    }
    plane.pixels[xyz[v] * plane.W + xyz[u]] = c + 1
  }
  const seam = Math.floor(d * 0.35)
  const side = Array.from({ length: d }, (_, z) =>
    z === seam || z === seam + 1
      ? tone(base, 0.27)
      : z < 2
        ? tone(base, 0.46)
        : z === d - 2
          ? tone(base, 1.08, 13)
          : z < seam
            ? tone(base, 0.75)
            : base,
  )
  const dirs = [
    [1, 0],
    [-1, 0],
    [0, 1],
    [0, -1],
  ]
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x
      if (fh[i] < 0) continue
      pixel(2, 1, x, y, d + fh[i], front[i])
      pixel(2, -1, x, y, -bh[i], rear[i])
      for (const [dx, dy] of dirs) {
        const n = i + dy * w + dx
        const outside = x + dx < 0 || x + dx >= w || y + dy < 0 || y + dy >= h || fh[n] < 0
        const wall = (z, c) => pixel(dx ? 0 : 1, dx || dy, x + (dx > 0), y + (dy > 0), z, c)
        if (outside)
          for (let z = 0; z < d; z++) {
            const slider = sideSwitch && dx && y > h * 0.29 && y < h * 0.48 && z > 3 && z < 9
            wall(z, slider ? (y % 3 === 0 ? 0x3a3848 : 0x767483) : side[z])
          }
        for (let j = outside ? 0 : fh[n]; j < fh[i]; j++) wall(d + j, tone(front[i], 0.67))
        for (let j = outside ? 0 : bh[n]; j < bh[i]; j++) wall(-j - 1, tone(rear[i], 0.64))
      }
    }
  return { planes, center: [w / 2, h / 2, d / 2 + offset], fold }
}

function* quads({ pixels, W, H }) {
  for (let y = 0; y < H; y++)
    for (let x = 0; x < W; x++) {
      const pos = y * W + x,
        c = pixels[pos]
      if (!c) continue
      let w = 1,
        h = 1
      while (x + w < W && pixels[pos + w] === c) w++
      nextRow: while (y + h < H) {
        for (let j = 0; j < w; j++) if (pixels[pos + h * W + j] !== c) break nextRow
        h++
      }
      for (let j = 0; j < h; j++) pixels.fill(0, pos + j * W, pos + j * W + w)
      yield [x, y, w, h, c - 1]
    }
}

// glTF COLOR_0 is linear. Normalized 16-bit channels preserve dark shades.
const linear = Array.from({ length: 256 }, (_, i) => {
  const s = i / 255
  return Math.round(65535 * (s <= 0.04045 ? s / 12.92 : ((s + 0.055) / 1.055) ** 2.4))
})
export async function makeGLB(recipe) {
  const doc = new Document(),
    buffer = doc.createBuffer()
  const scene = doc.createScene(recipe.id)
  doc.getRoot().setDefaultScene(scene)
  const root = doc.createNode(recipe.brand + ' ' + recipe.model)
  scene.addChild(root)
  const material = doc.createMaterial('Pixel colours').setMetallicFactor(0).setRoughnessFactor(1)
  const { planes, center, fold } = planesFor(recipe)
  const { hinge, tiltPanel, depth } = recipe.body
  const angle = hinge ? (hinge.angle * Math.PI) / 180 : Math.atan((tiltPanel?.rise || 0) / (fold || 1))
  const sin = Math.sin(angle)
  const cos = Math.cos(angle)
  // The lid and base share the whole hinge cross section. Keep Z thickness
  // along that seam so front, back and sides meet at identical coordinates.
  const stretchY = hinge ? cos - 1 : 0
  const lift = tiltPanel ? tiltPanel.rise / fold : sin
  const shiftY = fold * stretchY / 2
  const shiftZ = fold * lift / 2
  const groups = new Map()
  for (const plane of planes.values()) {
    const { axis, sign, n } = plane
    const group = axis !== 2 ? 'Edges' : sign < 0 ? 'Back' : 'Front'
    if (!groups.has(group)) groups.set(group, { p: [], norm: [], col: [], indices: [] })
    const { p, norm, col, indices } = groups.get(group)
    const normal = [0, 0, 0]
    normal[axis] = axis === 1 ? -sign : sign
    if (plane.lid && axis === 2 && (hinge || sign > 0)) {
      normal[1] = -sign * sin
      normal[2] = sign * cos
    }
    for (const [x, y, w, h, c] of quads(plane)) {
      const i = p.length / 3,
        vertex = [0, 0, 0]
      vertex[axis] = n
      for (const [u, v] of [
        [x, y],
        [x + w, y],
        [x + w, y + h],
        [x, y + h],
      ]) {
        vertex[(axis + 1) % 3] = u
        vertex[(axis + 2) % 3] = v
        // 1 grid unit = 1 mm. Convert to metres and turn Y upwards.
        // A desk calculator has a wedge under the display and a flat back.
        // A folding device bends both surfaces at the same hinge instead.
        const movable = hinge || vertex[2] >= center[2] + depth / 2
        const distance = plane.lid && movable ? fold - vertex[1] : 0
        p.push(
          (vertex[0] - center[0]) / 1000,
          (center[1] - vertex[1] + distance * stretchY - shiftY) / 1000,
          (vertex[2] - center[2] + distance * lift - shiftZ) / 1000,
        )
        norm.push(...normal)
        col.push(linear[c >> 16], linear[(c >> 8) & 255], linear[c & 255], 65535)
      }
      if (sign > 0) indices.push(i, i + 2, i + 1, i, i + 3, i + 2)
      else indices.push(i, i + 1, i + 2, i, i + 2, i + 3)
    }
  }
  const accessor = (type, array) => doc.createAccessor().setType(type).setArray(array).setBuffer(buffer)
  for (const [group, { p, norm, col, indices }] of groups) {
    const Index = p.length / 3 >= 65535 ? Uint32Array : Uint16Array
    const primitive = doc
      .createPrimitive()
      .setAttribute('POSITION', accessor('VEC3', new Float32Array(p)))
      .setAttribute('NORMAL', accessor('VEC3', new Float32Array(norm)))
      .setAttribute('COLOR_0', accessor('VEC4', new Uint16Array(col)).setNormalized(true))
      .setIndices(accessor('SCALAR', new Index(indices)))
      .setMaterial(material)
    const mesh = doc.createMesh(group).addPrimitive(primitive)
    root.addChild(doc.createNode(group).setMesh(mesh))
  }
  return new NodeIO().writeBinary(doc)
}
