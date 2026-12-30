// Erranti: dati dei mondi. Distanze in km, periodi in giorni, angoli in gradi.
// el  = elementi orbitali JPL J2000 [a UA, e, i, L, lon. perielio, nodo] + variazioni per secolo [L, peri, nodo]
// polo/W = orientamento IAU: [asc. retta, declinazione] e [angolo iniziale, gradi al giorno]
// sup = ricetta della superficie disegnata: k tipo, c colori, s scala, cr crateri, m macchie [lon, lat, raggio, forza, colore]
// atm = [colore, spessore, intensità]
const UA = 149597870.7, RT = 6371, RG = 69911, RS = 695700;

const SOLARE = {
  id: 'sole', nome: 'Sistema solare', dist: 0, corpi: [
  { id: 'sole', nome: 'Sole', tipo: 'Stella', R: 695700, col: '#ffd9a0', T: 5772, polo: [286.13, 63.87], W: [84.176, 14.1844],
    massa: 1.989e30, g: 274, temp: '5.500 °C in superficie', giorno: '25 giorni all’equatore',
    txt: 'Contiene il 99,8% della massa di tutto il sistema solare. La luce che ci arriva oggi ha lasciato la superficie poco più di otto minuti fa.',
    sup: { k: 3, c: ['#ff9a3c', '#ffc46b', '#ffe3a8', '#fff6dd'], s: 9 } },
  { id: 'mercurio', nome: 'Mercurio', tipo: 'Pianeta roccioso', R: 2439.7, col: '#b8a58f', polo: [281.01, 61.41], W: [329.55, 6.1385025],
    el: [0.38709927, 0.20563593, 7.00497902, 252.2503235, 77.45779628, 48.33076593, 149472.67411175, 0.16047689, -0.12534081],
    massa: 3.301e23, g: 3.7, temp: 'da −180 a 430 °C', giorno: '176 giorni da un’alba all’altra', lune: 0,
    txt: 'Il più piccolo e il più veloce. Un giorno solare dura due dei suoi anni, e senza aria a trattenere il calore la notte precipita di oltre 600 gradi.',
    sup: { k: 0, c: ['#5d534b', '#8d7f71', '#b5a48f', '#d9cdbb'], s: 2.2, cr: 1, m: [[162, 30, 17, .5, '#c6ae8c'], [-31, -11, 5, .8, '#efe6d8']] } },
  { id: 'venere', nome: 'Venere', tipo: 'Pianeta roccioso', R: 6051.8, col: '#ecc98a', polo: [272.76, 67.16], W: [160.2, -1.4813688],
    el: [0.72333566, 0.00677672, 3.39467605, 181.9790995, 131.60246718, 76.67984255, 58517.81538729, 0.00268329, -0.27769418],
    massa: 4.867e24, g: 8.87, temp: 'circa 465 °C', giorno: '117 giorni, e il Sole sorge a ovest', lune: 0,
    txt: 'Grande quasi come la Terra, ma avvolta da nubi di acido solforico. L’effetto serra la rende il pianeta più caldo, anche più di Mercurio.',
    sup: { k: 5, c: ['#c79a58', '#e3bd7c', '#f0d7a2', '#fbedc9'], s: 3, w: .9 }, atm: ['#ffe0a0', .02, .7] },
  { id: 'terra', nome: 'Terra', tipo: 'Pianeta roccioso', R: 6371, sch: .00335, col: '#6fb1e0', polo: [0, 90], W: [190.147, 360.9856235],
    el: [1.00000261, 0.01671123, -0.00001531, 100.46457166, 102.93768193, 0, 35999.37244981, 0.32327364, 0],
    massa: 5.972e24, g: 9.81, temp: 'circa 15 °C in media', giorno: '24 ore', lune: 1,
    txt: 'L’unico mondo in cui sappiamo che esiste la vita. Sulla data di oggi, il lato illuminato che vedi è quello dove adesso è giorno. Avvicinati: compaiono laghi, fiumi e città.',
    sup: { k: 2, c: ['#0a2a55', '#3d6b35', '#b89a5e', '#f2f5f7'], s: 2 }, atm: ['#6fb4ff', .018, 1], mare: 1 },
  { id: 'luna', nome: 'Luna', tipo: 'Satellite', di: 'terra', R: 1737.4, col: '#cfc9c0', luna: 1, a: 384400, P: 27.3217,
    massa: 7.342e22, g: 1.62, temp: 'da −173 a 127 °C', giorno: '29,5 giorni',
    txt: 'Ci mostra sempre la stessa faccia. Le macchie scure sono antiche distese di lava. Dodici persone ci hanno camminato, tra il 1969 e il 1972.',
    sup: { k: 0, c: ['#77736e', '#a19c94', '#bcb6ac', '#e0dbd2'], s: 1.6, cr: .9, m: [[-16, 33, 17, .8, '#55534f'], [17, 28, 10, .85, '#55534f'], [31, 8, 12, .85, '#4e4e4e'], [59, 17, 7, .85, '#50504e'], [51, -8, 10, .75, '#585652'], [35, -15, 6, .75, '#585652'], [-16, -21, 11, .7, '#5a5853'], [-39, -24, 6, .8, '#555350'], [-57, 18, 20, .75, '#565450'], [-48, 45, 11, .6, '#5a5854'], [0, 56, 8, .45, '#62605c'], [-11, -43, 5, .9, '#f4efe6'], [-20, 10, 4, .7, '#ebe5da']] } },
  { id: 'marte', nome: 'Marte', tipo: 'Pianeta roccioso', R: 3389.5, sch: .00589, col: '#d9764a', polo: [317.68, 52.89], W: [176.63, 350.89198226],
    el: [1.52371034, 0.0933941, 1.84969142, -4.55343205, -23.94362959, 49.55953891, 19140.30268499, 0.44441088, -0.29257343],
    massa: 6.417e23, g: 3.71, temp: 'circa −65 °C in media', giorno: '24 ore e 40 minuti', lune: 2,
    txt: 'Deve il suo rosso alla polvere di ossido di ferro. Ospita l’Olympus Mons, alto circa 22 km, e una rete di canyon lunga quanto gli Stati Uniti.',
    sup: { k: 0, c: ['#8a4326', '#b9633a', '#d28a58', '#e6b487'], s: 1.8, cr: .45, cap: .9, m: [[70, 9, 11, .8, '#4e2f25'], [-28, 46, 15, .7, '#58382c'], [-5, -6, 9, .65, '#57362a'], [20, -5, 8, .6, '#57362a'], [-40, -27, 17, .55, '#613a2b'], [-145, -32, 17, .55, '#5f392b'], [150, -22, 18, .55, '#5c372b'], [105, -25, 13, .55, '#5c372b'], [70, -43, 13, .75, '#e9bd92'], [-134, 19, 6, .7, '#eac19a'], [-88, -27, 8, .5, '#603a2c'], [-75, -10, 8, .4, '#6d3a26'], [-60, -13, 7, .4, '#6d3a26']] }, atm: ['#f0b48a', .012, .4] },
  { id: 'fobos', nome: 'Fobos', tipo: 'Satellite', di: 'marte', R: 11.1, sch: .2, col: '#a08a78', a: 9376, P: .31891, W: [35.06, 1128.844585], massa: 1.066e16, g: .0058, temp: 'da −112 a −4 °C',
    txt: 'Gira così vicino a Marte da compiere tre orbite al giorno. Si avvicina di quasi due metri ogni secolo: un giorno si spezzerà o cadrà.',
    sup: { k: 0, c: ['#5e5047', '#7f6d60', '#988576', '#b5a392'], s: 2, cr: 1.4, m: [[-49, 1, 24, .5, '#6a5a50']] } },
  { id: 'deimos', nome: 'Deimos', tipo: 'Satellite', di: 'marte', R: 6.2, sch: .2, col: '#b7a38c', a: 23463, P: 1.26244, W: [79.41, 285.161897], massa: 1.441e15, g: .0025, temp: 'circa −40 °C',
    txt: 'Largo appena dodici chilometri. La gravità è così debole che per sfuggirle basta lanciarsi a circa 20 km/h.',
    sup: { k: 0, c: ['#7d6d5e', '#9c8975', '#b5a28c', '#cbbba6'], s: 1.6, cr: .5 } },
  { id: 'cerere', nome: 'Cerere', tipo: 'Pianeta nano', R: 469.7, sch: .07, col: '#9a9691', polo: [291.42, 66.76], W: [170.65, 952.1532],
    kep: [2.7667, .0786, 10.587, 80.27, 73.64, 2459920.5], massa: 9.38e20, g: .284, temp: 'circa −105 °C', giorno: '9 ore', lune: 0,
    txt: 'Il corpo più grande della fascia degli asteroidi. I punti brillanti del cratere Occator sono sali lasciati da acqua salata risalita dal sottosuolo.',
    sup: { k: 0, c: ['#4c4946', '#6b6763', '#85807a', '#a19b94'], s: 2, cr: 1.2, m: [[-120, 20, 3, 1, '#ffffff'], [-116, 19, 1.8, 1, '#ffffff']] } },
  { id: 'giove', nome: 'Giove', tipo: 'Gigante gassoso', R: 69911, sch: .06487, col: '#dcb58c', polo: [268.06, 64.5], W: [284.95, 870.536],
    el: [5.202887, 0.04838624, 1.30439695, 34.39644051, 14.72847983, 100.47390909, 3034.74612775, 0.21252668, 0.20469106],
    massa: 1.898e27, g: 24.8, temp: 'circa −110 °C tra le nubi', giorno: '9 ore e 56 minuti', lune: 'almeno 115',
    txt: 'Ha più del doppio della massa di tutti gli altri pianeti insieme. La Grande Macchia Rossa è una tempesta più larga della Terra.',
    sup: { k: 1, c: ['#a8673f', '#d9ab7c', '#f0dfc6', '#c98d5f'], s: 9, w: 1, m: [[-60, -22, 9.5, 1, '#c2583a']] }, atm: ['#ffdcb4', .008, .4] },
  { id: 'io', nome: 'Io', tipo: 'Satellite', di: 'giove', R: 1821.6, col: '#ecd873', a: 421800, P: 1.76914, W: [200.39, 203.4889538], massa: 8.93e22, g: 1.8, temp: 'circa −130 °C, lave oltre 1.200 °C',
    txt: 'Il corpo più vulcanico del sistema solare. La gravità di Giove lo impasta di continuo, e il calore esce da centinaia di vulcani.',
    sup: { k: 0, c: ['#b98d34', '#e2c555', '#f2e08d', '#fbf6d8'], s: 2.4, cr: 0, m: [[105, -19, 9, .8, '#b5492b'], [105, -19, 4, .8, '#2f2418'], [51, 13, 4, .9, '#33291c'], [-52, 0, 5, .7, '#7c3a22'], [-160, 20, 4, .8, '#3a2c1c'], [-140, -40, 5, .6, '#86512b'], [10, -35, 5, .7, '#4b341f'], [-90, 45, 5, .6, '#8a4a26'], [150, 40, 4, .8, '#33291c']] } },
  { id: 'europa', nome: 'Europa', tipo: 'Satellite', di: 'giove', R: 1560.8, col: '#e3d8c6', a: 671100, P: 3.55118, W: [36.022, 101.3747235], massa: 4.8e22, g: 1.31, temp: 'circa −160 °C',
    txt: 'Sotto la crosta di ghiaccio c’è quasi certamente un oceano salato, con più acqua di tutti i mari terrestri. È uno dei posti migliori dove cercare la vita.',
    sup: { k: 4, c: ['#8f5a3c', '#cdb89c', '#e6dccb', '#f7f3ea'], s: 2 } },
  { id: 'ganimede', nome: 'Ganimede', tipo: 'Satellite', di: 'giove', R: 2634.1, col: '#b3a797', a: 1070400, P: 7.15455, W: [44.064, 50.3176081], massa: 1.482e23, g: 1.43, temp: 'circa −160 °C',
    txt: 'La luna più grande di tutte: supera Mercurio in diametro. È l’unica con un proprio campo magnetico.',
    sup: { k: 0, c: ['#5f564c', '#8f8475', '#b5aa99', '#e2dbce'], s: 1.7, cr: .7, m: [[-130, 25, 28, .5, '#544b42'], [50, -10, 24, .45, '#5a5148'], [-28, -40, 6, .8, '#f6f2ea']] } },
  { id: 'callisto', nome: 'Callisto', tipo: 'Satellite', di: 'giove', R: 2410.3, col: '#8b7f70', a: 1882700, P: 16.68902, W: [259.51, 21.5710715], massa: 1.076e23, g: 1.24, temp: 'circa −140 °C',
    txt: 'Una delle superfici più antiche e craterizzate che si conoscano, rimasta quasi immutata da quattro miliardi di anni.',
    sup: { k: 0, c: ['#3f372f', '#5f5548', '#7c7060', '#c9bda8'], s: 3, cr: 1.7, m: [[-56, 15, 11, .6, '#c2b59f'], [-140, 30, 7, .6, '#c2b59f']] } },
  { id: 'saturno', nome: 'Saturno', tipo: 'Gigante gassoso', R: 58232, sch: .09796, col: '#e8d3a2', polo: [40.589, 83.537], W: [38.9, 810.7939024], anelli: 1,
    el: [9.53667594, 0.05386179, 2.48599187, 49.95424423, 92.59887831, 113.66242448, 1222.49362201, -0.41897216, -0.28867794],
    massa: 5.683e26, g: 10.4, temp: 'circa −140 °C tra le nubi', giorno: '10 ore e 33 minuti', lune: 'almeno 293',
    txt: 'I suoi anelli sono larghi centinaia di migliaia di chilometri ma spessi in genere poche decine di metri: ghiaccio e roccia in orbita. È meno denso dell’acqua.',
    sup: { k: 1, c: ['#c6a46c', '#e2c88f', '#f1e2b8', '#d8b87d'], s: 8, w: .35 }, atm: ['#ffe9b8', .008, .4] },
  { id: 'mimas', nome: 'Mimas', tipo: 'Satellite', di: 'saturno', R: 198.2, col: '#cfcbc4', a: 185540, P: .942422, W: [333.46, 381.994555], massa: 3.75e19, g: .064, temp: 'circa −200 °C',
    txt: 'Il cratere Herschel, largo un terzo della luna, le dà l’aspetto della Morte Nera.',
    sup: { k: 0, c: ['#8c8883', '#b0aca6', '#c9c5bf', '#e6e3de'], s: 2, cr: 1.8, m: [[-104, 1, 19, .45, '#807c77']] } },
  { id: 'encelado', nome: 'Encelado', tipo: 'Satellite', di: 'saturno', R: 252.1, col: '#eef4f8', a: 238040, P: 1.370218, W: [6.32, 262.7318996], massa: 1.08e20, g: .113, temp: 'circa −200 °C',
    txt: 'Dal polo sud spruzza getti d’acqua di un oceano nascosto. La sonda Cassini li ha attraversati e vi ha trovato molecole organiche.',
    sup: { k: 4, c: ['#8fb6c8', '#d5e4eb', '#eff6f9', '#ffffff'], s: 1.5 } },
  { id: 'teti', nome: 'Teti', tipo: 'Satellite', di: 'saturno', R: 531.1, col: '#dedbd5', a: 294670, P: 1.887802, W: [8.95, 190.6979085], massa: 6.17e20, g: .146, temp: 'circa −187 °C',
    txt: 'Fatta quasi solo di ghiaccio d’acqua. Un canyon, Ithaca Chasma, la attraversa per circa duemila chilometri.',
    sup: { k: 0, c: ['#a5a19b', '#c4c0ba', '#dbd8d2', '#f1efeb'], s: 2, cr: 1.2 } },
  { id: 'dione', nome: 'Dione', tipo: 'Satellite', di: 'saturno', R: 561.4, col: '#d2cec7', a: 377420, P: 2.736915, W: [357.6, 131.5349316], massa: 1.095e21, g: .232, temp: 'circa −186 °C',
    txt: 'Le striature chiare che la segnano sono pareti di ghiaccio, alte centinaia di metri, lungo antiche fratture.',
    sup: { k: 4, c: ['#f6f5f2', '#a09b94', '#bbb6af', '#d6d2cb'], s: 1.3, cr: .7 } },
  { id: 'rea', nome: 'Rea', tipo: 'Satellite', di: 'saturno', R: 763.8, col: '#c9c4bc', a: 527070, P: 4.517503, W: [235.16, 79.6900478], massa: 2.307e21, g: .264, temp: 'da −220 a −174 °C',
    txt: 'La seconda luna di Saturno per grandezza, un blocco di ghiaccio sporco coperto di crateri.',
    sup: { k: 0, c: ['#8d8882', '#aaa59e', '#c3beb7', '#e4e1db'], s: 2, cr: 1.5 } },
  { id: 'titano', nome: 'Titano', tipo: 'Satellite', di: 'saturno', R: 2574.7, col: '#e0a24c', a: 1221870, P: 15.94545, W: [186.5855, 22.5769768], massa: 1.345e23, g: 1.35, temp: 'circa −179 °C',
    txt: 'L’unica luna con un’atmosfera densa, e l’unico altro mondo con laghi in superficie: ma sono di metano. La sonda Huygens ci è atterrata nel 2005.',
    sup: { k: 5, c: ['#b87328', '#d3923d', '#e2a955', '#ecbf74'], s: 2, w: .3 }, atm: ['#ffb861', .06, .9] },
  { id: 'giapeto', nome: 'Giapeto', tipo: 'Satellite', di: 'saturno', R: 734.5, col: '#b3a48f', a: 3560820, P: 79.3215, W: [355.2, 4.5379572], inc: 15, massa: 1.806e21, g: .223, temp: 'circa −143 °C',
    txt: 'Ha due volti: un emisfero scuro come il carbone e uno chiaro come la neve. Una cresta montuosa corre lungo l’equatore.',
    sup: { k: 0, c: ['#99917f', '#bcb4a3', '#d6cfc1', '#efeade'], s: 2, cr: 1.2, m: [[-90, 0, 62, 1, '#2c231b']] } },
  { id: 'urano', nome: 'Urano', tipo: 'Gigante ghiacciato', R: 25362, sch: .02293, col: '#a9dde0', polo: [257.311, -15.175], W: [203.81, -501.1600928], anelli: 2,
    el: [19.18916464, 0.04725744, 0.77263783, 313.23810451, 170.9542763, 74.01692503, 428.48202785, 0.40805281, 0.04240589],
    massa: 8.681e25, g: 8.87, temp: 'circa −195 °C tra le nubi', giorno: '17 ore e 14 minuti', lune: 'almeno 29',
    txt: 'Ruota sdraiato su un fianco, forse per un urto antico. Ogni polo vive circa 42 anni di luce e 42 di buio.',
    sup: { k: 5, c: ['#86c6cd', '#9fd8dc', '#b4e3e4', '#cfeeec'], s: 1.4, w: .12 }, atm: ['#bff3f5', .012, .5] },
  { id: 'miranda', nome: 'Miranda', tipo: 'Satellite', di: 'urano', R: 235.8, col: '#bdbab6', a: 129900, P: 1.413479, W: [30.7, -254.6906892], massa: 6.4e19, g: .077, temp: 'circa −187 °C',
    txt: 'Sembra ricomposta da pezzi diversi. Verona Rupes, forse la scogliera più alta conosciuta, scende per una decina di chilometri o più.',
    sup: { k: 4, c: ['#73706d', '#a5a19d', '#c0bdb9', '#dcdad7'], s: 1.8, cr: .8 } },
  { id: 'ariel', nome: 'Ariel', tipo: 'Satellite', di: 'urano', R: 578.9, col: '#c4bfb8', a: 190900, P: 2.520379, W: [156.22, -142.8356681], massa: 1.25e21, g: .249, temp: 'circa −213 °C',
    txt: 'La più luminosa delle lune di Urano, solcata da lunghe valli di frattura.',
    sup: { k: 4, c: ['#837d75', '#aca69e', '#c6c1ba', '#e2dfda'], s: 1.3, cr: .7 } },
  { id: 'umbriel', nome: 'Umbriel', tipo: 'Satellite', di: 'urano', R: 584.7, col: '#7f7c79', a: 266000, P: 4.144177, W: [108.05, -86.8688923], massa: 1.275e21, g: .249, temp: 'circa −200 °C',
    txt: 'La più scura delle grandi lune di Urano, con un misterioso anello chiaro sul fondo del cratere Wunda.',
    sup: { k: 0, c: ['#454341', '#5f5c5a', '#767370', '#918e8a'], s: 2, cr: 1.4, m: [[-84, -8, 4, .8, '#dedbd6']] } },
  { id: 'titania', nome: 'Titania', tipo: 'Satellite', di: 'urano', R: 788.4, col: '#b5aaa0', a: 436300, P: 8.705872, W: [77.74, -41.3514316], massa: 3.4e21, g: .365, temp: 'circa −203 °C',
    txt: 'La più grande luna di Urano. Come le sorelle porta il nome di un personaggio letterario: la regina delle fate di Shakespeare.',
    sup: { k: 0, c: ['#756b62', '#968b81', '#b1a69c', '#d0c7be'], s: 1.8, cr: 1.1 } },
  { id: 'oberon', nome: 'Oberon', tipo: 'Satellite', di: 'urano', R: 761.4, col: '#a5978c', a: 583500, P: 13.463239, W: [6.77, -26.7394932], massa: 3.08e21, g: .354, temp: 'circa −203 °C',
    txt: 'La più esterna delle grandi lune di Urano, antica e craterizzata, con materiale scuro sul fondo di alcuni crateri.',
    sup: { k: 0, c: ['#615650', '#84776e', '#a09288', '#c4b8af'], s: 2, cr: 1.5 } },
  { id: 'nettuno', nome: 'Nettuno', tipo: 'Gigante ghiacciato', R: 24622, sch: .01708, col: '#7fb4e6', polo: [299.36, 43.46], W: [253.18, 536.3128492], anelli: 3,
    el: [30.06992276, 0.00859048, 1.77004347, -55.12002969, 44.96476227, 131.78422574, 218.45945325, -0.32241464, -0.00508664],
    massa: 1.024e26, g: 11.15, temp: 'circa −200 °C tra le nubi', giorno: '16 ore e 7 minuti', lune: 'almeno 16',
    txt: 'Scoperto nel 1846 con carta e penna, dai calcoli sulle anomalie di Urano. I suoi venti superano i 2.000 km/h, i più veloci del sistema solare.',
    sup: { k: 5, c: ['#5c93d0', '#76abdf', '#90c1ea', '#c8e2f6'], s: 2.4, w: .4, m: [[-40, -20, 9, .55, '#3f70b0'], [-38, -30, 4, .6, '#e9f4fc']] }, atm: ['#a6d2ff', .012, .6] },
  { id: 'tritone', nome: 'Tritone', tipo: 'Satellite', di: 'nettuno', R: 1353.4, col: '#dccbc3', a: 354800, P: 5.876854, W: [296.53, -61.2572637], inc: 23, massa: 2.14e22, g: .78, temp: 'circa −235 °C',
    txt: 'Orbita al contrario rispetto alla rotazione di Nettuno: probabilmente è un corpo catturato. Voyager 2 vi fotografò geyser di azoto.',
    sup: { k: 4, c: ['#a98c80', '#c5b2a8', '#ddcdc4', '#f3eae4'], s: 2.4, m: [[0, -75, 48, .5, '#f4dfd6']] }, atm: ['#d9e6ff', .01, .2] },
  { id: 'plutone', nome: 'Plutone', tipo: 'Pianeta nano', R: 1188.3, col: '#d8bda0', polo: [132.993, -6.163], W: [302.695, 56.3625225],
    el: [39.48211675, 0.2488273, 17.14001206, 238.92903833, 224.06891629, 110.30393684, 145.20780515, -0.04062942, -0.01183482],
    massa: 1.303e22, g: .62, temp: 'circa −230 °C', giorno: '6,4 giorni', lune: 5,
    txt: 'La sonda New Horizons vi ha trovato nel 2015 una pianura di ghiaccio d’azoto a forma di cuore. È un pianeta nano dal 2006.',
    sup: { k: 0, c: ['#7a5b44', '#ab8b6e', '#cdb298', '#ead9c5'], s: 1.8, cr: .5, m: [[172, 27, 15, 1, '#f7eee1'], [-165, 18, 14, .85, '#f1e5d5'], [175, 5, 9, .9, '#f5ebdc'], [110, -7, 21, .85, '#4a2c20'], [135, -10, 16, .8, '#4a2c20'], [80, -3, 14, .7, '#52332a'], [0, 88, 22, .5, '#dcc09a']] }, atm: ['#9cc4ff', .02, .25] },
  { id: 'caronte', nome: 'Caronte', tipo: 'Satellite', di: 'plutone', R: 606, col: '#b0aba6', a: 19596, P: 6.387221, W: [122.695, 56.3625225], massa: 1.586e21, g: .29, temp: 'circa −220 °C',
    txt: 'Grande metà di Plutone. I due si mostrano sempre la stessa faccia, girando attorno a un punto nel vuoto tra loro.',
    sup: { k: 0, c: ['#736f6b', '#938f8b', '#aca8a4', '#c9c6c2'], s: 1.7, cr: .8, m: [[0, 88, 24, .75, '#6d4636']] } },
  { id: 'haumea', nome: 'Haumea', tipo: 'Pianeta nano', R: 780, sch: .35, col: '#e4e2df', polo: [282.6, -13], W: [0, 2206.9], kep: [43.1, .195, 28.21, 122.2, 239, 2500250], massa: 4.01e21, g: .4, temp: 'circa −240 °C', giorno: '3,9 ore', lune: 2, stima: 1,
    txt: 'Gira così in fretta da essersi allungata come un pallone da rugby. Ha due lune e un anello sottile.',
    sup: { k: 0, c: ['#b5b2ae', '#cfccc9', '#e3e1de', '#f6f5f3'], s: 1.5, cr: .5, m: [[40, 5, 22, .4, '#a8705a']] } },
  { id: 'makemake', nome: 'Makemake', tipo: 'Pianeta nano', R: 715, col: '#cf9a78', polo: [0, 60], W: [0, 378.5], kep: [45.4, .161, 28.98, 79.6, 295, 2407500], massa: 3.1e21, g: .4, temp: 'circa −240 °C', giorno: '23 ore', lune: 1, stima: 1,
    txt: 'Scoperto poco dopo la Pasqua del 2005, porta il nome del dio creatore dell’Isola di Pasqua. È coperto di metano ghiacciato.',
    sup: { k: 0, c: ['#8f5b42', '#b88163', '#d3a384', '#ecccb4'], s: 1.6, cr: .5 } },
  { id: 'eris', nome: 'Eris', tipo: 'Pianeta nano', R: 1163, col: '#e6e6e8', polo: [0, 45], W: [0, 22.8], kep: [67.9, .437, 44.04, 35.95, 151.6, 2545700], massa: 1.646e22, g: .82, temp: 'circa −240 °C', giorno: 'circa 16 giorni', lune: 1, stima: 1,
    txt: 'La sua scoperta nel 2005 costò a Plutone il titolo di pianeta: Eris ha una massa maggiore. Impiega circa 560 anni a girare attorno al Sole.',
    sup: { k: 0, c: ['#b4b4b8', '#d0d0d3', '#e6e6e8', '#ffffff'], s: 1.4, cr: .4 } },
]};

