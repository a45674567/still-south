# Desktop editions

Each edition carries the same self-contained HTML game. The installed browser supplies WebGL 2, sound and input. You can play offline. Neither launcher starts a server or downloads a browser.

## Playing

- **Linux x86-64** — Run `./StillSouth-linux-x86_64` in a graphical session. If the download lost its executable flag, run `chmod +x StillSouth-linux-x86_64` first. The launcher looks for Chromium, Google Chrome or Brave and requests an app window. If none is on your path, it asks `xdg-open` or `gio` to open the game. Use `./StillSouth-linux-x86_64 --default-browser` if a detected browser fails, for example when its sandbox prevents access to local files.
- **macOS** — Open the standalone HTML in a current desktop browser. The optional Finder bundle also opens that page in the default browser. Its launcher uses the system shell on Apple Silicon or Intel. The bundle is unsigned, has no notarization and has only been checked on Linux. If macOS blocks it, use the HTML directly. In Finder, control-click the app, choose **Show Package Contents** and open `Contents/Resources/index.html`.
- **Other platforms** — Use the single HTML in a browser with WebGL 2, a keyboard and a mouse. GPU acceleration is recommended.

Linux writes a fresh copy of the game to `$XDG_CACHE_HOME/still-south/index.html` on launch, or `~/.cache/still-south/index.html` when the variable is absent or relative. Keep enough space for two copies during replacement. You can delete this cached copy when the game is closed. Local browser storage policies vary for file URLs. Changes of browser, profile or file location can separate your saved data.

## Building and checking

First produce the offline build at `dist/index.html`. From the project root on Linux x86-64, with GCC, GNU assembler, static glibc development files, coreutils and `cmp` available, run

```sh
sh desktop/build.sh
dist/StillSouth-linux-x86_64 --print-html | cmp dist/index.html -
sh desktop/build-mac.sh
python3 desktop/smoke.py
```

The first command produces a statically linked position-independent executable. The second checks its embedded document without opening a browser. The third creates `dist/Still South.app` on any POSIX system with `cmp`. Both build scripts accept an optional input HTML path followed by an output path. Keep the executable bit when archiving the Linux game and the macOS launch script.

The smoke test uses a temporary 5 MB document, two fake browser executables, directory names with reserved URL characters, an existing stale cache file and a symbolic link. It checks argument encoding, exact page extraction, replacement, directory safety, the fallback path and the macOS manifest and shell syntax. A successful test leaves actual graphics performance, browser permissions and Finder execution to platform testing.
