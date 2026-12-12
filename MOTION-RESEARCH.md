# Motion research: Pinterest deep dive for Uttarakhand Cab 24/7

I ran 13 Pinterest searches (about 200 pins) and studied 12 video pins frame by frame.
Each studied pin's frame strip is saved in `research/pinterest/`. These are reference material only; nothing from them ships on the site.

Searches: paper cut motion graphics · paper cut parallax website · sticker animation motion design · doodle animation website · car scroll animation website · route map animation travel · scrapbook website animation · hand-drawn sketch line boil · GSAP scroll animation awwwards · mountain parallax website hero · stop motion paper website · booking form micro-interaction · polaroid gallery drag interaction.

---

## 1. The 12 references, and what we take from each

| # | Pin | What it does | What we take for the site |
|---|-----|--------------|---------------------------|
| 01 | **Paper-Cut Explainer** (Lookbk) | 40 s of paper: hills in parallax, a sun that clouds over and rains, taped cards for each step, a cut-paper prop per step, bunting for the result | The **"How booking works"** scene. Each step is a taped card on paper hills, with a paper prop (phone, receipt, car) that pops up from behind a hill. Weather on the hero scrolls from sunrise to rain to snow to stars. |
| 02 | **Car Dealer Site That Builds the Car as You Scroll** (VANTREL) | Dark showroom; each scroll chapter adds parts; huge condensed type; spec numbers flicker in; outlined type fills up | The **Garage** scene, in the brand's black and orange Instagram look. Each car chapter has a giant outlined name that fills with orange as you scroll, and the specs (seats, bags, fare) roll in like a meter. |
| 03 | **Sticker branding** (monster grocery) | Stickers peel off a backing sheet with a curl, slap down with an overshoot, sit at random angles, then peel away | A global **sticker system**. Stickers enter with a peel-corner curl, slap on with squash and stretch, and peel off on exit. Used for badges (4.9★, Since 2011, 24/7, GST), destination names and fleet labels. |
| 04 | **Mend, scrapbook website** | A handwritten notebook with polaroids pinned by tape and clips; text in a typewriter or handwritten face; objects blur-fade in around the copy | The **Stories** page and the trust section: guest polaroids clipped on with washi tape, handwritten captions ("Buran ji, our driver"), and soft depth-of-field focus pulls. |
| 05 | **CHROMA, lights on as you scroll** | Loader counts 0→100, then a dark hero; the car's lights switch on as you scroll; the outlined title fills letter by letter | **Fleet hero and night CTA.** Headlights fade on with scroll (radial-gradient beams plus bloom), and "UTTARAKHAND" in outline fills letter by letter. The loader shows a km counter. |
| 06 | **Card to page transition** | Clicking a card grows a circle from the exact tap point, flooding the screen with the card's colour; the content settles in, and closing runs it in reverse | **Page transitions everywhere.** Destination and package cards grow a colour circle from the click point into their detail view; each card has its own tone (Kedarnath slate, Rishikesh teal, Nainital green). |
| 07 | **Car commercial (hyper garage)** | A big product shot; on scroll the car rotates and doors open; red radial glow; numbered chapters 01/02/03 | In the Garage, each car **crossfades from exterior to interior** (we have real interior photos) with chapter counters and an orange glow sweep. |
| 08 | **Car rental drive** | "Start a drive the moment you enter": the hero car slides in and the page parallaxes like driving | The **hero taxi drives in on load** with a speed-line blur, wheel spin and suspension bounce, then parks; scrolling makes it drive on. |
| 09 | **Memory Lane drag** | Photos are dragged and dropped onto a page; they tilt while moving and settle with a spring | The **draggable polaroid pile** of real guest photos: tilt from velocity while dragging, spring settle, and a shadow that lifts while held (GSAP Draggable plus Inertia). |
| 10 | **Paper-cut reel animated in code** | Stacked paper prints cut into separate layers (hero, props, backdrop) and animated layer by layer; one style reused for every scene | Confirms the **codex asset pipeline**: render a paper diorama, cut it into layers on magenta, and animate each layer at its own depth. Used for the Char Dham cards and destinations. |
| 11 | **Sojasun, Podenco** | A collage: real photo cut-outs with white borders on torn paper, handwritten notes with arrows pointing at people, a map built from torn paper, a newspaper that flies in | **Photo-collage storytelling.** Real guest and fleet photos as white-border cut-outs on torn paper, with handwritten arrows ("Char Dham family, 2025"). The About page timeline is collage-style, and the map is torn-paper regions (Garhwal and Kumaon). |
| 12 | **Mountains website** (Marko Brlić) | A peak-shaped line graph acts as navigation (01, 02, 03); images arrive with clouds around them; topographic lines in the background | **Altitude-graph navigation** for Char Dham and Tours: a mountain-profile line with a dot per stop (altitude in metres). Scroll moves the dot along it, and cards emerge from paper clouds. Topographic contour doodles fill the background. |