// Ricette per i mondi mai fotografati: aspetto immaginario, scelto da taglia e temperatura.
const ASPETTI = {
  lava: { col: '#e87a4a', sup: { k: 6, c: ['#1d1412', '#3a2621', '#5a3b31', '#ff7a2e'], s: 2.4 }, brace: 1 },
  arido: { col: '#cf9c6c', sup: { k: 0, c: ['#7e5236', '#a87650', '#cb9d72', '#e8cba6'], s: 2, cr: .5 }, atm: ['#ffd3a0', .012, .35] },
  mare: { col: '#74a9c9', sup: { k: 7, c: ['#123a5c', '#4d5d48', '#a08d68', '#eef3f5'], s: 1.7 }, atm: ['#8cc6ff', .02, .8], mare: 1 },
  gelo: { col: '#c9dbe2', sup: { k: 4, c: ['#6d8ea0', '#b1c7d2', '#d6e4ea', '#f7fbfd'], s: 1.8 }, atm: ['#c0e0ff', .01, .3] },
  velo: { col: '#a8c8cf', sup: { k: 5, c: ['#6f9ba8', '#91b9c2', '#afd0d4', '#dbebea'], s: 2, w: .4 }, atm: ['#c8f0ff', .03, .7] },
  gigante: { col: '#d8b48e', sup: { k: 1, c: ['#96603f', '#c99d73', '#ead6b8', '#b77e55'], s: 8, w: .8 }, atm: ['#ffe0bc', .01, .4] },
  rovente: { col: '#c98479', sup: { k: 1, c: ['#46262e', '#7d4246', '#b86d5c', '#5e3239'], s: 5, w: 1.1 }, atm: ['#ff9c80', .035, .8] },
  cobalto: { col: '#5f8fe0', sup: { k: 1, c: ['#17357c', '#2f5fb8', '#6b9be6', '#d3e4fb'], s: 5, w: 1.2 }, atm: ['#7db0ff', .035, .9] },
};
// [lettera, nome aspetto, raggio (Terre), massa (Terre, 0 = ignota), semiasse UA, periodo giorni, temperatura °C circa (null = ignota), testo, 1 = raggio stimato, 2 = massa minima, 3 = entrambi]
const ALTRI = [
  { id: 'proxima', nome: 'Proxima Centauri', dist: 4.244, R: .141, T: 2900, M: .122, txt: 'La stella più vicina al Sole: una nana rossa debole, invisibile a occhio nudo, soggetta a brillamenti violenti.', p: [
    ['d', 'arido', .692, .26, .02881, 5.12338, 9, 'Uno dei pianeti più leggeri mai scoperti misurando l’oscillazione della stella.', 3],
    ['b', 'mare', 1.02, 1.055, .04848, 11.1846, -55, 'Il pianeta extrasolare più vicino in zona abitabile. Con le sonde di oggi il viaggio durerebbe decine di migliaia di anni.', 3]] },
  { id: 'trappist-1', nome: 'TRAPPIST-1', dist: 40.54, R: .1192, T: 2566, M: .0898, txt: 'Una stella poco più grande di Giove con sette pianeti di taglia terrestre, tutti più vicini a lei di quanto Mercurio sia al Sole.', p: [
    ['b', 'lava', 1.116, 1.374, .01154, 1.51083, 125, 'Il suo anno dura un giorno e mezzo. Le misure del telescopio Webb fanno pensare a una roccia quasi senza aria.'],
    ['c', 'arido', 1.097, 1.308, .0158, 2.42194, 67, 'Riceve poco più luce di Venere, ma Webb non vi ha trovato un’atmosfera densa di anidride carbonica.'],
    ['d', 'arido', .788, .388, .02227, 4.04922, 13, 'Al margine interno della zona abitabile, con meno di metà della massa terrestre.'],
    ['e', 'mare', .92, .692, .02925, 6.10101, -23, 'Il candidato più interessante del sistema: se ha aria, potrebbe avere acqua liquida.'],
    ['f', 'gelo', 1.045, 1.039, .03849, 9.20754, -55, 'Quasi gemello della Terra per massa e taglia, ma più freddo.'],
    ['g', 'gelo', 1.129, 1.321, .04683, 12.3524, -76, 'Il più grande dei sette. Dal suo cielo i pianeti vicini apparirebbero grandi come la Luna.'],
    ['h', 'gelo', .755, .326, .06189, 18.7729, -101, 'Il più esterno e il più freddo: un anno di appena diciannove giorni.']] },
  { id: 'cancri-55', nome: '55 Cancri', dist: 41.05, R: .98, T: 5198, M: 1.01, txt: 'Una stella simile al Sole, visibile a occhio nudo sotto cieli molto bui, con almeno cinque pianeti.', p: [
    ['e', 'lava', 1.875, 7.99, .01544, .736547, 1685, 'Un mondo di lava dove l’anno dura meno di diciotto ore. Webb ha trovato indizi di un’atmosfera alimentata dal magma.'],
    ['b', 'rovente', 13.9, 264, .118, 14.6516, 427, 'Un gigante caldo, il primo pianeta trovato in questo sistema, nel 1996.', 1],
    ['c', 'gigante', 8.51, 54.47, .247, 44.3936, 226, 'Un gigante di massa inferiore a quella di Saturno.', 1],
    ['f', 'velo', 7.59, 44.81, .802, 260.58, 4, 'Passa gran parte dell’orbita nella zona abitabile. Non ha un suolo, ma potrebbe avere lune.', 1],
    ['d', 'gigante', 13, 1232, 5.6, 4799, -168, 'Lontano dalla stella quasi quanto Giove dal Sole, ma con circa quattro volte la massa di Giove.', 1]] },
  { id: 'pegasi-51', nome: '51 Pegasi', dist: 50.43, R: 1.19, T: 5761, M: 1.07, txt: 'La stella che nel 1995 cambiò l’astronomia: attorno a lei fu trovato il primo pianeta di un altro Sole.', p: [
    ['b', 'rovente', 14.1, 193.9, .052, 4.2308, 1056, 'Il primo pianeta scoperto attorno a una stella simile al Sole. Valse a Mayor e Queloz il Nobel nel 2019.', 1]] },
  { id: 'hd-189733', nome: 'HD 189733', dist: 64.46, R: .75, T: 5052, M: .79, txt: 'Una nana arancione nella costellazione della Volpetta, con uno dei pianeti giganti più studiati.', p: [
    ['b', 'cobalto', 12.67, 359.1, .03126, 2.21858, 936, 'È davvero blu: il telescopio Hubble ne ha misurato il colore. Non è un oceano, ma foschia di silicati spinta da venti di migliaia di km/h.']] },
  { id: 'toi-700', nome: 'TOI-700', dist: 101.5, R: .4104, T: 3459, M: .417, txt: 'Una nana rossa tranquilla con quattro piccoli pianeti, due dei quali nella zona abitabile.', p: [
    ['b', 'arido', .963, 0, .0678, 9.97722, 144, 'Roccioso, grande quasi come la Terra.'],
    ['c', 'velo', 2.535, 0, .0931, 16.0511, 83, 'Un piccolo Nettuno tra due mondi rocciosi.'],
    ['e', 'mare', .919, 0, .1336, 27.8101, 0, 'Trovato nel 2023, al margine interno della zona abitabile.'],
    ['d', 'mare', 1.145, 0, .1642, 37.4235, -4, 'Il primo pianeta di taglia terrestre in zona abitabile trovato dal satellite TESS.']] },
  { id: 'k2-18', nome: 'K2-18', dist: 124, R: .411, T: 3457, M: .359, txt: 'Una nana rossa nella costellazione del Leone.', p: [
    ['b', 'velo', 2.37, 8.92, .1429, 32.9396, 11, 'Webb vi ha trovato metano e anidride carbonica. Gli annunci su possibili tracce di vita restano molto discussi e non confermati.']] },
  { id: 'hr-8799', nome: 'HR 8799', dist: 134.5, R: 1.493, T: 7205, M: 1.5, txt: 'Una stella giovane, di circa 40 milioni di anni. I suoi quattro giganti sono stati fotografati direttamente.', p: [
    ['e', 'rovente', 13.11, 3178, 16.4, 20815.6, 877, 'Il più interno dei quattro giganti, ancora incandescente dalla nascita.'],
    ['d', 'rovente', 13, 3000, 24, 37000, 1027, 'La luce che ne vediamo è il suo calore, non un riflesso della stella.'],
    ['c', 'gigante', 13, 3000, 38, 69000, 927, 'Nella sua atmosfera sono stati trovati acqua e monossido di carbonio.'],
    ['b', 'gigante', 13, 2000, 68, 170000, 927, 'Il più lontano: impiega secoli a completare un’orbita.']] },
  { id: 'kepler-186', nome: 'Kepler-186', dist: 579.2, R: .472, T: 3788, M: .478, txt: 'Una nana rossa nel Cigno, con cinque piccoli pianeti.', p: [
    ['b', 'lava', 1.07, 0, .0343, 3.88679, 298, 'Il più vicino alla stella, quasi delle dimensioni della Terra.'],
    ['c', 'arido', 1.25, 0, .0451, 7.2673, 191, 'Poco più grande della Terra, con un anno di una settimana.'],
    ['d', 'arido', 1.4, 0, .0781, 13.343, 106, 'Il più grande dei cinque.'],
    ['e', 'arido', 1.27, 0, .11, 22.4077, 46, 'Appena troppo vicino alla stella per essere in zona abitabile.'],
    ['f', 'mare', 1.17, 0, .432, 129.944, -96, 'Il primo pianeta di taglia terrestre scoperto in zona abitabile, nel 2014.']] },
  { id: 'kepler-90', nome: 'Kepler-90', dist: 2767, R: 1.2, T: 6080, M: 1.2, txt: 'L’altro sistema con otto pianeti, tanti quanti il nostro. Starebbero quasi tutti dentro l’orbita della Terra.', p: [
    ['b', 'lava', 1.31, 0, .074, 7.00815, 789, 'Il più interno, una roccia arroventata.'],
    ['c', 'lava', 1.19, 0, .089, 8.71937, 714, 'Il più piccolo del sistema.'],
    ['i', 'lava', 1.32, 0, .1201, 14.4491, 436, 'L’ottavo pianeta, trovato nel 2017 da una rete neurale addestrata sui dati di Kepler.'],
    ['d', 'velo', 2.87, 0, .32, 59.7367, 247, 'Una via di mezzo tra Terra e Nettuno.'],
    ['e', 'velo', 2.66, 0, .42, 91.9391, 177, 'Un mondo velato, senza equivalenti nel sistema solare.'],
    ['f', 'velo', 2.88, 0, .48, 124.914, 134, 'Quasi tre volte il raggio della Terra.'],
    ['g', 'gigante', 7.718, 15, .717, 210.735, 69, 'Grande quasi come Saturno, ma leggerissimo.'],
    ['h', 'gigante', 11.25, 203, .9706, 331.603, 21, 'Un gemello di Giove, alla distanza della Terra dal Sole.']] },
];

