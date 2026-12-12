"""Exercise packaging, extraction and browser arguments without starting a GUI."""
from pathlib import Path
import os
import plistlib
import subprocess
from tempfile import TemporaryDirectory

desktop = Path(__file__).resolve().parent
with TemporaryDirectory(prefix="still south ") as scratch:
    root = Path(scratch)
    game = root / "game.html"
    payload = b'<!DOCTYPE html><title>Temporary offline test</title>' + b' ' * 5_000_000
    game.write_bytes(payload)
    binary = root / "still-south"
    subprocess.run(["sh", desktop / "build.sh", game, binary], check=True)
    assert subprocess.check_output([binary, "--print-html"]) == payload
    assert subprocess.run([binary, "--bad-flag"], capture_output=True).returncode == 2
    for exe in ("chromium", "xdg-open"):
        path = root / exe
        path.write_text("#!/bin/sh\nprintf '%s' \"$1\"\n")
        path.chmod(0o755)
    cache = root / "XDG space #&é%"
    env = dict(os.environ, XDG_CACHE_HOME=str(cache), PATH=str(root))
    output = cache / "still-south" / "index.html"
    url = "--app=" + output.as_uri()
    assert subprocess.check_output([binary], env=env).decode() == url
    assert output.read_bytes() == payload
    assert output.stat().st_mode & 0o777 == 0o600
    output.write_bytes(b"old")
    assert subprocess.check_output([binary, "--default-browser"], env=env).decode() == str(output)
    assert output.read_bytes() == payload
    (root / "chromium").unlink()
    assert subprocess.check_output([binary], env=env).decode() == str(output)
    fake = root / "linked-cache"
    fake.mkdir()
    (fake / "still-south").symlink_to(root)
    assert subprocess.run([binary], env=dict(env, XDG_CACHE_HOME=str(fake)),
                          capture_output=True).returncode == 1
    assert not (root / "index.html").exists()
    contents = root / "Still South.app" / "Contents"
    subprocess.run(["sh", desktop / "build-mac.sh", game, contents.parent], check=True)
    manifest = plistlib.loads((contents / "Info.plist").read_bytes())
    launcher = contents / "MacOS" / manifest["CFBundleExecutable"]
    assert os.access(launcher, os.X_OK)
    subprocess.run(["sh", "-n", launcher], check=True)
    assert (contents / "Resources" / "index.html").read_bytes() == payload
    print("Desktop packaging smoke tests passed.")
