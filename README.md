# Design Skills

[Download Optical Gradients 1.7.0](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.0/downloads/optical-gradients.zip) · [Releases](https://github.com/sshttv/design-skills/releases)

## Optical Gradients

Each background is a **4096 × 4096 sRGB PNG** with no text or borders. The script generates a new composition and a new palette for each image. Directional light, uneven focus and a fine matte grain hold the series together.

![Three independent compositions in deep green, blue and amber](examples/optical-gradients/series.jpg)

[4K samples](#4k-samples) · [Geometry](#geometry) · [Series selection](#series-selection) · [Color](#color) · [Reproduce this image](#reproduce-this-image)

## Try it

Pick one installation method below, then start a fresh chat.

> Create four optical gradients. Use warm colors for two and cool colors for two. Give each one a distinct composition and palette.

Mention **Optical Gradients** or `optical-gradients` explicitly. A generic request for a background should leave the style open.

For a series, you get a numbered preview with its own download link, a ZIP containing all the original 4K PNGs, and a separate link to each image. The numbers sit outside the artwork. If the preview does not appear in chat, open the preview link.

### Claude and ChatGPT

[Download the skill ZIP](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.0/downloads/optical-gradients.zip). In Claude, use **Plugins → Add → Upload plugin** or **Customize → Skills → Upload a skill**. In ChatGPT, if your workspace supports skill uploads, open **Skills → Add → Upload from your computer**. Select the skill ZIP and check that the skill is enabled. GitHub’s full source archive has a different layout.

### Codex

```sh
codex plugin marketplace add sshttv/design-skills
codex plugin add optical-gradients@sshttv-design
```

### Claude Code

```sh
claude plugin marketplace add sshttv/design-skills
claude plugin install optical-gradients@sshttv-design
```

Start a new session after installation. Only the first installation requires adding this marketplace. You can ask in your own language. Name the optical gradient style explicitly.

## What to expect

- **Composition** – “Make six optical gradients in grayscale and vary the shapes and spacing.”
- **Color** – “Use the geometry of image 03 and explore four optical gradient palettes.”
- **Focus** – “Keep optical gradient 02’s composition and palette. Compare three blur and grain settings.”

Rendering requires a code execution environment with Node.js 22+ and permission to create files. It needs no external image model, API keys or npm packages. It makes no network requests.

### Check your setup

Start in a writable folder. From an unpacked skill directory, run `node scripts/map.cjs --preflight .`. From another folder, use the absolute path to the script. The test renders a 32 × 32 sample using the optical engine, writes and reads a temporary PNG, then removes it. A successful check returns `"ready":true` and the engine version. It does not change your history.

If your chat cannot run the test, the skill should stop and explain how to retry. Use a regular chat with code execution or run the same script locally. An alternative renderer can change the geometry, light and grain. The skill requires an explicit request for a separate experiment before switching tools.

### Updating an installation

For a manual ZIP installation, get the skill ZIP from the latest release and replace your previous copy. For marketplace installations, refresh the marketplace and update the installed plugin before opening a new session. An assistant that reads the skill from a connected source only needs that source. Avoid enabling two copies under the same name.

## 4K samples

[![Light falling diagonally across a blue field](examples/optical-gradients/arc-12.jpg)](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.0/examples/optical-gradients/arc-12-4k.jpg)

[4096 × 4096 PNG without grain](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.0/examples/optical-gradients/arc-12-smooth.png) · [4096 × 4096 JPEG with grain](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.7.0/examples/optical-gradients/arc-12-4k.jpg)

The default output is a PNG with grain. [Run the example](#reproduce-this-image) for the lossless original. This page uses a JPEG for viewing.

This is the seventh accepted map for the seed `arc-12`. The internal ID is `arc-12/75` because the generator filters out candidates. The layout ID and the ten original colors are stored together in the example recipe. Selecting colors for a new batch can produce a different palette even with the same layout seed.

## Geometry

![Four axes, the grayscale composition and the final color render](examples/optical-gradients/geometry.jpg)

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

Version 1.7 chooses the compositions together. For four images from 24 drafts, the selector can compare all **10,626 possible groups**. Two pictures with different colors can still have the same structure. The selector sees each draft as an 84 × 84 exposure in the same neutral palette, with grain off.

1. **Light and shadow.** The engine compares the exposure with a second pass that lifts only broad shadow masks. If a mask hides too much light, the engine tries four local adjustments. It keeps the rays fixed and checks that the image retains deep shadows, contrast and glints. A naturally dark background can stay dark.
2. **Shape and direction.** The 7 × 7 grid captures the large shapes, including rotated or reflected matches. On a 28 × 28 grid, each visible edge contributes to two adjacent bins in a 12-bin direction histogram, weighted by edge strength. Two histograms overlap by `sum(min(a[i], b[i]))`. A value of 1 means their direction profiles match.
3. **Group choice.** The score considers the closest pair, the average similarity across pairs, the position of the light and the detail visible inside the light and midtones. It penalizes empty shapes and repetitive streaks. A lower score wins. For large searches, `exact: false` indicates an approximate result. Palette differences are reported only after selection.

For example, selecting four from the 24 drafts in the geometry test picks drafts 3, 10, 12 and 15. On draft 3 the estimated fraction of light blocked by broad shadows falls from 0.498 to 0.308. Moving every palette forward by seven places leaves the selections and mask adjustments unchanged.

Keep the selected `run.json`, including any `shadows` entries. To extend a series, pass the earlier selections after `--against`. For example, after the commands below, run `node scripts/map.cjs --select next 4 batch/run.json --against layouts/run.json`. Keep fixed compositions and approved recipes out of the selection step.

## Color

![The ten swatches in generator order](examples/optical-gradients/palette.png)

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

![The same geometry in blue and yellow, coral, and green and peach](examples/optical-gradients/variations.jpg)

These variations preserve the axes, glints, grain and target lightness of each role while changing hue and chroma. The [three saved recipes](examples/optical-gradients/run.json) are numbered 1–3 from left to right.

To compare palettes, the script checks roles 1, 4, 5, 7, 8 and 10 in OKLab. It computes `(0.47 × ΔL)² + Δa² + Δb²` per role, then takes the square root of the mean over all six. A change in lightness alone carries less weight. The minimum distance within a series is 0.051, or 0.039 with a hue constraint. For saved history the threshold is 0.032.

### Color across a series

A small glint can look striking in a swatch and almost disappear in the image. The generator now renders small optical proofs on the actual layout, without grain. It sorts the pixels by lightness, splits them into eight equal groups and averages the OKLab color in each group. A wide shadow can span several groups. A tiny highlight changes only part of one group.

For each band, let `d` be the difference between the two mean (a, b) vectors. The new `colorGap` is `sqrt(0.7 × mean(|d|²) + 0.3 × |mean(d)|²)`. The first term compares how the color changes from shadow to light. The second compares the overall cast. Exposure alone does not raise the score. A separate preference rewards undertone changes inside each image and limits the incentive to increase saturation.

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

## Focus and grain

![Two 440 × 260 crops before and after grain](examples/optical-gradients/grain.png)

Each crop is 440 × 260 pixels. The left has `--grain 0`, the right has the default `--grain 1`. After blending the layers, the renderer adds the same offset to all three channels. With two random numbers between 0 and 1, the offset is `3.7 × grain × (r₁ + r₂ − 1)`. Keep the same map and try `--blur 1.25` to soften the edges.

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

Run `node tests/geometry.cjs` to check composition selection, palette independence, shadow replay and exclusion of earlier picks. Run `node tests/palettes.cjs` for palette selection and lock checks. Run `node tests/smoke.cjs` from the repository root to test the install. The test removes the temporary draft images before checking that the renderer still produces the full PNG.

[Skill instructions](plugins/optical-gradients/skills/optical-gradients/SKILL.md) · [Generator source](plugins/optical-gradients/skills/optical-gradients/scripts/map.cjs) · [Earlier studies](examples/optical-gradients.jpg)
