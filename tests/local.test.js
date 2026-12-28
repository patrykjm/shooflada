import test from 'node:test'
import assert from 'node:assert/strict'
import { spawn } from 'node:child_process'
import { once } from 'node:events'
import { createServer } from 'node:net'
import { readFileSync } from 'node:fs'
import { root, path } from '../generator/validate.js'

async function server(t, admin) {
  const portCheck = createServer()
  portCheck.listen(0, '127.0.0.1')
  await once(portCheck, 'listening')
  const { port } = portCheck.address()
  await new Promise((resolve) => portCheck.close(resolve))
  const child = spawn(process.execPath, ['generator/serve.js', ...(admin ? ['--admin'] : [])], {
    cwd: root,
    env: { ...process.env, PORT: String(port) },
  })
  t.after(() => child.kill())
  await Promise.race([
    once(child.stdout, 'data'),
    once(child, 'exit').then(() => {
      throw Error('Nie udało się uruchomić serwera')
    }),
  ])
  return 'http://127.0.0.1:' + port
}
test('Strona publiczna i npm start nie mają obsługi zapisu', async (t) => {
  const base = await server(t, false)
  const page = await (await fetch(base)).text()
  assert.equal(page, readFileSync(path('index.html'), 'utf8'))
  assert.ok(!page.includes('shooflada-admin'))
  assert.equal((await fetch(base + '/_local/save', { method: 'POST' })).status, 404)
})
test('Edycja działa tylko z bieżącego panelu. Błędne dane nie zmieniają katalogu', async (t) => {
  const base = await server(t, true)
  const response = await fetch(base)
  const meta = (await response.text()).match(/name="shooflada-admin" content="([^"]+)"/)
  assert.ok(meta)
  assert.equal(response.headers.get('access-control-allow-origin'), null)
  const original = readFileSync(path('catalog.json'), 'utf8')
  const post = (origin, token) =>
    fetch(base + '/_local/save', {
      method: 'POST',
      headers: { origin, 'content-type': 'application/json', 'x-shooflada': token },
      body: JSON.stringify({ action: 'create', value: { id: 'błędne ID' } }),
    })
  assert.equal((await post(base, '')).status, 403)
  assert.equal((await post('https://example.org', meta[1])).status, 403)
  assert.equal((await post(base, meta[1])).status, 400)
  assert.equal(readFileSync(path('catalog.json'), 'utf8'), original)
})
test('Kolekcja i biblioteka korzystają z jednego serwera i poprawnych ścieżek do GLB', async (t) => {
  const base = await server(t, false)
  const url = new URL((await (await fetch(base + '/config.json')).json()).modelsBaseUrl, base)
  assert.equal(url.href, base + '/biblioteka/')
  assert.equal((await fetch(base + '/biblioteka')).url, url.href)
  const catalog = await (await fetch(new URL('catalog.json', url))).json()
  const models = new Set(catalog.models.map((m) => m.id))
  const items = await (await fetch(base + '/catalog.json')).json()
  for (const id of items.items) {
    const item = await (await fetch(base + '/collection/' + id + '.json')).json()
    if (!models.has(item.model3d)) continue
    const glb = await fetch(new URL('models/' + item.model3d + '/model.glb', url))
    assert.equal(glb.headers.get('content-type'), 'model/gltf-binary')
    assert.equal(Buffer.from(await glb.arrayBuffer()).toString('ascii', 0, 4), 'glTF')
  }
})

test('Błędne i nieaktualne definicje kolumn nie zmieniają konfiguracji', async (t) => {
  const base = await server(t, true)
  const html = await (await fetch(base)).text()
  const token = html.match(/name="shooflada-admin" content="([^"]+)"/)[1]
  const original = readFileSync(path('config.json'), 'utf8')
  const columns = JSON.parse(original).customColumns ?? []
  const post = (before) =>
    fetch(base + '/_local/save', {
      method: 'POST',
      headers: { origin: base, 'content-type': 'application/json', 'x-shooflada': token },
      body: JSON.stringify({
        action: 'columns',
        before,
        value: [{ id: 'field_123456abcdef', label: 'Marka' }],
      }),
    })
  assert.equal((await post(null)).status, 409)
  assert.equal((await post(columns)).status, 400)
  assert.equal(readFileSync(path('config.json'), 'utf8'), original)
})
