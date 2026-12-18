import numpy as np, math, sys
from PIL import Image, ImageFilter

rng = np.random.default_rng(7)
S = 2048  # work size, downsampled at the end

def grid(n):
    y, x = np.mgrid[0:n, 0:n].astype(np.float32)
    c = (n - 1) / 2
    return x - c, y - c

def blur(a, r):
    im = Image.fromarray(np.clip(a * 255, 0, 255).astype(np.uint8))
    return np.asarray(im.filter(ImageFilter.GaussianBlur(r))).astype(np.float32) / 255

def smooth_noise(n, scale, seed):
    g = np.random.default_rng(seed).random((max(2, n // scale),) * 2).astype(np.float32)
    im = Image.fromarray((g * 255).astype(np.uint8)).resize((n, n), Image.BICUBIC)
    return np.asarray(im).astype(np.float32) / 255

def ring(r, r0, r1, aa=1.5):
    return np.clip((r - r0) / aa + .5, 0, 1) * np.clip((r1 - r) / aa + .5, 0, 1)

def disk(r, r1, aa=1.5):
    return np.clip((r1 - r) / aa + .5, 0, 1)

def over(dst_rgb, dst_a, rgb, a):
    a = a[..., None]
    out_a = a[..., 0] + dst_a * (1 - a[..., 0])
    out = (rgb * a + dst_rgb * dst_a[..., None] * (1 - a)) / np.maximum(out_a[..., None], 1e-6)
    return out, out_a

def lens_layer(R):
    """Returns RGBA (float) of aura + lens + eye on transparent, lens outer radius R (in S px)."""
    x, y = grid(S)
    r = np.hypot(x, y)
    th = np.arctan2(y, x)
    rgb = np.zeros((S, S, 3), np.float32)
    a = np.zeros((S, S), np.float32)

    # --- red aura: soft glow with wispy, uneven flames
    n1 = smooth_noise(S, 64, 1); n2 = smooth_noise(S, 16, 2)
    wisp = 0.55 + 0.45 * (0.6 * n1 + 0.4 * n2)
    glow = np.exp(-np.maximum(r - R * 0.92, 0) / (R * 0.22)) * wisp
    glow += 0.5 * np.exp(-np.maximum(r - R, 0) / (R * 0.08))
    glow = np.clip(glow, 0, 1) * disk(r, R * 1.75, R * 0.4)
    glow = blur(glow, S * 0.006)
    aura_rgb = np.stack([np.full_like(r, .85), np.full_like(r, .03), np.full_like(r, .02)], -1)
    aura_rgb[..., 0] += 0.15 * glow  # hotter near rim
    aura_rgb[..., 1] += 0.12 * glow ** 3
    rgb, a = over(rgb, a, aura_rgb, glow * 0.95)

    # --- outer barrel: dark gunmetal with knurling and top-left light
    light = np.cos(th - (-2.3)) * 0.5 + 0.5  # light from upper-left
    knurl = 0.5 + 0.5 * np.sign(np.sin(th * 120))
    barrel = ring(r, R * 0.80, R)
    base = 0.07 + 0.10 * light
    tex = np.where(r > R * 0.90, base * (0.75 + 0.35 * knurl), base)
    col = np.stack([tex * 1.05, tex * 0.95, tex * 0.97], -1)
    # rim highlight
    rim = ring(r, R * 0.985, R) * (0.25 + 0.5 * light)
    col += rim[..., None] * np.array([.9, .5, .5])
    rgb, a = over(rgb, a, col, barrel)

    # thin red ring (like a lens marking)
    red_line = ring(r, R * 0.845, R * 0.858)
    rgb, a = over(rgb, a, np.broadcast_to(np.array([.9, .05, .04], np.float32), rgb.shape), red_line * .95)
    # inner bevel step
    bevel = ring(r, R * 0.74, R * 0.80)
    bcol = 0.03 + 0.12 * (np.cos(th - 0.8) * .5 + .5)
    rgb, a = over(rgb, a, np.stack([bcol, bcol * .9, bcol * .9], -1), bevel)

    # --- glass: deep black with red inner light
    G = R * 0.74
    glass = disk(r, G)
    gl = np.clip(1 - r / G, 0, 1)
    gcol = np.stack([0.02 + 0.30 * gl ** 2.2, 0.0 + 0.02 * gl ** 3, 0.01 + 0.02 * gl ** 3], -1)
    rgb, a = over(rgb, a, gcol, glass)

    # --- eye inside the glass
    E = G * 0.62  # iris radius
    ey = y / 1.0
    iris = disk(r, E, 2)
    # radial fibres
    fib = smooth_noise(S, 8, 5)
    fibres = 0.5 + 0.5 * np.sin(th * 90 + 6 * fib) * (0.6 + 0.4 * fib)
    t = np.clip(r / E, 0, 1)
    ir = 1.0 - 0.50 * t + 0.10 * fibres
    ig = 0.42 * (1 - t) ** 3 + 0.06 * fibres * (1 - t)
    ib = 0.02 + 0.02 * fibres
    # dark limbal ring
    limb = np.clip((t - 0.78) / 0.22, 0, 1) ** 1.5
    icol = np.stack([ir, ig, ib], -1) * (1 - 0.85 * limb)[..., None]
    rgb, a = over(rgb, a, np.clip(icol, 0, 1), iris)
    # vertical slit pupil (ellipse)
    pw, ph = E * 0.17, E * 0.80
    pr = np.hypot(x / pw, y / ph)
    pupil = np.clip((1 - pr) * pw / 2 + .5, 0, 1)
    halo = blur(np.clip(1.25 - np.hypot(x / (pw * 1.8), y / (ph * 1.05)), 0, 1) * iris, S * 0.004)
    rgb, a = over(rgb, a, np.broadcast_to(np.array([.25, 0, 0], np.float32), rgb.shape), halo * .8)
    rgb, a = over(rgb, a, np.zeros_like(rgb), pupil)

    # glass vignette back over iris edges (makes it sit "behind" the glass)
    edge = np.clip((r - G * 0.80) / (G * 0.20), 0, 1) ** 1.5 * glass
    rgb, a = over(rgb, a, np.zeros_like(rgb), edge * 0.85)

    # --- reflections on the glass
    refl = np.zeros_like(r)
    # curved arc top-left
    arc = ring(r, G * 0.80, G * 0.88, 6) * np.clip(np.cos(th + 2.25) * 3 - 1.6, 0, 1)
    refl += arc * 0.55
    # small hot spot
    hs = np.exp(-((x + G * 0.38) ** 2 + (y + G * 0.40) ** 2) / (2 * (G * 0.07) ** 2))
    refl += hs * 0.85
    hs2 = np.exp(-((x - G * 0.33) ** 2 + (y - G * 0.42) ** 2) / (2 * (G * 0.035) ** 2))
    refl += hs2 * 0.35
    refl = blur(np.clip(refl, 0, 1), S * 0.002) * glass
    rgb = rgb + refl[..., None] * np.array([1, .92, .92]) * (1 - rgb)

    # fine grain everywhere it's opaque
    grain = (rng.random((S, S)).astype(np.float32) - .5) * 0.035
    rgb = np.clip(rgb + grain[..., None] * (a > 0.5)[..., None], 0, 1)
    return rgb, a

def background():
    x, y = grid(S)
    r = np.hypot(x, y) / (S / 2)
    v = np.clip(1 - r, 0, 1)
    col = np.stack([0.035 + 0.09 * v ** 2, 0.008 + 0.01 * v, 0.01 + 0.01 * v], -1)
    col += ((rng.random((S, S)).astype(np.float32) - .5) * 0.02)[..., None]
    return np.clip(col, 0, 1)

def to_img(rgb, a=None, size=1024):
    arr = rgb if a is None else np.concatenate([rgb, a[..., None]], -1)
    mode = 'RGB' if a is None else 'RGBA'
    im = Image.fromarray(np.clip(arr * 255 + .5, 0, 255).astype(np.uint8), mode)
    return im.resize((size, size), Image.LANCZOS)

out = sys.argv[1]
bg = background()
# Full icon (legacy / iOS / Play listing): lens fills ~78%
rgb, a = lens_layer(S * 0.39)
full = bg * (1 - a[..., None]) + rgb * a[..., None]
to_img(full).save(f'{out}/icon.png')
to_img(full, size=48).save(f'{out}/favicon.png')
# Adaptive: foreground within the 66/108 safe circle (radius 0.305*S); lens R = 0.29*S
rgb, a = lens_layer(S * 0.245)
to_img(rgb, a).save(f'{out}/android-icon-foreground.png')
to_img(bg).save(f'{out}/android-icon-background.png')
# preview of adaptive composited in a circle mask (launcher look)
comp = bg * (1 - a[..., None]) + rgb * a[..., None]
x, y = grid(S)
# launchers show the central 72/108 of the layer
crop = int(S * 18 / 108)
pv = to_img(comp, size=S).crop((crop, crop, S - crop, S - crop)).resize((512, 512), Image.LANCZOS)
m = Image.new('L', (512, 512), 0)
from PIL import ImageDraw
ImageDraw.Draw(m).ellipse((0, 0, 511, 511), fill=255)
circ = Image.new('RGBA', (512, 512), (0, 0, 0, 0)); circ.paste(pv, (0, 0), m)
circ.save(f'{out}/_preview_adaptive_circle.png')
# Monochrome: white silhouette of the lens + eye
r = np.hypot(x, y); R = S * 0.245; G = R * 0.74; E = G * 0.62
mono = ring(r, R * 0.80, R, 3) + ring(r, G * 0.0, 0, 1)
mono = np.clip(ring(r, R * 0.80, R, 3) + ring(r, E * 0.88, E, 3), 0, 1)
pw, ph = E * 0.17, E * 0.80
mono = np.clip(mono + np.clip((1 - np.hypot(x / pw, y / ph)) * pw / 3 + .5, 0, 1), 0, 1)
to_img(np.ones((S, S, 3), np.float32), mono, 432).save(f'{out}/android-icon-monochrome.png')
# Splash: lens + aura on transparent
rgb, a = lens_layer(S * 0.30)
to_img(rgb, a).save(f'{out}/splash-icon.png')
