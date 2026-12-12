import sprite from '../assets/sound.mp3'
import clips from '../assets/sound.json'

const rand = (a, b) => a + Math.random() * (b - a)
const clamp = n => Math.max(0, Math.min(n, 1))
const phrases = ['lastlight', 'threshold', 'south', 'spring', 'dawn']

// Call within the user's first gesture. An unsupported codec or audio device
// should never make the walk inaccessible.
export function createAudio() {
  let ctx
  try {
    ctx = new (window.AudioContext || window.webkitAudioContext)()
  } catch {
    return { update(){}, cue(){}, mute(){}, dispose(){} }
  }
  const resume = () => {
    if (ctx.state === 'suspended' || ctx.state === 'interrupted') ctx.resume().catch(() => {})
  }
  resume()
  const limiter = ctx.createDynamicsCompressor()
  limiter.threshold.value = -5
  limiter.knee.value = 5
  limiter.attack.value = .002
  limiter.release.value = .18
  limiter.ratio.value = 10
  limiter.connect(ctx.destination)
  const bus = (target, level) => {
    const gain = ctx.createGain()
    gain.gain.value = level
    gain.connect(target)
    return gain
  }
  const master = bus(limiter, 1.34)
  const outdoors = bus(master, .95)
  const beds = {}
  const pending = []
  const landings = new WeakMap()
  const calls = new Set()
  let offset = 0
  let buffer, theme, ended = false, muted = false, paused = false
  let time = 0, foot = .66, side = 1, prevStep = -1, phase = -1
  let nextBird = 1.1, bird = 0, storm = 4, nextPhrase = Infinity
  const glide = (node, level, speed = .25) => {
    node.gain.setTargetAtTime(level, ctx.currentTime, speed)
  }

  // Each voice reads its own region of one decoded stereo buffer. The
  // internal clip gain restores the original mix from peak-normalised media.
  function play(name, level = 1, pan = 0, rate = 1, loop = false, delay = 0, target = outdoors) {
    const {duration, gain} = clips[name]
    const start = clips[name].start + offset
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.playbackRate.value = rate
    const scale = bus(target, gain * level)
    let panner
    if (pan && ctx.createStereoPanner) {
      panner = ctx.createStereoPanner()
      panner.pan.value = pan
      source.connect(panner).connect(scale)
    } else source.connect(scale)
    source.onended = () => { source.disconnect(); scale.disconnect(); calls.delete(panner) }
    if (loop) {
      source.loop = true
      source.loopStart = start
      source.loopEnd = start + duration
      source.start(ctx.currentTime, start)
    } else {
      source.start(ctx.currentTime + delay, start, duration)
    }
    return {source, scale, panner}
  }

  async function load() {
    // Decode the inline sprite directly so file:// launches need no origin.
    const raw = atob(sprite.slice(sprite.indexOf(',') + 1))
    const bytes = new Uint8Array(raw.length)
    for (let i = 0; i < raw.length; i++) bytes[i] = raw.charCodeAt(i)
    const decoded = await ctx.decodeAudioData(bytes.buffer)
    if (ctx.state === 'closed') return
    // Some MP3 decoders retain the encoder delay. Locate the first
    // ambience onset in its guard interval before starting any loops.
    const first = decoded.getChannelData(0).findIndex(v => Math.abs(v) > .01)
    const drift = first / decoded.sampleRate - clips.air.start
    if (Math.abs(drift) > .002 && Math.abs(drift) < .08) offset = drift
    buffer = decoded
    for (const name of ['air','wind','water','dusk']) {
      beds[name] = play(name, 0, 0, rand(.975, 1.021), true).scale
    }
    for (const name of pending.splice(0)) cue(name)
  }
  load().catch(e => console.warn('Audio unavailable', e))

  function score(i, level) {
    if (theme) {
      glide(theme.scale, 0, .37)
      theme.source.stop(ctx.currentTime + 2.0)
    }
    theme = play(phrases[i], level, 0, 1, false, i === 4 ? .3 : .12, master)
    nextPhrase = time + rand(72, 106)
  }

  function cue(name) {
    resume()
    if (!buffer) {
      if (pending.length < 8) pending.push(name)
      return
    }
    switch (name) {
      case 'shutter':
        play('shutter', 1, 0, rand(.99, 1.01), false, 0, master)
        break
      case 'page':
        play('page', .84, .09, rand(.9, 1.09), false, 0, master)
        break
      case 'discovery':
        play('glint', .79, -.13, 1, false, .25, master)
        break
      case 'end':
        if (!ended) score(4, 1)
        ended = true
        break
    }
  }

  function mute(value) {
    muted = !!value
    if (!muted) resume()
    glide(master, muted ? 0 : 1.34, .022)
  }

  function update(dt, opts = {}) {
    if (!buffer) return
    const {speed = 0, night = 0, wind = 0, water = 0, grass = 0, phase: next = 0} = opts
    if (paused !== !!opts.paused) {
      paused = !!opts.paused
      glide(outdoors, paused ? .36 : .95)
      if (!paused) resume()
    }
    if (paused) return
    time += dt

    // Factors vary independently; masked insects retreat as gusts arrive.
    const gust = clamp(wind)
    const darkness = clamp(night)
    glide(beds.air, (.91 + .15 * Math.sin(.62*time)) * clips.air.gain, .85)
    glide(beds.wind, gust ** 1.4 * clips.wind.gain, .63)
    glide(beds.water, clamp(water) * clips.water.gain, .44)
    glide(beds.dusk, darkness * (1 - .54*gust) * clips.dusk.gain, 1.6)

    // A calling bird has a fixed bearing until the end of its phrase.
    const {yaw = 0, animals, player} = opts
    for (const pan of calls) pan.pan.setTargetAtTime(.84*Math.sin(pan.bearing - yaw), ctx.currentTime, .05)
    if (time > nextBird) {
      const call = darkness > .68 ? 2 : bird
      const bearing = rand(-Math.PI, Math.PI)
      const {panner} = play('bird'+call, rand(.56, 1.13) * (1 - .54*gust),
        .84*Math.sin(bearing - yaw), rand(.908,1.076))
      if (panner) {
        panner.bearing = bearing
        calls.add(panner)
      }
      bird = bird === 1 ? (Math.random()<.5 ? 0 : 3) : 1
      nextBird = time + rand(7.4, 18) + darkness*11 + gust*4.6
    }
    if (gust > .7 && time > storm) {
      play('weather', rand(.67, .93), rand(-.6,.6), rand(.86,1.09))
      storm = time + rand(36, 64)
    }
    // Both hind feet land together. A low impact carries further than
    // the brief displacement of grass and sand around the feet.
    if (animals && player) for (const roo of animals) {
      const count = roo.userData.landings
      const prev = landings.get(roo)
      landings.set(roo, count)
      if (prev === undefined || count === prev) continue
      const dx = roo.position.x - player.x, dz = roo.position.z - player.z
      const d = Math.hypot(dx, dz)
      if (d > 30) continue
      const pan = .9 * (dx*Math.cos(yaw) + dz*Math.sin(yaw)) / Math.max(1,d)
      const power = (1 - d/30) * 1.32 / (1 + .15*d)
      play('step'+Math.floor(rand(0,4)), power, pan, rand(.64,.76), false, d/340)
      if (d < 12) play('step'+Math.floor(rand(4,8)), power * .68 * (1-d/12),
        pan, rand(.82,.95), false, .026 + d/340)
    }

    // Cadence and pressure change with pace. Resting cancels the old stride.
    if (speed < .12) foot = .66
    else {
      foot += dt * Math.min(3.87, .56 + Math.pow(speed, .61))
      if (foot >= 1) {
        foot %= 1
        side *= -1
        let i = Math.floor(rand(0,4))
        if (i === prevStep) i = (i+1)%4
        prevStep = i
        const step = i + (Math.random() < clamp(grass) ? 4 : 0)
        play('step'+step, rand(.88,1.06)*(.32+.66*clamp(speed/4)), side*.15, rand(.89,1.09))
      }
    }

    if (next !== phase) {
      if (next === 0) ended = false
      phase = next
      if (phase >= 4) cue('end')
      else if (!ended && phrases[phase]) score(phase, .9)
    } else if (time > nextPhrase && !ended && phrases[phase]) {
      score(phase, .61)
    }
  }
  return {
    update, cue, mute,
    dispose() { if (ctx.state !== 'closed') ctx.close() }
  }
}
