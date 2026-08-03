"""Генерация иконок PWA: градиентный squircle с силуэтом кошелька."""
from PIL import Image, ImageDraw
from pathlib import Path

OUT = Path(__file__).resolve().parent.parent

# iOS system colors: systemBlue -> systemIndigo -> systemPurple
STOPS = [(0.0, (10, 132, 255)), (0.55, (94, 92, 230)), (1.0, (175, 82, 222))]


def lerp(a, b, t):
    return tuple(round(a[i] + (b[i] - a[i]) * t) for i in range(3))


def color_at(t):
    for i in range(len(STOPS) - 1):
        p0, c0 = STOPS[i]
        p1, c1 = STOPS[i + 1]
        if p0 <= t <= p1:
            return lerp(c0, c1, (t - p0) / (p1 - p0))
    return STOPS[-1][1]


def gradient(size):
    """Диагональный градиент."""
    img = Image.new("RGB", (size, size))
    px = img.load()
    for y in range(size):
        for x in range(size):
            px[x, y] = color_at((x + y) / (2 * (size - 1)))
    return img


def wallet(draw, size, inset):
    """Белый кошелёк по центру."""
    w = size - inset * 2
    h = round(w * 0.70)
    x0, y0 = inset, (size - h) // 2 + round(size * 0.02)
    r = round(h * 0.26)
    stroke = max(4, round(size * 0.052))

    # корпус
    draw.rounded_rectangle([x0, y0, x0 + w, y0 + h], radius=r,
                           outline=(255, 255, 255), width=stroke)
    # клапан сверху
    flap_h = round(h * 0.26)
    draw.rounded_rectangle([x0 + stroke, y0 - flap_h, x0 + w - round(w * 0.22), y0 + r],
                           radius=round(flap_h * 0.8), outline=(255, 255, 255), width=stroke)
    # застёжка
    cr = round(h * 0.10)
    cx = x0 + w - round(w * 0.22)
    cy = y0 + h // 2
    draw.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], fill=(255, 255, 255))


def build(size, maskable=False):
    img = gradient(size).convert("RGBA")

    if not maskable:
        # squircle-маска (радиус как у иконок iOS ≈ 22.5%)
        mask = Image.new("L", (size, size), 0)
        ImageDraw.Draw(mask).rounded_rectangle(
            [0, 0, size - 1, size - 1], radius=round(size * 0.225), fill=255)
        img.putalpha(mask)

    inset = round(size * (0.30 if maskable else 0.22))
    wallet(ImageDraw.Draw(img), size, inset)
    return img


if __name__ == "__main__":
    build(192).save(OUT / "icon-192.png")
    build(512).save(OUT / "icon-512.png")
    build(512, maskable=True).save(OUT / "icon-maskable-512.png")
    print("icons written to", OUT)
