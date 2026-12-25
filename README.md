# Rack Grade

Rack Grade is a LastWave Desktop theme built around an olive-drab military field radio. Painted steel plates with brass rivets sit on a dark green-black chassis. Headings use cream stencil lettering, with hazard-yellow and black chevrons, black metal keys, a fluted play knob, phosphor-amber CRT readouts, green signal LEDs and paper VU meters.

Typography pairs Stardos Stencil for painted machine markings and titles with Barlow Semi Condensed for labels and text and IBM Plex Mono for readouts and technical metadata.

Ten variants cover dark and light hardware finishes: Jungle (Olive), Desert (Sand), Naval (Slate), Arctic (Frost), Bunker (Oxide), Phosphor (Emerald), Lab (Porcelain), Blueprint (Drafting), Walnut (Veneer) and Copper (Foundry).

![Rack Grade Test Bench, Lab variant](previews/test-bench-lab.png)

![Rack Grade Stats, Lab variant](previews/stats-lab.png)

![Rack Grade Test Bench, Arctic variant](previews/test-bench-arctic.png)

![Rack Grade Stats, Desert variant](previews/stats-desert.png)

## Install

Install Rack Grade from the LastWave Store, or copy this folder to:

```
%APPDATA%/Clash-Projects/LastWave/plugins/rack-grade/
```

Then open LastWave and activate Rack Grade under Settings, Plugins. The marketplace registry points to the external repository `pinakiroy695-boop/lastwave-rack-grade`.

## What it changes

- Title bar, home stage, shelf cards, player bar, queue tray, Now Playing plates, stats cards and Test Bench bays are painted steel with a brush weave, top bevel highlights, dark lower edges and soft fog. The steel has clean, shallow scratches like worn sheet metal, with a few sparse fine lines, small pits and low contrast. Rust is removed everywhere, and paint chips and polygon flakes are gone. The paper VU meters have foxing stains, a fold crease, print grain and a cast needle shadow. Knobs, sliders and scrollbars are brushed metal, and the CRT scope and VU window carry curved glass reflections. All of this uses CSS gradients and inline SVG, with no image files.
- Plates and instrument bezels carry countersunk screws drawn with radial gradients. Yellow and black hazard stripes run along the title bar, the top of the player bar, the Now Playing header and the Mini card.
- The native sidebar stays on the left as a vertical rack rail of stamped keys. The rail has anodized brushed metal, seam dirt, calibration ticks on its right lip, clean fine scratches and thin fog at its foot. The wear layers sit behind the keys so labels and icons stay sharp. Light variants use a lighter rail plate with near-black ink for clear contrast. The active key is a backlit accent key with a glowing LED, and the app's own collapse toggle keeps working.
- The home page uses a centered stage (1240px maximum width) with a stacked greeting nameplate, a recessed telemetry bar and a riveted `UNIT 74` tag. Hero headers lock album and playlist artwork to a 1:1 square. Shelf cards share one size and even gaps. On hover each shelf card lifts like a steel key: the plate rises, the accent edge warms and the artwork lifts in its bezel with a deeper shadow, after the Dusk artwork lift. The hero faceplate wakes with a small lift. Search uses recessed CRT inputs and riveted result cards.
- The player bar is a centered, full-width three-column layout that adapts to the window width and scaling. It has an OLED track readout, a recessed transport bay, a 50px fluted play knob, a calibrated seek fader, a codec badge and a four-screw paper VU plate in its own right slot. The right-hand keys include a Test Bench key that opens the Test Bench page, and the VU keeps a 142px right reserve so it never overlaps the keys. The Queue panel uses the same painted-steel tray look with a recessed Now Playing bay.
- The dynamic backdrop (`#rg-shell-bg`) is a dual-layer element that crossfades between track artworks with no flash, and the effect is toned down on light variants.
- The dock VU (`#rg-dock-vu`) is a 108x50 paper VU meter in the native player bar and is driven by `LastWave.player.onSpectrum`. The needle rests and shows a STANDBY stamp when frames stop. The theme watches the bar and remounts the VU after a mini-player toggle or a variant change. It is hidden only below 1020px width and in Performance Mode.
- Test Bench (`/app/test-bench`) has a compact Now Playing bay on the left (artwork, codec, bit depth and sample rate wells, seek rail, transport keys, shuffle, repeat, like) and a large CRT analyser bay on the right. The analyser has a glass sheen, a broken-glass corner detail (the only broken glass in the theme), a dB/Hz graticule, peak-hold caps, an oscilloscope trace and a segmented RMS LED bargraph. A full-width Queue bay below lists tracks with numbered rows, 34px artwork, title, artist, album, duration and an `On air` tag on the current track. Clicking a row calls `playAt`. Mode and band count persist through `LastWave.storage`.
- Rack Grade Mini (`#rg-mini`) is an olive pocket receiver card with a dark header strip, hazard edge, black fluted play knob, like, previous and next keys, a dark seek groove with yellow fill and mono clocks. The card is a fixed full-window layer above the parked native shell, so the window shows the theme card and never a black screen. The native mini card stays in the DOM, and the card clicks the app's own minimize, expand and close buttons. If the mount fails, the styled native fallback appears.
- A 14px dark rail down the left edge of the main stage carries cream graduations and a yellow long tick every fourth mark.
- 56 geometric glyphs in a 24x24 viewBox, registered additively with `registerIconPack`. The play, pause, next and previous glyphs use solid shapes, and the speaker, stats, library, Test Bench and other glyphs use square-cap line work.
- Stardos Stencil, Barlow Semi Condensed and IBM Plex Mono load from Google Fonts through a `<link id="rack-grade-fonts">` element added by `theme.js`. Offline, CSS falls back to system condensed and monospace faces. The link is removed on cleanup.

