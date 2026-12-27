---
name: Brendon Franco
description: Software Engineer portfolio set as a composing room, heavy metal type on ink with proofs pulled on red stock.
colors:
  ink: "#141210"
  metal: "#3a3631"
  lead: "#8b877f"
  stock: "#e8412e"
  paper: "#ecebe7"
typography:
  display:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(4.25rem, 15vw, 14rem)"
    fontWeight: 800
    lineHeight: 0.82
    letterSpacing: "-0.02em"
    fontVariation: "\"wdth\" 75, \"opsz\" 96"
  headline:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(3rem, 8vw, 7.5rem)"
    fontWeight: 800
    lineHeight: 0.85
    fontVariation: "\"wdth\" 75, \"opsz\" 96"
  statement:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(2rem, 4.6vw, 4.25rem)"
    fontWeight: 600
    lineHeight: 1.02
    letterSpacing: "-0.02em"
  title:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "clamp(1.5rem, 2.6vw, 2.4rem)"
    fontWeight: 600
    lineHeight: 1.08
    letterSpacing: "-0.01em"
  body:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 400
    lineHeight: 1.375
    fontFeature: "\"tnum\""
  body-sm:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1.125rem"
    fontWeight: 400
    lineHeight: 1.375
  label:
    fontFamily: "Bricolage Grotesque, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.5
rounded:
  none: "0px"
spacing:
  gutter: "20px"
  gutter-md: "40px"
  crop-offset: "20px"
  crop-offset-md: "32px"
components:
  proof-sheet:
    backgroundColor: "{colors.stock}"
    textColor: "{colors.ink}"
    rounded: "{rounded.none}"
    padding: "40px"
  proof-frame:
    textColor: "{colors.stock}"
    rounded: "{rounded.none}"
    padding: "12px"
  stick-letter:
    textColor: "{colors.paper}"
    typography: "{typography.display}"
  link-email:
    textColor: "{colors.stock}"
    typography: "{typography.title}"
  link-email-on-stock:
    textColor: "{colors.ink}"
    typography: "{typography.title}"
  nav-link:
    textColor: "{colors.paper}"
    typography: "{typography.label}"
  galley-item:
    textColor: "{colors.paper}"
    typography: "{typography.title}"
    padding: "28px 32px"
  pile-sort:
    backgroundColor: "{colors.metal}"
    textColor: "{colors.lead}"
    rounded: "{rounded.none}"
    padding: "8px 16px"
---

# Design System: Brendon Franco

## Overview

**Creative North Star: "The Composing Room"**

The site is a print shop at night. The ground is ink, the name is set by hand in a composing stick, letter by letter, and the visitor can pick the letters up and throw them, and every claim worth making is pulled as a proof on vermilion stock in black ink. Type is the work: there are no screenshots of projects because there are none to show, so the letters themselves carry the craft, and the physics, the shaders and the transitions are how that craft is inspected.

Surfaces are flat and square. Depth comes from material, not from light: the thick lead rule of a composing stick, a hairline crop mark outside a proof's corner. Everything is set in one family, Bricolage Grotesque, pushed narrow and heavy for display and left upright and plain for reading. The world rejects the dark developer-portfolio template (gradient hero, skills grid, timeline dots), white paper, mirrored letters, monospace labels and decorative eyebrows.

**Key Characteristics:**
- Ink ground, warm paper text, one vermilion stock that always carries black ink.
- One typeface on two variable axes: condensed heavy display (wdth 75, opsz 96) and upright text.
- Square corners everywhere; rules are thick lead bars or 2px ink lines, never soft borders.
- Proofs with crop marks are the unit of emphasis; letters in a stick are the unit of play.
- Every motion effect has a still, readable reduced-motion state.

## Colors

Five materials from a composing room, used as materials: no tints, no gradients, no opacity ramps.

