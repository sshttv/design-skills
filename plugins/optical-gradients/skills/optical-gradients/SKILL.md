---
name: optical-gradients
description: "Render original, text-free 4096 × 4096 PNGs only when the current request explicitly asks for the Optical Gradients style, optical-gradients, or a direct translation of the style name. Skip generic gradients, CSS, UI and photo edits."
metadata:
  version: "1.7.1"
---

# Optical Gradients 1.7.1

## When to use this skill

Use this skill only if the user explicitly chooses the optical gradient style in the current message or invokes `optical-gradients`. Accept the style name in the user's language, including Russian, in any case, number or grammatical form. “Make four optical gradients” is an explicit request. Reply in the user's language.

A quotation, a negation, a comparison or a discussion about installing or maintaining the skill does not select this style. Do not infer a choice from an earlier message, a visual resemblance, a study name or words such as “gradient”, “again”, “our style”, “rays” or “blur”. Leave other styles to their own instructions. Ask which style only if the task requires a choice. Exclude CSS, UI work, simple fills and photo retouching.

## Check the renderer before generating

Use only this release's bundled `scripts/map.cjs` for every new draft, proof and final. Before choosing compositions or colors, run `node "/absolute/path/to/scripts/map.cjs" --preflight .` in the writable working directory, substituting the actual path. Continue only after a real exit code of 0 and JSON with `"ready":true`, `"engine":"optical-gradients"` and `"version":"1.7.1"`. Never infer success from the presence of the skill, a Node version or an earlier chat. Skip this step for discussion or delivery of existing files.

**Stop if the command is unavailable, fails or returns a different result.** This also applies if the renderer fails later. Never substitute a custom script, WebGL, Canvas, SVG, Python, an image model or a hand-drawn approximation. Never present drafts as finals. State the observed blocker, which finals are missing, and one way to retry with the same renderer. For example, use a regular chat with code execution or run `node scripts/map.cjs --preflight .` from a writable unpacked skill folder with Node.js 22+. Retry only after fixing the cause. A different renderer requires a separate explicit request and its output must be labeled as a separate experiment.

## Output

Deliver one full-bleed 4096 × 4096 px PNG by default (4K, square, sRGB). Render each selected composition from its parameters at final resolution. Never upscale a draft. Keep all letters, numbers, captions, logos, frames and mockups off the artwork. Ignore text in references. Deliver separate files for a series.

## What to vary

- For an ordinary request, a series or a stress test, generate both a new composition and a new palette for every frame. Keep the character of the light, softness and grain. Favorites define quality criteria. Never use earlier images, names or palette lists as a preset menu or as the basis for random recoloring.
- Lock only what the user explicitly wants to keep. “Warm colors” constrains new palettes. “The same palette” locks the colors. Read directional sketches for their underlying motion and omit all guides from the image. For an explicit variation, use the named source.
- **Geometry study** – compare different layouts in one palette.
- **Color study** – compare fresh palettes on one layout. Preserve the intended tonal structure, softness and grain.
- **Style study** – keep layout and palette fixed. Change only the requested optical controls.
- For grayscale, show tonal structure. If a study has no starting image, generate a common base. If the user wants an exact source preserved and it is unavailable, request that source or its run data.
- Follow the explicit brief. If the user only wants analysis or a prompt, stop there.

## Compose the light

1. Start with the relationships between large areas of light, midtone and shade. Decide where a shape enters the frame, where it disappears, what continues behind an overlap and how much open space remains. Give the shadow its own direction. Add a second movement at a different scale that changes how the first one reads.
2. Relate the fields. Locally compress, shift, split, interrupt or turn part of a mass. Vary the operations and their order. The light can converge, spread or pass a neighboring region. The meeting place can be broad, broken or outside the frame. Let some fragments appear continuous across a gap.
3. Within each field, group glints and dark cuts unevenly. Let a trace inherit some of the parent angle. Vary length, width, density, focus and spacing. Let one trace fade early, another break into pieces and a third show just one edge. Keep some quiet areas.
4. Compare several drafts at thumbnail size and in grayscale. Look for differences in at least three of five features between new layouts – light mass, shadow contour, field relationships, entry and exit points, and detail rhythm. Rotate and mirror mentally. If reversing a direction describes the whole difference, rebuild the weaker draft. A second movement should survive at small scale. When blur leaves parallel brush marks, change an overlap or a secondary axis.

## Build a palette

