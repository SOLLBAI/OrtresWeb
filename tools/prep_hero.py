"""
Chuẩn bị ảnh nền cho hero "ảnh sống" (chạy 1 lần, hoặc khi đổi ảnh):

    python tools/prep_hero.py [thư_mục_xem_thử]

Đầu vào : tools/src/ref_cliff.webp   ảnh mẫu (có lưới chấm in sẵn)
Đầu ra  : public/assets/img/   (trang chỉ dùng hero_fg + hero_m1..3; hero_lo / hero_hi không dùng)
          hero_fg.jpg   ảnh sạch đã lọc lưới chấm  -> lớp trước (vách + người)
          hero_lo.jpg   lớp sau (đã lấp chỗ vách/người), làm mờ theo phối cảnh
          hero_hi.jpg   chi tiết lớp sau  = lớp sau - bản mờ + 0.5  (phần này "chạy" như video)
          hero_m1.png   R: alpha lớp trước  G: mặt nước  B: bầu trời
          hero_m2.png   R: khoảng cách thật trên mặt biển tới đá ngoài biển + cụm đá xa (m ÷ 60, lớp sau)
                               G: vạt áo bay   B: khoảng cách tới chân vách (m ÷ 60, lớp trước – không tính người)
          hero_m3.png   R / B: "toạ độ đỉnh sóng" của điểm đá / vách gần nhất (lúc con sóng lừng đập vào đó)
                               G: điểm đá cao hơn mép nước dưới chân nó bao nhiêu (px ảnh ÷ 128) → sóng dâng ngập đá
(PNG không dùng kênh alpha: trình duyệt nhân sẵn alpha khi giải mã → mất dữ liệu ở chỗ alpha = 0)

Toạ độ đường viền là toạ độ điểm ảnh của ảnh mẫu 1344x756. Đổi ảnh khác thì phải dò lại.
"""
import sys
from pathlib import Path
import numpy as np
import cv2

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / 'tools' / 'src' / 'ref_cliff.webp'
OUT = ROOT / 'public' / 'assets' / 'img'
DBG = Path(sys.argv[1]) if len(sys.argv) > 1 else None

HOR = 381.5                     # đường chân trời (y)
CLIFF = [(446,760),(452,756),(470,735),(500,712),(530,676),(540,665),(570,660),(590,659),(610,662),(625,672),(640,660),
 (650,650),(660,606),(670,600),(700,602),(712,595),(725,580),(730,565),(750,559),(780,557),(800,560),(820,557),(840,540),
 (850,530),(870,525),(890,527),(910,530),(940,530),(980,532),(1020,540),(1040,545),(1060,552),(1100,560),(1160,567),
 (1200,575),(1230,580),(1260,570),(1280,560),(1310,550),(1344,540),(1350,540),(1350,760)]
PERSON = [(912,284),(930,284),(940,300),(944,318),(952,330),(955,360),(960,395),(985,413),(1006,428),(1004,448),(978,457),
 (957,472),(946,472),(945,530),(936,538),(899,538),(897,470),(887,456),(885,420),(887,380),(891,340),(895,325),(904,318),(902,300)]
PERSON_CORE = [[(910,292),(926,292),(926,312),(910,312)], [(902,335),(938,335),(940,440),(900,440)],
               [(907,470),(916,470),(916,525),(907,525)], [(925,470),(935,470),(935,525),(925,525)]]
STACK = [(1140,470),(1160,455),(1180,435),(1200,430),(1230,423),(1240,413),(1260,403),(1290,383),(1305,368),(1330,365),
 (1350,368),(1350,560),(1140,560)]
SEA_ROCKS = [[(268,590),(272,578),(282,571),(292,566),(298,556),(308,548),(320,544),(333,546),(343,551),(350,560),(353,575),(356,590)],
             [(64,700),(66,690),(75,679),(88,663),(100,651),(115,649),(132,654),(145,662),(152,672),(156,686),(152,700)]]
WATERMARK = (1225, 636, 30)     # logo ✦ ở góc (x, y, bán kính) – vá bằng vân đá bên cạnh
PERSON_LUM = (70, 105, 528)     # mép người: sáng (0-255) dưới 70 giữ, trên 105 bỏ; chỉ xét phía trên y = 528 (chân)


