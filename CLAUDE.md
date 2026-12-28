# AKITO Website — Claude Project Guide

## Project identity

- **Site:** AKITO — Aditya Rajguru / Culinary Practice
- **Live URL:** https://akitox001.github.io/
- **Repository:** https://github.com/akitox001/akitox001.github.io
- **Default branch:** `main`
- **Hosting:** GitHub Pages
- **Architecture:** Static HTML, CSS and vanilla JavaScript. There is no application framework or build toolchain.
- **Current repository snapshot when this guide was written:** `d2c273c6c78df38998e8da5612d39dcb22b577dd` (23 December 2026). Check the live branch before making any changes; this SHA is a handover reference, not a permanent pin.

This is a working portfolio and research presentation site for a chef and culinary R&D practitioner. The goal is a distinctive, credible professional portfolio—not a generic agency template.

## First rule: inspect before editing

Before changing code:
1. Read this file.
2. Inspect the current branch, recent commits and deployment status.
3. Open the relevant HTML, CSS and JavaScript files; do not rely only on this document.
4. Identify existing components and reuse them where possible.
5. Explain the intended changes briefly, then implement them.
6. Run the checks below and inspect the final diff.

Do not assume that the current repository snapshot is still the latest. The GitHub repository is the source of truth.

## Design direction and experience

The established visual direction is **contemporary gastronomy / editorial research**:
- Predominantly near-black and charcoal surfaces.
- Warm copper / muted brass accents, warm off-white typography and restrained green status colours.
- Editorial typography: DM Sans, DM Mono and Playfair Display.
- Strong hierarchy, generous negative space, image-led storytelling and precise technical annotations.
- References originally supplied for visual direction: https://alchemist.dk/ and https://nkora.co.uk/.

The website should feel like a considered culinary research portfolio: part chef's journal, part experimental studio, part professional case-study archive.

### Important visual decisions to preserve

- The homepage hero is intentionally **image-free**. Its text and animated culinary-instrument SVG are the visual centre. Do not restore a hero photograph unless explicitly requested.
- Keep the main portfolio's dark / copper visual language consistent across new sections.
- The SWAH case-study system now has a dark editorial treatment; do not revert it to the earlier light-paper pages.
- Prefer meaningful interaction and useful information over adding decorative animation for its own sake.
- Keep animations smooth, avoid unnecessary GPU-heavy effects, and respect `prefers-reduced-motion`.
- Test desktop and mobile layouts. Text, buttons, cards and interactive workspaces must remain readable and usable on narrow screens.
- Do not swap, crop destructively, or replace original portfolio imagery without checking the user's intent and the current asset set.

## Main website structure

The homepage is `index.html`. Its main areas include:
- `#home` — hero and portfolio introduction.
- `#nano-myo-project` — NANO—MYO featured research workspace, with a fullscreen iframe launcher and a direct page link.
- `#interactive-study` — interactive visual / research feature.
- `#work` — culinary photography gallery and selected development files, including the SWAH dossier entry.
- `#grain` and `#grain-lab` — heritage-rice library and supporting research notes.
- `#research` — Food Alchemy research dossier.
- `#about` — profile, professional experience and practice interests.
- `#contact` — professional contact and social links.

The homepage also contains the Nano-Myo fullscreen overlay and the background-music player.

### Main homepage assets and scripts

- `styles.css` — foundational layout, components and responsive styles.
- `refinement.css` — later dark/copper visual refinement layer. It intentionally overrides parts of the base stylesheet.
- `nano-myo-launch.css` — Nano-Myo launcher and fullscreen overlay styling.
- `cover-gate.js` — animated entrance cover and reveal flow.
- `script.js` — general homepage interactions.
- `alchemy.js` — Food Alchemy dossier interactions.
- `rice-explorer.js` — searchable/filterable heritage rice explorer.
- `crystal-field.js` — interactive visual field.
- `scroll-expand.js` — scroll-led expansion section.
- `electric-emblem.js` — animated portfolio mark.
- `orbit-images.js` — orbiting image galleries.
- `sound-design.js` — background soundtrack toggle and interface sound cues.
- `nano-myo-launch.js` — opens and closes the Nano-Myo fullscreen workspace.

