# Rack Grade 3.3.0 — Field Unit 74

An olive-drab military field radio built for LastWave Desktop. Rack Grade is made to be recognised at a glance: **painted steel plates with brass rivets bolted to a dark green-black chassis**, cream **stencil lettering**, hazard-yellow and black chevrons, black metal keys, a black fluted play knob with a yellow index, phosphor-amber CRT readouts, green signal LEDs and paper VU meters.

Nothing is a flat card when it can be a painted plate with an edge, a rivet and a shadow.

Typography pairs **Stardos Stencil** for painted machine markings and titles with **Barlow Semi Condensed** for labels and prose and **IBM Plex Mono** for readouts, markings and technical metadata.

Ten distinct variants ship across dark and light hardware finishes: **Jungle (Olive)**, **Desert (Sand)**, **Naval (Slate)**, **Arctic (Frost)**, **Bunker (Oxide)**, **Phosphor (Emerald)**, **Lab (Porcelain)**, **Blueprint (Drafting)**, **Walnut (Veneer)**, and **Hazard (Rescue)**.

![Rack Grade Test Bench — Lab (Porcelain)](previews/test-bench-lab.png)

![Rack Grade Stats — Lab (Porcelain)](previews/stats-lab.png)

![Rack Grade Test Bench — Arctic (Frost)](previews/test-bench-arctic.png)

![Rack Grade Stats — Desert (Sand)](previews/stats-desert.png)

## Install

Copy this folder to the LastWave plugins folder:

```
%APPDATA%/Clash-Projects/LastWave/plugins/rack-grade/
```

Then open LastWave, go to Settings → Plugins or the Store, find **Rack Grade** and activate it.
The marketplace registry lists an external entry at `pinakiroy695-boop/lastwave-rack-grade`.

## The identity

| Element | What makes it Rack Grade |
| --- | --- |
| **Painted steel plates & patina** | The title bar, home masthead and hero, shelf cards, player bar, queue tray, Now Playing plates, stats cards and Test Bench bays are painted steel with an irregular brush weave, top bevel highlights, dark lower lips, and crusty layered rust clusters at the plate corners, made of jagged oxide patches in deep brown, sienna, rust orange and ochre with dark pitting, loose flakes, powder specks and ragged drip runs. A photoreal wear pass adds hairline scratches with catch-lights, chipped paint showing dark primer, oil smudges, dust specks, grimy corners and uneven sheen across every plate, plus worn surfaces on the black keys and knobs. The paper VU meters get foxing stains, paper fibers, a fold crease, print grain, glass glare and a cast needle shadow. Knobs are lathe-turned with a hard specular spot, sliders and scrollbars are brushed metal, album art sits behind dusted glass, and the CRT scope and VU window carry curved glass reflections. The analyser adds phosphor afterglow on bars and scope traces. |
| **3D machined screws** | Every plate and instrument bezel carries prominent multi-layered 3D countersunk screws with metallic catchlights (radial gradients, no images). |
| **Hazard chevrons** | Yellow-and-black diagonal stripes run along the bottom of the title bar, the top of the player bar, the Now Playing header and the Mini card top strip. |
| **Stencil markings** | All big titles, card names and buttons are set in uppercase Stardos Stencil. The home masthead carries a crooked yellow `UNIT 74 · FIELD RECEIVER` stamp; shelf headings and Test Bench titles are stencilled straight onto the chassis. |
| **Black keys and knob** | Buttons and transport keys are black metal keys with cream glyphs; pressed keys light up hazard yellow. Play is a round black fluted knob with a yellow index mark. |
| **Horizontal navigation** | The native sidebar becomes one floating horizontal strip of stamped keys at the top of the stage, in painted steel with a hazard bottom edge. The active key is an olive stamp with a yellow bar and a glowing LED. The side rail and its output card are hidden, and page tops reserve room for the strip. |
| **CRT and paper** | Search, quality badges and the spectrum analyser sit in dark phosphor-amber wells; the dock VU and Test Bench VU are aged paper cards in black bezels; the `PLAYING` LED is signal green. |
| **Measuring rail** | A 14 px dark rail down the left edge of the main stage carries cream graduations with a yellow long tick every fourth mark. |

## Install

1. Open **Settings → Plugins → Install Local Plugin**.
2. Choose the `rack-grade` folder.
3. **Install & Activate.** The folder is copied, not linked — reinstall after editing any file.

## What it changes