def descreen(img):
    """Lọc lưới chấm in sẵn (bước ~3.9px, xoay ~40°) bằng notch filter trên phổ Fourier."""
    H, W, _ = img.shape
    fy = np.fft.fftfreq(H)[:, None]; fx = np.fft.fftfreq(W)[None, :]
    f1 = np.array([.1997, -.1577]); f2 = np.array([.1640, .1979])
    M = np.ones((H, W))
    for p in (f1, f2, f1 + f2, f1 - f2, 2 * f1, 2 * f2):
        for s in (1, -1):
            M *= 1 - np.exp(-((fy - s * p[0]) ** 2 + (fx - s * p[1]) ** 2) / (2 * .033 ** 2))
    M *= np.clip(1 - (np.hypot(fy, fx) - .29) / .08, 0, 1)
    out = np.stack([np.real(np.fft.ifft2(np.fft.fft2(img[..., c]) * M)) for c in range(3)], -1)
    return np.clip(out, 0, 1)


def poly_mask(shape, pts):
    m = np.zeros(shape, np.uint8)
    cv2.fillPoly(m, [np.array(pts, np.int32)], 1)
    return m


def disk(r):
    return cv2.getStructuringElement(cv2.MORPH_ELLIPSE, (2 * r + 1, 2 * r + 1))


def segment_foreground(img8, H, W):
    """Vách đá + người bằng GrabCut, khởi tạo từ đường viền dò tay (sai số ±10px được tự chỉnh)."""
    cliff = poly_mask((H, W), CLIFF); person = poly_mask((H, W), PERSON)
    core = np.zeros((H, W), np.uint8)
    for c in PERSON_CORE: core |= poly_mask((H, W), c)
    m = np.full((H, W), cv2.GC_BGD, np.uint8)
    for region, band in ((cliff, 10), (person, 7)):
        outer = cv2.dilate(region, disk(band)); inner = cv2.erode(region, disk(band))
        m[(outer == 1) & (region == 0)] = cv2.GC_PR_BGD
        m[(region == 1) & (inner == 0)] = cv2.GC_PR_FGD
        m[inner == 1] = cv2.GC_FGD
    m[core == 1] = cv2.GC_FGD
    bgd, fgd = np.zeros((1, 65)), np.zeros((1, 65))
    cv2.grabCut(img8, m, None, bgd, fgd, 8, cv2.GC_INIT_WITH_MASK)
    fg = ((m == cv2.GC_FGD) | (m == cv2.GC_PR_FGD)).astype(np.uint8)
    fg = cv2.morphologyEx(fg, cv2.MORPH_OPEN, disk(1)); fg = cv2.morphologyEx(fg, cv2.MORPH_CLOSE, disk(2))
    n, lab = cv2.connectedComponents(fg)                    # chỉ giữ mảng dính với vách / người
    keep = set(np.unique(lab[(cv2.erode(cliff, disk(10)) == 1) | (core == 1)])) - {0}
    fg = np.isin(lab, list(keep)).astype(np.uint8)
    person_m = fg & cv2.dilate(person, disk(3)) & (np.arange(H)[:, None] < 536).astype(np.uint8)
    return fg, person_m


def mirror_fill(img, invalid):
    """Lấp chỗ bị che: soi gương qua điểm mép gần nhất (mép dọc → soi ngang, mép ngang → soi dọc),
    nên vân sóng / mây ngay sát mép được nối tiếp tự nhiên. Chỗ sâu bên trong không bao giờ lộ ra."""
    H, W = invalid.shape
    _, lab = cv2.distanceTransformWithLabels(invalid.astype(np.uint8), cv2.DIST_L2, 5,
                                             labelType=cv2.DIST_LABEL_PIXEL)
    zy, zx = np.nonzero(~invalid)                           # nhãn k ↔ điểm hợp lệ thứ k (theo thứ tự quét)
    ys, xs = np.nonzero(invalid)
    k = lab[ys, xs] - 1
    by, bx = zy[k].astype(np.float32), zx[k].astype(np.float32)
    dy, dx = by - ys, bx - xs
    n = np.maximum(np.hypot(dx, dy), 1e-3)
    sy = np.rint(by + dy + dy / n).astype(int); sx = np.rint(bx + dx + dx / n).astype(int)
    ok = (sy >= 0) & (sy < H) & (sx >= 0) & (sx < W)
    ok[ok] &= ~invalid[sy[ok], sx[ok]]
    out = img.copy()
    out[ys[ok], xs[ok]] = img[sy[ok], sx[ok]]
    out[ys[~ok], xs[~ok]] = img[by[~ok].astype(int), bx[~ok].astype(int)]
    sm = cv2.GaussianBlur(out, (0, 0), .9)
    w = cv2.GaussianBlur(invalid.astype(np.float32), (0, 0), 1.2)[..., None]
    return out * (1 - w) + sm * w


