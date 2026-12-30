# Erranti, atlante dei pianeti

Atlante 3D gratuito, in italiano, che gira nel browser: Sole, pianeti, pianeti nani e 21 lune in scala reale, più 6.488 pianeti confermati attorno ad altre stelle.

**Online:** https://www.alessandropezzali.it/erranti/

Nessuna libreria esterna, nessuna chiave, nessun tracciamento, nessun costo.

## Provarla in locale

```bash
python3 -m http.server 8000
```

Poi apri http://localhost:8000

## File

| File | Contenuto |
| --- | --- |
| `app.js` | Motore 3D (WebGL 2) e interfaccia |
| `dati.js` | Dati, testi e crediti dei mondi |
| `esopianeti.csv` | Catalogo dei pianeti di altre stelle |
| `mappe/` | Mappe delle superfici |
| `aggiorna-catalogo.py` | Rigenera il catalogo dal NASA Exoplanet Archive |
| `prepara-mappe.py` | Prepara le mappe dagli originali già scaricati |

## Fonti e crediti

- **Orbite:** elementi approssimati del JPL (NASA), validi dal 1800 al 2050.
- **Pianeti di altre stelle:** NASA Exoplanet Archive, gestito dal Caltech per conto della NASA.
- **Mappe:** NASA, JPL-Caltech, USGS Astrogeology, Space Science Institute, Johns Hopkins APL, Arizona State University. Il credito di ogni mondo è nella sua scheda e in `dati.js`.
- **Terra da vicino:** riquadri Blue Marble Next Generation (500 m) e Landsat WELD (circa 30 m, anno 2000), caricati dal browser solo dove si guarda, senza chiavi né costi. We acknowledge the use of imagery provided by services from NASA's Global Imagery Browse Services (GIBS), part of NASA's Earth Science Data and Information System (ESDIS).
- **Saturno, Urano, Nettuno:** this work used data acquired from the NASA/ESA HST Space Telescope, associated with OPAL program (PI: Simon, GO13937), and archived by the Space Telescope Science Institute, which is operated by the Association of Universities for Research in Astronomy, Inc. DOI: [10.17909/T9G593](https://doi.org/10.17909/T9G593)
- **Carattere:** Schibsted Grotesk, licenza SIL Open Font (`font/OFL.txt`).

Alcune mappe hanno una tinta aggiunta e le zone mai fotografate sono sfumate. Gli anelli di Saturno vengono da PIA11142 e PIA08389 (NASA/JPL/Space Science Institute) e dai profili di opacità di Cassini UVIS (PDS Ring-Moon Systems Node). Sole, anelli di Urano e Nettuno, Haumea, Makemake, Eris e i pianeti di altre stelle sono illustrazioni. Progetto indipendente, non approvato né sostenuto da NASA, ESA o USGS.