## Variants

| Variant | Look |
| --- | --- |
| Jungle (Olive) | Default. Charcoal-olive chassis, olive-drab plates, warm cream stencil, hazard-yellow accent, brass rivets. |
| Desert (Sand) | Light sun-bleached limestone chassis, khaki-tan plates, dark olive stencil, burnt-copper accent. |
| Naval (Slate) | Battleship slate-navy chassis, gunmetal-blue plates, chalk-white stencil, radar-cyan accent. |
| Arctic (Frost) | Light frost-grey chassis, anodized silver-slate plates, ink-navy stencil, signal-cobalt accent. |
| Bunker (Oxide) | Obsidian-iron chassis, oxidized bronze-plum plates, bone stencil, phosphor-copper accent. |
| Phosphor (Emerald) | Forest-black chassis, pine-emerald plates, mint-cream stencil, CRT-emerald accent. |
| Lab (Porcelain) | Light off-white porcelain chassis, brushed pewter plates, charcoal stencil, oscilloscope-teal accent. |
| Blueprint (Drafting) | Cyanotype cobalt chassis with a cyan drafting grid, cyan-lined plates, chalk-white stencil and yellow review stamps. |
| Walnut (Veneer) | Dark walnut cabinet with vertical veneer grain on the chassis and plates, brass fittings, cream stencil and dial-amber accent. |
| Copper (Foundry) | Dark foundry chassis, copper-brown plates, cream stencil and hot copper-orange accent. |

## Deliberate limits

- The theme does not call `registerPlayerBar`, `registerNowPlayingView`, `registerTitleBar` or `registerSideRail`. It styles the app's own surfaces, so seeking, dragging, navigation and synced lyrics keep working. Every registration passes `pluginId` and is cleaned up on disable.
- Missing host APIs do not throw. If `onSpectrum`, `storage`, `library`, `nav`, `theme` or `ui` is absent, the VU and analyser stay on STANDBY, the Test Bench and Mini card still render, and the native mini fallback covers a failed mount.
- Performance Mode (`:root[data-performance="true"]`) removes textures, the grain overlay, plate gradients, rivets, hazard stripes, heavy shadows, the dock VU and transitions, and the visualisers stop requesting frames. `prefers-reduced-motion: reduce` removes transitions, animations and hover lifts.
- Finishing rules use documented `data-lw` hooks plus scoped internal classes such as `.dock-*`, `.now-*`, `.lw-*`, `.settings-tile` and `.stats-*`. If the app renames one, that detail loses polish and no behaviour breaks. The theme's own DOM is namespaced `.rgb-*`, `.rgm-*`, `#rg-dock-vu` and `#rg-mini`.
- The side rail trim depends on the app's rail classes (`.rail-nav`, `.rail-scroll`, `.rail-group`, `.rail-item`, `.rail-label`). If a future build changes that markup, the rail still reads as a vertical list, and only separator or label alignment may change. Rail layers clip horizontally to the sidebar box and long labels end in an ellipsis, so text never spills over the sides.
- A queue row plays its track through `LastWave.player.playAt`. If the host lacks that method, rows stay readable and do not seek.
- Rivets, knurling, the measuring rail, scratches and hazard stripes are painted with gradients and inline SVG. The measuring rail sits in the stage's left gutter. If a future build removes that gutter, delete the `[data-lw="main-stage"]` rule in section 20.1 of `theme.css`.
- Themes ship CSS and JS only, so exact typography depends on Google Fonts. System fallbacks keep the layout intact offline.
- Mini-player window controls click the app's own buttons by `aria-label` first (`Minimize`, `Expand to window` or `Expand`, `Close mini player` or `Close`), then fall back to `LastWave.window.toggleMiniPlayer()`. No unsupported window call is used.

## Previews

The four images in `previews/` are screenshots from LastWave Desktop showing Rack Grade in use: Lab on Test Bench, Lab on Stats, Arctic on Test Bench and Desert on Stats. They are 1600x900 PNG files and show real library data from the author's install.

## Files

- `manifest.json`: theme identity, variants, swatches, previews.
- `theme.css`: tokens, materials, surfaces, Test Bench and Mini card styles, the Field Unit 74 identity layer (section 20), equal shelf cards and press-room Test Bench layout (section 21), Performance Mode, reduced-motion and responsive rules, plus finishing sections 35 to 45 for the responsive rail and player bar, clean steel scratches, fog, sidebar contrast, the mini player layer, the VU slot, home card hover and sidebar overflow clipping.
- `theme.js`: icon pack, font link, dock VU, Test Bench page, Rack Grade Mini card, registrations and cleanup.
- `previews/`: Test Bench and Stats screenshots in the Lab, Arctic and Desert variants.
- `LICENSE`: MIT licence.