def class_lowpass(img, classes, sig_of_row, levels=(1, 1.6, 2.5, 4, 6, 9, 13, 18)):
    """Làm mờ theo phối cảnh (xa: ít, gần: nhiều), mỗi vùng (biển / trời / đá) mờ riêng để không lem."""
    H = img.shape[0]
    blurred = []
    for s in levels:
        acc = np.zeros_like(img)
        for m in classes:
            mf = m.astype(np.float32)
            num = cv2.GaussianBlur(img * mf[..., None], (0, 0), s)
            den = cv2.GaussianBlur(mf, (0, 0), s)[..., None]
            acc += np.where(den > 1e-3, num / np.maximum(den, 1e-3), img) * mf[..., None]
        blurred.append(acc)
    out = np.zeros_like(img)
    sig = np.clip(sig_of_row(np.arange(H)), levels[0], levels[-1])
    for y in range(H):
        k = np.searchsorted(levels, sig[y]) - 1; k = int(np.clip(k, 0, len(levels) - 2))
        t = (sig[y] - levels[k]) / (levels[k + 1] - levels[k])
        out[y] = blurred[k][y] * (1 - t) + blurred[k + 1][y] * t
    return out


def save_jpg(path, rgb, q=93):
    cv2.imwrite(str(path), cv2.cvtColor((np.clip(rgb, 0, 1) * 255 + .5).astype(np.uint8), cv2.COLOR_RGB2BGR),
                [cv2.IMWRITE_JPEG_QUALITY, q, cv2.IMWRITE_JPEG_SAMPLING_FACTOR, cv2.IMWRITE_JPEG_SAMPLING_FACTOR_444])


def save_rgb(path, chans):
    a = np.stack([(np.clip(c, 0, 1) * 255 + .5).astype(np.uint8) for c in chans], -1)
    cv2.imwrite(str(path), cv2.cvtColor(a, cv2.COLOR_RGB2BGR))


# ---- bọt sóng quanh đá / vách. Cần khoảng cách THẬT trên mặt biển, không phải khoảng cách trên ảnh: mặt biển bị
# phối cảnh ép dẹt theo chiều sâu (càng xa ép càng mạnh) → vùng bọt trên ảnh phải dẹt ngang như ảnh gốc, không thành
# quầng tròn quanh đá. Dựng mặt biển nhìn từ trên xuống (lưới đều, đơn vị = độ cao máy quay ~30 m), vẽ chân đá / vách
# lên đó, đo khoảng cách rồi chiếu ngược về từng điểm ảnh. Kèm "toạ độ đỉnh sóng" s = DRV_DIR·w của điểm chân đá gần
# nhất → shader biết lúc nào con sóng lừng đập vào đó (bọt dạt ra từ chỗ đó).
FOC, CXI = 1430., 672.                                               # tiêu cự, tâm ảnh (px) – khớp index.html
DRV_DIR = (np.sin(np.radians(13.)), -np.cos(np.radians(13.)))        # hướng con sóng lừng WV[DRV] trong index.html
D_MAX, S_OFF, S_RNG = 60., 16.5, 16.                                 # mã hoá: d (m) / 60 ; (s + 16.5) / 16
GX, GZ, GC = (-8., 12.), (2.5, 22.), .008                            # lưới mặt biển: X, Z (đơn vị), cỡ ô


def to_world(x, y):
    z = FOC / (y - HOR)
    return (x - CXI) * z / FOC, z