- **Tokens:** full `--lw-*` surface, text, accent, border, focus, status and shadow set, plus `--rg-*` material tokens. The Field Unit system (`--rg-paint*`, `--rg-stencil*`, `--rg-stamp*`, `--rg-hazard*`, `--rg-key-*`) is defined on `:root` and each variant.
- **Chrome:** riveted painted title bar with hazard edge and amber CRT search well, the sidebar converted to a floating horizontal navigation strip (`.rail-nav` / `.rail-group` laid out in a row, output card hidden, top padding reserved for every page, wheel scrolls the strip sideways when it overflows), painted player bar and Now Playing plates, stats plates, settings, store, menus, popovers, tooltips and toasts. Surfaces are restyled; native controls, seeking, dragging and synced lyrics stay the app's own.
- **Home & Search:** centered `[data-lw="home-page"]` stage (`1240px` max-width) with a stacked greeting nameplate (stamped heading, recessed OLED telemetry bar with status LED, and riveted `UNIT 74 · FIELD RECEIVER` tag); hero headers lock album/playlist artwork to a full `1:1` square; shelf cards are equal size with even gaps; Search uses recessed CRT inputs, riveted result cards, and dark-anodized song strips.
- **Player bar & Queue:** symmetric 3-column centered player bar with a recessed OLED track readout, transport bay recess, 50 px fluted play knob, calibrated seek fader with smooth phosphor scan-shimmer animation, auto-sizing `HI-RES`/codec annunciator badge, and a 4-screw paper VU plate on the right. The Queue panel (`[data-lw="queue-panel"]`) uses the same painted-steel tray aesthetic with a recessed CRT Now Playing bay and high-contrast keycap buttons.
- **Dynamic backdrop:** dual-layer `#rg-shell-bg` crossfade smoothly transitions album art between tracks with zero flash, automatically toned down on light variants.
- **Dock VU (`#rg-dock-vu`):** a 112×56 px paper VU meter appended to the native player bar and driven by `LastWave.player.onSpectrum`. The needle rests and prints a STANDBY stamp when frames stop. Hidden under 1000 px wide and in Performance Mode; the bar reserves its width. Retries mounting for about 30 s if the bar renders late.
- **Test Bench (`/app/test-bench`):** press-room layout on the dark chassis. Top row: a compact now-playing bay on the left (artwork, codec / bit depth / sample rate wells, seek rail, transport keys, shuffle, repeat, like) and one large skeuomorphic CRT analyser bay on the right (4-screw bezel, glass sheen, etched dB/Hz graticule, ghost LED matrix, peak-hold caps, and dual-pass oscilloscope phosphor trace, plus segmented RMS LED bargraph). Bottom row: a full-width **Queue** ("Run of Show") bay with numbered rows, 34 px artwork, title, artist and album line, duration and an `On air` tag on the current track; rows scroll and clicking a row calls `playAt`. Mode and band count persist through `LastWave.storage(pluginId)`.
- **Rack Grade Mini (`#rg-mini`):** an olive painted pocket receiver with a dark header strip and hazard edge, black fluted play knob, like / previous / next, dark seek groove with a yellow fill and mono clocks. The native mini card stays in the DOM while the custom card is mounted so minimize, expand and close still click the app's own glyph buttons; if the mount fails, the styled native fallback shows.
- **Icon pack:** 56 geometric 24×24 glyphs in square-cap line work plus solid transport shapes, registered additively with `registerIconPack`.
- **Type:** Stardos Stencil, Barlow Semi Condensed and IBM Plex Mono load from Google Fonts through `<link id="rack-grade-fonts">` injected by `theme.js`; offline, CSS falls back to system condensed and monospace faces. The link is removed on cleanup.

## Variants

- **Jungle (Olive)** — default. Charcoal-olive chassis, olive-drab painted steel, warm cream stencil, hazard-yellow accent, brass rivets.
- **Desert (Sand)** — light sun-bleached limestone chassis, khaki-tan plates, dark olive stencil, burnt-copper accent.
- **Naval (Slate)** — battleship slate-navy chassis, gunmetal-blue plates, chalk-white stencil, radar-cyan accent.
- **Arctic (Frost)** — light frost-grey chassis, anodized silver-slate plates, ink-navy stencil, signal-cobalt accent.
- **Bunker (Oxide)** — obsidian-iron chassis, oxidized bronze-plum plates, bone stencil, phosphor-copper accent.
- **Phosphor (Emerald)** — forest-black chassis, pine-emerald plates, mint-cream stencil, CRT-emerald accent.
- **Lab (Porcelain)** — light off-white porcelain chassis, brushed pewter plates, charcoal stencil, oscilloscope-teal accent.
- **Blueprint (Drafting)** — cyanotype cobalt chassis with a full cyan drafting grid behind the stage, cyan-lined blueprint plates, chalk-white stencil, drafting-cyan accent and yellow review stamps.
- **Walnut (Veneer)** — dark walnut wood cabinet with vertical veneer grain on the chassis and plates, brass fittings and rivets, cream stencil and warm dial-amber accent.
- **Hazard (Rescue)** — coal-black rescue unit with safety-yellow painted steel plates, black stencil markings, signal-orange accents and faint diagonal hazard stripes on the chassis.

