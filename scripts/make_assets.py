#!/usr/bin/env python3
"""
Three — Icon generator
----------------------
Produces:
  icon-192.png, icon-512.png                    (transparent-ready "any" icons)
  icon-maskable-192.png, icon-maskable-512.png  (with 20% safe-zone padding)
  shortcut-today.png, shortcut-tomorrow.png, shortcut-history.png
  favicon (stored as icon-192 reuse)
  plus 3 screenshot placeholders for manifest screenshots[]

Uses Pillow for rasterization. The logo is a large Fraunces-style serif "3"
on warm paper ground, with a small ember dot accent.
"""

import os
from pathlib import Path
from PIL import Image, ImageDraw, ImageFont

OUT_ICONS = Path("/home/claude/three/public/icons")
OUT_SHOTS = Path("/home/claude/three/public/screenshots")
OUT_ICONS.mkdir(parents=True, exist_ok=True)
OUT_SHOTS.mkdir(parents=True, exist_ok=True)

# Palette — matches design tokens
PAPER = (244, 239, 230, 255)
INK = (26, 26, 26, 255)
EMBER = (178, 74, 44, 255)
INK_MUTED = (140, 138, 132, 255)
RULE = (217, 210, 194, 255)
BG_DEEP = (235, 228, 212, 255)