def rock_feet(solid):
    """Chân từng tảng đá: mép dưới bóng đá trên ảnh = mép nước phía trước; kéo ra sau (ra xa) một đoạn ~0,8 bề ngang
    tảng đá, bo tròn. Tảng chạm mép phải ảnh là mũi đất chạy ra ngoài khung → kéo dài sang phải."""
    n, lab, st, _ = cv2.connectedComponentsWithStats(solid.astype(np.uint8), 8)
    polys = []
    for i in range(1, n):
        x0, w = st[i][0], st[i][2]
        cols = [(c, np.nonzero(lab[:, c] == i)[0]) for c in range(x0, x0 + w)]
        front = np.array([to_world(c + .5, ys.max() + 1.) for c, ys in cols if len(ys)])
        depth = max(.8 * (front[:, 0].max() - front[:, 0].min()), .03)
        t = np.linspace(-1, 1, len(front))
        back = front + np.stack([0 * t, depth * np.sqrt(np.clip(1 - t * t, .05, 1))], -1)
        polys.append(np.concatenate([front, back[::-1]]))
        if x0 + w >= solid.shape[1] - 1:
            xr, zr = front[-1]
            polys.append(np.array([[xr, zr], [GX[1], zr], [GX[1], zr + depth], [xr, zr + depth]]))
    return polys


def cliff_feet(cliff):
    """Vách: mỗi hàng ảnh, mép trái của vách giáp nước ≈ mép nước ở độ sâu đó; vách chiếm hết phía phải.
    Dưới mép ảnh (gần máy quay hơn) kéo dài theo hướng mép vách."""
    pts = np.array([to_world(np.nonzero(r)[0].min(), y + .5) for y, r in enumerate(cliff) if y > HOR + 1 and r.any()])
    a = np.polyfit(pts[-40:, 1], pts[-40:, 0], 1)
    zs = np.linspace(GZ[0], pts[-1, 1], 20, endpoint=False)[::-1]
    edge = np.concatenate([pts, np.stack([np.polyval(a, zs), zs], -1)])
    return [np.concatenate([edge, [[GX[1], edge[-1, 1]], [GX[1], edge[0, 1]]]])]


def rock_base(solid):
    """Mỗi điểm đá còn cao hơn mép nước dưới chân nó bao nhiêu px ảnh (mép dưới tảng đá ở cùng cột) → shader biết
    con sóng dâng lên ngập tới đâu trên đá. Mã hoá ÷ 128 (cao hơn thì sóng không bao giờ tới)."""
    n, lab = cv2.connectedComponents(solid.astype(np.uint8), connectivity=8)
    H, W = solid.shape
    yc = np.arange(H, dtype=np.float32)[:, None] + .5
    out = np.zeros((H, W), np.float32)
    for i in range(1, n):
        m = lab == i
        bot = (H - np.argmax(m[::-1], 0)).astype(np.float32)           # hàng dưới cùng của tảng đá ở mỗi cột + 1
        out = np.where(m, bot[None, :] - yc, out)
    return np.clip(out / 128, 0, 1)