// Contorni semplificati delle terre emerse [lon, lat, ...], disegnati per questo progetto.
const TERRE = [
  [-168,66,-156,71,-128,70,-115,68,-95,68,-94,72,-82,68,-86,66,-94,60,-92,57,-82,55,-80,51,-78,53,-77,57,-78,62,-72,62,-65,59,-56,52,-60,50,-66,50,-65,47,-60,46,-66,44,-70,43,-74,40,-76,35,-81,31,-80,26,-82,27,-84,30,-90,30,-97,27,-97,22,-94,18,-90,21,-87,21,-88,16,-83,15,-83,10,-79,9,-77,8,-81,7,-86,12,-94,16,-105,20,-109,26,-113,31,-110,24,-112,26,-117,33,-122,37,-124,43,-123,49,-131,55,-140,60,-150,60,-158,56,-163,55,-158,59,-165,61],
  [-73,78,-60,82,-32,83,-18,80,-20,73,-25,70,-40,65,-43,60,-50,62,-54,69,-60,76],
  [-80,73,-68,70,-62,66,-66,62,-74,65,-88,72], [-90,77,-65,82,-78,83,-95,80], [-117,70,-103,69,-105,73,-118,72],
  [-77,8,-72,12,-62,10,-52,5,-50,0,-44,-2,-35,-6,-39,-13,-40,-21,-48,-26,-54,-34,-58,-35,-57,-38,-62,-39,-65,-43,-66,-47,-69,-52,-68,-55,-74,-52,-75,-46,-73,-38,-71,-30,-70,-18,-76,-14,-81,-5,-80,1],
  [-6,35,10,37,11,33,20,31,32,31,35,28,37,21,43,12,51,12,47,4,40,-4,40,-15,35,-20,35,-25,32,-29,26,-34,18,-34,12,-18,13,-8,9,-1,9,4,4,6,-8,4,-13,9,-17,15,-16,22,-10,30],
  [49,-12,50,-16,47,-25,44,-24,44,-17],
  [-9,43,-9,37,-5,36,0,39,3,42,8,44,12,42,16,38,18,40,13,45,19,42,23,37,24,40,27,40,27,37,36,36,35,32,35,28,39,21,43,13,52,16,59,22,56,26,51,24,48,30,57,27,62,25,67,25,72,21,73,16,77,8,80,13,81,16,87,21,92,22,95,16,98,15,98,8,103,1,104,2,101,8,101,13,105,9,109,12,106,19,110,21,117,23,122,30,119,35,122,37,118,39,122,40,126,34,129,36,128,40,135,44,141,52,136,55,143,59,155,59,156,51,163,58,164,61,179,63,179,69,160,70,140,73,113,74,104,78,80,73,68,68,60,69,44,67,41,66,40,64,36,64,33,66,41,67,28,71,15,68,5,61,6,58,11,59,13,55,17,57,18,60,17,62,22,66,25,65,21,61,29,60,23,59,21,55,14,54,10,54,11,57,8,57,8,54,4,52,-2,49,-4,48,-1,46,-2,43],
  [-5,50,1,51,0,53,-3,56,-3,58,-6,58,-5,55,-3,53], [-10,52,-6,52,-6,55,-9,54], [-24,65,-20,66.5,-14,65,-18,63.5],
  [130,32,135,34,140,35,142,39,141,41,138,37,131,34], [140,42,145,43,142,45], [8,39,10,39,9.5,43,8.5,42], [12.5,38,15.5,38,15,36.7],
  [95,5,104,-2,106,-6,102,-4], [105,-6,115,-8,114,-9,106,-7.5], [109,1,117,7,119,5,116,-4,110,-3], [119,-5,120,1,125,1,121,-1,122,-5],
  [131,-1,141,-3,147,-6,150,-10,143,-9,138,-8,133,-4], [120,18,122,18,124,12,126,7,122,7,121,13],
  [114,-22,122,-18,130,-12,136,-12,136,-16,140,-17,142,-11,146,-19,153,-25,153,-31,150,-38,144,-38,138,-35,131,-31,124,-33,115,-34],
  [145,-41,148,-41,147,-43.5], [173,-35,178,-38,175,-41], [173,-41,171,-44,169,-47,167,-46,171,-42],
  [-84,22,-74,20,-77,20], [-74,19.5,-68,19,-71,18], [80,9,82,7,80,6], [12,79,25,80,18,77], [52,71,68,77,57,73],
  [-180,-78,-150,-77,-120,-74,-100,-73,-75,-73,-60,-64,-62,-75,-40,-78,-20,-73,0,-70,40,-69,80,-67,110,-66,140,-66,170,-71,180,-78,180,-90,-180,-90],
];
const LAGHI = [[28,42,31,46,38,47,41,42,35,42], [47,45,52,47,53,42,54,37,50,37,49,41], [-92,47,-85,48,-80,44,-83,42,-87,42]];

