import { resolveModel } from './library.js'
import {
  WebGLRenderer,
  Scene,
  AmbientLight,
  DirectionalLight,
  OrthographicCamera,
  Box3,
  Vector3,
  Matrix4,
  Color,
  GLTFLoader,
  REVISION,
} from '../vendor/three.js'
import { binary } from './storage.js'

const loader = new GLTFLoader()
const models = new Map(),
  icons = new Map(),
  tickets = new WeakMap()
const camera = new OrthographicCamera(-1, 1, 1, -1, 0.01, 4)
camera.position.z = 1
const scene = new Scene()
const light = new DirectionalLight(0xffffff, 0.75 * Math.PI)
light.position.set(-0.33, 0.52, 0.86).normalize()
scene.add(light, new AmbientLight(0xffffff, 0.27 * Math.PI))
let renderer
function init() {
  if (renderer !== undefined) return
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('webgl2', {
    alpha: true,
    antialias: false,
    premultipliedAlpha: false,
  })
  renderer = null
  if (!context) return
  try {
    renderer = new WebGLRenderer({ canvas, context, alpha: true, antialias: false })
    renderer.setClearColor(0, 0)
    canvas.addEventListener('webglcontextlost', () => {
      renderer = null
    })
  } catch (e) {
    console.warn('Tryb zgodności 3D', e)
  }
}
const rad = Math.PI / 180
function orient(scene, wide, yaw) {
  scene.rotation.set(
    rad * (wide ? -28 : -23),
    rad * ((wide ? -22 : -26) + yaw),
    rad * (wide ? 5 : 9),
    'ZXY',
  )
  scene.updateMatrixWorld(true)
}
async function loadModel(key) {
  const bytes = await binary(key)
  if (bytes.byteLength < 20 || new DataView(bytes).getUint32(0, true) !== 0x46546c67)
    throw Error('Brak GLB')
  const { scene: object } = await loader.parseAsync(bytes, '')
  const box = new Box3().setFromObject(object)
  const size = box.getSize(new Vector3())
  if (!size.x || !size.y || !size.z) throw Error('Pusta geometria')
  const wide = size.x > size.y
  orient(object, wide, 0)
  const extent = new Box3().setFromObject(object).getSize(new Vector3())
  return { object, wide, extent }
}
function model(key) {
  if (!models.has(key)) {
    if (models.size >= 20) {
      const first = models.keys().next().value
      models
        .get(first)
        .then(({ object }) =>
          object.traverse((m) => {
            if (m.isMesh) {
              m.geometry.dispose()
              m.material.dispose()
            }
          }),
        )
        .catch(() => {})
      models.delete(first)
    }
    models.set(
      key,
      loadModel(key).catch((e) => {
        models.delete(key)
        throw e
      }),
    )
  }
  return models.get(key)
}

// Old browsers and remote desktops may not offer WebGL 2. Draw the same Three.js
// scene through its camera using the flat, opaque triangles of the SHOOFLADA GLBs.
function fallback(ctx, w, h, object) {
  const im = ctx.createImageData(w, h),
    pixels = new Uint32Array(im.data.buffer)
  const depth = new Float32Array(w * h).fill(Infinity)
  const vp = new Matrix4().multiplyMatrices(camera.projectionMatrix, camera.matrixWorldInverse)
  const normal = new Vector3(),
    color = new Color(),
    v = new Vector3()
  object.traverse((m) => {
    if (!m.isMesh) return
    const g = m.geometry,
      idx = g.index.array
    const { position, normal: ns, color: cs } = g.attributes
    const mvp = new Matrix4().multiplyMatrices(vp, m.matrixWorld)
    const xyz = new Float32Array(position.count * 3)
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i).applyMatrix4(mvp)
      xyz[i * 3] = ((1 + v.x) * w) / 2
      xyz[i * 3 + 1] = ((1 - v.y) * h) / 2
      xyz[i * 3 + 2] = v.z
    }
    for (let i = 0; i < idx.length; i += 3) {
      const a = idx[i] * 3,
        b = idx[i + 1] * 3,
        c = idx[i + 2] * 3
      const x0 = xyz[a],
        y0 = xyz[a + 1],
        x1 = xyz[b],
        y1 = xyz[b + 1],
        x2 = xyz[c],
        y2 = xyz[c + 1]
      const dx1 = x1 - x0,
        dy1 = y1 - y0,
        dx2 = x2 - x0,
        dy2 = y2 - y0,
        det = dx1 * dy2 - dx2 * dy1
      if (det >= -1e-8) continue
      normal.fromBufferAttribute(ns, idx[i]).transformDirection(m.matrixWorld)
      color
        .fromBufferAttribute(cs, idx[i])
        .multiplyScalar(0.27 + 0.75 * Math.max(0, normal.dot(light.position)))
        .convertLinearToSRGB()
      const rgb =
        0xff000000 |
        (Math.min(255, Math.round(255 * color.b)) << 16) |
        (Math.min(255, Math.round(255 * color.g)) << 8) |
        Math.min(255, Math.round(255 * color.r))
      const xmax = Math.min(w, Math.ceil(Math.max(x0, x1, x2))),
        ymax = Math.min(h, Math.ceil(Math.max(y0, y1, y2)))
      const xmin = Math.max(0, Math.floor(Math.min(x0, x1, x2))),
        ymin = Math.max(0, Math.floor(Math.min(y0, y1, y2)))
      for (let y = ymin; y < ymax; y++)
        for (let x = xmin; x < xmax; x++) {
          const u = ((x + 0.5 - x0) * dy2 - (y + 0.5 - y0) * dx2) / det
          const t = ((y + 0.5 - y0) * dx1 - (x + 0.5 - x0) * dy1) / det
          if (u < -0.00001 || t < -0.00001 || u + t > 1.00001) continue
          const z = xyz[a + 2] * (1 - u - t) + xyz[b + 2] * u + xyz[c + 2] * t,
            p = x + y * w
          if (z < depth[p]) {
            depth[p] = z
            pixels[p] = rgb
          }
        }
    }
  })
  ctx.putImageData(im, 0, 0)
}

