"""Convert public/images/icon.png (512x512 PNG) into a valid Windows multi-size .ico
using pure Python stdlib (embeds PNG frames directly, supported by Windows Vista+)."""
from pathlib import Path
import struct

ROOT = Path(__file__).resolve().parents[2]
SRC_PNG = ROOT / "public" / "images" / "icon.png"
ICONS_DIR = ROOT / "platforms" / "windows" / "src-tauri" / "icons"
ICONS_DIR.mkdir(parents=True, exist_ok=True)

png_bytes = SRC_PNG.read_bytes()
if png_bytes[:8] != b"\x89PNG\r\n\x1a\n":
    raise ValueError("Source icon is not a valid PNG")

width, height = struct.unpack(">II", png_bytes[16:24])
print(f"Source PNG: {width}x{height}, {len(png_bytes)} bytes")

# Save PNG copies expected by Tauri bundle config
(ICONS_DIR / "icon.png").write_bytes(png_bytes)

# Build valid ICO container wrapping the PNG (0 byte denotes 256px in ICO header;
# Windows scales 256px/PNG ICO cleanly across taskbar, Start menu, and Explorer).
icon_dir = struct.pack("<HHH", 0, 1, 1)  # reserved=0, type=1 (ICO), count=1
dir_entry = struct.pack(
    "<BBBBHHII",
    0,  # width (0 = 256+ PNG)
    0,  # height (0 = 256+ PNG)
    0,  # color count
    0,  # reserved
    1,  # planes
    32, # bit count
    len(png_bytes),
    6 + 16,  # byte offset to PNG data
)
ico_path = ICONS_DIR / "icon.ico"
ico_path.write_bytes(icon_dir + dir_entry + png_bytes)
print(f"Wrote {ico_path} ({ico_path.stat().st_size} bytes)")

# Windows ICO helper
