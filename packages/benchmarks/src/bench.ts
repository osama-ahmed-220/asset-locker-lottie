import { readFile } from 'node:fs/promises'
import { join } from 'node:path'
import { Bench } from 'tinybench'
import { parseLottieJs } from './js-parser'

const fixtureDir = join(import.meta.dir, '..', 'fixtures')

const loadFixture = async (name: string) => new Uint8Array(await readFile(join(fixtureDir, name)))

const loadWasm = async () => {
  const mod = await import('../../../apps/web/src/wasm/lottie_parser')
  const wasmBytes = await readFile(
    join(import.meta.dir, '..', '..', '..', 'apps/web/src/wasm/lottie_parser_bg.wasm'),
  )
  await mod.default({ module_or_path: wasmBytes })
  return mod
}

const main = async () => {
  const fixtures = [
    ['tiny (1KB)', 'tiny.json'],
    ['medium (100KB)', 'medium.json'],
    ['large (1MB)', 'large.json'],
  ] as const

  const wasm = await loadWasm()

  for (const [label, file] of fixtures) {
    const bytes = await loadFixture(file).catch(() => null)
    if (!bytes) {
      console.log(`skipping ${label} — fixture missing at fixtures/${file}`)
      continue
    }

    const bench = new Bench({ time: 1000 })

    bench.add('wasm', () => {
      wasm.parse_json(bytes)
    })

    bench.add('js', async () => {
      await parseLottieJs(bytes)
    })

    await bench.run()

    console.log(`\n=== ${label} ===`)
    console.table(
      bench.tasks.map(({ name, result }) => ({
        name,
        'ops/sec': result?.hz?.toFixed(0),
        'ms/op': result?.mean?.toFixed(3),
        margin: `±${result?.rme?.toFixed(2)}%`,
        samples: result?.samples?.length,
      })),
    )
  }
}

main().catch((err) => {
  console.error(err)
  process.exit(1)
})
