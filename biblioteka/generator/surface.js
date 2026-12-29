const glyphs = {
  0: '75557',
  1: '26227',
  2: '71747',
  3: '71717',
  4: '55711',
  5: '74717',
  6: '74757',
  7: '71122',
  8: '75757',
  9: '75717',
  A: '25755',
  B: '65656',
  C: '34443',
  D: '65556',
  E: '74647',
  F: '74644',
  G: '34753',
  H: '55755',
  I: '72227',
  J: '11152',
  K: '55655',
  L: '44447',
  M: '57755',
  N: '57775',
  O: '25552',
  P: '65644',
  Q: '75573',
  R: '65655',
  S: '74217',
  T: '72222',
  U: '55557',
  V: '55552',
  W: '55775',
  X: '55255',
  Y: '55222',
  Z: '71247',
  '-': '00700',
  '+': '02720',
  '.': '00002',
  '/': '11244',
  '=': '07070',
  ':': '02020',
  '>': '42124',
  '<': '12421',
  '(': '24442',
  ')': '21112',
  '×': '05250',
  '÷': '20702',
  '±': '27207',
  '√': '11152',
  'Π': '07555',
  '€': '37473',
  '↑': '27222',
  '↓': '22272',
  '²': '35300',
  ',': '00024',
  '?': '71202',
}
const ink = 0x171625,
  white = 0xf7f5eb,
  red = 0xef533c,
  cream = 0xe7dcbf,
  black = 0x30303c,
  orange = 0xff952d,
  cyan = 0x8be4dd