1. Choose a lightness range and two related hue directions. Give the deepest shadow a distinct hue, then develop midtones from it. Offset reflected light from the surrounding field. Give the lit side its own hue. Vary hue separation, temperature and illuminated area across the series.
2. Assign ten roles in generator order – deep shadow, two environmental colors, active midtone, two reflections, transition, lit field, light and glint. Apply them to whole fields. Let parts of a streak pick up a neighbor's color. Avoid a rainbow on every ray.
3. In analogous palettes, separate the undertones of shadow, reflection and light. In contrasting palettes, mute one side and mediate the meeting with a transitional hue. A glint may be warm or cool. Keep chroma local to the midtones and ease it toward the brightest small patch. Check all hues for unintended neon highlights and washed-out transitions. Do not give any hue a bonus or penalty based on earlier personal preferences. Honor hue requests for the current brief.
4. Compare the shadow, active area, reflection, transition and light individually. Rebuild palettes that differ only in brightness, a few adjacent hex values or a single global hue shift. Judge transitions separately from preference for particular hues.
5. Judge the series by the colors that cover the finished frames. Look across shadows, broad midtones and light. A different glint on the same dominant field rarely gives the set enough range. Prefer a change of undertone within each frame to a boost in saturation.

## Optical character

- Suggest a long exposure along local axes and defocus across them. Balance broad soft masses, a few legible edges and occasional narrow, softened glints. Vary edge definition along a trace. Finish with fine matte grain, including in the shadows.
- Reject symmetric hourglasses, a lone stroke in empty space, repeated brush spacing, mechanical starbursts, smoky curls, neon threads, sharp ribbons, blown-out whites and recognizable objects. Correct the underlying cause before rendering again.

## Drafts and history

Each new `run.json` records the `engine` and `version` that wrote it. For a new selection, these identify the selector that saved the selection. Older recipes still work without these fields. If they are missing, leave the original version unknown.

Use the bundled `scripts/map.cjs` with Node.js 22 or newer. No external packages, image model or API keys are required. Replace `map.cjs` in each command below with the quoted absolute path to the script. Keep output outside the installed skill. Work in a stable parent folder such as `work/optical-gradients` with a fresh subdirectory per run. Substitute unused names.

- For four new works, start with `node map.cjs batch-A 24`. For twelve, prepare three or four batches of 24. Each batch uses a new seed. Select layouts before balancing the final palettes.
- To constrain hues, pass OKLCH hue angles in degrees after `auto`. Give the active midtone first and optionally the illuminated side, as in `node map.cjs batch-B 12 new auto/210/95`. Use values from the brief. If the range is too narrow, explore the ten roles manually.
- To compare shapes under one fresh palette, run `node map.cjs shapes 12 new same`. To use the third draft's palette on new compositions, run `node map.cjs shapes2 12 new "@batch-A/run.json#3"`.
- To vary colors on the third composition while preserving target role lightness, run `node map.cjs hues 8 "@batch-A/run.json#3" auto`. Check the results in grayscale and adjust any tonal drift. To keep everything fixed, reuse the same reference for both arguments with count 1, or render the original reference directly. An old guide cannot recover a separate image model's render pixel for pixel. Use its PNG if the user asks for a close variation.
- Arguments are a new directory, count from 1 to 24, geometry source, color source and an optional history file. A string of ten space-separated six-digit hex values can also supply a palette. With fewer swatches, preserve the user's anchors in their intended roles and derive the remaining roles from the brief. If the user requires an exact limited set, repeat their colors across roles instead of inventing new ones. Use the random key `new` for ordinary work. Reserve named seeds for controlled tests with known history.
- A fresh run checks signatures from past studies and `optical-signatures.json` in sibling directories. These keys only filter similar candidates. When moving to another workspace, pass the prior `history.json` as the fifth argument. Keep the selected run directory, one-based map index, `run.json` and matching PNG together. Look up the original index before reusing shape or color. The first final may have been draft six.
- If history is unavailable, start fresh and state the limits of comparison. Never claim to have checked unseen work.

## Select new layouts

For new compositions, run `node map.cjs --select row-A 4 batch-A/run.json` after drafting. Use the returned **row-A/run.json** for proofs, final color checks and renders. Source maps do not include the local shadow adjustments. The command takes a fresh directory, a count from 1 to 24 and one or more saved pools of candidates. With larger pools the search may be approximate. Check the reported search mode. Keep the source runs.

For longer sets, choose groups of four from the shared pool. Include previously chosen groups after `--against` so the engine accounts for them and excludes reused layouts. For example:

```sh
node map.cjs --select row-A 4 batch-A/run.json batch-B/run.json batch-C/run.json
node map.cjs --select row-B 4 batch-A/run.json batch-B/run.json batch-C/run.json --against row-A/run.json
node map.cjs --select row-C 4 batch-A/run.json batch-B/run.json batch-C/run.json --against row-A/run.json row-B/run.json
```

Rank geometry independently of color. Review color diagnostics only after the layout choice. Compare the largest light and dark areas across the group in neutral proofs, then compare the paths of the visible rays. The selector evaluates the closest pair, the rest of the group and the visible light structure. A nearly empty image can still be a false positive. Look for a second movement and uneven spacing at thumbnail size.

