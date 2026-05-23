from pathlib import Path
import shutil

from PIL import Image


ROOT = Path(__file__).resolve().parents[1]
OUT_DIR = ROOT / "assets" / "Skvoz"
SOURCE_DIR = OUT_DIR / "source"

SOURCES = {
    "core": Path(r"C:\Users\Daniil\Downloads\ChatGPT Image 23 мая 2026 г., 17_34_06 (2).png"),
    "monster": Path(r"C:\Users\Daniil\Downloads\ChatGPT Image 23 мая 2026 г., 17_34_07 (3).png"),
    "decals": Path(r"C:\Users\Daniil\Downloads\ChatGPT Image 23 мая 2026 г., 17_34_07 (4).png"),
    "background": Path(r"C:\Users\Daniil\Downloads\ChatGPT Image 23 мая 2026 г., 17_34_06 (1).png"),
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
    ("decal_cloud.png", "decals", (70, 505, 400, 730)),
    ("decal_horse.png", "decals", (780, 130, 1170, 465)),
    ("decal_arrow.png", "decals", (905, 575, 1205, 760)),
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
    SOURCE_DIR.mkdir(parents=True, exist_ok=True)
    OUT_DIR.mkdir(parents=True, exist_ok=True)

    for name, source in SOURCES.items():
        shutil.copyfile(source, SOURCE_DIR / f"{name}.png")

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