Other useful leads from the searches (titles only, not studied frame by frame): "Timed Cards Opening" (Giulio Cuscito), "Image Trail" (cursor leaves trailing photos), "Card Scrolling UI", "Kinetic Typography & Website Animation" (Zelios), "Travel & Storytelling Landing Page" (rh.design), a GSAP interactive map-regions animation, "Cinematic Map Animation", "Flying Papers", a Codepen parallax mountain scroll (isladjan), "GoCamp Parallax" and "Fleet Travel UI Kit".

---

## 2. Motion grammar (the rules every scene follows)

1. **Two clocks.** Paper and sticker things move on a **stepped clock** (`steps(8)` or 12 fps jitter, which reads as real stop-motion). Cars, light and scroll-scrubbed camera moves use a **smooth clock** (`expo.out`, `power3.inOut`). Mixing them is the signature.
2. **Nothing just fades.** Every entrance is a physical verb: *slap* (sticker), *peel* (exit), *pop-up* (paper hinge from behind a layer), *draw* (ink line), *drive* (car), *flood* (colour circle), *pin* (tape plus clip).
3. **Squash and overshoot.** Stickers land at `scale 1.15 → 0.92 → 1` with `back.out(2.5)`, rotated by a random ±8°.
4. **Paper shadows move with depth.** Each layer's `drop-shadow` offset grows with its parallax depth, so the 3D feel comes from the shadows, not WebGL.
5. **Line boil.** Every doodle and sketch line carries an SVG `feTurbulence` plus `feDisplacementMap` filter whose `seed` changes every 120 ms (3 alternating seeds), so the lines look hand-drawn and alive.
6. **Scroll velocity is fuel.** Marquees, wheel spin, speed lines and doodle wobble all multiply by the current scroll velocity.
7. **The cursor is a car.** On desktop the cursor is a small taxi sticker that rotates to face its direction of travel and leaves faint tyre marks. Over a CTA it becomes a "Book" sticker.
8. **Reduced motion:** stepped clocks freeze, scrubbed scenes become static compositions, and the stickers are already placed.

---

## 3. Scene-by-scene motion plan (upgrades to PLAN.md §3)

### Global
- **Loader (ref 05 + 08):** cream paper; a road draws itself (DrawSVG) while a taxi sticker drives it with suspension bob and spinning wheels. A Geist Mono km odometer rolls 000→100, and on 100 a yellow number plate stamps "UK07 · 24/7". The veil then lifts as torn paper (an SVG mask with a jagged edge).
- **Page transitions (ref 06):** the clicked card's colour circle grows from the pointer and the next page's stickers slap in. The back button reverses it.
- **Doodle layer:** contour lines, pine trees, clouds, prayer flags, a temple bell, a helicopter, chai, a compass, a map pin and tyre tracks. All boil; they pop in with `back.out`, float, drift with parallax, and the eyes-style doodles (a yak with eyes) follow the cursor.
- **Washi-tape headings:** every section title sits on a strip of tape that unrolls (`clip-path inset` stepped), and the key word is circled by a hand-drawn ellipse that draws on.

### Home
1. **Hero, "Paper Himalaya"** (refs 01, 08, 12): 7 paper layers. Scroll drives a **time-of-day cycle** (sunrise → noon → golden hour → night with stars and moon), the taxi drives the switchback road with MotionPath, prayer flags flutter in stepped frames, clouds part to reveal the snow peaks, and the headline words pop up on paper hinges. The stickers (4.9★ Google, Since 2011, 24/7, 10,000+ rides) slap on and can be **dragged and thrown** (Inertia).
2. **Destination marquee:** washi tape with destination stickers; it speeds up with scroll velocity and stickers wobble on hover.
3. **The Garage** (refs 02, 05, 07): a pinned dark showroom. Per car:
   - the spotlight sweeps,
   - the giant outlined model name fills with orange,
   - the photo crossfades from exterior to interior,
   - seat icons fill one by one with a click sound visual,
   - and the "from ₹" figure rolls like a taxi meter.

   A **passenger slider** (1–12) above it makes the matching car glow and the others dim.
4. **The Map** (refs 11, 12): a torn-paper Uttarakhand (Garhwal plus Kumaon), with roads drawing in ink as you scroll and the car following the path. Pins slap on with fare stickers. The mountain-profile **altitude graph** below the map is synced to the car.
5. **Char Dham** (ref 10): 4 paper dioramas whose layers separate in 3D on hover or scroll (parallax inside the card), altitude counters roll (3,293 m Yamunotri · 3,100 m Gangotri · 3,583 m Kedarnath · 3,300 m Badrinath), and clicking floods into the Tours page (ref 06).
6. **How booking works** (ref 01): 3 taped cards on paper hills:
   - *WhatsApp us*: a phone pops up and chat bubbles boil in,
   - *Fixed fare*: a receipt prints out of the slot line by line, and "no surge" gets a stamp,
   - *Driver at your door*: the car drives in and the door opens.

   Bunting drops in when step 3 finishes.
