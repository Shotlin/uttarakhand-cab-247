# Uttarakhand Cab 24/7: new website plan

## 1. What I found

### Business (from the existing site code, live site and Instagram)
- **Name:** Uttarakhand Cab 24/7 ("Trusted Travel Partner"), based in Dehradun, operating since **2011**.
- **Booking:** +91 92589 12169 (call and WhatsApp), official.uttarakhandcab@gmail.com.
  Instagram creatives also show **96752 12169**. Confirm with the client which number goes on the site.
- **Proof:** 4.9★ on Google, 10,000+ rides, 24/7 assistance, GST registered, "Top 5 taxi services in Uttarakhand" (Instagram, Jul 2026), and 8 verified Google reviews (Ashutosh Kumar, Balaji Premnath, Ameya Oke, and others).
- **Fleet:** Sedan (Dzire, up to 4 passengers), Ertiga (up to 6), Innova Crysta 7S/8S (6 to 7), Tempo Traveller (8 to 12), Force Urbania (premium group).
- **Pricing promise:** fixed fares agreed before booking, no surge pricing. Fuel, tolls, driver allowance and taxes are included; parking is extra.
- **Services:** Jolly Grant airport transfers, one-way taxi, local sightseeing, outstation trips, multi-day tours, Char Dham / Do Dham / Ek Dham yatra, Kedarnath helicopter assistance, corporate travel and wedding cars.
- **Key fares (sedan / SUV / Crysta):** Dehradun→Mussoorie ₹2,000/3,000/3,500 · Airport→Rishikesh ₹2,000/2,500/3,000 · Haridwar→Kedarnath ₹8,500/11,000/14,000 · Delhi→Dehradun ₹4,000/5,000/6,500 · Char Dham 10 days from ₹40,000 sedan.
- **Instagram (@uttarakhand.cab, 452 followers):** the top post is the Kedarnath helicopter reel (959K views, 2.5K likes). Other posts are fleet hero cards (black and orange glow), "From one cab to thousands of happy journeys", "Journeys that stay, memories that last", a 4.9 Google card, and wedding and corporate cars.
- **Note:** the first Instagram link sent (@somathakur88) belongs to an unrelated public figure's profile, not a reel, so I could not see the UI-mockup reel. The motion direction below comes from the brief, the Shotlin site and the Pinterest/Awwwards research.

### Existing assets reused
- Fleet studio shots (Innova, Ertiga, Sedan, Tempo, Urbania), interior photos, and real cars on the roads.
- 33 guest photos (families next to the yellow-plate cabs), used as a trust wall.
- Destination photos (Auli, Kedarnath, Badrinath, Rishikesh, Mussoorie, Nainital, Corbett, Chopta).
- The Instagram post images and the heli reel. The reel is cropped to the helicopter take-off and leaves out the caption naming a public figure, so the site does not imply an endorsement.

### Motion DNA borrowed from the Shotlin site
The Lenis smooth scroll and the GSAP ScrollTrigger and SplitText masked word-rise. A loader that also works as the page transition (circle wipe from the click point). Doodles that pop in, float and drift with parallax. Marquees that speed up with scroll velocity. Odometer digits, magnetic buttons and a custom cursor.

## 2. Creative direction: "Paper Himalaya Road Trip"
A handmade travel scrapbook that moves. Layered **paper-cut mountains** (stepped "stop-motion" easing and real drop shadows), **die-cut stickers** that slap on with a squash bounce, **sketch lines** that boil (an animated SVG displacement filter), and **ink doodles** in every margin. The brand's black and orange "showroom" look appears whenever the cars are on stage.

Palette: paper `#F4EBDC` · ink `#16120E` · saffron `#FFB21A` · orange `#F2661B` · forest `#1E4A38` · glacier `#A9D6E5` · sindoor `#D9432B` · night `#141A33`.
Type: Bricolage Grotesque (display), Instrument Serif italic (emotion), Caveat (handwritten notes), Geist Mono (meta, plates, km).

## 3. Pages and scenes

