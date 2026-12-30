#!/usr/bin/env python3
"""Rigenera esopianeti.csv dal NASA Exoplanet Archive (pubblico, gratuito, senza chiave).
Uso:  python3 aggiorna-catalogo.py            scarica e converte
      python3 aggiorna-catalogo.py file.csv   converte un file già scaricato"""
import csv, io, sys, urllib.parse, urllib.request
CAMPI = "pl_name,hostname,pl_letter,pl_rade,pl_rade_reflink,pl_bmasse,pl_bmassprov,pl_orbsmax,pl_orbper,pl_orbeccen,pl_eqt,st_rad,st_teff,st_mass,st_lum,sy_dist,disc_year,discoverymethod,cb_flag,pl_controv_flag"
if len(sys.argv) > 1: testo = open(sys.argv[1], encoding="utf-8").read()
else:
    q = urllib.parse.urlencode({"query": f"select {CAMPI} from pscomppars", "format": "csv"})
    testo = urllib.request.urlopen("https://exoplanetarchive.ipac.caltech.edu/TAP/sync?" + q, timeout=180).read().decode()
righe = list(csv.DictReader(io.StringIO(testo)))
if len(righe) < 6000 or "pl_name" not in righe[0]: sys.exit("Risposta inattesa: il file esistente resta com'è.")
n = lambda r, k: float(r[k]) if r[k] else None
f = lambda x, c=4: "" if x is None else f"{x:.{c}g}" if abs(x) < 10 ** c else str(round(x))
# note: r raggio stimato, R raggio ignoto, m massa stimata, i massa minima, a orbita calcolata, A orbita ignota,
#       p periodo calcolato, t temperatura calcolata, b due stelle, c pianeta contestato
stelle = {}
for r in righe: stelle.setdefault(r["hostname"], []).append(r)
out = []
for nome, P in stelle.items():
    primo = lambda k: next((n(r, k) for r in P if r[k]), None)
    sR, sT, sM, sL, d = (primo(k) for k in ("st_rad", "st_teff", "st_mass", "st_lum", "sy_dist"))
    if sL is None and sR and sT: L = sR ** 2 * (sT / 5772) ** 4
    else: L = 10 ** sL if sL is not None else None
    riga = []
    for r in P:
        nt = ""; R, M, a, p, e, t = (n(r, k) for k in ("pl_rade", "pl_bmasse", "pl_orbsmax", "pl_orbper", "pl_orbeccen", "pl_eqt"))
        if R is None:
            nt += "R"
            if M: R = M ** .28 if M < 2 else .81 * M ** .59 if M < 130 else 12.5
        elif "CALCULATED" in r["pl_rade_reflink"]: nt += "r"
        if M: nt += {"M-R relationship": "m", "Msini": "i"}.get(r["pl_bmassprov"], "")
        if a is None and p and sM: a = (sM * (p / 365.25) ** 2) ** (1 / 3); nt += "a"
        elif a is None: nt += "A"
        if p is None and a and sM: p = 365.25 * (a ** 3 / sM) ** .5; nt += "p"
        if t is None and L and a: t = 278.5 * L ** .25 / a ** .5; nt += "t"
        if r["cb_flag"] == "1": nt += "b"
        if r["pl_controv_flag"] == "1": nt += "c"
        riga.append((a or 1e9, [r["pl_letter"], f(R), f(M), f(a), f(p, 6), f(e, 3), f(t), r["disc_year"], r["discoverymethod"], nt]))
    for i, (_, x) in enumerate(sorted(riga, key=lambda q: q[0])):
        # i dati della stella stanno solo sulla sua prima riga
        out.append((d or 1e9, nome, i, [nome] + ([f(d and d * 3.26156), f(sR), f(sT), f(sM, 3)] if i == 0 else [""] * 4) + x))
out.sort(key=lambda q: q[:3])
with open("esopianeti.csv", "w", newline="", encoding="utf-8") as fo:
    w = csv.writer(fo, lineterminator="\n")
    w.writerow("stella,anni_luce,raggio_stella,temp_stella,massa_stella,lettera,raggio,massa,semiasse,periodo,eccentricita,temp_k,anno,metodo,note".split(","))
    w.writerows(q[3] for q in out)
print(len(out), "pianeti in", len(stelle), "sistemi")
