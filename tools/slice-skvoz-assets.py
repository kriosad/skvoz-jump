from pathlib import Path

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "assets" / "Skvoz"
SOURCE_DIR = OUT_DIR / "source"

SOURCES = {
    "core": SOURCE_DIR / "core.png",
    "monster": SOURCE_DIR / "monster.png",
    "decals": SOURCE_DIR / "decals.png",
    "background": SOURCE_DIR / "background.png",
}

CROPS = [
    ("platform_green.png", "core", (120, 162, 575, 307)),
    ("platform_brown.png", "core", (675, 172, 1130, 327)),
    ("platform_spring.png", "core", (145, 435, 570, 690)),
    ("star.png", "core", (760, 455, 1005, 695)),
    ("pause_icon.png", "core", (155, 790, 310, 940)),
    ("wavy_divider.png", "core", (90, 1060, 1160, 1110)),
    ("monster_nevalyashka.png", "monster", (675, 190, 1005, 590)),
    ("decal_crown.png", "decals", (70, 185, 325, 415)),
    ("decal_horseshoe.png", "decals", (430, 200, 675, 455)),
    ("decal_horse.png", "decals", (780, 130, 1170, 465)),
    ("decal_cloud.png", "decals", (70, 505, 400, 730)),
    ("decal_star_small.png", "decals", (460, 570, 585, 705)),
    ("decal_star_outline.png", "decals", (675, 575, 840, 730)),
    ("decal_arrow.png", "decals", (905, 575, 1205, 760)),
    ("decal_stamp.png", "decals", (105, 805, 460, 1135)),
    ("decal_doll.png", "decals", (555, 820, 785, 1115)),
]


def remove_checkerboard(image: Image.Image) -> Image.Image:
    image = image.convert("RGBA")
    pixels = image.load()
    for y in range(image.height):
        for x in range(image.width):
            r, g, b, a = pixels[x, y]
            if r > 222 and g > 222 and b > 222 and max(r, g, b) - min(r, g, b) < 12:
                pixels[x, y] = (r, g, b, 0)
    return image


def trim_alpha(image: Image.Image) -> Image.Image:
    bbox = image.getbbox()
    return image.crop(bbox) if bbox else image


def main() -> None:
    missing_sources = [str(path) for path in SOURCES.values() if not path.exists()]
    if missing_sources:
        raise SystemExit("Missing source sheet(s): " + ", ".join(missing_sources))

    OUT_DIR.mkdir(parents=True, exist_ok=True)

    background = Image.open(SOURCES["background"]).convert("RGB")
    background = background.resize((480, 854), Image.Resampling.LANCZOS)
    background.save(OUT_DIR / "paper_bg.png")

    for output_name, source_key, box in CROPS:
        crop = Image.open(SOURCES[source_key]).crop(box)
        crop = trim_alpha(remove_checkerboard(crop))
        crop.save(OUT_DIR / output_name)

    print(f"Sliced {len(CROPS) + 1} Skvoz assets into {OUT_DIR}")


if __name__ == "__main__":
    main()