export function tone(c, m, add = 0) {
  const val = (b) => Math.min(255, Math.max(0, Math.round((b & 255) * m + add)))
  return val(c >> 16) * 65536 + val(c >> 8) * 256 + val(c)
}
export function surfaces(recipe) {
  const { width: W, height: H, radius: R, bottomRight: br = R } = recipe.body
  const C = parseInt(recipe.body.color.slice(1), 16),
    L = W * H
  let mirror = false
  const fc = new Uint32Array(L),
    bc = new Uint32Array(L),
    fh = new Int16Array(L).fill(-100),
    bh = fh.slice()
  let colors = fc,
    heights = fh
  function rect(x, y, w, h, c, r = 0, z, br = r) {
    x = Math.round(x)
    y = Math.round(y)
    h = Math.round(h)
    w = Math.round(w)
    for (let j = 0; j < h; j++) {
      const margin = (dy, rad) =>
        dy >= rad ? 0 : Math.round(rad - Math.sqrt(Math.max(0, rad * rad - (rad - dy - 0.5) ** 2)))
      const l = margin(Math.min(j, h - 1 - j), r),
        ri = j < h / 2 ? l : margin(h - 1 - j, br)
      if (j + y < 0 || j + y >= H) continue
      for (let i = Math.max(0, x + l); i < Math.min(W, x + w - ri); i++) {
        const t = (j + y) * W + (mirror ? W - i - 1 : i)
        if (z === undefined && heights[t] === -100) continue
        colors[t] = c
        if (z !== undefined) heights[t] = z
      }
    }
  }
  function bevel(x, y, w, h, c, r, z, br = r) {
    rect(x, y, w, h, tone(c, 0.56), r, z, br)
    rect(x, y, w - 1, h - 2, tone(c, 0.88, 57), r, z, br)
    rect(x + 2, y + 2, w - 4, h - 5, c, Math.max(0, r - 2), z, Math.max(0, br - 2))
  }
  function txt(x, y, text, c, scale = 1, sy = scale) {
    for (const ch of text.toUpperCase()) {
      const mask = glyphs[ch] || '00000'
      for (let v = 0; v < 5; v++)
        for (let u = 0; u < 3; u++)
          if (Number(mask[v]) & (4 >> u)) rect(x + u * scale, y + v * sy, scale, sy, c)
      x += 4 * scale
    }
  }
  function dot(x, y, r, c, z) {
    rect(x - r, y - r, 2 * r + 1, 2 * r + 1, c, r, z)
  }
  function button(x, y, w, h, c, s = '', r = 2, z = 3) {
    rect(x - 1, y - 1, w + 2, h + 3, ink, r + 1)
    rect(x, y, w, h, tone(c, 0.53), r, 1)
    rect(x, y, w, h - 2, tone(c, 0.85, 63), r, z)
    rect(x + 1, y + 1, w - 2, h - 3, c, Math.max(0, r - 1), z)
    if (s)
      txt(
        x + (w - s.length * 4 + 1) / 2,
        y + (h - 7) / 2,
        s,
        (c >> 16) + ((c >> 8) & 255) + (c & 255) > 493 ? ink : white,
      )
  }
  function sun(x, y, w) {
    rect(x, y, w, 12, ink, 1)
    for (let i = 0; i < 4; i++)
      rect(x + 2 + (i * (w - 3)) / 4, y + 2, (w - 5) / 4, 8, i % 2 ? 0x725046 : 0x594049)
  }
  function lcd(x, y, w, h, v, mode = 'lcd') {
    const led = mode === 'led',
      vfd = mode === 'vfd'
    rect(x - 2, y - 2, w + 4, h + 5, 0x191926, 3)
    rect(x, y, w, h, led ? 0x72152b : vfd ? 0x0e2b37 : 0x859582, 2)
    rect(x + 2, y + 3, w - 3, h - 4, led ? 0x370c1e : vfd ? 0x123644 : 0xc2ceb4, 1)
    for (let i = 0; i < h - 4; i++) {
      const xx = x + Math.floor(w * 0.4) - i
      rect(xx, y + 2 + i, Math.floor(w * 0.15), 1, led ? 0x571124 : vfd ? 0x204758 : 0xd9e1c4)
      rect(xx + Math.floor(w * 0.2), y + 2 + i, 2, 1, led ? 0x571124 : vfd ? 0x204758 : 0xd9e1c4)
    }
    const s = w > 72 && v.length <= 8 ? 2 : 1,
      sy = h >= 16 ? 2 : 1
    txt(
      x + w - 4 - (v.length * 4 - 1) * s,
      y + h - 3 - sy * 5,
      v,
      led ? 0xff492b : vfd ? 0x70ffe9 : 0x32433e,
      s,
      sy,
    )
  }
  function gameScreen(x, y, w, h, green) {
    let sky = green ? 0xb7d362 : 0x87d9f9,
      cloud = green ? 0xd4e986 : 0xfffedd,
      mid = green ? 0x8ca643 : 0x429fc4,
      fg = green ? 0x476c39 : 0x32639a,
      dark = green ? 0x264333 : 0x30245c
    rect(x - 2, y - 2, w + 4, h + 4, ink, 2)
    rect(x, y, w, h, mid)
    rect(x + 2, y + 2, w - 2, h - 2, sky)
    for (let j = 0; j < 3; j++) {
      let u = x + 4 + Math.floor(((w - 18) * j) / 3),
        v = y + 7 + (j % 2) * 7
      rect(u, v, 11, 3, cloud, 1)
      rect(u + 3, v - 3, 5, 4, cloud, 1)
    }
    for (let i = 2; i < w; i++) {
      const v = 6 + Math.round((1 + Math.cos(i * 0.25)) * 3)
      rect(x + i, y + h - v, 1, v, mid)
      const t = 5 + Math.round((1 + Math.sin(i * 0.18)) * 2)
      rect(x + i, y + h - t, 1, t, fg)
    }
    rect(x, y + h - 5, w, 5, dark)
    rect(x, y + h - 6, w, 2, cloud)
    for (let i = 0; i < w - 3; i += 4) rect(x + 1 + i, y + h - 3, 2, 1, mid)
    const q = x + w * 0.62
    rect(q, y + h - 17, 2, 11, dark)
    rect(q, y + h - 18, 8, 5, dark)
    rect(q + 1, y + h - 17, 4, 2, cloud)
  }
  function pad(x, y, r) {
    rect(x - r - 1, y - 6, 2 * r + 3, 13, ink, 2, 2)
    rect(x - 6, y - r - 1, 13, 2 * r + 3, ink, 2, 2)
    rect(x - r, y - 5, 2 * r + 1, 10, 0x575361, 1, 4)
    rect(x - 5, y - r, 10, 2 * r + 1, 0x575361, 1, 4)
    rect(x - r + 1, y - 3, 2 * r, 8, 0x292635, 1, 4)
    rect(x - 3, y - r + 1, 8, 2 * r, 0x292635, 1, 4)
    dot(x, y, 3, ink, 4)
  }
  function action(x, y, c, r = 8) {
    dot(x, y, r + 2, tone(C, 0.61))
    dot(x, y, r + 1, ink, 1)
    dot(x, y, r, tone(c, 0.56), 2)
    dot(x, y - 1, r - 1, c, 4)
    rect(x - 3, y - r + 2, 6, 2, tone(c, 0.8, 71), 1)
  }

  function paintLayers(layers) {
    for (const p of layers) {
      const { x, y, w, h, r, z, label } = p
      const c = p.color && parseInt(p.color.slice(1), 16)
      switch (p.type) {
        case 'rect':
          rect(x, y, w, h, c, r, z, p.br)
          break
        case 'bevel':
          bevel(x, y, w, h, c, r ?? 0, z, p.br)
          break
        case 'text':
          txt(x, y, label, c, p.sx, p.sy)
          break
        case 'button':
          button(x, y, w, h, c, label, r, z)
          break
        case 'dot':
          dot(x, y, r, c, z)
          break
        case 'display':
          lcd(x, y, w, h, label, p.mode)
          break
        case 'solar':
          sun(x, y, w)
          break
        case 'landscape':
          gameScreen(x, y, w, h, p.green)
          break
        case 'pad':
          pad(x, y, r)
          break
        case 'action':
          action(x, y, c, r)
          break
        default:
          throw Error('Nieznany element ' + p.type)
      }
    }
  }
  bevel(0, 0, W, H, C, R, 0, br)
  const mask = fh.slice()
  // Interpolate side cutouts before painting either face.
  const outline = recipe.body.outline
  if (outline) {
    let k = 0
    for (let y = 0; y < H; y++) {
      while (k + 1 < outline.length && outline[k + 1][0] <= y) k++
      const [y0, left, right = left] = outline[k]
      const [y1, endLeft, endRight = endLeft] = outline[k + 1] || [H, left, right]
      const t = Math.max(0, y - y0) / (y1 - y0)
      mask.fill(-100, y * W, y * W + Math.round(left + (endLeft - left) * t))
      mask.fill(-100, (y + 1) * W - Math.round(right + (endRight - right) * t), (y + 1) * W)
    }
  }
  paintLayers(recipe.front)
  colors = bc
  heights = bh
  bevel(0, 0, W, H, tone(C, 0.88), R, 0, br)
  // Coordinates of rear details are given looking at the back, not through the device.
  mirror = true
  paintLayers(recipe.back)
  for (let i = 0; i < L; i++) if (mask[i] < 0) fh[i] = bh[i] = -100
  return { front: fc, rear: bc, frontHeight: fh, rearHeight: bh }
}