Respect script load order in `index.html`. When adding or renaming scripts, update the HTML references and use a new cache-busting query string.

## Project dossier system: SWAH

The SWAH project has a parent dossier and four linked case files:
- `case-swah.html` — parent project overview and navigation hub.
- `case-karuppu-kavuni.html` — Karuppu Kavuni hydration study.
- `case-thooyamalli-burrito.html` — Thooyamalli paneer burrito prototype.
- `case-kalanamak-jambalaya.html` — Kalanamak jambalaya development.
- `case-bhandara-thecha.html` — Bhandara Chinoor paneer thecha rice direction.
- `case-study.css` — shared styling for the dossier and case-study pages.

These pages are connected through breadcrumbs and return links. Preserve that navigation when editing the pages.

### SWAH content integrity rules

SWAH is a commercial culinary project. Keep the public portfolio limited to information the user is authorised to share. Do not disclose confidential internal documents, supplier terms, proprietary formulations or unpublished company information.

Do not invent trial results, sensory outcomes, nutritional claims, validated cooking parameters or commercial impact. Clearly distinguish:
- documented working parameters;
- development concepts / prototypes;
- measured observations;
- validated results.

The current public pages deliberately identify some outcomes as pending. Keep those qualifications until the user supplies actual records.

Project-specific working conventions already used in the notebook:
- Treat white rice varieties as one-polish and red rice varieties as unpolished unless the supplied specification says otherwise.
- The Karuppu Kavuni hydration matrix records soak windows of 30 minutes, 1 hour, 2 hours, 4 hours and overnight, with working absorption checks at 1:3.5 and 1:4 rice-to-water.
- The Kalanamak jambalaya file records a 30-minute soak and a 1:2.5 working rice-to-water ratio for that recipe only; do not generalise it to all Kalanamak cooking.
- For the international Karuppu Kavuni dish direction, the user specified no coconut, no shio koji and no koji-glaze technique. The intended development direction uses pan-seared eggplant and restrained, non-koji miso seasoning.

Treat these as project context, not as permission to claim experimental validation.

## NANO—MYO workspace

- `nano-myo.html` — dedicated research workspace, also launched in a fullscreen iframe from the homepage.
- `nano-myo.css` — large dedicated interface stylesheet with its own console-like visual system.
- `nano-myo.js` — study records, assay data and workspace logic.
- `nano-myo-structure.js` — 3D molecular structure renderer. The page loads Three.js from a CDN.
- `nano-myo-rna.js` — RNA sequence / coding utilities.
- `nano-myo-lipid-library.js` — lipid reference library.
- `nano-myo-cell-intelligence.js` — avian-cell marker and interpretation reference.
- `nano-myo-cultivated-intelligence.js` — cultivated-meat systems reference module.
- `nano-myo-research-notebook.js` — structured research note records.
- `nano-myo-muscle-architecture.js` — muscle architecture module.
- `nano-myo-meat-science.js` — meat-science context module.
- `nano-myo-sensory-lab.js` — sensory record module.
- `nano-myo-command-centre.js` — cross-module command centre / study tracking.
- `nano-myo-integrated-design.js` — integrated study design and comparison matrix.

This workspace is a conceptual research-planning, recordkeeping and evidence-interpretation environment. Do not describe it as an experimental protocol, validated biological method or proof of a result. Keep evidence types explicit (e.g. published evidence, hypothesis, prediction, observation, pending validation). Do not silently convert placeholders or illustrative data into real results.

The workspace uses browser-side storage, including localStorage keys such as:
- `akito-nano-myo-lab-v1`
- `nmy-molecular-workbench-v1`
- `nano-myo-research-records-v1`
- `nano-myo-sensory-records-v1`
- `nano-myo-integrated-design-v1`