// Mondi con una mappa vera in mappe/. mappa: 1 solo colore, 2 colore e rilievo, 3 colore, nuvole, luci e mari
const CREDITI = {
  terra: [3, 'Blue Marble e luci notturne: NASA Earth Observatory. Nuvole vere del 20 marzo 2024: NASA GIBS, satellite Suomi NPP.'], luna: [2, 'NASA, sonda Lunar Reconnaissance Orbiter (LROC, Arizona State University, e LOLA), elaborazione NASA SVS e USGS.'],
  marte: [1, 'NASA e USGS: colori delle sonde Viking, rilievo dello strumento MOLA.'], mercurio: [1, 'NASA, Johns Hopkins APL e USGS, sonda MESSENGER. Tinta aggiunta a immagini in bianco e nero.'],
  giove: [1, 'NASA, JPL e Space Science Institute, sonda Cassini, dicembre 2000.'], io: [1, 'NASA e USGS, sonde Galileo e Voyager.'],
  ...Object.fromEntries(['europa', 'ganimede', 'callisto'].map(k => [k, [1, 'NASA e USGS, sonde Galileo e Voyager. Tinta aggiunta a immagini in bianco e nero; le zone mai riprese sono sfumate.']])),
  ...Object.fromEntries(['plutone', 'caronte'].map(k => [k, [1, 'NASA, Johns Hopkins APL, SwRI e USGS, sonda New Horizons. Tinta aggiunta; il sud, mai ripreso, è sfumato.']])),
  tritone: [1, 'NASA e USGS, sonda Voyager 2. Tinta approssimata; il nord, mai ripreso, è sfumato.'] };
