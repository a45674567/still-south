# Stills and films

The trailer uses a virtual camera in the game. It runs 45 seconds at 1280 × 640, with a separate score, an opening push toward the herd, a change of scale at the stone window and a last passage over the water. The gameplay film runs 70 seconds at 960 × 540. It uses scripted controls in a browser, real viewfinder checks, actual photos and the ending. It contains spoilers. It was recorded before the final aurora, crop, small bird and open-pan changes. The trailer's night passage was rendered again for the aurora.

Both videos are H.264 with stereo AAC in MP4. The CPU-only recording machine used a fixed simulation step and offline rendering. The trailer has ten original images per second and the walkthrough eight. FFmpeg interpolates the cadence to 24 frames per second. Their playback rates do not measure interactive performance. The soundtracks are distinct arrangements of the original game sounds with timed shutter cues.

## Regenerate

Use the capture build and test server in [Testing](testing.md). Use the repository root as the current directory. Commands write the frame sequences to sibling directories. Reserve several hundred megabytes and avoid overwriting a capture you wish to keep.

```sh
node tools/stills.cjs
node tools/cinema.cjs --stills
node tools/cinema.cjs
node tools/playthrough.cjs
python3 tools/soundscape.py --films
python3 tools/films.py ../release
```

The sound generator requires Python, NumPy, SciPy and FFmpeg. The film cut requires FFmpeg with libx264, AAC, drawtext and framerate filters. A fresh capture features the current branch. A full re-render is expected to differ from earlier footage. For short checks, `--pan` restricts the stills script to the final two compositions, and `--aurora` selects the trailer's last sequence. The studio stills use the live 3D world with a directed camera and no interface.

To assemble a download page, run `npm run build` and then `node tools/release.mjs ../release ../gallery`. This writes the preview page, the standalone HTML, the stills and the download index. Add the two desktop ZIPs, studio ZIP and stills ZIP as named in that script. Serve the resulting directory with a static HTTP server. `dist/index.html` remains the single game file.
