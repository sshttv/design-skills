[← Design Skills](../../README.md)

# Optical Gradients

Create a series of **4096 × 4096 sRGB PNGs** with no text or borders. The renderer generates a fresh composition and palette for each image. You can also hold the layout fixed and change only the colors, as in these three renders.

![One composition in blue and yellow, coral, and green and peach](../../examples/optical-gradients/variations.jpg)

**[Download Optical Gradients 1.7.1](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.1/downloads/optical-gradients.zip)** · [Installation](#installation) · [Creative controls](#creative-controls) · [How it works](#how-it-works) · [4K samples](#4k-samples) · [Changelog](#changelog)

## Try it

After [installation](#installation), start a new chat and ask in your own language.

> Create four optical gradients. Use warm colors for two and cool colors for two. Give each one a distinct composition and palette.

Name **Optical Gradients** explicitly, use `optical-gradients` or translate the style name. A request for a generic background leaves the choice of style open.

For a series, you get a numbered preview, a ZIP of the original 4K PNGs and a separate link to each image. If the preview does not appear in chat, open the preview link. Numbers sit outside the artwork.

![Three independently generated compositions in deep green, blue and amber](../../examples/optical-gradients/series.jpg)

## Installation

Rendering requires **Node.js 22 or later**, code execution and a writable folder. The bundled renderer works locally with no network requests, external image model, API keys or npm dependencies.

### ChatGPT and Claude

Use the **[skill ZIP](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.1/downloads/optical-gradients.zip)**. Keep the archive intact when uploading it.

- **ChatGPT** – Where skill uploads are available, open **Plugins → Skills → Add → Upload from your computer**.
- **Claude** – Open **Plugins → Add → Upload plugin**. In the older interface, open **Customize → Skills**, choose **Create skill**, then **Upload a skill**. Enable code execution and file creation.

Select the ZIP, check that the skill is enabled and start a new chat.

### Codex

Add the marketplace once. If you already have it, run only the second command.

```sh
codex plugin marketplace add sshttv/design-skills
codex plugin add optical-gradients@sshttv-design
```

### Claude Code

Add the marketplace once, then install the plugin.

```sh
claude plugin marketplace add sshttv/design-skills
claude plugin install optical-gradients@sshttv-design
```

Start a fresh session after installation.

### Updating an installation

For a manual installation, download the latest ZIP from the top of this guide and replace your copy. For a marketplace installation, refresh the marketplace and update the plugin. If your assistant reads directly from a connected source, keep that source up to date. Enable only one copy under the same name.

## Creative controls

Keep one decision fixed to see what another one changes.

| Control | Example request |
| --- | --- |
| Composition | Make six optical gradients in grayscale. Vary the shapes and the spacing between rays. |
| Color | Keep the composition of optical gradient 03 and try four new palettes. |
| Focus | Keep optical gradient 02’s composition and palette. Compare three levels of blur at the same grain setting. |
| Grain | Render the same optical gradient twice, once with the original grain and once without it. |

Save the selected `run.json` and the index of each image you want to revisit. Since 1.7.1, `engine` and `version` identify the renderer that wrote that file. A new selection records the version used for selection. Older recipes still work without these fields.

## How it works

Follow one composition from the first axes to a full-resolution render. The diagrams use the [first saved recipe](../../examples/optical-gradients/run.json).

[Geometry](#geometry) · [Series selection](#series-selection) · [Color](#color) · [Color across a series](#color-across-a-series) · [Focus and grain](#focus-and-grain)

### Geometry

![Four axes, the grayscale composition and the final color render](../../examples/optical-gradients/geometry.jpg)

Follow the dark wedge through the center. The long sweep of light on the right and the shorter marks at the lower left narrow the space between them. The first panel shows the axes and outlines before deformation. The second isolates the tonal structure. The third adds color.

Three to five fields shape the image. Each new field shifts along and across a parent axis, then turns by 0.34–1.91 radians in either direction. This keeps the fields related even if they meet outside the frame.

| Field | Center (x, y) | Angle | Half-length / half-width | Visible effect |
| --- | --- | ---: | --- | --- |
| 1 | 0.191 / 0.099 | −10.3° | 0.839 / 0.232 | A warm patch at the upper left |
| 2 | −0.040 / 0.012 | 98.4° | 0.801 / 0.250 | A cool left edge |
| 3 | 0.675 / 0.343 | 58.5° | 0.900 / 0.175 | A long diagonal on the right |
| 4 | −0.040 / 0.606 | 29.3° | 0.733 / 0.229 | Short cuts in the blue area below |

**From a point to a pixel.** The square has a side of 1. Start at the top left, with Y increasing downwards. For a center at `(a, b)`, take `dx = x − a` and `dy = y − b`. Project the point along and across the axis.

```text
p  = ( dx × cos θ + dy × sin θ) / half-length
q₀ = (−dx × sin θ + dy × cos θ) / half-width
q  = q₀ − bend × p²
ρ  = √(p² + (q / max(0.18, 1 + taper × p))²)
```

In field 3, the point `(0.75, 0.50)` gives `p ≈ 0.193` and `q₀ ≈ 0.102`, close to the axis. Opacity fades smoothly around `ρ = 1`. The two edges have different softness. This composition has 20 base layers and 219 local streaks. Some overlap or fall outside the frame.

<details>
<summary>How the generator filters similar shapes</summary>

Before choosing colors, the script tests a 28 × 28 neutral map. Out of 784 samples, 99 are dark (below 63), 217 are light (above 123), including 65 highlights (above 174). The respective limits are 72–465, 105–475 and 22–205.

Each 4 × 4 block becomes one average in a 7 × 7 grid. The generator centers and normalizes the grid and compares it with rotations and reflections of prior layouts. Maximum absolute correlation here is 0.617, below the rejection threshold of 0.79. A separate check on the finished color PNG returns 0.599. Scores above 0.74 flag a visual review.

</details>

### Series selection

The selector chooses compositions as a group. For four images from 24 drafts, the selector can compare all **10,626 possible groups**. Two pictures with different colors can still have the same structure. The selector sees each draft as an 84 × 84 exposure in the same neutral palette, with grain off.

1. **Light and shadow.** The engine compares the exposure with a second pass that lifts only broad shadow masks. If a mask hides too much light, the engine tries four local adjustments. It keeps the rays fixed and checks that the image retains deep shadows, contrast and glints. A naturally dark background can stay dark.
2. **Shape and direction.** The 7 × 7 grid captures the large shapes, including rotated or reflected matches. On a 28 × 28 grid, each visible edge contributes to two adjacent bins in a 12-bin direction histogram, weighted by edge strength. Two histograms overlap by `sum(min(a[i], b[i]))`. A value of 1 means their direction profiles match.
3. **Group choice.** The score considers the closest pair, the average similarity across pairs, the position of the light and the detail visible inside the light and midtones. It penalizes empty shapes and repetitive streaks. A lower score wins. For large searches, `exact: false` indicates an approximate result. Palette differences are reported only after selection.

For example, selecting four from the 24 drafts in the geometry test picks drafts 3, 10, 12 and 15. On draft 3 the estimated fraction of light blocked by broad shadows falls from 0.498 to 0.308. Moving every palette forward by seven places leaves the selections and mask adjustments unchanged.

Keep the selected `run.json`, including any `shadows` entries. To extend a series, pass the earlier selections after `--against`. After the [series example](#color-across-a-series), run `node scripts/map.cjs --select next 4 batch/run.json --against layouts/run.json`. Keep fixed compositions and approved recipes out of the selection step.

### Color

![The ten swatches in generator order](../../examples/optical-gradients/palette.png)

`auto/248/107` requests two OKLCH hue angles. The active midtone can move by ±9° and the lit side by ±8°. This run pairs a saturated blue with a warm yellow and uses a muted green between them.

| Roles | Purpose | Color decision |
| --- | --- | --- |
| 1–3 | Shadow and environment | As lightness increases, hue moves from 283° to 256°. |
| 4 | Active midtone | Blue `#2D93DB` reaches a chroma of 0.141. |
| 5–6 | Reflections | Cyan and cool lilac sit on opposite sides of the blue hue. |
| 7 | Transition | Green `#7FA382` has a chroma of 0.062 and softens the blue-to-yellow transition. |
| 8–10 | Lit field, light and glint | Chroma falls from 0.077 to 0.038. The glint stays warm. |

**Calculating the transition.** Let L, M and H stand for the lightness of shadow, midtone and glint. With a random k between 0 and 1, `L = 0.19 + 0.36 × k^2.6`. M moves 34–49% of the way from L to 1. H takes the larger of a random number in 0.85–0.95 and M + 0.17.

Here M ≈ 0.640 and H ≈ 0.922. The transition takes 14% of the gap, so `0.640 + 0.14 × (0.922 − 0.640) ≈ 0.679`. For out-of-gamut colors, the script multiplies chroma by 0.93 until the color fits sRGB. The table uses rounded measurements from 8-bit sRGB.

The [three variations at the top](#optical-gradients) preserve the axes, glints, grain and target lightness of each role while changing hue and chroma. The [three saved recipes](../../examples/optical-gradients/run.json) are numbered 1–3 from left to right.

To compare palettes, the script checks roles 1, 4, 5, 7, 8 and 10 in OKLab. It computes `(0.47 × ΔL)² + Δa² + Δb²` per role, then takes the square root of the mean over all six. A change in lightness alone carries less weight. The minimum distance within a series is 0.051, or 0.039 with a hue constraint. For saved history the threshold is 0.032.

### Color across a series

A small glint can look striking in a swatch and almost disappear in the image. The generator renders small optical proofs on the actual layout, without grain. It sorts the pixels by lightness, splits them into eight equal groups and averages the OKLab color in each group. A wide shadow can span several groups. A tiny highlight changes only part of one group.

For each band, let `d` be the difference between the two mean (a, b) vectors. The `colorGap` is `sqrt(0.7 × mean(|d|²) + 0.3 × |mean(d)|²)`. The first term compares how the color changes from shadow to light. The second compares the overall cast. Exposure alone does not raise the score. A separate preference rewards undertone changes inside each image and limits the incentive to increase saturation.

For a set of automatic colors, the generator aims for a gap of 0.065. The final PNG check flags gaps below 0.055 or a legacy tone gap below 0.035 for visual review. These are working thresholds for this style. Large sets and narrow hue ranges can still yield close pairs.

To make a new series, run these commands in a writable, unpacked skill directory. Review the selected layouts in grayscale before balancing their colors.

```sh
node scripts/map.cjs --preflight .
node scripts/map.cjs batch 24
node scripts/map.cjs --select layouts 4 batch/run.json
node scripts/map.cjs --proof "@layouts/run.json#1" first-layout.png --gray
node scripts/map.cjs --balance selected "@layouts/run.json#1" "@layouts/run.json#2" "@layouts/run.json#3" "@layouts/run.json#4"
node scripts/map.cjs --proof "@selected/run.json#1" first.png
```

The selection keeps the original order. The first image in a close pair keeps its color. The generator tries a new palette for the later image with the same target lightness for each role. It keeps a replacement only if the distance to the nearest palette in the full selection increases. Geometry, focus and grain stay fixed. Check `recolored` and `reviewColor` in the new recipe. Skip this step for locked colors and constrained hue ranges.

### Focus and grain

![Two 440 × 260 crops before and after grain](../../examples/optical-gradients/grain.png)

Each crop is 440 × 260 pixels. The left has `--grain 0`, the right has the default `--grain 1`. After blending the layers, the renderer adds the same offset to all three channels. With two random numbers between 0 and 1, the offset is `3.7 × grain × (r₁ + r₂ − 1)`. Keep the same map and try `--blur 1.25` to soften the edges.

## 4K samples

[![Light falling diagonally across a blue field](../../examples/optical-gradients/arc-12.jpg)](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.1/examples/optical-gradients/arc-12-4k.jpg)

[4096 × 4096 PNG without grain](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.1/examples/optical-gradients/arc-12-smooth.png) · [4096 × 4096 JPEG with grain](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.1/examples/optical-gradients/arc-12-4k.jpg)

The default output is a PNG with grain. [Run the example](#reproduce-this-image) for the lossless original. This page uses a JPEG for viewing.

This is the seventh accepted map for the seed `arc-12`. The internal ID is `arc-12/75` because the generator filters out candidates. The layout ID and the ten original colors are stored together in the example recipe. Selecting colors for a new batch can produce a different palette even with the same layout seed.

## Technical requirements

Use a writable directory and Node.js 22 or later. To reproduce the example below, check out the repository so you have the saved recipes as well as the renderer.

### Check your setup

Start in a writable folder. From an unpacked skill directory, run `node scripts/map.cjs --preflight .`. From another folder, use the absolute path to the script. The test renders a 32 × 32 sample using the optical engine, writes and reads a temporary PNG, then removes it. A successful check returns `"ready":true` and the engine version. It does not change your history.

If your chat cannot run the test, the skill should stop and explain how to retry. Use a regular chat with code execution or run the same script locally. An alternative renderer can change the geometry, light and grain. The skill requires an explicit request for a separate experiment before switching tools.

## Reproduce this image

Start at the root of a fresh checkout. Use the first saved recipe for the blue and yellow example. The second and third recipes use the same composition.

```sh
cd plugins/optical-gradients/skills/optical-gradients
node scripts/map.cjs --preflight .
node scripts/map.cjs --explain "@../../../../examples/optical-gradients/run.json#1"
node scripts/map.cjs --render "@../../../../examples/optical-gradients/run.json#1" final-07.png
node scripts/map.cjs --check final-07.png
```

The 400 × 400 maps are only for selection. The renderer reads the layout ID, any shadow adjustments and ten colors from `run.json` and computes all 16,777,216 pixels directly. For a new series, follow the [selection and color example](#color-across-a-series).

### Run the tests

From the repository root, run `node tests/geometry.cjs` to check composition selection, palette independence, shadow replay and exclusion of earlier picks. Run `node tests/palettes.cjs` for palette selection and lock checks. Run `node tests/smoke.cjs` to test the install. The test removes the temporary draft images before checking that the renderer still produces the full PNG.

## Changelog

- [**1.7.1**](https://github.com/sshttv/design-skills/tree/optical-gradients-v1.7.1) – Saved recipes record which engine and version wrote them.
- [**1.7.0**](https://github.com/sshttv/design-skills/tree/optical-gradients-v1.7.0) – Composition selection compares grayscale layouts and adjusts broad shadows independently of color.
- [**1.6.0**](https://github.com/sshttv/design-skills/tree/optical-gradients-v1.6.0) – Palette balancing compares how colors appear after the light layers blend.
- [**1.5.0**](https://github.com/sshttv/design-skills/tree/optical-gradients-v1.5.0) – A readiness check stops generation if the bundled renderer cannot run.
- [**1.4.0**](https://github.com/sshttv/design-skills/tree/optical-gradients-v1.4.0) – Series include a linked preview, a lossless ZIP and individual PNGs.
- [**1.3.1**](https://github.com/sshttv/design-skills/tree/optical-gradients-v1.3.1) – English instructions and examples for the public package.
- [**1.3.0**](https://github.com/sshttv/design-skills/tree/optical-gradients-v1.3.0) – Native 4096 × 4096 rendering and illustrated geometry and color calculations.
- [**1.2.0**](https://github.com/sshttv/design-skills/tree/optical-gradients-v1.2.0) – First standalone ZIP in the Design Skills catalog.

---

[Design Skills](../../README.md) · [Skill instructions](skills/optical-gradients/SKILL.md) · [Generator source](skills/optical-gradients/scripts/map.cjs) · [Earlier studies](../../examples/optical-gradients.jpg)