Object.assign(CREDITI, {
  venere: [1, 'NASA e USGS, radar della sonda Magellan: è il suolo sotto le nubi. A occhio vedresti solo una coltre giallastra. Colori aggiunti.'],
  saturno: [1, 'NASA, ESA, A. Simon (NASA Goddard) e programma OPAL, telescopio Hubble, 2024. Colore riportato a quello visibile. Anelli: NASA, JPL e Space Science Institute, sonda Cassini.'],
  urano: [1, 'NASA, ESA, A. Simon (NASA Goddard) e programma OPAL, telescopio Hubble, 2025. Colore riportato a quello visibile; il sud, non visibile, è sfumato.'],
  nettuno: [1, 'NASA, ESA, A. Simon (NASA Goddard) e programma OPAL, telescopio Hubble, 2021. Colore riportato a quello visibile; il nord, non visibile, è sfumato.'],
  titano: [1, 'NASA, JPL, Space Science Institute e USGS, sonda Cassini: è il suolo in infrarosso, sotto la foschia arancione. Colori aggiunti.'],
  cerere: [1, 'NASA, JPL-Caltech, UCLA, MPS, DLR e IDA, sonda Dawn. Tinta aggiunta.'], fobos: [1, 'NASA e USGS, sonde Viking. Tinta aggiunta.'], deimos: [1, 'NASA, sonde Viking, mappa di P. Stooke pubblicata dall’USGS. Tinta aggiunta.'],
  ...Object.fromEntries(['mimas', 'encelado', 'teti', 'dione', 'rea', 'giapeto'].map(k => [k, [1, 'NASA, JPL, Space Science Institute e USGS, sonde Cassini e Voyager. Tinta aggiunta.']])),
  ...Object.fromEntries(['miranda', 'ariel', 'umbriel', 'titania', 'oberon'].map(k => [k, [1, 'NASA, JPL-Caltech e USGS, sonda Voyager 2, 1986: finora si è vista da vicino solo la metà sud. Il nord è sfumato. Tinta aggiunta.']])) });