Inspect the latest source for the exact keys before modifying persistence. Do not change or migrate keys casually; doing so can make existing user-entered records appear to disappear. There is no backend database in this static site. Preserve or improve export / import paths when working on data persistence.

Recent repository work through 23 December 2026 refined the 3D molecular renderer, RNA and LNP visual detail, and renderer performance for modest hardware. Continue to test 3D interaction, camera movement, resize behaviour, performance and mobile fallbacks. Do not replace the molecular model with a static illustration when the user asks for an interactive model.

## Soundtrack and audio behaviour

The homepage uses a recorded background track, **“Emergent” by Scott Buckley**, attributed in the footer under **CC BY 4.0**:
- Audio element: `#backgroundScore` in `index.html`.
- Toggle: `#soundToggle`.
- Player logic: `sound-design.js`.
- Current player settings in the handover snapshot: target volume 0.36, fade-in 2.8 seconds, fade-out 1.8 seconds, and a 2.4-second two-deck crossfade for loop transitions.
- Interface cues are intentionally quieter than the background soundtrack.

Browsers require a user gesture before starting audio. Preserve a clear ON/OFF state and meaningful error handling. When changing the audio source, verify the exact licence, attribution and remote asset availability; do not remove the credit or replace the recording with generated bell / single-note tones. Test the actual browser playback, not only JavaScript syntax.

## Deployment and workflow

Deployment is handled by `.github/workflows/refined-site-deploy.yml`.
- Pushes to `main` that touch `index.html`, root-level HTML/CSS/JS, `assets/**`, the specified image/ZIP assets or the workflow trigger deployment.
- GitHub Actions assembles a static `_site` directory and deploys it to GitHub Pages.
- The workflow extracts `akito-refined-photos-replacement.zip`, validates and copies the refined WEBP assets, and may commit changed assets back to `main`.
- The workflow has a concurrency group with `cancel-in-progress: true`; rapid consecutive pushes can cancel an earlier deployment. Check the latest run rather than assuming a previous run deployed the final commit.
- Markdown-only changes such as this guide do not trigger the Pages workflow under the current path filters.

Never delete or rename the workflow inputs, asset archives or files it expects without auditing the workflow first.

## Safe development workflow

- Work on a feature branch. Do not commit directly to `main` unless the user explicitly asks.
- Keep changes focused and avoid unrelated redesigns.
- Do not delete existing pages, scripts, CSS, image assets, archive files or legacy modules merely because they appear unused. Search references first and explain the impact.
- Never commit API keys, tokens, passwords, secrets or personal account data.
- Before pushing: inspect the diff, verify all referenced files and image paths exist, check internal links and element IDs, run JavaScript syntax checks, and test responsive layouts.
- There is no package.json or formal build/test suite in this repository. Do not add a framework or bundler just to make a small change.
- A local preview can be run with `python -m http.server 8000` from the repository root.
- For JavaScript files, use `node --check path/to/file.js` when Node is available.
- Check browser console errors and real interactions. For audio, test start / stop / resume. For the research workspace, test save / reload / export and the 3D model.
- After merging or pushing changes that trigger deployment, inspect the matching GitHub Actions run and confirm it succeeds before describing the site as deployed.

## Current status / suggested continuation

At handover time:
- The site is live at https://akitox001.github.io/.
- The latest inspected main-branch commit is `d2c273c6c78df38998e8da5612d39dcb22b577dd`.
- The matching GitHub Pages deployment and site workflow both completed successfully on 23 December 2026.
- The SWAH parent dossier and four child pages are already implemented and linked from the homepage.
- The NANO—MYO workspace has recently received molecular-visualisation refinements.
- The music player uses “Emergent” with the fades and loop crossfade described above.
- No end-to-end browser verification has been performed as part of this handover snapshot.

A sensible next step is to audit the live site and then deepen the existing project case studies with the user's actual photography, trial records, formulation records and sensory notes. Do not fabricate missing data. The SWAH dossier is a useful first case study; the NANO—MYO workspace should remain a separate interactive research environment.
