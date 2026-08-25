import { spawn } from 'node:child_process'
import { mkdtemp, rm } from 'node:fs/promises'
import { tmpdir } from 'node:os'
import { join, resolve } from 'node:path'

const appExecutable = resolve('release/mac-arm64/Restora.app/Contents/MacOS/Restora')
const userData = await mkdtemp(join(tmpdir(), 'restora-smoke-'))

try {
  const output = await new Promise((resolveOutput, reject) => {
    const child = spawn(
      appExecutable,
      ['--restora-smoke', `--restora-smoke-user-data=${userData}`],
      { stdio: ['ignore', 'pipe', 'pipe'] }
    )
    let combined = ''
    const timeout = setTimeout(() => {
      child.kill('SIGTERM')
      reject(new Error(`PACKAGED_SMOKE_TIMEOUT\n${combined}`))
    }, 40_000)
    child.stdout.on('data', (chunk) => {
      combined += chunk.toString()
    })
    child.stderr.on('data', (chunk) => {
      combined += chunk.toString()
    })
    child.on('error', reject)
    child.on('exit', (code) => {
      clearTimeout(timeout)
      if (code !== 0 || !combined.includes('RESTORA_SMOKE_OK')) {
        reject(new Error(`PACKAGED_SMOKE_FAILED code=${String(code)}\n${combined}`))
        return
      }
      resolveOutput(combined)
    })
  })
  process.stdout.write(String(output))
} finally {
  await rm(userData, { recursive: true, force: true, maxRetries: 5, retryDelay: 100 })
}