def shore_map(polys, H, W):
    """-> (khoảng cách ÷ D_MAX, toạ độ đỉnh sóng đã mã hoá) cho từng điểm ảnh mặt biển"""
    gw, gh = int((GX[1] - GX[0]) / GC) + 1, int((GZ[1] - GZ[0]) / GC) + 1
    grid = np.ones((gh, gw), np.uint8)
    for p in polys:
        q = np.round(np.stack([(p[:, 0] - GX[0]) / GC, (p[:, 1] - GZ[0]) / GC], -1) * 16).astype(np.int32)
        cv2.fillPoly(grid, [q], 0, cv2.LINE_8, 4)
    dist, lab = cv2.distanceTransformWithLabels(grid, cv2.DIST_L2, 5, labelType=cv2.DIST_LABEL_PIXEL)
    zi, xi = np.nonzero(grid == 0)
    lut = np.zeros((lab.max() + 1, 2), np.float32)
    lut[lab[zi, xi]] = np.stack([GX[0] + xi * GC, GZ[0] + zi * GC], -1)
    near = lut[lab]
    s = (near[..., 0] * DRV_DIR[0] + near[..., 1] * DRV_DIR[1]).astype(np.float32)
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)
    z = FOC / np.maximum(yy + .5 - HOR, .4)
    mx, mz = (((xx + .5 - CXI) * z / FOC - GX[0]) / GC).astype(np.float32), ((z - GZ[0]) / GC).astype(np.float32)
    d_i = cv2.remap((dist * GC).astype(np.float32), mx, mz, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    s_i = cv2.remap(s, mx, mz, cv2.INTER_LINEAR, borderMode=cv2.BORDER_REPLICATE)
    sea = yy + .5 > HOR + 1
    return np.where(sea, np.clip(d_i * 30 / D_MAX, 0, 1), 1), np.where(sea, np.clip((s_i + S_OFF) / S_RNG, 0, 1), 0)


def main():
    bgr = cv2.imread(str(SRC), cv2.IMREAD_COLOR)
    img = descreen(cv2.cvtColor(bgr, cv2.COLOR_BGR2RGB).astype(np.float64) / 255).astype(np.float32)
    H, W, _ = img.shape
    yy, xx = np.mgrid[0:H, 0:W].astype(np.float32)

    # vá logo ở góc bằng vân đá bên trái nó
    wx, wy, wr = WATERMARK
    w = np.clip((wr - np.hypot(xx - wx, yy - wy)) / 8, 0, 1)[..., None]
    img = img * (1 - w) + np.roll(img, 95, axis=1) * w

    img8 = cv2.cvtColor((img * 255 + .5).astype(np.uint8), cv2.COLOR_RGB2BGR)
    fg, person = segment_foreground(img8, H, W)
    lum = img @ np.array([.299, .587, .114], np.float32)
    lum_b = cv2.GaussianBlur(lum, (0, 0), 1.6)

    # đá ngoài biển + cụm đá xa bên phải
    rocks = np.zeros((H, W), np.uint8)
    for poly in SEA_ROCKS:                                   # GrabCut trong khung nhỏ quanh từng tảng
        pa = np.array(poly); x0, y0 = pa.min(0) - 14; x1, y1 = pa.max(0) + 14
        roi = img8[y0:y1, x0:x1]; pm = poly_mask((y1 - y0, x1 - x0), pa - [x0, y0])
        m = np.full(pm.shape, cv2.GC_BGD, np.uint8)
        m[cv2.dilate(pm, disk(4)) == 1] = cv2.GC_PR_BGD; m[pm == 1] = cv2.GC_PR_FGD; m[cv2.erode(pm, disk(4)) == 1] = cv2.GC_FGD
        cv2.grabCut(roi, m, None, np.zeros((1, 65)), np.zeros((1, 65)), 6, cv2.GC_INIT_WITH_MASK)
        rocks[y0:y1, x0:x1] |= cv2.morphologyEx(((m == 1) | (m == 3)).astype(np.uint8), cv2.MORPH_OPEN, disk(1))
    stack = poly_mask((H, W), STACK) & (lum_b < .30).astype(np.uint8) & (1 - fg)
    stack = cv2.morphologyEx(stack, cv2.MORPH_OPEN, disk(2))
    stack = cv2.morphologyEx(stack, cv2.MORPH_CLOSE, disk(3))

    below = (yy > HOR + .5).astype(np.uint8)
    hidden = cv2.dilate(fg, disk(3))
    water = below & (1 - hidden) & (1 - rocks) & (1 - stack)
    sky = (1 - below) & (1 - hidden) & (1 - stack)
    other = 1 - np.clip(water + sky, 0, 1)

    # lớp sau: lấp chỗ vách + người
    bg = mirror_fill(img, hidden.astype(bool))
    water_f, sky_f = water.copy(), sky.copy()               # vùng bị che cũng coi là nước / trời
    water_f[(hidden == 1) & (below == 1)] = 1; sky_f[(hidden == 1) & (below == 0)] = 1
    other_f = 1 - np.clip(water_f + sky_f, 0, 1)
    sig = lambda y: np.where(y < HOR, 1.3 + (HOR - y) * .032, 1.3 + (y - HOR) * .036)
    lo = class_lowpass(bg, [water_f, sky_f, other_f], sig)
    hi = bg - lo + .5

    # bọt sóng quanh đá / vách. Tách 2 bộ vì đá ngoài biển trôi theo lớp sau, vách theo lớp trước (parallax khác
    # nhau); bỏ người (đỉnh vách thấp nhất y = 525) để bọt không ôm quanh chân người
    d_bg, s_bg = shore_map(rock_feet(np.clip(rocks + stack, 0, 1)), H, W)
    d_fg, s_fg = shore_map(cliff_feet(fg * (yy >= 524)), H, W)

    # vạt áo bay: mạnh dần về phía đuôi áo bên phải, mép dưới gấu áo bay nhẹ
    coat = person * np.clip((xx - 938) / 55, 0, 1) * np.clip((yy - 384) / 22, 0, 1) * np.clip((482 - yy) / 12, 0, 1)
    hem = person * np.clip((yy - 438) / 22, 0, 1) * np.clip((474 - yy) / 6, 0, 1) * np.clip((960 - xx) / 40, 0, 1) * .45
    coat = cv2.GaussianBlur(np.maximum(coat, hem).astype(np.float32), (0, 0), 2.5) * cv2.dilate(person, disk(6))

    alpha = cv2.GaussianBlur(fg.astype(np.float32), (0, 0), .7)
    # Người tối hơn hẳn trời / biển / bọt sóng phía sau → gọt mép người theo độ sáng. GrabCut hay dính
    # mảng trời cạnh đầu, mép biển ở vạt áo và bọt sóng giữa hai chân; trên nền đen các mảng sáng này lộ rõ.
    # (Chỉ gọt bớt, không nới: phần nền tối còn dính lại thì trên nền đen cũng không thấy.)
    zone = person * (yy < PERSON_LUM[2]).astype(np.uint8)
    zone = cv2.GaussianBlur(cv2.dilate(zone, disk(2)).astype(np.float32), (0, 0), 1.2)
    lum8 = cv2.GaussianBlur(lum, (0, 0), .7) * 255
    dark = np.clip((PERSON_LUM[1] - lum8) / (PERSON_LUM[1] - PERSON_LUM[0]), 0, 1)
    alpha = alpha * (1 - zone) + np.minimum(alpha, dark) * zone
    OUT.mkdir(exist_ok=True)
    save_jpg(OUT / 'hero_fg.jpg', img)
    save_jpg(OUT / 'hero_lo.jpg', lo)
    save_jpg(OUT / 'hero_hi.jpg', hi)
    blur = lambda m, s=.8: cv2.GaussianBlur(m.astype(np.float32), (0, 0), s)
    water_s = water_f & (1 - rocks) & (1 - stack)
    save_rgb(OUT / 'hero_m1.png', [alpha, blur(water_s), blur(sky_f)])
    save_rgb(OUT / 'hero_m2.png', [d_bg, coat, d_fg])
    save_rgb(OUT / 'hero_m3.png', [s_bg, rock_base(np.clip(rocks + stack, 0, 1)), s_fg])
    print('size', W, H, '| fg px', int(fg.sum()), '| person px', int(person.sum()), '| rocks px', int(rocks.sum()),
          '| stack px', int(stack.sum()))

    if DBG:
        DBG.mkdir(parents=True, exist_ok=True)
        ov = img.copy()
        ov[fg == 1] = ov[fg == 1] * .5 + np.array([1, 0, 0]) * .5
        ov[rocks == 1] = ov[rocks == 1] * .4 + np.array([1, 1, 0]) * .6
        ov[stack == 1] = ov[stack == 1] * .5 + np.array([1, 0, 1]) * .5
        ov[water == 1] = ov[water == 1] * .8 + np.array([0, .4, 1]) * .2
        save_jpg(DBG / 'dbg_masks.jpg', ov)
        save_jpg(DBG / 'dbg_bg.jpg', bg)
        save_jpg(DBG / 'dbg_lo.jpg', lo)
        save_jpg(DBG / 'dbg_hi.jpg', (hi - .5) * 3 + .5)
        save_jpg(DBG / 'dbg_m2.jpg', np.stack([np.exp(-d_bg * 6), coat, np.exp(-d_fg * 6)], -1))
        save_jpg(DBG / 'dbg_coat.jpg', np.stack([coat, alpha * .5, person * .5], -1))


if __name__ == '__main__':
    main()
