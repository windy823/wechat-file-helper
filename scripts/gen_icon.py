"""生成微信风格 ICO 图标(纯标准库,BMP 格式,兼容 Windows 系统托盘)。

Windows 系统托盘(Shell_NotifyIcon)对嵌入式 PNG 的 ICO 支持不佳,
因此这里生成传统 BMP 格式的 ICO(每个尺寸含 XOR 位图 + AND 掩码)。
"""
import os
import struct

BASE_DIR = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OUT_DIR = os.path.join(BASE_DIR, "assets")
SIZES = [16, 24, 32, 48, 64, 128, 256]

GREEN = (7, 193, 96)
WHITE = (255, 255, 255)


def rounded_rect(u, v, x0, y0, x1, y1, r):
    if not (x0 <= u <= x1 and y0 <= v <= y1):
        return False
    cx = min(max(u, x0 + r), x1 - r)
    cy = min(max(v, y0 + r), y1 - r)
    return (u - cx) ** 2 + (v - cy) ** 2 <= r * r


def ellipse(u, v, cx, cy, rx, ry):
    return ((u - cx) / rx) ** 2 + ((v - cy) / ry) ** 2 <= 1


def sample(u, v):
    if not rounded_rect(u, v, 0.02, 0.02, 0.98, 0.98, 0.24):
        return (0, 0, 0, 0)
    color = (*GREEN, 255)
    if ellipse(u, v, 0.40, 0.40, 0.27, 0.21):
        color = (*WHITE, 255)
    if ellipse(u, v, 0.68, 0.63, 0.22, 0.17):
        color = (*WHITE, 255)
    return color


def render_rows(size):
    ss = 4  # 4x 超采样抗锯齿
    rows = []
    for y in range(size):
        row = bytearray()
        for x in range(size):
            r = g = b = a = 0
            for sy in range(ss):
                for sx in range(ss):
                    u = (x + (sx + 0.5) / ss) / size
                    v = (y + (sy + 0.5) / ss) / size
                    pr, pg, pb, pa = sample(u, v)
                    r += pr
                    g += pg
                    b += pb
                    a += pa
            n = ss * ss
            row.extend((r // n, g // n, b // n, a // n))
        rows.append(bytes(row))
    return rows


def make_bmp_image(size):
    rows = render_rows(size)
    # XOR 位图:自下而上,BGRA
    xor = bytearray()
    for y in range(size - 1, -1, -1):
        row = rows[y]
        for x in range(size):
            r, g, b, a = row[x * 4 : x * 4 + 4]
            xor.extend((b, g, r, a))
    # AND 掩码:每行按 4 字节对齐,全 0(32 位 ICO 用 XOR 的 alpha)
    mask_stride = ((size + 31) // 32) * 4
    mask = bytearray(mask_stride * size)
    header = struct.pack(
        "<IiiHHIIiiII",
        40,            # biSize
        size,          # biWidth
        size * 2,      # biHeight (XOR + AND)
        1,             # biPlanes
        32,            # biBitCount
        0,             # biCompression = BI_RGB
        len(xor) + len(mask),
        0, 0, 0, 0,
    )
    return header + bytes(xor) + bytes(mask)


def write_ico(path):
    images = [(s, make_bmp_image(s)) for s in SIZES]
    header = struct.pack("<HHH", 0, 1, len(images))
    offset = 6 + 16 * len(images)
    entries = b""
    data = b""
    for s, img in images:
        w = 0 if s >= 256 else s  # ICO 中 256 用 0 表示
        entries += struct.pack("<BBBBHHII", w, w, 0, 0, 1, 32, len(img), offset)
        offset += len(img)
        data += img
    with open(path, "wb") as f:
        f.write(header + entries + data)


if __name__ == "__main__":
    os.makedirs(OUT_DIR, exist_ok=True)
    for name in ("icon.ico", "tray.ico"):
        write_ico(os.path.join(OUT_DIR, name))
    print("Generated BMP-format ICO:", OUT_DIR)
