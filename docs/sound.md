# Still South · The four exposures

The opening figure falls from A to F♯ to E to D. A plucked open fifth keeps sounding underneath it, like a question. The answer moves to a lower bowed voice as daylight goes. At dawn the upper strings play the figure above a descending bass, and a final high D hangs over the spring.

The game leaves long rests between phrases so the calls, footsteps and weather can be heard. A successful exposure brings a very short chord. The ending can start only once per journey. Beginning another walk resets it.

## Sound sources

All sounds and music were written for this game. They are synthesized, including the bird calls. The calls take their shapes from the liquid two-voice contours of magpie song, short bush trills and the low repetitions of a frogmouth. They are artistic approximations unsuitable for species identification. No external samples, instrument banks or recordings are required.

| Sound | Construction and behaviour |
| --- | --- |
| Wind | Independent treble gusts share a low rumble between the ears. A stronger second layer brings out a resonance like air moving past a stone edge. Thunder can roll in during a strong gust. |
| Spring and insects | Short rising bubble tones break through irregular filtered ripples. Fourteen asynchronous cricket rhythms emerge with darkness and recede in strong wind. |
| Wildlife | The stereo bearing of a song moves as the listener turns. A kangaroo landing triggers a pitched-down thump. Displaced leaves and grit fall away more quickly with distance than the low impact. |
| Walking | Four sand and four grass variants alternate between the ears. Walking speed affects cadence and pressure. The local ground cover controls which group is chosen. |
| Camera and journal | Six staggered resonances simulate a spring-loaded shutter. A broad soft scrape and two shorter releases suggest a page being turned. |
| Score | Beating pairs of stretched partials model soft struck strings. A fixed plucking position shapes the second instrument. The bowed part uses moving pitch, a body resonance curve and filtered noise. Diffuse stereo reverberation is baked into each phrase. |

## Runtime

`src/audio.js` exports `createAudio()`. Call it in a user gesture. Its `update(dt, opts)` takes elapsed seconds, player speed in metres per second, phase 0–4, a paused flag and values in [0, 1] for wind, night, grass and water. Positive yaw turns right from negative Z. Optional animal roots supply positions and landing counts. Use `cue(name)` for shutter, page, discovery or end, `mute(boolean)` to fade the master bus and `dispose()` to release the context. The module works without a server.

The MP3 holds 25 source regions separated by 128 ms guards. The accompanying JSON holds start times, durations and gain recovery factors. The browser decodes it once and shares it across simultaneous sources. At 44.1 kHz the 150-second stereo buffer costs about 51 MiB. Web Audio handles spatial panning, timing, crossfades and peak compression.

## Rebuilding

The committed assets suffice to play. To regenerate, install Python 3, NumPy and SciPy and put FFmpeg with libmp3lame on the path. This build used NumPy 2.3.5, SciPy 1.17.0 and FFmpeg 7.1.5.

```sh
python3 tools/soundscape.py
npm run build
```

Add `--films` to the Python command to write `../trailer.wav` and `../demo.wav` as 48 kHz stereo PCM. The 45-second trailer develops the theme continuously. The 70-second demonstration uses the game sounds in a separate timed mix with shutter releases at 10, 29, 47 and 60 seconds. These are edited soundtracks. Individual playthroughs differ in movement, timing, weather and wildlife.

## Checks

For the standalone audio test, install Playwright and Chromium or use an existing Playwright installation. Set `CHROMIUM` to the local browser executable if needed.

```sh
node tools/sound-test.cjs
```

The Chromium test decodes all 25 clips, checks signal in each, cycles through the five phases and measures the master bus before mute, while muted and after unmuting. A separate FFmpeg EBU R128 check measured −14.0 LUFS integrated for the trailer and −14.1 LUFS for the gameplay mix. These measurements refer to the WAV masters before video encoding.
