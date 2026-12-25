# Spinning Flower Bouquets 🌹🌻

An interactive 3D bouquet web app built with Three.js, vanilla HTML/CSS, and ES modules — ready for GitHub Pages with zero build step.

## Project Structure

```text
spinning-flower/
├── index.html                    # Entry page (greeting, inventory, 3D stage)
├── README.md
└── src/
    ├── styles/
    │   └── main.css              # Layout, glassmorphic cards, iPhone safe-area styles
    └── js/
        ├── main.js               # App state, screen navigation, render loop
        ├── utils/
        │   └── rng.js            # Seeded PRNG for organic layouts
        ├── scene/
        │   ├── setupScene.js     # Three.js renderer, camera, lights, sparkles, OrbitControls
        │   ├── geometry.js       # Procedural petal, calyx, leaf, stem, and ribbon builders
        │   ├── greenery.js       # Perimeter foliage, filler sprigs, and spiral stems
        │   └── bow.js            # Satin ribbon wrap, knot, loops, and swallowtail tails
        └── bouquets/
            ├── index.js          # Bouquet catalog registry
            ├── blushRoses.js     # Blush Pink Roses (27 blooms)
            └── sunflowers.js     # Sunlit Sunflowers (19 blooms)
```

## Local Preview

ES modules require an HTTP server:

```bash
python3 -m http.server 8095
```

Then open `http://localhost:8095`.