def find_serif_font():
    """Find a high-quality serif on the system. Falls back through several."""
    candidates = [
        "/usr/share/fonts/truetype/liberation/LiberationSerif-Bold.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSerif-Bold.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSerifBold.ttf",
        "/usr/share/fonts/truetype/liberation2/LiberationSerif-Bold.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return None


def find_sans_font():
    candidates = [
        "/usr/share/fonts/truetype/liberation/LiberationSans-Regular.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSans.ttf",
        "/usr/share/fonts/truetype/freefont/FreeSans.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return None


def find_mono_font():
    candidates = [
        "/usr/share/fonts/truetype/liberation/LiberationMono-Regular.ttf",
        "/usr/share/fonts/truetype/dejavu/DejaVuSansMono.ttf",
    ]
    for p in candidates:
        if os.path.exists(p):
            return p
    return None


SERIF = find_serif_font()
SANS = find_sans_font()
MONO = find_mono_font()
print(f"[fonts] serif={SERIF}\n        sans={SANS}\n        mono={MONO}")


def draw_logo(size: int, maskable: bool = False) -> Image.Image:
    """The core '3' logo. Maskable variant adds a 20% safe-zone padding."""
    img = Image.new("RGBA", (size, size), PAPER)
    d = ImageDraw.Draw(img)

    # For maskable, the important content must live inside an 80% centered circle.
    # We still fill the full square with paper (so corners look right inside any mask shape).
    content_scale = 0.80 if maskable else 1.0
    content_size = int(size * content_scale)
    offset = (size - content_size) // 2

    # Draw a subtle circular paper-deep disk behind the numeral for texture
    # (only visible on non-maskable where we show the full square)
    if not maskable:
        disk_margin = int(size * 0.08)
        d.ellipse(
            [disk_margin, disk_margin, size - disk_margin, size - disk_margin],
            fill=BG_DEEP,
            outline=RULE,
            width=max(1, size // 128),
        )

    # The numeral
    numeral_size = int(content_size * 0.78)
    font = ImageFont.truetype(SERIF, numeral_size) if SERIF else ImageFont.load_default()
    text = "3"
    bbox = d.textbbox((0, 0), text, font=font)
    text_w = bbox[2] - bbox[0]
    text_h = bbox[3] - bbox[1]
    tx = (size - text_w) // 2 - bbox[0]
    # Optical vertical centering — serif numerals sit slightly low; nudge up
    ty = (size - text_h) // 2 - bbox[1] - int(size * 0.03)
    d.text((tx, ty), text, font=font, fill=INK)

    # Ember punctuation dot to the lower-right of the 3
    dot_r = max(2, int(size * 0.055))
    # Position relative to the numeral baseline
    dot_cx = tx + text_w + int(size * 0.02) + dot_r
    dot_cy = ty + text_h - dot_r // 2
    # Keep dot inside safe zone
    max_right = offset + content_size - dot_r - 1
    if dot_cx + dot_r > max_right:
        dot_cx = max_right - dot_r
    d.ellipse(
        [dot_cx - dot_r, dot_cy - dot_r, dot_cx + dot_r, dot_cy + dot_r],
        fill=EMBER,
    )

    return img


def draw_shortcut_icon(size: int, label: str, accent: tuple) -> Image.Image:
    """Shortcut icons — simpler, single letter + strong accent ring."""
    img = Image.new("RGBA", (size, size), PAPER)
    d = ImageDraw.Draw(img)

    # Thick accent ring
    ring_width = max(3, size // 16)
    margin = ring_width
    d.ellipse(
        [margin, margin, size - margin, size - margin],
        outline=accent,
        width=ring_width,
        fill=None,
    )

    letter_size = int(size * 0.52)
    font = ImageFont.truetype(SERIF, letter_size) if SERIF else ImageFont.load_default()
    bbox = d.textbbox((0, 0), label, font=font)
    w = bbox[2] - bbox[0]
    h = bbox[3] - bbox[1]
    tx = (size - w) // 2 - bbox[0]
    ty = (size - h) // 2 - bbox[1] - int(size * 0.02)
    d.text((tx, ty), label, font=font, fill=INK)
    return img


def draw_screenshot(w: int, h: int, which: str) -> Image.Image:
    """Hand-drawn-looking screenshot placeholders. Not real app screenshots —
    they illustrate what the app looks like so the manifest has something to
    show in install UI. Real screenshots should replace these post-deploy."""
    img = Image.new("RGBA", (w, h), PAPER)
    d = ImageDraw.Draw(img)

    # Top bar
    pad_x = int(w * 0.08)
    pad_top = int(h * 0.05)
    brand_font = ImageFont.truetype(SERIF, int(h * 0.03)) if SERIF else ImageFont.load_default()
    d.text((pad_x, pad_top), "Three.", font=brand_font, fill=INK)

    # Label
    label_font = ImageFont.truetype(MONO, int(h * 0.013)) if MONO else ImageFont.load_default()
    label_y = pad_top + int(h * 0.06)
    label_text = {
        "today-mobile": "TODAY · THURSDAY, APRIL 16",
        "today-desktop": "TODAY · THURSDAY, APRIL 16",
        "history-mobile": "HISTORY",
    }[which]
    d.text((pad_x, label_y), label_text, font=label_font, fill=INK_MUTED)

    # Big heading
    heading_font = ImageFont.truetype(SERIF, int(h * 0.07)) if SERIF else ImageFont.load_default()
    heading_y = label_y + int(h * 0.04)
    if which.startswith("today"):
        d.text((pad_x, heading_y), "Pick three", font=heading_font, fill=INK)
        d.text((pad_x, heading_y + int(h * 0.075)), "things.", font=heading_font, fill=INK)
    else:
        d.text((pad_x, heading_y), "The last 12", font=heading_font, fill=INK)
        d.text((pad_x, heading_y + int(h * 0.075)), "weeks.", font=heading_font, fill=INK)

    # Rule
    rule_y = heading_y + int(h * 0.22)
    d.line([(pad_x, rule_y), (w - pad_x, rule_y)], fill=RULE, width=1)

    # Content
    content_y = rule_y + int(h * 0.05)
    slot_font = ImageFont.truetype(SERIF, int(h * 0.025)) if SERIF else ImageFont.load_default()
    numeral_font = ImageFont.truetype(SERIF, int(h * 0.028)) if SERIF else ImageFont.load_default()

    if which.startswith("today"):
        slots = [
            ("I", "Review lecture notes for tomorrow", True),
            ("II", "Draft the project proposal", False),
            ("III", "30-minute focus session", False),
        ]
        for idx, (numeral, text, done) in enumerate(slots):
            sy = content_y + idx * int(h * 0.075)
            # Slot bg
            d.rectangle(
                [pad_x, sy, w - pad_x, sy + int(h * 0.065)],
                fill=BG_DEEP,
                outline=RULE,
            )
            # Numeral
            d.text((pad_x + int(w * 0.03), sy + int(h * 0.017)), numeral, font=numeral_font, fill=INK_MUTED)
            # Circle
            cx = pad_x + int(w * 0.12)
            cy = sy + int(h * 0.032)
            cr = int(h * 0.012)
            d.ellipse([cx - cr, cy - cr, cx + cr, cy + cr], outline=INK, width=2)
            if done:
                # Checkmark
                d.line(
                    [(cx - cr * 0.5, cy), (cx - cr * 0.1, cy + cr * 0.5), (cx + cr * 0.6, cy - cr * 0.5)],
                    fill=EMBER,
                    width=max(2, int(h * 0.003)),
                )
            # Text
            fill = INK_MUTED if done else INK
            d.text((pad_x + int(w * 0.17), sy + int(h * 0.02)), text, font=slot_font, fill=fill)

        # Add input
        input_y = content_y + 3 * int(h * 0.075) + int(h * 0.04)
        add_label_font = ImageFont.truetype(MONO, int(h * 0.012)) if MONO else ImageFont.load_default()
        d.text((pad_x, input_y), "ADD", font=add_label_font, fill=INK_MUTED)
        d.text((pad_x + int(w * 0.08), input_y - int(h * 0.002)), "What's one thing that matters?", font=slot_font, fill=INK_MUTED)
        d.line(
            [(pad_x, input_y + int(h * 0.03)), (w - pad_x, input_y + int(h * 0.03))],
            fill=RULE,
            width=1,
        )
    else:
        # History heat map
        cols = 12
        rows = 7
        cell_gap = max(2, int(w * 0.006))
        grid_w = w - 2 * pad_x
        cell = (grid_w - (cols - 1) * cell_gap) // cols
        import random
        random.seed(42)
        statuses = ["empty", "empty", "partial", "won", "won", "missed", "empty", "won"]
        for c in range(cols):
            for r in range(rows):
                x = pad_x + c * (cell + cell_gap)
                y = content_y + r * (cell + cell_gap)
                status = random.choice(statuses)
                if status == "won":
                    color = EMBER
                    outline = EMBER
                elif status == "partial":
                    color = (180, 190, 170, 255)
                    outline = (140, 160, 130, 255)
                elif status == "missed":
                    color = (210, 200, 180, 255)
                    outline = (180, 170, 150, 255)
                else:
                    color = BG_DEEP
                    outline = RULE
                d.rectangle([x, y, x + cell, y + cell], fill=color, outline=outline)

        # Stats below
        stats_y = content_y + rows * (cell + cell_gap) + int(h * 0.05)
        stat_label_font = ImageFont.truetype(MONO, int(h * 0.012)) if MONO else ImageFont.load_default()
        stat_num_font = ImageFont.truetype(SERIF, int(h * 0.05)) if SERIF else ImageFont.load_default()
        stats = [("STREAK", "4"), ("WON", "23"), ("HIT RATE", "67%")]
        col_w = (w - 2 * pad_x) // 3
        for i, (lbl, val) in enumerate(stats):
            x = pad_x + i * col_w
            d.text((x, stats_y), lbl, font=stat_label_font, fill=INK_MUTED)
            d.text((x, stats_y + int(h * 0.022)), val, font=stat_num_font, fill=INK)

    return img


# ---------- write icons ----------

print("\n[icons] rendering…")
for size in (192, 512):
    img = draw_logo(size, maskable=False)
    img.save(OUT_ICONS / f"icon-{size}.png", optimize=True)
    print(f"  icon-{size}.png")

for size in (192, 512):
    img = draw_logo(size, maskable=True)
    img.save(OUT_ICONS / f"icon-maskable-{size}.png", optimize=True)
    print(f"  icon-maskable-{size}.png")

# Shortcut icons
shortcut_set = [
    ("shortcut-today.png", "T", EMBER),
    ("shortcut-tomorrow.png", "→", INK),
    ("shortcut-history.png", "H", (107, 127, 94, 255)),
]
for name, letter, accent in shortcut_set:
    img = draw_shortcut_icon(96, letter, accent)
    img.save(OUT_ICONS / name, optimize=True)
    print(f"  {name}")

# Favicon — reuse icon-192 is fine; browsers auto-pick from link rel=icon
# But also write a dedicated 32 for belt-and-braces
fav = draw_logo(64, maskable=False)
fav.save(OUT_ICONS / "favicon-64.png", optimize=True)
print("  favicon-64.png")

# ---------- write screenshots ----------

print("\n[screenshots] rendering…")
configs = [
    ("today-mobile.png", 720, 1280, "today-mobile"),
    ("history-mobile.png", 720, 1280, "history-mobile"),
    ("today-desktop.png", 1280, 800, "today-desktop"),
]
for name, w, h, which in configs:
    img = draw_screenshot(w, h, which)
    img.save(OUT_SHOTS / name, optimize=True)
    print(f"  {name}")

print("\n[done]")