for (const c of SOLARE.corpi) if (CREDITI[c.id]) [c.mappa, c.credito] = CREDITI[c.id];

// ---------- costruzione dei sistemi lontani ----------
const IT = (x, d = 0) => x.toLocaleString('it-IT', { maximumFractionDigits: d, useGrouping: 'always' });
const semeDi = t => { let h = 7; for (const c of t) h = (h * 31 + c.charCodeAt(0)) % 99991; return h; };
const tipoPianeta = r => r < 1.6 ? 'Pianeta di taglia terrestre' : r < 2.2 ? 'Super-Terra' : r < 4 ? 'Mini-Nettuno' : r < 7 ? 'Pianeta di taglia nettuniana' : 'Gigante gassoso';
const genereStella = s => s.pulsar ? 'pulsar' : s.R && s.R < .05 ? 'nana bianca' : !s.T ? 'stella' : s.T < 2350 ? 'nana bruna o stella molto fredda' : s.R > 3.5 ? 'stella gigante' : s.T < 3900 ? 'nana rossa' : s.T < 5300 ? 'nana arancione' : s.T < 6100 ? 'stella simile al Sole' : s.T < 7500 ? 'stella un po’ più calda del Sole' : 'stella bianca e calda';
const aspettoDa = (r, t, h) => r < 1.7 ? t > 900 ? 'lava' : !t || t > 330 ? 'arido' : t > 230 ? 'mare' : 'gelo' : r < 4 ? t > 1300 && r < 2 ? 'lava' : 'velo' : t > 900 ? h % 5 === 0 ? 'cobalto' : 'rovente' : r < 6.5 ? 'velo' : 'gigante';
// piccola variazione di tinta, così due mondi simili non sono identici
const varia = (hex, h) => '#' + [1, 3, 5].map((i, k) => Math.max(0, Math.min(255, Math.round(parseInt(hex.slice(i, i + 2), 16) * (.88 + ((h >> (k * 3)) % 8) * .034)))).toString(16).padStart(2, 0)).join('');
const METODI = {
  'Transit': 'osservando la stella affievolirsi un poco a ogni suo passaggio', 'Radial Velocity': 'misurando l’oscillazione che la sua gravità imprime alla stella',
  'Microlensing': 'grazie a una lente gravitazionale: la sua massa ha amplificato per breve tempo la luce di una stella più lontana', 'Imaging': 'fotografandolo direttamente accanto alla sua stella',
  'Transit Timing Variations': 'dai piccoli ritardi che provoca nei transiti di un pianeta vicino', 'Astrometry': 'dal minuscolo spostamento della stella nel cielo',
  'Eclipse Timing Variations': 'dai ritardi nelle eclissi reciproche di due stelle', 'Orbital Brightness Modulation': 'dalle variazioni di luce lungo la sua orbita',
  'Pulsar Timing': 'dalle irregolarità nei battiti radio di una pulsar', 'Pulsation Timing Variations': 'dalle variazioni nel ritmo di una stella pulsante', 'Disk Kinematics': 'dai movimenti del gas nel disco attorno alla stella' };
