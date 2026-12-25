<a href="https://funckingcat.github.io/Pseudolith/"><img src="docs/showcase/cover.jpg" width="100%" alt="Pseudolith — a salmon sky over a city of arches, cut through with fragments of an invented script"></a>

<p align="center">
  <strong><a href="https://funckingcat.github.io/Pseudolith/">Open Pseudolith ↗</a></strong> &nbsp; · &nbsp;
  <a href="#seed-gallery">Seed gallery</a> &nbsp; · &nbsp;
  <a href="#publish-a-site">Publish a site</a> &nbsp; · &nbsp;
  <a href="#run-locally">Run locally</a> &nbsp; · &nbsp;
  <a href="README.ru.md">По-русски</a>
</p>

# Pseudolith

**What would the web look like if another civilization had invented it?**

Type a phrase and Pseudolith builds a website in a language you’ve never seen. A word in the margin becomes the title of the next page. Turn over a strip of woven fabric and a second witness tells the story. You can follow the references without reading a single letter.

Each site has **24–48 linked pages**, its own writing system and a way of moving through it. The generator runs in your browser. No account, API key or AI service. Download a ZIP and publish it on any static host.

## Seed gallery

[Open the generator](https://funckingcat.github.io/Pseudolith/), enter a seed exactly as shown and press **Enter**. Try the same gesture in two different worlds.

| `paper` · 44 pages | `monolith` · 37 pages |
| :--- | :--- |
| ![A bright yellow and pink stage opens from a word into a new scene](docs/showcase/paper.gif) | ![Bands of woven imagery slide in from opposite edges to form the next page](docs/showcase/monolith.gif) |
| **The playbill.** Follow the illustration. Watch where the next headline lands. | **The tapestry.** Switch sides to read the reverse, then follow a thread. |
| **`abyss` · 24 pages** | **`iris` · 24 pages** |
| ![Luminous filaments and a sliced circular print against a dark field](docs/showcase/abyss.jpg) | ![A cutaway drawing in orange, black and white with an angular inscription](docs/showcase/iris.jpg) |
| **The field journal.** Drag across the light to see which observations overlap. | **The foundry.** Pull the casting apart to see its cross section. |
| **`atlas` · 36 pages** | **`cobalt` · 33 pages** |
| ![A shifting multicolour imprint on a pale green page](docs/showcase/atlas.jpg) | ![A golden city beside water, with a folded metallic form visible through the page](docs/showcase/cobalt.jpg) |
| **The hidden verse.** Rub the surface to uncover a line of writing. | **The travelogue.** Hold the panorama and move through its layers of light. |

**Random** opens a fresh site, even from an inner page. **Go Back** returns to the generator with the current seed in the input. Use your browser’s Back and Forward buttons to retrace a route *inside* the site.

## Publish a site

1. Click **Download** from any page. The ZIP contains the whole site you’re viewing.
2. Extract it and keep the files together. Each HTML document loads the shared `work.js` to draw the page and handle interactions.
3. Upload the **contents** to a static host. Relative links work at a domain root or under a path such as `/archive/`.

```text
index.html     Home page
p1.html        First internal address
p2.html        …and one file for each remaining page
work.js        This site's recipe, artwork and reader
```

To preview the export, run `python3 -m http.server 8000 --bind 127.0.0.1` in the extracted folder and open [127.0.0.1:8000](http://127.0.0.1:8000/). Use HTTP rather than opening the file directly. Visitors need JavaScript, but no build step, backend, CDN or connection to Pseudolith. The generator controls and original seed phrase stay out of the export.

> **Keep the ZIP if you love a particular site.** A seed reproduces the same work in the same build. Case and spaces matter; Unicode is normalized to NFC. A later engine can interpret the same seed differently.

## The writing is part of the world

![Sixteen generated titles, from the block cuts of entropy to the pen strokes of fossil, labelled by seed](docs/showcase/lettering.png)

*Sixteen actual titles, turned horizontally and printed in one ink for comparison. The words beneath them are seeds, not translations.*

In `abyss`, two journal entries can cite each other only if their visits to a pool of light overlap. Move the slider and different references light up. That relationship shapes the [page graph](src/v25/score.js), the [opening words](src/v25/text.js) and the [interactive illustration](src/v25/publication.js).

### How a seed becomes a site

The engine combines **16 printing techniques** from the first experiments with **19 ways to construct a publication**. That gives 304 pairings of rules, not 304 fixed sites.

| Stage | What happens | Source |
| :--- | :--- | :--- |
| Compose | The seed selects a pairing. The publication builds its vocabulary, articles and links. | [Seed](src/base.js) · [Pairing](src/score.js) |
| Cut | Letter strokes and their joints become printing surfaces. The print borrows names, colours and connections from the publication. | [Relief](src/relief.js) |
| Bind | Cuts in the illustration expose the second print. Scroll and pointer movement shift it behind the page. | [Binding](src/bind.js) |
| Read | A shared reader handles history, position and reduced motion. Each publication supplies its own transition. | [Reader](src/read.js) · [Woven transition](src/v33/reader.js) |
| Export | The preview and ZIP use the same generated files. Only the selected pair ships with the work. | [Exporter](src/app.js) · [Build](scripts/build.js) |

## Run locally

Use Node.js 20+ and npm. No environment variables or credentials are required.

```sh
git clone https://github.com/FunckingCat/Pseudolith.git
cd Pseudolith
npm ci
npm run dev
```

Open [127.0.0.1:5174](http://127.0.0.1:5174/) and refresh after editing the source.

<details>
<summary><strong>Build and host the generator itself</strong></summary>

```sh
node scripts/build.js dist "$(git rev-parse --short HEAD)"
python3 -m http.server 8000 --bind 127.0.0.1 --directory dist
```

`dist/index.html` contains the **generator**, including all printing techniques and publications. This is different from the individual site exported by **Download**. GitHub Pages serves a static build from the [gh-pages branch](https://github.com/FunckingCat/Pseudolith/tree/gh-pages). Pushing source to `master` does not redeploy it.

</details>

<details>
<summary><strong>Test determinism, navigation and ZIP exports</strong></summary>

```sh
npm test
```

The Node tests cover all 304 pairings, including reachability and shared vocabulary. For an end-to-end run, use a POSIX shell, Python 3.9+, Git and Playwright Chromium:

```sh
npx playwright install chromium
out="$(mktemp -d)"
sh scripts/verify-site "$out" 036 abyss monolith entropy void
```

The browser suite checks seed replay, keyboard and touch input, real downloads and extracted sites served at two paths without external requests. It writes the build, contact sheets and a separate blind sample of 24 sites to `$out`. `036` is a test build label, not a version selector.

</details>

## Field notes

The [checkpoint tags](https://github.com/FunckingCat/Pseudolith/tags) preserve the experiments that led here. The cover reworks `lumen`; the gallery shows browser captures from [build 2946504](https://github.com/FunckingCat/Pseudolith/commit/2946504). The stills use a 1440 × 890 browser window. The two loops slow down real page transitions captured at 866 × 556.

[Design brief](docs/spec.md) · [Visual references](docs/references.md) · [Local release checks](docs/delivery.md) · [Report a problem](https://github.com/FunckingCat/Pseudolith/issues/new)

If a site breaks, include the seed, build label, browser, viewport size and the steps that led there. Only share a seed you’re comfortable making public.