7. **Trust** (refs 04, 09, 11): the heli reel plays in a phone, and a **draggable polaroid pile** holds the real guest photos. The cut-out photos get handwritten arrows and names, Google review sticky-notes tape themselves on (one by one, stepped), and an odometer stat strip runs underneath.
8. **Night CTA** (ref 05): the paper night scene; headlights switch on with scroll and follow the cursor, and "BOOK YOUR RIDE" fills letter by letter. The WhatsApp button is a magnetic sticker that peels when pressed.

### Fleet
- Each car is a **chapter** (01–05) in the VANTREL dark style: the outlined name fills, the car drives in from the left with speed lines and parks with a suspension bounce. The **exterior → interior → seating diagram** steps are scroll-scrubbed. A comparison table's rows slap on as stickers.

### Tours
- **Luggage-tag package cards** swing on a string (pendulum easing) and flip to show the price. The itinerary runs as a **day-by-day road** the car drives down, and each day's stop pops up from a paper cloud (ref 12).
- **Kedarnath heli block:** the helicopter sticker lifts off on scroll (rotor blur via rotating ellipse), next to the cropped heli reel.

### Fares
- The fare finder is a **taxi meter**: choosing from/to/vehicle makes the digits roll (an odometer with individual digit drums). An inclusions receipt prints out, and the "Parking extra" line gets a handwritten asterisk.

### Stories
- A Mend-style notebook spread (ref 04): polaroids clipped on, a masonry wall of guest photos that tilt toward the cursor, and an **image trail** (cursor drags real guest photos behind it, from the Image Trail pin) on the header.

### About
- A Sojasun-style collage timeline (ref 11): 2011 → one cab → today's fleet. Year numbers roll and newspaper-style clippings fly in and land ("Top 5 Taxi Services in Uttarakhand").

### Book
- Each wizard step is a sticker that slaps on. Choosing a vehicle makes it drive into a parking spot. On submit, the WhatsApp message assembles as chat bubbles before the app opens.

---

## 4. Techniques and how to build them

| Effect | How |
|--------|-----|
| Stop-motion stepping | `gsap.to(el, {..., ease: "steps(8)"})`, or a ticker that updates transforms at 12 fps with ±1px/±0.6° jitter |
| Line boil | SVG filter `feTurbulence baseFrequency=.02 numOctaves=2` + `feDisplacementMap scale=3`; swap `seed` among 3 values every 120 ms with `setInterval` (paused off-screen) |
| Sticker peel | A sticker is a `div` with a `::after` curl triangle; animate the `clip-path` polygon plus the curl's `rotate/scale`. Land with `scale [1.15, .92, 1]` and `back.out(2.5)` |
| Paper pop-up hinge | `transform-origin: bottom; rotateX(-90deg → 0)` with `back.out`, plus a growing drop-shadow |
| Torn-paper edges | SVG `mask` with a jagged polyline path (generated once with seeded random) |
| Ink draw | GSAP DrawSVG on stroked paths, scroll-scrubbed |
| Car on road | MotionPath with `autoRotate`; wheels `rotation += velocity`; body `y` bob with `sine.inOut` |
| Outlined text fill | Two stacked copies (one `-webkit-text-stroke`, one filled), clip the filled one with a scrubbed `clip-path: inset(0 X 0 0)` or SplitText chars |
| Headlights | Two `conic/radial-gradient` cones with `mix-blend-mode: screen`, opacity scrubbed and rotated toward the cursor |
| Colour-flood transition | A fixed overlay with `clip-path: circle(0 at x y) → circle(150% at x y)`, then navigate |
| Drag pile | GSAP Draggable + InertiaPlugin; `rotation = clamp(velocityX * 0.02)`; release with a spring settle |
| Taxi meter / odometer | Per-digit drum columns (0–9 stacked) translated by `yPercent` |
| Time-of-day hero | One scrubbed timeline tweening CSS custom properties (`--sky1`, `--sky2`, `--sun-y`, `--star-a`) that the SVG layers read |
| Image trail | A pool of 8 guest photos; on pointermove past a distance threshold, place the next one at the cursor, scale it in, and fade it out |

## 5. Performance guardrails (heavy motion that stays smooth)
- Only `transform`, `opacity`, `clip-path` and CSS variables are animated, never layout properties.
- Each scene's `IntersectionObserver` pauses its tickers, boil intervals and videos when it is off-screen.
- Generated PNG layers ship as WebP or AVIF at most 1600 px wide, and the hero layers are inline SVG.
- On mobile, horizontal pins switch to vertical sequences, the cursor effects are off, and the boil runs at half rate.
- Lenis plus `ScrollTrigger.normalizeScroll(false)`; heavy scrubs use `scrub: 0.6`.