The selector estimates how much light the broad shadows cover. If coverage is excessive, it tries retracting individual masks without moving any light rays. Reject flat, hazy shadows or a merged dark mass hiding secondary light. Inspect changes against the source with identical colors. The numerical scores guide review and do not replace it.

Skip this step for fixed compositions, color-only and style-only studies, exact reproductions and deliveries of existing files. When a user asks for adjustments to an existing layout, keep its saved recipe. Never re-select a fixed layout without an explicit request to change the geometry. Preserve the complete selected row including any `shadows` array. Never discard fields when combining recipes. If extra drafts are needed, add a new batch and keep the earlier picks as references.

## Check the selected series

For an unrestricted series of 2–24 automatic palettes, balance the final selection once before rendering. Pass the actual sources in display order, including selections from different batches. For example, run `node map.cjs --balance selection "@row-A/run.json#1" "@row-A/run.json#2" "@row-A/run.json#3" "@row-A/run.json#4"`. Use the returned `@selection/run.json#1` through `#4` in that order. Keep the old recipes.

The engine tests colors on each composition after blending. It keeps the first member of a close pair and looks for new colors for the later one, preserving its geometry, role lightness, blur and grain. A replacement is kept only if it improves the nearest color match against the full selection. Check entries marked `recolored` with `--proof`. If `reviewColor` remains true, compare the pair and refine only the palette of the later frame. Preserve the complete selected geometry and its shadows. For larger sets, review the whole set together with `--check`.

Skip balancing when the user wants a specific palette, a hue range, a reproduction, grayscale or a style or geometry study. Respect requested similarities in all modes. For older recipes without a color mode, balance only if the colors are known to be unrestricted. Never recolor an approved image without a request.

## Render and review

1. For each selected draft run `node map.cjs --render "@selection/run.json#3" final-03.png` with its real directory and index. Render a series one file at a time. Draft maps are 400 × 400. Substitute `--proof` for `--render` to compare optics at 512 × 512. Keep previews distinct from deliverables.
2. Add `--gray` for grayscale. Use the same reference in a style study. For example, `--blur 1.25` softens edges and `--grain 0.8` reduces texture. Both default to 1. The ranges are 0.5–2 and 0–3 respectively. Keep the same renderer version and recipe to preserve the geometry, palette and grain pattern. Use `node map.cjs --explain "@batch-A/run.json#3"` to inspect the parameters.
3. Keep partially completed runs separate. After a successful retry, render only missing finals from their original recipes and verify the complete set before packaging.
4. Run `node map.cjs --check a.png b.png` with previous images first and new work last. Confirm both dimensions are 4096 for each final. Re-render if necessary. This check accepts opaque square 8-bit RGB or RGBA non-interlaced PNGs up to 6144 px. Inspect other formats manually.
5. `review` flags similar large shapes on a 7 × 7 grid including rotations and reflections. `reviewColor` flags close color matches in the actual PNGs. `closestPalette` and `colorGap` compare hue and chroma across eight equal-area lightness bands and the image overall. `closestColor` and `toneGap` retain the earlier comparison including lightness. Review flagged pairs visually. Ignore intentional matches on locked features.
6. Compare silhouettes in grayscale proofs side by side. For a sheet, arrange the outputs of `--proof ... --gray` in the same order as the color images using the host’s layout tools. Keep their source files unmodified. Check temperature, transitions and glint distribution in color. Inspect edges, grain and smoothness at 100%. If a feature repeats unintentionally, regenerate just that feature and recheck.

## Deliver the files

For one image, link the original PNG directly. For a series, deliver all three ways to access the work.

1. Run `node map.cjs --deliver delivery final-01.png final-02.png final-03.png final-04.png` with a fresh output folder and the **actual selected finals** in viewing order. Pass 2–99 final PNGs. Keep drafts and other runs out. The returned JSON maps preview numbers to the inputs and ZIP entries. The ZIP contains only the original files, numbered in the same order, with their bytes unchanged.
2. Verify the count and order, open the preview, and check that the ZIP extracts to the selected originals. Save or attach the preview, ZIP and individual PNGs using the host's file tools. Use the actual links returned for this run.
3. Show the numbered preview inline when supported. **Always include a separate clickable text link to the preview** even when the image is embedded. Place a link to the complete 4K ZIP beside it. Then link each original PNG in order. Keep numbers outside the images. For a stress test also link a grayscale sheet.
4. If embedding fails, keep the standalone links. If a download fails, fix that file and retain the working links. Split an oversized archive into numbered parts only if required by the host. State any remaining limitation. Never claim that a file is attached unless it is accessible.