## Deliberate limits

- **CSS-first, no destructive region replacements.** Rack Grade does not call `registerPlayerBar`, `registerNowPlayingView`, `registerTitleBar` or `registerSideRail`; those would take away native seeking, dragging, rail navigation or synced lyrics. All registrations pass `pluginId` and are cleaned up.
- **Feature-detected host APIs.** Missing `onSpectrum`, `storage`, `library`, `nav`, `theme` or `ui` registrations never throw: the VU and analyser stay on STANDBY, the Test Bench and Mini card still render, and the native mini fallback covers a failed takeover.
- **Performance Mode and reduced motion.** `:root[data-performance="true"]` drops textures, the grain overlay, plate gradients, rivets, hazard stripes, heavy shadows, the dock VU and transitions; visualisers stop requesting frames. `prefers-reduced-motion: reduce` removes transitions, animations and hover lifts.
- **Scoped internal class names.** Finishing rules use documented `data-lw` hooks plus scoped internal classes (`.dock-*`, `.now-*`, `.lw-*`, `.settings-tile`, `.stats-*`). If the app renames one, the affected detail loses polish but no behaviour breaks. The theme's own DOM is namespaced `.rgb-*`, `.rgm-*`, `#rg-dock-vu`, `#rg-mini`.
- **Unlisted hooks.** `[data-lw="equalizer-panel"]` and `[data-lw="canvas-panel"]` are used by shipped themes but are not in the guide's hook list; only surface, radius and border are set, so a missing hook costs nothing.
- **Google Fonts dependency for exact typography.** Themes ship CSS and JS only; self-hosted font files are not included. The OS fallbacks keep the layout intact offline.
- **Mini-player window controls are native clicks.** They target the app's own `aria-label` buttons first (`Minimize`, `Expand to window` / `Expand`, `Close mini player` / `Close`) and only fall back to `LastWave.window.toggleMiniPlayer()`. No unsupported window invoke is used.
- **Sidebar conversion depends on the app rail classes.** The horizontal strip restyles `[data-lw="sidebar"]` and its inner `.rail-nav`, `.rail-scroll`, `.rail-group`, `.rail-item`, `.rail-label` and `.rail-sep` parts, like the Saturday Toon theme. It hides the sidebar output card and the "Toggle navigation" button. If a future app build changes that internal markup, the strip still reads as a horizontal bar of items; only group separators or labels may lose alignment.
- **Queue row click needs `playAt`.** A queue row plays its track through `LastWave.player.playAt(idx)`; if the host lacks that method the row stays readable but does not seek.
- **Fake hardware parts are painted with CSS.** Rivets, knurling, the measuring rail and the hazard stripes are gradients, not images. The measuring rail sits in the stage's left gutter; if a future app build removes that gutter, it will sit under the page edge and can be removed by deleting the `[data-lw="main-stage"]` rule in section 20.1.

## Preview disclosure

The four images in `previews/` are screenshots from LastWave Desktop showing Rack Grade in use: Lab (Porcelain) on the Test Bench and Stats pages, Arctic (Frost) on the Test Bench page, and Desert (Sand) on the Stats page. They are 1600×900 PNG files and show real library data from the author's install.

## Files

- `manifest.json` — theme identity, variants, swatches, previews.
- `theme.css` — tokens, base materials, base surfaces, Test Bench and Mini card styles, the Field Unit 74 identity layer (section 20), the horizontal strip, equal shelf cards and press-room Test Bench layout (section 21), Performance Mode, reduced-motion and responsive rules.
- `theme.js` — icon pack, font link, dock VU, Test Bench page, Rack Grade Mini card, registrations and cleanup.
- `previews/` — Test Bench (Lab and Arctic) and Stats (Lab and Desert) screenshots from LastWave Desktop.
- `LICENSE` — MIT licence.