function testoPianeta(p) {
  const t = p.t, anno = p.P, A = p.anno ? `Scoperto nel ${p.anno} ${METODI[p.metodo] || ''}.` : '';
  const B = t ? t > 1500 ? 'È così vicino alla stella da essere rovente, più della lava di un vulcano.' : t > 700 ? 'Riceve molto più calore di Mercurio.' : t > 330 ? 'Fa più caldo che sulla Terra, almeno secondo i calcoli.' : t > 230 ? 'La luce che riceve è paragonabile a quella che scalda la Terra, ma non sappiamo se abbia aria o acqua.' : t > 100 ? 'Riceve poca luce: è un mondo gelido.' : 'È immerso nel buio e nel gelo, lontano dalla sua stella.' : '';
  const C = anno ? anno < 1 ? `Il suo anno dura appena ${IT(anno * 24, 1)} ore.` : anno > 36525 ? 'Impiega secoli a completare un’orbita.' : p.e > .5 ? 'La sua orbita è molto allungata: la distanza dalla stella cambia parecchio durante l’anno.' : '' : '';
  return [A, B, C, p.due ? 'Orbita attorno a due stelle: qui ne è disegnata una sola.' : '', p.dubbio ? 'La sua esistenza è contestata da alcuni studi.' : ''].filter(Boolean).join(' ');
}
// s: { id, nome, dist, R (Soli), T, M (Soli), txt, pulsar, p: [{ l, nome, asp, r, m, a, P, e, t (K), txt, anno, metodo, rNota, mNota, ... }] }
function sistema(s) {
  const T = s.T || 5000, R = s.pulsar ? 1.7e-5 : s.R || (s.M ? s.M ** .8 : 1), g = genereStella(s), k = s.p.length;
  const stella = { id: s.id, nome: s.nome, tipo: s.pulsar ? 'Pulsar' : 'Stella', R: R * RS, T, massa: (s.M || 0) * 1.989e30, g: s.M && s.R && !s.pulsar ? 274 * s.M / R ** 2 : 0, polo: [0, 66.56], W: [0, 20], exo: 1, rStima: !s.R, seme: semeDi(s.nome) % 97,
    txt: s.txt || g[0].toUpperCase() + g.slice(1) + (k > 1 ? ` con ${k} pianeti confermati.` : ' con un pianeta confermato.') + (s.dist ? ` La luce che ne riceviamo oggi è partita circa ${IT(s.dist)} anni fa.` : ''),
    temp: s.T ? 'circa ' + IT(T - 273) + ' °C in superficie' : 'ignota',
    col: s.pulsar ? '#cfe0ff' : T < 3200 ? '#ff9c66' : T < 4000 ? '#ffb37a' : T < 5400 ? '#ffd0a0' : T < 6500 ? '#fff0d6' : '#dfe8ff',
    sup: { k: 3, s: 7, c: T < 4000 ? ['#c63f16', '#ee6a2c', '#ff9a58', '#ffd0a0'] : T < 5400 ? ['#ee8030', '#ffab5c', '#ffcf94', '#ffedd0'] : T < 6500 ? ['#ff9a3c', '#ffc46b', '#ffe3a8', '#fff6dd'] : ['#a9c2ff', '#cbd9ff', '#e6edff', '#ffffff'] } };
  let ultima = .05;
  return { id: s.id, nome: s.nome, alt: s.alt || '', dist: s.dist, corpi: [stella, ...s.p.map((p, i) => {
    const r = p.r || 5, nome = p.nome || s.nome + ' ' + p.l, h = semeDi(nome), base = ASPETTI[p.asp || aspettoDa(r, p.t, h)], a = p.a || ultima * 1.7; ultima = a;
    return { id: s.id + '-' + idDa(p.l), nome, corto: p.l, exo: 1, tipo: p.r ? tipoPianeta(p.r) : 'Pianeta di taglia ignota', R: r * RT, rIgnoto: !p.r, rStima: p.rs, massa: (p.m || 0) * 5.972e24, mMin: p.mMin, mStima: p.ms, g: p.m && p.r ? 9.81 * p.m / r ** 2 : 0,
      aIgnota: !p.a, aStima: p.as, eq: [a, p.P || 0, h % 360, Math.min(.97, p.e || 0), (h * 7) % 360], ecc: p.e, polo: [270, 66.56], sincrono: a < .3, W: [0, 700], rTerre: p.r, tK: p.t, anno: p.anno,
      temp: p.t ? 'circa ' + IT(p.t - 273).replace('-', '−') + ' °C ' + (p.ts ? 'calcolati' : 'stimati') : 'ignota', txt: p.txt || testoPianeta(p), seme: h % 97 + 1,
      ...base, col: p.asp ? base.col : varia(base.col, h), sup: p.asp ? base.sup : { ...base.sup, c: base.sup.c.map(c => varia(c, h)) } };
  })] };
}
const idDa = t => t.toLowerCase().replace(/\+/g, 'p').replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '');

