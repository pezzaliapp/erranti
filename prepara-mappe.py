#!/usr/bin/env python3
"""Prepara le mappe in mappe/ dagli originali NASA/USGS scaricati nella cartella indicata.
Uso: python3 prepara-mappe.py cartella [nomi,separati,da,virgole]   (serve Pillow e numpy)"""
import sys, os, numpy as np
from concurrent.futures import ProcessPoolExecutor
from PIL import Image
D = sys.argv[1]; O = "mappe"; os.makedirs(O, exist_ok=True); Image.MAX_IMAGE_PIXELS = None
def apri(n, w=4096, modo="RGB"): return np.asarray(Image.open(f"{D}/{n}").convert(modo).resize((w, w // 2), Image.LANCZOS), np.float32) / 255
def salva(a, n, q=86): Image.fromarray((np.clip(a, 0, 1) * 255 + .5).astype(np.uint8)).save(f"{O}/{n}.jpg", quality=q, subsampling=0 if n.endswith("-b") else 2, optimize=True, progressive=True)
def sfoca(a, r):  # sfocatura che gira attorno al bordo est-ovest
    k = max(1, round(((4 * r * r + 1) ** .5 - 1) / 2)); b = a.astype(np.float64)  # tre medie mobili di fila valgono quasi una gaussiana
    for asse, modo in ((0, "edge"), (1, "wrap")):
        for _ in range(3):
            pad = [(0, 0), (0, 0)]; pad[asse] = (k + 1, k); c = np.cumsum(np.pad(b, pad, modo), asse); n = c.shape[asse]
            b = (np.take(c, range(2 * k + 1, n), asse) - np.take(c, range(0, n - 2 * k - 1), asse)) / (2 * k + 1)
    return b.astype(np.float32)
def passo(x, a, b): t = np.clip((x - a) / (b - a), 0, 1); return t * t * (3 - 2 * t)
def riempi(g, buone):  # zone mai fotografate: prolunga in modo sfumato i toni vicini
    m = 1 - np.clip(sfoca(1 - buone.astype(np.float32), 4) * 4, 0, 1); num = np.zeros_like(g); den = np.zeros_like(g)
    for r in (6, 18, 50, 140, 330): k = .02 ** np.log10(r); num += sfoca(g * m, r) * k; den += sfoca(m, r) * k
    media = (g * m).sum() / m.sum(); f = (num + media * 1e-7) / (den + 1e-7)
    rng = np.random.default_rng(3); f *= 1 + sum(sfoca(rng.standard_normal(g.shape).astype(np.float32), r) * r * .1 for r in (2, 7, 20))
    return g * m + f * (1 - m)
def tinta(g, *stop):  # toni di grigio -> colori naturali approssimati
    c = np.array([[int(h[i:i + 2], 16) / 255 for i in (1, 3, 5)] for _, h in stop]); x = [s for s, _ in stop]; return np.stack([np.interp(g, x, c[:, i]) for i in range(3)], -1)
def tende(g, lo=1, hi=99): a, b = np.percentile(g, [lo, hi]); return np.clip((g - a) / (b - a), 0, 1)
def terra():
    piana, fondali = apri("g_terra.jpg"), apri("g_terra2.jpg"); mare = passo(sfoca(((piana.max(-1) < .16) & (piana[..., 2] > piana[..., 0] + .015)).astype(np.float32), 1), .35, .65)
    c = np.where(mare[..., None] > .5, piana * .5 + fondali * .5, piana); salva(c ** .92, "terra", 88)
    v = apri("g_nubi.jpg"); mi, lat = v.min(-1), np.abs(np.linspace(90, -90, 2048))[:, None]; sotto = np.maximum(sfoca(piana.min(-1), 2), .1)
    nubi = passo(mi, .26 + sotto * .75, .92) * (1 - passo(lat, 66, 80)) * (1 - passo(piana.min(-1), .6, .8)); n = apri("a_notte.jpg"); luci = passo(np.minimum(n[..., 0], n[..., 1]), .2, .8)
    salva(np.stack([nubi, luci, mare], -1), "terra-b", 70)
def luna():
    c = apri("s_luna2k.jpg"); w = apri("u_luna.jpg", modo="L"); lat = np.abs(np.linspace(90, -90, 2048))[:, None]; det = np.clip(w / (sfoca(w, 5) + .02), .55, 1.6); det = 1 + (det - 1) * (1 - passo(lat, 55, 75)) * .9
    salva((c * det[..., None]) ** 1.25 * .95, "luna", 82)
    h = sfoca(apri("s_lunaalt.jpg", 2048, "L"), 1.3); co = np.cos(np.radians(np.linspace(90, -90, 1024)))[:, None].clip(.15)
    gx = (np.roll(h, -1, 1) - np.roll(h, 1, 1)) / co; gy = np.zeros_like(h); gy[1:-1] = h[:-2] - h[2:]; salva(np.stack([.5 + gx * 6, .5 + gy * 6, h], -1), "luna-b", 84)
def marte():
    c = apri("u_marte.jpg"); m = apri("u_marte_alt.jpg", modo="L"); ok = c.max(-1) > .03; c = np.stack([riempi(c[..., i], ok) for i in range(3)], -1)
    om = np.clip(1 + (m - np.median(m)) * 1.1, .6, 1.4); c = c * om[..., None]; g = c.mean(-1, keepdims=True); c = g + (c - g) * 1.12; salva(c * np.array([1.2, 1.05, .9]), "marte", 84)
def semplice(n):
    W = 2048
    if n == "giove": return salva(apri("j_giove2.jpg", 3072) ** 1.08, n, 88)
    if n == "io": c = apri("u_io.jpg", W); return salva(c ** .85, n, 87)
    if n == "tritone":
        c = apri("u_tritone.jpg", W); ok = c.min(-1) < .985; g = riempi(c.mean(-1), ok); return salva(tinta(tende(g), (0, "#7d6a63"), (.5, "#bfa9a0"), (1, "#f3e7e0")), n)
    f = {"mercurio": "u_mercurio_bn", "europa": "u_europa", "ganimede": "u_ganimede", "callisto": "u_callisto", "plutone": "u_plutone", "caronte": "u_caronte"}[n]
    g = apri(f + ".jpg", W, "L"); ok = (g < .985) if n in ("plutone", "caronte") else (g > .03); g = tende(riempi(g, ok), .5, 99.7)
    T = {"mercurio": [(0, "#2e2a27"), (.4, "#7d746b"), (1, "#ddd3c6")], "europa": [(0, "#5a3a28"), (.45, "#b59a7e"), (.75, "#ddd2c0"), (1, "#f8f5ee")], "ganimede": [(0, "#2c2621"), (.45, "#857a6d"), (1, "#eee8dd")],
         "callisto": [(0, "#1f1a16"), (.45, "#6f6254"), (1, "#e2d8c8")], "plutone": [(0, "#2f1a12"), (.35, "#8a6248"), (.7, "#cdb097"), (1, "#f8f0e4")], "caronte": [(0, "#3b3634"), (.5, "#8d8884"), (1, "#dcd8d4")]}[n]
    salva(tinta(g, *T), n, 87)
GRIGI = {  # mondo: (file, larghezza, tinta)
  "mimas": ("v_mimas", 2048, [(0, "#45423f"), (.5, "#a19d98"), (1, "#f0eeea")]), "encelado": ("v_encelado", 4096, [(0, "#8397a3"), (.4, "#d3dee4"), (1, "#ffffff")]),
  "teti": ("v_teti", 2048, [(0, "#5d5a56"), (.5, "#bab6b0"), (1, "#faf8f5")]), "dione": ("v_dione", 2048, [(0, "#4b4844"), (.5, "#aaa59e"), (1, "#fbf9f6")]),
  "rea": ("v_rea", 2048, [(0, "#4b4743"), (.5, "#a49f98"), (1, "#f4f1ed")]), "giapeto": ("v_giapeto", 2048, [(0, "#17110d"), (.3, "#4a392c"), (.6, "#a39b90"), (1, "#f5f1ea")]),
  "titano": ("v_titano", 2048, [(0, "#8a5520"), (.5, "#c98a3c"), (1, "#efc67c")]), "cerere": ("v_cerere", 4096, [(0, "#1c1b1a"), (.45, "#686561"), (.8, "#a5a29d"), (1, "#ffffff")]),
  "fobos": ("v_fobos", 2048, [(0, "#2d2621"), (.5, "#7b6c60"), (1, "#c9b9a9")]), "deimos": ("v_deimos", 1024, [(0, "#4b4037"), (.5, "#9b8a78"), (1, "#ddcfbd")]),
  "miranda": ("j_ura5vuu2", 2048, [(0, "#3c3a38"), (.5, "#a19d99"), (1, "#f2f0ed")]), "ariel": ("j_ura1vuu2", 2048, [(0, "#4a4642"), (.5, "#ada79f"), (1, "#f8f5f0")]),
  "umbriel": ("j_ura2vuu2", 2048, [(0, "#2e2d2c"), (.5, "#6d6a67"), (1, "#d2cec9")]), "titania": ("j_ura3vuu2", 2048, [(0, "#403933"), (.5, "#978c82"), (1, "#eae2d9")]),
  "oberon": ("j_ura4vuu2", 2048, [(0, "#38302b"), (.5, "#8a7d73"), (1, "#ddd2c8")]) }
def luna_grigia(n):
    f, W, T = GRIGI[n]; g = apri(f + ".jpg", W, "L"); ok = g > .06 if f[0] == "j" else np.ones_like(g, bool); ok = sfoca(ok.astype(np.float32), 9) > .97; g = riempi(g, ok) if f[0] == "j" else g
    lo, hi = np.percentile(g[ok], [.4, 99.7]); salva(tinta(np.clip((g - lo) / (hi - lo), 0, 1), *T), n, 84 if W > 2048 else 86)
def hubble(n):  # Saturno, Urano, Nettuno: fasce e nubi vere di Hubble, colore riportato a quello visibile a occhio
    f, su, giu, tieni, T = {"saturno": ("h_saturno2024a", .03, .93, .5, [(0, "#a98f68"), (.35, "#d2b988"), (.7, "#ead8ac"), (1, "#f8efd2")]),
        "urano": ("h_urano", 0, .5, .35, [(0, "#a3d6db"), (.5, "#b9e3e4"), (1, "#dcf3f0")]), "nettuno": ("h_nettuno21", .33, 1, 1.1, [(0, "#7fb2d6"), (.45, "#a0cbe6"), (.75, "#c4e1f0"), (1, "#f7fcff")])}[n]
    a = np.asarray(Image.open(f"{D}/{f}.tif").convert("RGB").resize((2048, 1024), Image.LANCZOS), np.float32) / 255; g = a.mean(-1); y = np.arange(1024)
    ok = (a.min(-1) > .25) & ((y > su * 1024) & (y < giu * 1024))[:, None]; riga = np.array([np.median(g[k][ok[k]]) if ok[k].mean() > .9 else np.nan for k in y]); v = ~np.isnan(riga)
    riga = np.interp(y, y[v], riga[v]); riga = np.convolve(np.pad(riga, 4, "edge"), np.ones(9) / 9, "valid"); res = np.where(ok, g - riga[:, None], 0); col = np.median(res, 0) if n == "saturno" else 0
    res = (res - col) * passo(sfoca(ok.astype(np.float32), 8), .7, 1); lo, hi = np.percentile(riga, [14, 95] if n == "saturno" else [1, 99]); hi = hi + (.35 if n == "nettuno" else 0) * (hi - lo) + (.12 if n == "nettuno" else 0)
    salva(tinta(np.clip((riga[:, None] + res * tieni - lo) / (hi - lo), 0, 1), *T), n, 90)
def venere(): salva(apri("v_venere.jpg") * np.array([.98, .95, .95]), "venere", 82)
def anelli():
    """Striscia radiale da 72.000 a 141.000 km. Tre fasce: lato illuminato, lato in ombra, opacità."""
    import glob; W = 4096; km = 72000 + (np.arange(W) + .5) * 69000 / W; Image.MAX_IMAGE_PIXELS = None; fasce = []
    noti = [77870, 87500, 117570, 133589, 136774, 140220]  # Colombo, Maxwell, bordo B, Encke, bordo A, anello F
    for f, y, px in (("anelli-luce", 761, [1690, 3325, 8103, 10582, 11064, 11632]), ("anelli-ombra", 481, [960, 2467, 7256, 9798, 10305, 10905])):
        g = np.asarray(Image.open(f"{D}/{f}.jpg").convert("RGB"), np.float32)[y - 5:y + 6].mean(0); k0 = (px[1] - px[0]) / (noti[1] - noti[0]); X = np.interp(km, noti, px); X = np.where(km < noti[0], px[0] + (km - noti[0]) * k0, X)
        fasce.append(np.stack([np.interp(X, np.arange(len(g)), g[:, c]) for c in range(3)], -1))
    T = []
    for f in sorted(glob.glob(f"{D}/anelli-*.tab")):
        a = np.array([[float(x) for x in l.split(",")[:6]] for l in open(f) if l.count(",") > 5]); r, segnale, tau, mx = a[:, 0], a[:, 3], a[:, 4], a[:, 5]
        t = np.where(tau >= 0, tau, np.nan); v = ~np.isnan(t); T.append(np.interp(km, r[v], t[v]))
    tau = np.clip(np.median(T, 0), 0, 6); op = (1 - np.exp(-tau / .5)) * 255
    a = np.concatenate([np.repeat(x[None], 64, 0) for x in (*fasce, np.repeat(op[:, None], 3, 1))]); Image.fromarray(np.clip(a, 0, 255).astype(np.uint8)).save(f"{O}/saturno-a.jpg", quality=93, subsampling=0, optimize=True)
    for n, q in (("C", 82000), ("B", 105000), ("Cassini", 119000), ("A", 128000), ("Encke", 133589)): i = int((q - 72000) / 69000 * W); print(n, fasce[0][i].round(), fasce[1][i].round(), "opacita", op[i].round())
FUNZIONI = {"terra": terra, "luna": luna, "marte": marte, "venere": venere, "anelli": anelli}
def fai(n):
    FUNZIONI[n]() if n in FUNZIONI else luna_grigia(n) if n in GRIGI else hubble(n) if n in ("saturno", "urano", "nettuno") else semplice(n)
    if n == "anelli": return
    im = Image.open(f"{O}/{n}.jpg").resize((1024, 512), Image.LANCZOS)  # anteprima
    if n == "terra": a = np.asarray(im, np.float32); k = np.asarray(Image.open(f"{O}/terra-b.jpg").resize((1024, 512), Image.LANCZOS), np.float32)[..., :1] / 255; im = Image.fromarray((a * (1 - k) + 242 * k).astype(np.uint8))
    im.save(f"{O}/{n}-p.jpg", quality=80, optimize=True)
TUTTI = [*FUNZIONI, *GRIGI, *"saturno urano nettuno giove io tritone mercurio europa ganimede callisto plutone caronte".split()]
if __name__ == "__main__":
    with ProcessPoolExecutor(5) as ex: list(ex.map(fai, sys.argv[2].split(",") if len(sys.argv) > 2 else TUTTI))
