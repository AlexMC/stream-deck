# Stream Deck+ tools

The page about [Pocket Deck](https://github.com/AlexMC/pocket-deck), [Rex Deck](https://github.com/AlexMC/rex-deck), [Print Deck](https://github.com/AlexMC/print-deck) and [deck-attention](https://github.com/AlexMC/deck-attention), served by GitHub Pages at <https://alexmc.github.io/stream-deck/>.

It's plain HTML and CSS with no build step and no scripts: `index.html`, `privacy.html`, `404.html` and `styles.css`. To look at it locally:

```sh
python3 -m http.server 8000   # then open http://localhost:8000/
```

`404.html` links from `/stream-deck/`, as GitHub Pages serves it at any missing address, so it only looks right once deployed.

## Pictures

Every deck on the site shows made-up agents and a recorded print, never anyone's real panes, printers or music. They're drawn by the projects' own code, from the data in `tools/decks.mjs`, so they look exactly as the decks do. The tools expect `pocket-deck`, `rex-deck` and `print-deck` checked out next to this repo, with their renderers built:

```sh
(cd ../rex-deck && npx tsc --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck --outDir .preview src/model.ts src/themes.ts src/render.ts)
(cd ../print-deck && npx tsc --target ES2022 --module NodeNext --moduleResolution NodeNext --strict --skipLibCheck --outDir .preview --rootDir src src/bambu/state.ts src/render.ts)
(cd ../pocket-deck && npm install && npm run build)
```

- `node tools/pictures.mjs` draws the Rex Deck and Print Deck pictures into `images/`, `og.png`, and the favicon set from `icon.svg` (needs `rsvg-convert`, `cwebp` and ImageMagick).
- `node tools/demo-host.mjs` serves Pocket Deck's real panel at <http://localhost:47880/>, fed with those decks, for the Pocket Deck screenshots. They were taken in a browser at 3× and saved in `images/` at 1× and 2× their size on screen: the panel at full scale with its title bar shown, the Island opened, and the Halo.

## License

MIT, see [LICENSE](LICENSE).