// Draw a crisp 1–2 pixel silhouette and the stepped shadow in screen space.
function finish(ctx, w, h, r) {
  const image = ctx.getImageData(0, 0, w, h),
    src = new Uint32Array(image.data.buffer)
  const dst = new Uint32Array(src)
  let min = w,
    max = 0
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const p = y * w + x
      if (!src[p]) continue
      min = Math.min(min, x)
      max = Math.max(max, x)
      for (let j = -r; j <= r; j++)
        for (let i = -r; i <= r; i++) {
          const k = p + j * w + i
          if (i * i + j * j <= r * r + 1 && !src[k]) dst[k] = 0xff291c24
        }
    }
  const radius = Math.max(14, (max - min) * 0.39)
  for (let y = Math.floor(h * 0.89); y < h; y++)
    for (let x = 0; x < w; x++) {
      const d = ((x - w / 2) / radius) ** 2 + ((y - h * 0.934) / (h * 0.031)) ** 2
      if (d < 1 && !dst[y * w + x]) dst[y * w + x] = d < 0.61 ? 0x3f4c2332 : 0x214c2332
    }
  src.set(dst)
  ctx.putImageData(image, 0, 0)
  return image
}
function frame(ctx, w, h, { object, wide, extent }, angle, detail) {
  init()
  orient(object, wide, angle)
  const scale = Math.min((w * 0.79) / extent.x, (h * (wide ? 0.76 : 0.805)) / extent.y)
  camera.left = -w / (2 * scale)
  camera.right = -camera.left
  camera.top = (h * (wide ? 0.49 : 0.475)) / scale
  camera.bottom = camera.top - h / scale
  camera.updateProjectionMatrix()
  camera.updateMatrixWorld()
  if (renderer) {
    scene.add(object)
    try {
      renderer.setSize(w, h, false)
      renderer.render(scene, camera)
      ctx.drawImage(renderer.domElement, 0, 0)
    } finally {
      scene.remove(object)
    }
  } else fallback(ctx, w, h, object)
  return finish(ctx, w, h, detail ? 2 : 1)
}
export async function paint(canvas, d, rotation = 0, detail = false) {
  const ticket = Symbol()
  tickets.set(canvas, ticket)
  const ctx = canvas.getContext('2d', { willReadFrequently: true })
  try {
    const { key, value } = await resolveModel(d, async (key) => {
      const memo = !detail && icons.get(key)
      if (memo) return memo
      const asset = await model(key)
      if (!canvas.isConnected || tickets.get(canvas) !== ticket) return null
      canvas.width = detail ? 326 : 152
      canvas.height = detail ? 276 : 122
      const image = frame(ctx, canvas.width, canvas.height, asset, rotation, detail)
      if (!detail) icons.set(key, { image, wide: asset.wide })
      return { image, wide: asset.wide, painted: true }
    })
    if (!value || !canvas.isConnected || tickets.get(canvas) !== ticket) return
    if (!value.painted) {
      canvas.width = value.image.width
      canvas.height = value.image.height
      ctx.putImageData(value.image, 0, 0)
    }
    const fallback = key.startsWith('@')
    canvas.classList.toggle('sf-wide', value.wide)
    const swatch = canvas.parentElement
    if (!canvas.dataset.model || canvas.dataset.model !== key) {
      swatch.classList.toggle('using-default', fallback)
      if (fallback) canvas.setAttribute('aria-label', 'Model zastępczy · ' + d.make + ' ' + d.model)
      if (detail) {
        if (fallback) swatch.querySelector('.sf-id').textContent = 'Model zastępczy'
        const screen = canvas.closest('[data-screen]')
        screen?.querySelectorAll('[data-real]').forEach((node) => {
          node.hidden = fallback
        })
        const label = screen?.querySelector('.sf-missing')
        if (label) label.hidden = !fallback
      }
    }
    canvas.dataset.engine = 'Three r' + REVISION + (renderer ? ' WebGL2' : ' CPU')
    canvas.dataset.model = key
  } catch (e) {
    console.error('Nie udało się odczytać modelu.', d.art, e)
    if (canvas.isConnected) {
      const label = document.createElement('span')
      label.className = 'sf-help'
      label.textContent = 'Model 3D niedostępny'
      canvas.replaceWith(label)
      label.parentElement.querySelector('.sf-turn')?.remove()
    }
  }
}
