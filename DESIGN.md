---
name: CREASPARK
description: Private role-aware school portal for STEM, AI, robotics, and school operations.
colors:
  spark-accent: "#1056d9"
  spark-accent-strong: "#0737a8"
  spark-flame: "#ff8a00"
  spark-cyan: "#09b8b0"
  spark-magenta: "#ca1b76"
  spark-ink: "#071844"
  spark-muted: "#52617d"
  spark-line: "#d9e4f2"
  spark-soft: "#f3f8ff"
  spark-panel: "#ffffff"
  spark-success: "#07856f"
  spark-danger: "#b4234a"
  spark-info-soft: "#eaf4ff"
  spark-success-soft: "#e8fbf9"
  spark-warning-soft: "#fff3df"
  spark-danger-soft: "#fff0f5"
typography:
  display:
    fontFamily: "Geist, Satoshi, Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "3rem"
    fontWeight: 600
    lineHeight: 0.94
    letterSpacing: "-0.025em"
  headline:
    fontFamily: "Geist, Satoshi, Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "2.25rem"
    fontWeight: 600
    lineHeight: 1.12
    letterSpacing: "-0.025em"
  title:
    fontFamily: "Geist, Satoshi, Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1.25rem"
    fontWeight: 600
    lineHeight: 1.25
    letterSpacing: "-0.015em"
  body:
    fontFamily: "Geist, Satoshi, Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "1rem"
    fontWeight: 400
    lineHeight: 1.7
    letterSpacing: "normal"
  label:
    fontFamily: "Geist, Satoshi, Outfit, ui-sans-serif, system-ui, sans-serif"
    fontSize: "0.875rem"
    fontWeight: 700
    lineHeight: 1.2
    letterSpacing: "0.14em"
rounded:
  sm: "8px"
  pill: "999px"
spacing:
  xs: "4px"
  sm: "8px"
  md: "16px"
  lg: "24px"
  xl: "32px"
  section: "72px"
components:
  button-primary:
    backgroundColor: "{colors.spark-accent}"
    textColor: "{colors.spark-panel}"
    rounded: "{rounded.pill}"
    padding: "0.75rem 1.15rem"
    height: "2.75rem"
  button-primary-hover:
    backgroundColor: "{colors.spark-accent-strong}"
    textColor: "{colors.spark-panel}"
    rounded: "{rounded.pill}"
    padding: "0.75rem 1.15rem"
    height: "2.75rem"
  button-secondary:
    backgroundColor: "{colors.spark-panel}"
    textColor: "{colors.spark-ink}"
    rounded: "{rounded.pill}"
    padding: "0.75rem 1.15rem"
    height: "2.75rem"
  card:
    backgroundColor: "{colors.spark-panel}"
    textColor: "{colors.spark-ink}"
    rounded: "{rounded.sm}"
    padding: "1.5rem"
  input:
    backgroundColor: "{colors.spark-panel}"
    textColor: "{colors.spark-ink}"
    rounded: "{rounded.sm}"
    padding: "0.8rem 0.95rem"
    height: "auto"
  chip-info:
    backgroundColor: "{colors.spark-info-soft}"
    textColor: "{colors.spark-accent}"
    rounded: "{rounded.pill}"
    padding: "0.25rem 0.75rem"
---

# Design System: CREASPARK

## 1. Overview

**Creative North Star: "The Clear Learning Console"**

CREASPARK should feel like a private school operations console with visible learning energy. The surface is light, open, and task-first: school teams see tenant scope, role boundaries, learning modules, projects, circulars, fees, and security states without wading through irrelevant controls.

The system is clear, energising, and trustworthy. Clarity comes from restrained panels, direct labels, consistent 8px structure, and predictable navigation. Energy comes from orange and cyan accents used as momentum signals, not as decoration. Trust comes from legible hierarchy, visible focus rings, strong contrast, and status patterns that never depend on color alone.

It explicitly rejects the generic school ERP look, Google Classroom flatness, and playful cartoon styling. This is a professional tool for administrators, teachers, students, and school teams handling sensitive student information.

**Key Characteristics:**
- Light product shell with blue primary actions and school-safe white panels.
- Orange-forward energy appears in labels, time cues, and learning moments, not in every control.
- Cyan and green signal progress, readiness, and success.
- Rounded structure stays disciplined at 8px for cards and inputs; pills are reserved for buttons and chips.
- Motion is fast, stateful, and reduced-motion-safe.

## 2. Colors

