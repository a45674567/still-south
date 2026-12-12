// Standalone integration test. Run from the repository root with Playwright installed.
const { chromium } = require('playwright')
const { build } = require('esbuild')
const assert = require('node:assert/strict')
const clips = require('../assets/sound.json')

async function test() {
  const result = await build({
    entryPoints: ['src/audio.js'], bundle: true, globalName: 'sound',
    loader: {'.mp3': 'dataurl'}, write: false
  })
  const browser = await chromium.launch({
    executablePath: process.env.CHROMIUM || undefined, args: ['--disable-gpu']
  })
  try {
    const page = await browser.newPage()
    page.setDefaultTimeout(10000)
    const errors = []
    page.on('pageerror', error => errors.push(error.message))
    await page.setContent('<button onclick="start()">Listen</button>')
    await page.addScriptTag({content: result.outputFiles[0].text})
    await page.evaluate(() => {
      // Tap the final bus without substituting mocks for synthesis or decoding.
      window.AudioContext = class extends window.AudioContext {
        async decodeAudioData(b) {
          const buffer = await super.decodeAudioData(b)
          window.buffer = buffer
          return buffer
        }
        createDynamicsCompressor() {
          const node = super.createDynamicsCompressor()
          window.analyser = this.createAnalyser()
          node.connect(window.analyser)
          return node
        }
      }
      window.start = () => { window.voices = sound.createAudio() }
    })
    await page.click('button')
    await page.waitForFunction('!!window.buffer')
    const state = await page.evaluate(async meta => {
      const wait = t => new Promise(resolve => setTimeout(resolve, t))
      const rms = () => {
        const a = new Float32Array(analyser.fftSize)
        analyser.getFloatTimeDomainData(a)
        return Math.sqrt(a.reduce((n, v) => n+v*v, 0) / a.length)
      }
      const peaks = {}
      const data = buffer.getChannelData(0)
      for (const [name, {start, duration}] of Object.entries(meta)) {
        const a = data.subarray(start*buffer.sampleRate, (start+duration)*buffer.sampleRate)
        peaks[name] = a.reduce((n, x) => Math.max(n, Math.abs(x)), 0)
      }
      const player = {x:0,z:0}
      const roo = {position:{x:-4,z:-2},userData:{landings:0}}
      for (let i=0; i<5; i++) {
        for (const cue of ['page','discovery','shutter']) voices.cue(cue)
        for (let k=0; k<10; k++) {
          if (k===3) roo.userData.landings++
          voices.update(.31, {phase:i,night:i/4,speed:i,water:i===3?1:.1,wind:.75,grass:i/4,
            animals:[roo],player,yaw:i})
          await wait(40)
        }
      }
      const level = rms()
      voices.mute(true)
      await wait(500)
      const muted = rms()
      voices.mute(false)
      await wait(300)
      const restored = rms()
      voices.update(1,{phase:0})
      voices.dispose()
      return {peaks,level,muted,restored,sampleRate:buffer.sampleRate}
    }, clips)
    assert.deepEqual(errors, [])
    assert(state.level > .0001 && state.restored > .0001)
    assert(state.muted < .00001)
    for (const [name,peak] of Object.entries(state.peaks)) {
      assert(peak > .2 && peak <= 1.05, 'Unexpected peak for '+name)
    }
    console.log(Object.keys(clips).length, 'clips decoded at', state.sampleRate, 'Hz. Playback, mute and restart passed.')
  } finally {
    await browser.close()
  }
}
test().catch(error => { console.error(error); process.exitCode = 1 })
