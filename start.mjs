import { spawnSync } from 'node:child_process'
import { existsSync, readFileSync } from 'node:fs'
import { join } from 'node:path'
import { fileURLToPath } from 'node:url'

const root = fileURLToPath(new URL('.', import.meta.url))
const preview = process.argv.includes('--preview')
if (Number(process.versions.node.split('.')[0]) < 20) {
  console.error('Zainstaluj Node.js w wersji LTS, co najmniej 20.')
  process.exit(1)
}
const { dependencies, devDependencies } = JSON.parse(
  readFileSync(join(root, 'package.json'), 'utf8'),
)
const missing = Object.entries({ ...dependencies, ...devDependencies }).some(
  ([module, version]) => {
    const meta = join(root, 'node_modules', module, 'package.json')
    return !existsSync(meta) || JSON.parse(readFileSync(meta, 'utf8')).version !== version
  },
)
if (!preview && missing) {
  console.log('Instaluję zależności lokalne SHOOFLADY.')
  const result = spawnSync('npm', ['ci', '--include=dev', '--no-fund', '--no-audit'], {
    cwd: root,
    stdio: 'inherit',
    shell: process.platform === 'win32',
  })
  if (result.status !== 0) process.exit(1)
}
if (!preview) process.argv.push('--admin')
await import('./generator/serve.js')