The palette is a restrained product system: deep navy ink, blue action color, white panels, cool blue surfaces, and controlled orange/cyan accents for innovation energy.

### Primary
- **Action Blue** (`spark-accent`): The primary action, active navigation, progress, focus, and selected-state color. It should be rare enough that a user can immediately spot the next action.
- **Deep Action Blue** (`spark-accent-strong`): Hover and high-emphasis action states. Use when primary blue needs more authority or contrast.

### Secondary
- **Spark Flame** (`spark-flame`): The energising orange from the brand. Use for learning time cues, STEM momentum, program highlights, and optimistic emphasis. It is not the default button color.
- **Lab Cyan** (`spark-cyan`): Progress, readiness, live state, and student-safe forward motion. Use for successful activity and calm positive feedback.
- **Innovation Magenta** (`spark-magenta`): A tertiary brand accent. Use sparingly for special program emphasis only; it is not a general UI state color.

### Tertiary
- **Success Green** (`spark-success`): Confirmation, verified OTP, completion, and healthy operational state.
- **Danger Red** (`spark-danger`): Errors, failed auth, destructive warnings, and blocked security states.

### Neutral
- **Trust Ink** (`spark-ink`): Primary text and headings. It is deep enough for authority without using pure black.
- **Operational Muted** (`spark-muted`): Secondary copy, table cells, helper text, and lower-priority metadata.
- **School Line** (`spark-line`): Borders, dividers, table rows, input strokes, and panel separation.
- **Portal Soft Blue** (`spark-soft`): App background and low-emphasis information surfaces.
- **Panel White** (`spark-panel`): Cards, forms, nav bars, tables, and main content panels.

### Named Rules
**The Action Rarity Rule.** Blue is for actions, active states, and role navigation. Do not wash entire dashboards in blue just because the product is school software.

**The Orange Momentum Rule.** Orange carries STEM energy and time-sensitive learning cues. It must never become an error color, inactive label color, or decorative stripe.

**The Cool Surface Rule.** Backgrounds stay white to cool-blue, never cream, beige, parchment, or generic classroom paper.

## 3. Typography

**Display Font:** Geist, Satoshi, Outfit, ui-sans-serif, system-ui, sans-serif
**Body Font:** Geist, Satoshi, Outfit, ui-sans-serif, system-ui, sans-serif
**Label/Mono Font:** System monospace only for time, codes, percentages, and compact data values.

**Character:** A single sans stack carries the product. It should read contemporary and clear rather than editorial or decorative. Weight, spacing, and density create hierarchy; font novelty does not.

### Hierarchy
- **Display** (600, 3rem to 4.5rem on public hero, 0.94 to 1.05 line-height): Public hero and rare portal feature panels only.
- **Headline** (600, 2.25rem to 3rem, tight line-height): Section titles, login page framing, student workspace feature panels.
- **Title** (600, 1.125rem to 1.5rem, 1.25 line-height): Cards, panels, table modules, and form blocks.
- **Body** (400 to 500, 0.875rem to 1rem, 1.6 to 1.75 line-height): Explanatory copy, helper text, feature descriptions, and status explanations. Prose should stay under 75ch when it is not tabular.
- **Label** (700, 0.72rem to 0.875rem, 0.14em to 0.16em tracking when uppercase): Kicker chips, field labels, metadata, role labels, and compact UI descriptors.

### Named Rules
**The Product Sans Rule.** Do not introduce display fonts into portal labels, buttons, forms, data tables, or navigation.

**The Tight But Legible Rule.** Headings can track tight, but never below -0.04em. Labels may use uppercase tracking only when the label is short and scannable.

## 4. Elevation

CREASPARK uses a hybrid depth system: most structure comes from borders, cool tinted surfaces, and spacing; shadows are soft ambient lifts for nav bars, logos, cards, and dark panels. Shadows must stay diffuse and quiet. If a panel already has a border, the shadow must be subtle enough that it does not become a ghost-card effect.

### Shadow Vocabulary
- **Logo Lift** (`0 14px 34px -24px rgba(16, 86, 217, 0.9)`): Small brand mark lift against white.
- **Panel Ambient** (`0 24px 74px -56px rgba(7, 24, 68, 0.68)`): Large cards and panels. Use only on major containers.
- **Dark Panel Ambient** (`0 22px 70px -52px rgba(7, 24, 68, 0.82)`): Dark gradient feature panels.
- **Nav Float** (`0 18px 55px -42px rgba(7, 24, 68, 0.55)`): Sticky public nav only.
- **Primary Action Glow** (`0 18px 42px -28px rgba(16, 86, 217, 0.9)`): Primary buttons only, and only when the button is the main action.

