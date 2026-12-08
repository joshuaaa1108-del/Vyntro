"""Generate PWA icons: a green coin with an up arrow (kita) and a down arrow (gastos).

Run from the project root:  python3 scripts/make-icons.py
Needs Pillow. The artwork stays inside the central 60% so it also works as a maskable icon.
"""
from PIL import Image, ImageDraw

NAVY = (9, 11, 10)
GOLD = (61, 220, 132)
INK = (4, 19, 10)


def draw_icon(size: int) -> Image.Image:
    scale = 4  # draw big, then downsample for smooth edges
    s = size * scale
    img = Image.new("RGB", (s, s), NAVY)
    d = ImageDraw.Draw(img)

    cx = cy = s / 2
    r = s * 0.30
    d.ellipse((cx - r, cy - r, cx + r, cy + r), fill=GOLD)

    def arrow(x, up):
        h = r * 0.95  # total arrow height
        w = r * 0.62  # head width
        stem = r * 0.20
        top, bottom = cy - h / 2, cy + h / 2
        head = h * 0.46
        if up:
            d.polygon([(x, top), (x - w / 2, top + head), (x + w / 2, top + head)], fill=INK)
            d.rectangle((x - stem / 2, top + head - 1, x + stem / 2, bottom), fill=INK)
        else:
            d.polygon([(x, bottom), (x - w / 2, bottom - head), (x + w / 2, bottom - head)], fill=INK)
            d.rectangle((x - stem / 2, top, x + stem / 2, bottom - head + 1), fill=INK)

    arrow(cx - r * 0.36, up=True)
    arrow(cx + r * 0.36, up=False)
    return img.resize((size, size), Image.LANCZOS)


for name, size in [
    ("pwa-192.png", 192),
    ("pwa-512.png", 512),
    ("pwa-maskable-512.png", 512),
    ("apple-touch-icon.png", 180),
]:
    draw_icon(size).save(f"public/{name}")
    print("wrote public/" + name)
