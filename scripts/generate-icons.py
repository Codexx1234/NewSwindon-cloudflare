from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT = Path(__file__).resolve().parents[1] / "client" / "public"

for size, name in ((192, "icon-192.png"), (512, "icon-512.png"), (180, "apple-touch-icon.png")):
    image = Image.new("RGBA", (size, size), "#1a6b6b")
    draw = ImageDraw.Draw(image)
    radius = max(18, size // 5)
    draw.rounded_rectangle((0, 0, size - 1, size - 1), radius=radius, fill="#1a6b6b")
    draw.ellipse((size * 0.12, size * 0.12, size * 0.88, size * 0.88), fill="#2d8f8f")
    font = ImageFont.truetype("/usr/share/fonts/truetype/dejavu/DejaVuSans-Bold.ttf", int(size * 0.48))
    text = "N"
    box = draw.textbbox((0, 0), text, font=font)
    draw.text(((size - (box[2] - box[0])) / 2, size * 0.16), text, font=font, fill="white")
    image.save(OUT / name, optimize=True)
