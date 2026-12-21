Static instances of the site's own web fonts (public/assets/fonts), made with fontTools so the
share-image renderer (src/og/render.mjs) can use them at build time. They are not served.

- heading-800.ttf: Plus Jakarta Sans, weight 800. SIL Open Font License 1.1.
- body-500.ttf, body-700.ttf: Inter, weights 500 and 700. SIL Open Font License 1.1.

To remake them after changing the fonts: instantiate the variable woff2 at the weight with
fontTools.varLib.instancer, save it as TTF, then regenerate ../metrics.json (character widths).
