# Design Skills

[Русский](README.md) · [Download Optical Gradients 1.2.0](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.2.0/downloads/optical-gradients.zip) · [Releases](https://github.com/sshttv/design-skills/releases)

## Optical Gradients

Create square, text-free backgrounds with soft directional light and fine matte grain. Each image gets its own composition and palette. For a controlled comparison, ask the assistant to keep the layout, color or focus fixed.

![Twelve optical gradient examples with different structures and colors](examples/optical-gradients.jpg)

*The labels and swatches belong to the comparison sheet. Individual images have no text.*

## Try it

Pick one installation method below, then start a fresh chat.

> Create four optical gradients. Use warm colors for two and cool colors for two. Give each one a distinct composition and palette.

Mention **Optical Gradients** or `optical-gradients` explicitly. A generic request for a background should leave the style open.

### Claude and ChatGPT

[Download the skill ZIP](https://github.com/sshttv/design-skills/raw/refs/tags/optical-gradients-v1.2.0/downloads/optical-gradients.zip). In Claude, use **Plugins → Add → Upload plugin** or **Customize → Skills → Upload a skill**. In ChatGPT, if uploads are enabled, use **Plugins → Skills → Add → Upload from your computer**. Select the skill ZIP and check that the skill is enabled. GitHub’s full source archive has a different layout.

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

Start a new session after installation. Only the first installation requires adding this marketplace. The skill instructions are in Russian and support prompts in English.

## What to expect

- **Composition** – “Make six optical gradients in grayscale and vary the shapes and spacing.”
- **Color** – “Use the geometry of image 03 and explore four optical gradient palettes.”
- **Focus** – “Keep optical gradient 02’s composition and palette. Compare three blur and grain settings.”

Final PNGs require an image generator that accepts reference images. Without one, the assistant can supply draft maps and prompts. The bundled Node.js script generates 400 × 400 guides and checks PNG similarity locally. It reads previous signatures in sibling run directories and makes no network requests. Your assistant and renderer have their own data policies.

## Run a local check

With Node.js 22 or newer, from the repository root, run

```sh
node tests/smoke.cjs
```

No npm packages or author accounts are required. [Skill instructions](plugins/optical-gradients/skills/optical-gradients/SKILL.md) · [Map generator](plugins/optical-gradients/skills/optical-gradients/scripts/map.cjs)
