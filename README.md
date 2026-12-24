# Ulugh Beg Observatory

An interactive 3D reconstruction of the Ulugh Beg Observatory in Samarkand, built in the 1420s. Made with Three.js; every texture is generated in code.

## Open it

**[Open it in your browser](https://ss-diyor.github.io/ulugh-beg-observatory/)**

To use it offline, download `ulugh-beg-observatory.html` and double-click it. It is one self-contained file. Either way you need a browser with WebGL 2.

## What it does

- **Views:** Exterior, Cutaway arc, Top-down and Entrance (keys 1 to 4)
- **Cutaway (C):** removes the building and hill west of the meridian to show the arc, 11 m underground
- **Solar meridian (S):** follows the noon sunbeam along the arc for any day of the year
- **Labels (L):** callouts for the main parts
- **Measure the sky (O):** an observing game. Lay a ring on the noon sunspot at each solstice, read the scale, and work out the latitude of Samarkand and the tilt of the Earth, then compare with Ulugh Beg's values

Drag to orbit, scroll or pinch to zoom, right-drag or use two fingers to pan.

## Evidence and reconstruction

Documented: an arc radius of about 40.2 m (one degree spans 70.2 cm), a trench about 11 m deep, and a three-storey brick drum about 46 m across and 30 to 33 m high. One study gives 48 m and 45 m.

Reconstructed: the façade pattern, the portal and its eastern position, the galleries, the courtyard and the roof instruments. Only the foundations and the lower arc survive.

Sources:

- [A. Shchetnikov, Large Meridian Instrument of the Samarkand Observatory](https://classics.nsu.ru/schole/assets/files/20-2-shchetnikov-2.pdf)
- [Ulugh Beg, Prince of Stars](https://arxiv.org/pdf/1804.08352)
- [Ulughbek and his Observatory](https://www.astro.umd.edu/~jph/Ulughbek_and_his_Observatory.pdf)
- [Silk Road Seattle, University of Washington](https://depts.washington.edu/silkroad/cities/uz/samarkand/obser.html)
- [Wikipedia: Ulugh Beg Observatory](https://en.wikipedia.org/wiki/Ulugh_Beg_Observatory)

## Change it

The source is in `index.html`, `css/` and `js/`. Dimensions are in `js/config.js`.

```
npm install
npm run build
```

The build rewrites `ulugh-beg-observatory.html`. To run the unbundled source, serve the folder, for example with `python -m http.server 8123`.

## Third-party

Three.js (MIT). Alegreya Sans and Reem Kufi (SIL Open Font License 1.1).