### Named Rules
**The Border-First Rule.** Default surfaces use a 1px `spark-line` border and white or soft-blue fill. Shadow is for hierarchy, not decoration.

**The No Heavy Hover Rule.** Product screens must not jump or glow dramatically on hover. State transitions stay between 150ms and 280ms.

## 5. Components

### Buttons
- **Shape:** Full pill for action buttons (`999px`) with a minimum height of `2.75rem`.
- **Primary:** Action Blue gradient from `spark-accent` to a brighter blue, white text, bold 0.9rem label, and compact horizontal padding.
- **Hover / Focus:** Hover deepens to `spark-accent-strong`; focus uses a visible 3px blue outline with offset.
- **Secondary / Ghost / Tertiary:** Secondary buttons are white or translucent white with `spark-line` borders and `spark-ink` text. Text-only links may use Action Blue or Success Green, but must keep focus treatment.

### Chips
- **Style:** Rounded pills with a thin border, soft fill, strong label color, and compact padding.
- **State:** Blue chips identify info or selected context, green chips confirm readiness, orange chips signal attention or pending activity, red chips indicate error or risk. Never use color alone; pair status color with text.

### Cards / Containers
- **Corner Style:** Gently curved (`8px`). Do not exceed 16px on cards.
- **Background:** White panels over Portal Soft Blue; dark panels are reserved for feature or student workspace moments.
- **Shadow Strategy:** Use Panel Ambient only on major cards. Smaller nested items should use borders and tonal fills.
- **Border:** `spark-line` or a role-specific soft border such as success or warning tints.
- **Internal Padding:** `1rem` for dense rows, `1.25rem` to `1.5rem` for cards, `2rem` only for feature panels.

### Inputs / Fields
- **Style:** White field, 1px `spark-line` border, 8px radius, `0.8rem 0.95rem` padding, Trust Ink text.
- **Focus:** Border shifts toward Action Blue and the global focus outline remains visible.
- **Error / Disabled:** Error uses Danger Red text and a soft red panel. Disabled uses reduced opacity and cursor change, never hidden labels.

### Navigation
- **Style:** Public navigation is sticky, white, softly lifted, and compact. Portal navigation uses a fixed left rail on desktop and horizontal pill tabs on smaller screens.
- **Typography:** Navigation labels are semibold, small, and direct. Active state is Action Blue with white text.
- **Mobile Treatment:** Collapse dense side navigation into scrollable pills; keep active section visible and tappable.

### Tables And Lists
- **Style:** Tables are bordered containers with 8px radius, row dividers, and four-column responsive grids where possible.
- **Text:** First column is strong Trust Ink; secondary cells use Operational Muted.
- **Behavior:** Truncation is allowed for dense table cells, but critical user names, roles, and security states must remain readable.

### Empty And Loading States
- **Style:** Empty states use dashed blue-tinted borders, centered compact copy, and one clear next action.
- **Loading:** Use skeleton shimmer blocks, not isolated spinners in the middle of content.
- **Motion:** Shimmer and reveal effects must respect reduced motion.

## 6. Do's and Don'ts

### Do:
- **Do** use Action Blue for the one primary action, active navigation, and selected state on each surface.
- **Do** keep school operations dense but readable with 8px containers, clear table rows, and direct labels.
- **Do** pair every status color with a written label such as Published, Draft, MFA required, Under review, or Enabled.
- **Do** use orange for learning momentum, schedule cues, and STEM program emphasis.
- **Do** keep focus rings visible on buttons, links, inputs, selects, and textareas.
- **Do** keep student and parent surfaces calmer and more task-directed than admin surfaces.

### Don't:
- **Don't** drift into the generic school ERP look: blue-gray tables, dense sidebars packed with 40 links, and legacy back office chrome.
- **Don't** copy Google Classroom flatness when it becomes too utilitarian or emotionally blank.
- **Don't** use playful cartoon styling, novelty illustrations, or toy-like affordances.
- **Don't** add cream, beige, parchment, or classroom-paper backgrounds.
- **Don't** use colored side-stripe borders as card accents. Use full borders, chips, or leading labels instead.
- **Don't** use gradient text, decorative glassmorphism, or diagonal repeating stripe backgrounds.
- **Don't** over-round cards, sections, or inputs beyond the established 8px system.
- **Don't** make orange a destructive state or a default inactive label color.
