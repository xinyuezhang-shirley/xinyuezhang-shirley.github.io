#!/usr/bin/env python3
"""Web copies of the art and photography, and what the pages need to know about them.

Run from the repo root after adding or changing a picture:  python3 scripts/creative-pictures.py
Needs Pillow, and ffmpeg for the two film clips. Reads the originals named in
src/content/creative.ts and src/work/photography/collections.ts, and writes
  public/media/creative/{art,photo}/<id>.webp     opened
  public/media/creative/{art,photo}/<id>-s.webp   in the hall / in the field
  src/content/pictures.json                       size, ground color, exposure
Copies carry no metadata: only the date and exposure are kept, never the location.
"""
import json, re, subprocess, sys, tempfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
from PIL import Image, ImageChops, ImageFilter, ImageOps, ImageStat

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "public/media/creative"
Image.MAX_IMAGE_PIXELS = None


def exposure(image):
    exif = image.getexif()
    more = exif.get_ifd(0x8769)
    taken, camera = more.get(36867), exif.get(272)
    if not (taken and camera):
        return {}
    seconds = float(more[33434])
    out = {"taken": taken[:10].replace(":", "-"), "camera": camera, "f": round(float(more[33437]), 1),
           "shutter": f"1/{round(1 / seconds)}" if seconds < 1 else f"{seconds:g}s",
           "mm": round(float(more[37386]))}
    if more.get(34855):
        out["iso"] = more[34855]
    return out


def ground(image):
    """The color around the edge of a picture: what it is painted on."""
    small = image.convert("RGBA").resize((24, 24))
    px = [small.getpixel((x, y)) for x in range(24) for y in range(24) if x in (0, 1, 22, 23) or y in (0, 1)]
    px = [p for p in px if p[3] > 128] or [(150, 150, 150, 255)]
    return "#" + "".join(f"{sorted(p[i] for p in px)[len(px) // 2]:02x}" for i in range(3))


def convert(job):
    kind, name, src, large, small = job
    path = ROOT / "public" / src.lstrip("/")
    if path.suffix == ".mp4":
        still = Path(tempfile.gettempdir()) / f"{name}.png"
        subprocess.run(["ffmpeg", "-y", "-loglevel", "error", "-ss", "1", "-i", path, "-frames:v", "1", still], check=True)
        path = still
    image = Image.open(path)
    facts = exposure(image) if kind == "photo" else {}
    image = ImageOps.exif_transpose(image)
    if "A" not in image.getbands() or image.getchannel("A").getextrema()[0] == 255:
        image = image.convert("RGB")
    out = {"width": image.width, "height": image.height, **({"ground": ground(image)} if kind == "art" else {}), **facts}
    for edge, end, quality in ((large, "", 82), (small, "-s", 78)):
        copy = image.copy()
        copy.thumbnail((edge, edge), Image.LANCZOS)
        copy.save(OUT / kind / f"{name}{end}.webp", quality=quality, method=5)
    return kind, name, out


if __name__ == "__main__":
    art = re.findall(r'slug: "([^"]+)",\s+title: .*\n\s+medium: .*\n\s+image: "([^"]+)"', (ROOT / "src/content/creative.ts").read_text())
    photo = re.findall(r'id: "([^"]+)",\s+src: "([^"]+)"', (ROOT / "src/work/photography/collections.ts").read_text())
    jobs = [("art", *a, 2200, 900) for a in art] + [("photo", *p, 1800, 720) for p in photo]
    for kind in ("art", "photo"):
        (OUT / kind).mkdir(parents=True, exist_ok=True)
    found = {"art": {}, "photo": {}}
    with ProcessPoolExecutor() as pool:
        for kind, name, out in pool.map(convert, jobs):
            found[kind][name] = out
    (ROOT / "src/content/pictures.json").write_text(json.dumps(found, indent=2) + "\n")
    # The grain on every print: real film grain, from an even part of the black and white "Dance again".
    # Its light and shade is taken out, and its edges are blended so that it repeats without a seam.
    film = Image.open(ROOT / "public/photography/Zhang_danceAgain-min.jpg").convert("L").crop((1498, 0, 2138, 640))
    even = ImageChops.subtract(film, film.filter(ImageFilter.GaussianBlur(9)), 1, 128).crop((32, 32, 608, 608))
    ramp = Image.linear_gradient("L").resize((512, 64))
    even.paste(even.crop((0, 512, 576, 576)), (0, 0), ImageOps.invert(ramp.resize((576, 64))))
    even.paste(even.crop((512, 0, 576, 576)), (0, 0), ImageOps.invert(ramp.resize((576, 64)).transpose(Image.ROTATE_90)))
    grain = even.crop((0, 0, 512, 512))
    spread = ImageStat.Stat(grain).stddev[0]
    grain.point(lambda v: 128 + (v - 128) * 34 / spread).save(OUT / "photo/print-grain.webp", quality=80, method=6)
    print(len(found["art"]), "artworks,", len(found["photo"]), "photographs", file=sys.stderr)
