# Still South

[**Download the game**](https://github.com/a45674567/still-south/releases/download/v1.0.0/Still-South.html)  ·  [Trailer](https://github.com/a45674567/still-south/releases/download/v1.0.0/Still-South-Trailer.mp4)  ·  [Desktop launchers, gallery, walkthrough and studio archive](https://github.com/a45674567/still-south/releases/tag/v1.0.0)

![Sunset over the limestone arch and the western greys](docs/stills/01-Western-light.jpg)

A small, first-person photographic adventure in a fictional pocket of Western Australia. Jo has set up your mother's plate camera at the end of a walk you last took when you were six. Her directions are the notes from four missing prints.

The light changes with the photographs you take. Stay after sunrise to try the same country under a different sky. You can keep individual prints and a contact sheet.

## Play

Open the downloaded **Still-South.html** with a current, hardware-accelerated WebGL 2 browser. A keyboard and mouse are recommended. The single HTML file contains the models, type, sounds, code and sky atlas. It makes no network requests for game content.

| Action | Control |
|---|---|
| Walk, move faster, toggle crouch | WASD, Shift, X |
| Look | Mouse, drag or arrow keys |
| Raise or lower the camera | C or right click |
| Release shutter | Space or click |
| Zoom | Wheel or minus and plus |
| Shutter speed, aperture, focus, ISO | Q, E, F, I |
| Exposure compensation | [ and ] |
| Portrait crop, reset lens | T, R |
| Field book, bearings | J, H |
| Mute, hide interface | M, V |
| Pause and settings | P or Escape |

Try the 70 mm lens from the first bend. If the mob hears you coming, stop. You can watch the ears turn independently. Check the thin branches to the left of the track with the longest lens. On a touch display, use the left pad to walk, drag to look and tap the camera controls. The full manual kit is on the keyboard.

The field book holds four story prints and up to 18 extra studies. Progress is local to a browser profile and origin. Private windows, storage eviction and some file URLs can limit persistence. Export favourites before moving the game or choosing **Start over**.

## Build

From the project root, with Node.js 22 or newer, npm and Python 3 available, run

```sh
npm ci
npm run build
npm test
npm start
```

Open <http://localhost:3000/>. The standalone output is `dist/index.html`. The server is optional. Rebuild after edits. For desktop packaging see [Linux and macOS](docs/desktop.md). Both launchers use the installed browser. The Mac bundle is unsigned and has not been tested on Apple hardware.

## Inside the project

- [Game design and narrative, including spoilers](docs/design.md)
- [Technical architecture, extension guide and build pipeline](docs/architecture.md)
- [Asset catalogue and references](docs/assets.md)
- [Performance and test report](docs/testing.md)
- [Desktop packaging](docs/desktop.md) and [film production](docs/films.md)

![The wind-scoured pan](docs/stills/09-White-pan.jpg)
![The southern sky](docs/stills/06-Australis.jpg)