### Home: "The Journey"
1. **Loader / page transition:** a road draws itself and a taxi drives along it while a km counter rolls 0→100. The next page opens behind a yellow number-plate wipe.
2. **Hero, paper Himalaya:** 7 SVG paper layers with mouse and scroll parallax. While pinned, the scroll drives a taxi up a switchback road (MotionPath). Clouds drift, a sun rises, prayer flags flutter. The headline rises word by word. Stickers (4.9★, Since 2011, 24/7) slap on and can be dragged.
3. **Washi-tape marquee** of destinations, which speeds up with scroll velocity.
4. **The Garage (fleet):** a pinned horizontal showroom. A spotlight sweeps across each real car photo, seat dots fill, and "from ₹" odometers roll.
5. **The Map:** a hand-drawn Uttarakhand map. Scroll draws the routes (DrawSVG), the car follows the path, and pins pop with fares.
6. **Char Dham:** four paper-cut temple cards that flip in 3D, with altitude count-ups.
7. **How booking works:** a 3-panel sketch comic in boiling ink (WhatsApp → fixed fare → driver at the door).
8. **Trust:** a phone playing the heli reel, a draggable polaroid pile of real guests, review sticky-notes taped on, and odometer stats.
9. **Night CTA:** a paper-cut night scene with headlight beams that follow the cursor, plus a magnetic WhatsApp button.

### Fleet: "Pick your ride"
A vehicle selector. Picking a passenger count morphs the recommendation. Each car gets a pinned scene with exterior and interior photos and an animated spec sheet.

### Tours: "Char Dham and tours"
Package cards as luggage tags. A day-by-day itinerary timeline that the car drives down. A Kedarnath heli assistance block.

### Fares: "Fixed fares, no surprises"
An interactive fare finder (from → to → vehicle) with odometer prices, a route table with sticker filters, and an inclusions/exclusions receipt that prints out.

### Stories: "Journeys that stay"
An Instagram wall, the reel player, the guest photo masonry with a polaroid lightbox, and reviews.

### About: "From one cab to thousands of journeys"
A 2011→today scroll timeline with a taxi odometer, the promises, and the service areas.

### Book: "Plan my ride"
A sticker-style multi-step wizard that builds a WhatsApp message (no backend).

## 4. Tech
Vite multi-page (plain HTML partials and TypeScript), GSAP 3.13+ (ScrollTrigger, SplitText, MotionPath, DrawSVG, Draggable, Inertia, Flip), and Lenis. Reduced motion is respected everywhere. The page is static and deploys to Vercel.
Assets are generated with the codex CLI (gpt-image-bridge): sticker sheets, paper-cut dioramas, the night scene and destination cards.

## 5. Pinterest motion research (added after the deep dive)
I ran 13 Pinterest searches (about 200 pins) and studied 12 video references frame by frame. The full breakdown is in **MOTION-RESEARCH.md**, and the frame strips are in `research/pinterest/`. It upgrades §3 with:
- **Two-clock motion:** stepped stop-motion for paper and stickers, smooth expo for cars and light.
- **Sticker physics:** peel-curl entrance, slap with squash and overshoot, peel-off exit, and draggable, throwable badges.
- **Line boil** on every doodle (animated turbulence seed), torn-paper masks, and washi-tape headings that unroll.
- **Showroom chapters** in the brand's black and orange: outlined model names fill with orange, exterior → interior crossfade, a taxi-meter price roll, and a passenger slider that picks the car.
- **Lights on as you scroll** for the fleet hero and night CTA, with headlights that follow the cursor.
- **Colour-flood transitions** from the exact click point for cards and pages.
- **A scroll-driven time-of-day cycle** in the hero (sunrise → night) while the taxi drives the switchbacks.
- **A torn-paper Uttarakhand map** with ink roads plus an altitude-graph navigation for Char Dham.
- **Paper-hill "How booking works"** with taped cards, pop-up props, a printing receipt and bunting.
- **Trust collage:** a draggable polaroid pile, cut-out guest photos with handwritten arrows, review sticky-notes, and a guest-photo image trail.
- **Taxi-cursor** that faces its direction of travel.