### Primary
- **Proof Stock** (#e8412e): The red sheet proofs are pulled on. Full-bleed surface for the hero proof, the Experience proof, the testimonials band, the loader and the page curtain; also the color of the Email link, the focus ring and text selection on ink. Lightened from #e1382a so ink on it holds AA.

### Neutral
- **Ink** (#141210): Page ground, and the only text color permitted on Proof Stock. Also the 2px rules inside proofs.
- **Paper** (#ecebe7): Primary text on ink. Warm, never pure white.
- **Type Metal** (#3a3631): Bodies of the stack pile tags, 6px separators in the galley list, scrollbar thumb.
- **Lead** (#8b877f): Stack pile text, the thick stick and galley rules, crop marks, and secondary text on ink (5.22:1).

### Named Rules
**The Black Ink Rule.** Anything set on Proof Stock is Ink: text, rules, focus outline and selection invert to Ink through the `on-stock` utility (Ink on Stock 4.65:1). Paper or Lead never touch Stock.

**The One Stock Rule.** Stock is the only chromatic color. It marks proofs, the email action and focus; it is not used for decoration, hover fills or illustration.

## Typography

**Display Font:** Bricolage Grotesque (variable, opsz and wdth axes), sans-serif fallback, set condensed via `font-condensed` ("wdth" 75, "opsz" 96) at weight 800, uppercase.
**Body Font:** Bricolage Grotesque, upright default width, tabular numerals site-wide.

One family does all the work. The display cut reads as wood and metal poster type; the text cut stays humane and plain. JetBrains Mono is used only for source code in the lab's Code and Prompt views, never for labels.

### Hierarchy
- **Display** (800, clamp(4.25rem, 15vw, 14rem), 0.82, -0.02em, condensed uppercase): The role on the hero proof and the name in the stick above it, the "Let's talk" footer line, and the loader counter (at viewport scale).
- **Headline** (800, clamp(3rem, 8vw, 7.5rem), 0.85, condensed uppercase): Section titles (What I do, Lab, Selected words). Experience runs larger (up to 9.5rem) as the head of its own proof.
- **Statement** (600, clamp(2rem, 4.6vw, 4.25rem), 1.02, -0.02em, max 22ch, balanced): The about lead.
- **Title** (600 to 700, clamp(1.5rem, 2.6vw, 2.4rem), 1.08 to 1.1, -0.01em): Galley items, testimonial quotes, job roles (bold, up to 2.75rem, with the company in condensed uppercase beneath).
- **Body** (400, 1.25rem, snug, 28 to 36ch): Supporting paragraphs, usually in Lead on ink. **Body small** (1.125rem) for job summaries and captions, 46ch max.
- **Label** (400 to 600, 1rem to 1.125rem): Header name and nav, footer colophon. Sentence case, no tracking, no mono.

### Named Rules
**The No Kicker Rule.** Sections open on their headline. No eyebrows, section numbers, small-caps tags or mono labels above or beside titles.

## Layout

Edge-to-edge sections on a single page gutter (20px, 40px from md). Sections breathe in large vertical steps (roughly 80 to 176px), denser inside proofs. Grids are asymmetric and set per section rather than from a global column system: the hero proof splits into a fluid name column and an 18 to 26rem pitch column; What I do runs 4fr headline to 8fr list; Experience rows run 5fr / 4fr / 3fr; the about text offsets its supporting columns by a third; the Lab proofs scatter across a 12-column grid with staggered top offsets. One breakpoint does the work (Tailwind md, 768px). The hero fills the first viewport on desktop (100dvh minus the header).

## Elevation & Depth

Flat. There are no drop shadows. Depth is material: the thick L of the composing stick, and the ink trail that lives on a fixed WebGL canvas behind the page.

**Shadow Vocabulary**
- `inset 0 0 0 8px var(--stock)` (12px from md): the proof frame. An inset shadow paints the stock border over a transparent centre so the WebGL image drawn behind the page shows through; a real border or background would cover it.

**The Hole In The Page Rule.** Anything that frames a WebGL image keeps its centre transparent. Never put a background on a distorted image's container.

## Shapes

Square, always (0px radius, including the physics pile tags, which override the pile's default rounding). Form language comes from rules and marks:
- **Lead rule** (10px, 14px from md): the composing stick (bottom and left), the galley frame, the floor and right post of the stack pile.
- **Metal separator** (6px): between galley items.
- **Ink line** (2px): rows and figures inside proofs.
- **Underline** (3px, current color) on primary links; 2px on nav and secondary links, offset 0.3em.
- **Crop marks** (1px Lead, 12px long, 20px from md): eight hairlines just outside a proof's corners.

## Components

### Proof Sheet (signature)
*A pulled proof: the unit of emphasis.* Solid Proof Stock with Ink text via `on-stock`, square, padded 20px (40px from md), with eight Lead crop marks sitting 20px (32px from md) outside its corners. Holds the hero name and pitch, the Experience list and the blog's post cards. Contents inside use 2px rules in the text colour (Ink, or Proof Stock inside the lens).

Every printed stock surface (the Proof Sheets, the Selected words band, the intro loader and page curtain, and the portrait's edition tab) carries a fine print grain over everything on it, ink included: a tiled SVG of contrasty grey noise blended soft-light inside an isolated surface, its midpoint set so the stock's average colour doesn't shift. The curtain slides as one layer, so its grain rides along without redrawing. Small interface that changes as you use it (the reading progress fill, the climb's controls) stays flat.

### The Negative Lens
*Proof Stock is light-sensitive.* Every solid stock surface on the home page (the hero proof, the Experience proof, Selected words) shows its negative in a circle under the pointer: Ink stock with Proof Stock type, the same words in the same places (an aria-hidden, inert copy). Rules inside stock are drawn in `border-current` so they invert with the type. The lens opens when the mouse comes in (about a tenth of the surface's width, 80 to 170px), follows with a short lag, widens 2.6x while pressed and closes on leave; on touch it opens only after a 150ms hold, so scrolling never flashes it, and closes when the finger lifts. It moves and grows by transform alone (a round window with the copy counter-transformed inside), so it never repaints. Under reduced motion it never opens.

### Proof Frame
*The same proof, around a picture.* `variant="frame"`: a Stock inset-shadow border (8px, 12px from md) with a transparent centre and the same crop marks, wrapping a 4:3 live effect preview (home Lab section and the lab gallery). The title below is the link and turns Stock on hover; the preview stays outside the link so it can be used.

### The Composing Stick (signature)
*Type you can pick up.* BRENDON in Paper condensed 800 at viewport scale (19vw, 21vw from md up to 25rem), each letter its own Matter.js body trimmed to the cap height (`text-box: trim-both cap alphabetic`) and set 0.06em apart. The E is set upside down, so it reads reversed. When the loader or page curtain lifts, the letters drop into the stick in random order and rhythm (about 100ms apart), from uneven heights with a little tilt, drift and spin; for 1.8s after the last drop, slow letters are eased back toward their set angle so the word always lands readable. Under reduced motion they simply stand in place, the E turned by CSS. The stick is a Lead L-rule (bottom and left). The letters respond to dragging, window movement and resizing (desktop) and device tilt (phones). A Lead hint with a drawn SVG (window or phone) names the gesture and shakes periodically; it is hidden under reduced motion.

### Type Portrait
*Brendon, set in type.* In the About statement, a background-removed, frontal smiling selfie (curls, round glasses, beard) drawn by a shader as glyphs (` .:-=+*#%@`, about 80 columns, so glasses and beard hold). Each cell takes the photo's average tone there, sharpened against its neighbourhood and stretched linearly between the figure's own darkest and brightest cells, so shadows stay sparse dots and the light carries the dense glyphs. Lead for the sparse glyphs rising quickly to Paper; nothing where the photo is transparent. It faces the statement from the right: 4 of 12 columns plus about two thirds of that again reaching left under the text (the text sits above it), and 1.4× as tall as the statement and notes and centred on them, so it reaches as far above the first line as below the notes. The photo is centred across and framed from just above the head (16% down the image) to the chest (80%), that span filling the box's height, so the head crowns the statement and the framing (head to chest) is the same at any width; the type draws past the box's sides as wide as the bust, so the shoulders run off the page edge rather than stopping at the box (below 1024px, phones and tablets held upright, it stacks between the statement and the notes instead: the same head-to-chest frame in a 10:11 box, so it spills a little past the sides, full width on phones and three quarters of the width, on the right, on tablets). As it scrolls in, each cell appears as Lead noise at its own moment and settles on its glyph (1.8s). The mouse presses into the figure while it hovers, a finger or pen while it's down: cells part around the pointer and drift with its movement, flickering and warming to Stock the further they are pushed, and ease back into place over about a second and a half once it leaves or lifts. The figure keeps vertical panning (`touch-action: pan-y`), so a swipe still scrolls the page and simply releases the push. The photo stays in the page as an `<img>` with alt text, hidden once the type is drawn and shown as is without WebGL. Under reduced motion the type is drawn settled and doesn't react to the pointer. It draws only while something moves. On set dates the portrait dresses for the season (`src/content/portraits.ts`, by the visitor's own date; the server renders the everyday one): the same pose with an accessory whose silhouette reads in type, and the edition named on a vertical Stock tag in Ink caps, on the right edge near the top. Every portrait file shares one framing, so editions swap without the face moving: 832×1248 PNG on a transparent background, pupils centred at (406, 566) and about 160px apart, nothing above y≈200, where the frame starts, so accessories stay about as tall as the Santa hat, and the bust faded out below the chin along one shared ellipse (by y≈1150). `?portrait=<id>` or `brendon.portrait("<id>")` previews one.

### Galley List
*Copy set in a galley.* A Lead-framed list (10px, 14px from md), items in Title type on ink separated by 6px Type Metal rules, 20px padding (32px by 28px from md).

### Post Card
*A poster pulled on the press.* Blog posts (the Blog page in the Lab gallery's staggered two columns, and the three newest side by side on the home page after the Lab, in a section opened by a Lead rule like the Lab's categories) are Proof Sheets: a 4:3 red stock sheet with crop marks and the print grain. The title is printed inside, bottom left, in Ink condensed 800 uppercase at about 16% of the sheet's width. Two Ink gears mesh across the top right, their centres on the sheet's top edge so only their lower halves show: a big one with 18 teeth near the corner (cut a little by the right edge too) and a small one with 11 to its left, both with a hub hole that shows the stock; the pair spans 78% of the sheet's width. They're decoration, hidden from assistive tech. Hover turns the big gear two teeth (40deg) and the small one back by the teeth ratio (65.45deg), so they stay in mesh (1s ease in out, only when motion is allowed). Below the sheet, a Stock line gives the date and reading time, then the Lead summary. The whole card is the link, named by its title.

### Reading Progress
*The rule that inks as you read.* A post's header closes on a Lead rule (10px, 14px from md). When it reaches the top of the screen it sticks there and fills with Stock from the left as the post is read, full when the article's end comes into view; it lets go with the article. Smoothed a little with the scroll, exact under reduced motion. Decorative, so hidden from assistive tech.

### Post Figure
Images in a post sit in a 2px Type Metal border with a Lead caption below; wide strips start with the text column and run out to the page's right edge on desktop. Clicking one lifts it from its place to as large as the screen allows, over Ink at 95%, and clicking outside, Escape or the square-capped X (2.5 stroke, top right) sets it back where it was (expo out, 0.6s; back in 0.45s). Under reduced motion it opens and closes at once. Scrolling is locked while it's open. Two fingers (or a trackpad pinch) zoom the image itself, up to 4x, about the point between them, never the page; one finger pans a zoomed image without leaving a gap at its edges, and a pinch let go under 1.05x eases back to full view (0.3s, at once under reduced motion).

### Links
- **Email (primary action):** bold, 3px underline in current color that disappears on hover, followed by a square-capped SVG arrow (2.5 stroke). Stock on ink, Ink on stock. The address is in screen-reader text when the label is not the address.
- **Nav and secondary:** Label type, 2px underline revealed on hover; the header Email item is Stock and shows from md up only, since phones meet the hero's Email me and the footer's address. Focus everywhere is a 3px Stock outline offset 4px (Ink on stock).

### Stack Pile
*Sorts swept into a pile.* Stack names as Type Metal tags with Lead condensed 800 uppercase text, square, 8px by 16px, falling onto a Lead floor rule in the footer.

The floor rule turns up the right side as a post of the same weight, and a hoop hangs from it, drawn in Lead rules sized to the tags' type: a rim 5.5em wide seen slightly from above (a flat ellipse, its back thin and its front thick, whose ends are solid) on a short bracket, and a tapering net of diamond mesh with an open, pointed hem; the post is the board to bank off. A mouse flings a tag through it; a tap lobs the tag at the hoop with a little scatter, so some go in and some bounce off the rim. Only a drop through the opening from above counts, and only once the visitor has touched the pile (the entrance can't score): 3 for a clean swish, 2 if it touched the rim or post. A basket flashes the rim Stock, stretches the net and springs it back, and floats "+2" or "Swish +3" in Stock condensed type beside the rim; a running score sits by the post, and the points are announced politely to screen readers. Under reduced motion the tags lie still, so the hoop is hidden.

### 404 Poster
The 404 page shows the Lab's grid distortion as is: a Stock sheet on Ink with "404" set in Ink, 4:3, centred above a Type Metal rule with the line "This page doesn’t exist, or it moved." and two ways back, home and the Lab. The pointer's speed drags the coarse grid with a slight RGB split and it relaxes back; idle, a ghost pointer keeps it moving, and under reduced motion it holds still.

### Footer
LET'S TALK in condensed 800 at viewport scale, the Email link and the Resume, LinkedIn and GitHub links, then the Stack Pile and the colophon. On every page but home it opens with a Lead rule (10px, 14px from md), like the Lab's categories; on home the Selected words stock band already closes the page above it. Only the home page offers Climb in the colophon line.

### Loader and Curtain
A full-screen Proof Stock sheet with an Ink counter (000 to 100) at viewport display scale and the name in Label; it lifts away (expo.inOut) and returns as the curtain between pages, carrying the destination label.

## Do's and Don'ts

### Do:
- **Do** set every element on Proof Stock (#e8412e) in Ink (#141210) through `on-stock`.
- **Do** use Lead (#8b877f) for secondary text on ink; it holds 5.22:1.
- **Do** open sections on a condensed 800 uppercase headline with nothing above it.
- **Do** keep corners square (0px) and draw structure with lead rules (10px/14px), metal separators (6px) and 2px ink lines.
- **Do** frame WebGL images with the inset-shadow proof frame so the canvas shows through.
- **Do** give every motion effect a still, readable reduced-motion state.

### Don't:
- **Don't** put Paper or Lead text on Proof Stock, or use any second accent color.
- **Don't** add eyebrows, kickers, section numbers or monospace labels.
- **Don't** use rounded corners, drop shadows, gradients or white paper backgrounds.
- **Don't** mirror letters on proofs. In the stick, only the E is set reversed (turned upside down); the rest stand right way up.
- **Don't** give a distorted image's container a background or a real border.
