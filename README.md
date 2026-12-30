# Hádaj, na čo myslím

Slovenská spoločenská hra pre rodinu a priateľov. Hrá sa v prehliadači na jednom alebo viacerých telefónoch.

- `slova.js`: témy a slová
- `pravidla.js`: pravidlá hry
- `siet.js`: prepojenie telefónov (PeerJS) a QR kód
- `jsqr.js`: čítanie QR kódu z kamery (jsQR 1.4.0, licencia Apache-2.0)
- `svety.js`: mapy More s ostrovmi, Vesmír a Vianočná krajina
- `mapa3d.js`: 3D mapa, panáčikovia a kamera (three.js 0.160.0 v `three.min.js`, licencia MIT)
- `postavy.js` a `ludia.js`: 32 animovaných postáv (kostra, zoznam a pohyby), `postavy/`: model každej postavy zvlášť, sťahuje sa až keď je v hre, `postavy.webp`: ich portréty, `cele.webp`: celé postavy
- `kresby.js`: ikony a kreslená mapa pre zariadenia bez 3D
- `mapy.webp`: obrázky máp na výber, `manifest.json`, `sw.js` a `ikona-*.png`: hra na ploche telefónu a bez internetu
- `app.js`, `styl.css`: obrazovky a vzhľad