// Sistemi scelti: bastano da soli se il catalogo completo non si carica.
const SISTEMI = [SOLARE, ...ALTRI.map(s => sistema({ ...s, p: s.p.map(([l, asp, r, m, a, P, t, txt, q = 0]) => ({ l, asp, r, m, a, P, t: t === null ? 0 : t + 273, txt, rs: q & 1, mMin: q & 2 })) }))];

// Catalogo completo: esopianeti.csv, dal NASA Exoplanet Archive. I nomi qui sotto collegano i sistemi scelti ai loro nomi ufficiali.
const NOMI_NASA = { 'Proxima Cen': 'proxima', 'TRAPPIST-1': 'trappist-1', '55 Cnc': 'cancri-55', '51 Peg': 'pegasi-51', 'HD 189733': 'hd-189733', 'TOI-700': 'toi-700', 'K2-18': 'k2-18', 'HR 8799': 'hr-8799', 'Kepler-186': 'kepler-186', 'KOI-351': 'kepler-90' };
function leggiCatalogo(testo) {
  const num = x => x === '' ? 0 : +x, gruppi = new Map(), usati = new Set(['sole', ...SOLARE.corpi.map(c => c.id), ...ALTRI.map(s => s.id)]);
  for (const riga of testo.trim().split('\n').slice(1)) {
    const [st, d, sR, sT, sM, l, r, m, a, P, e, t, anno, metodo, nt] = riga.replace(/"/g, '').split(',');
    let s = gruppi.get(st);
    if (!s) {
      const noto = ALTRI.find(x => x.id === NOMI_NASA[st]); let id = noto?.id || idDa(st); if (!noto) { while (usati.has(id)) id += '-x'; usati.add(id); }
      gruppi.set(st, s = { id, nome: noto?.nome || st, alt: noto ? st : '', txt: noto?.txt, noto, dist: num(d), R: num(sR), T: num(sT), M: num(sM), pulsar: metodo === 'Pulsar Timing', p: [] });
    }
    const c = s.noto?.p.find(x => x[0] === l), n = x => nt.includes(x);
    s.p.push({ l, asp: c?.[1], txt: c?.[7], r: num(r), m: num(m), a: num(a), P: num(P), e: num(e), t: num(t), anno, metodo, rs: n('r') || n('R'), ms: n('m'), mMin: n('i'), as: n('a'), ts: n('t'), due: n('b'), dubbio: n('c') });
  }
  return [...gruppi.values()].map(sistema);
}
