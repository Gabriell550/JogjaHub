---
name: JogjaHub
colors:
  surface: '#f8f9ff'
  surface-dim: '#d0dbed'
  surface-bright: '#f8f9ff'
  surface-container-lowest: '#ffffff'
  surface-container-low: '#eff4ff'
  surface-container: '#e6eeff'
  surface-container-high: '#dee9fc'
  surface-container-highest: '#d9e3f6'
  on-surface: '#121c2a'
  on-surface-variant: '#5a4136'
  inverse-surface: '#27313f'
  inverse-on-surface: '#eaf1ff'
  outline: '#8e7164'
  outline-variant: '#e2bfb0'
  surface-tint: '#a04100'
  primary: '#a04100'
  on-primary: '#ffffff'
  primary-container: '#ff6b00'
  on-primary-container: '#572000'
  inverse-primary: '#ffb693'
  secondary: '#526069'
  on-secondary: '#ffffff'
  secondary-container: '#d3e2ed'
  on-secondary-container: '#56656e'
  tertiary: '#0062a1'
  on-tertiary: '#ffffff'
  tertiary-container: '#059eff'
  on-tertiary-container: '#003357'
  error: '#ba1a1a'
  on-error: '#ffffff'
  error-container: '#ffdad6'
  on-error-container: '#93000a'
  primary-fixed: '#ffdbcc'
  primary-fixed-dim: '#ffb693'
  on-primary-fixed: '#351000'
  on-primary-fixed-variant: '#7a3000'
  secondary-fixed: '#d6e5ef'
  secondary-fixed-dim: '#bac9d3'
  on-secondary-fixed: '#0f1d25'
  on-secondary-fixed-variant: '#3b4951'
  tertiary-fixed: '#d0e4ff'
  tertiary-fixed-dim: '#9ccaff'
  on-tertiary-fixed: '#001d35'
  on-tertiary-fixed-variant: '#00497b'
  background: '#f8f9ff'
  on-background: '#121c2a'
  surface-variant: '#d9e3f6'
typography:
  headline-xl:
    fontFamily: Lexend
    fontSize: 32px
    fontWeight: '700'
    lineHeight: 40px
    letterSpacing: -0.02em
  headline-lg:
    fontFamily: Lexend
    fontSize: 24px
    fontWeight: '600'
    lineHeight: 32px
    letterSpacing: -0.01em
  headline-lg-mobile:
    fontFamily: Lexend
    fontSize: 20px
    fontWeight: '600'
    lineHeight: 28px
  title-md:
    fontFamily: Lexend
    fontSize: 18px
    fontWeight: '600'
    lineHeight: 24px
  body-lg:
    fontFamily: Inter
    fontSize: 16px
    fontWeight: '400'
    lineHeight: 24px
  body-md:
    fontFamily: Inter
    fontSize: 14px
    fontWeight: '400'
    lineHeight: 20px
  label-md:
    fontFamily: Inter
    fontSize: 12px
    fontWeight: '500'
    lineHeight: 16px
    letterSpacing: 0.05em
  button:
    fontFamily: Lexend
    fontSize: 16px
    fontWeight: '600'
    lineHeight: 20px
rounded:
  sm: 0.25rem
  DEFAULT: 0.5rem
  md: 0.75rem
  lg: 1rem
  xl: 1.5rem
  full: 9999px
spacing:
  container-margin: 1.25rem
  gutter: 1rem
  stack-sm: 0.5rem
  stack-md: 1rem
  stack-lg: 1.5rem
  section-gap: 2.5rem
---

## Brand & Style
The design system is built on a **Corporate / Modern** aesthetic with a specific focus on high-energy utility. It targets students, families, and vendors in Yogyakarta, necessitating a balance between youthful vibrancy and professional reliability. 

The interface leverages a card-based architecture inspired by modern super-apps, prioritizing rapid service discovery and clear information hierarchy. The emotional response should be one of "effortless celebration"—removing the stress of graduation logistics through a friendly, optimistic, and highly organized UI. Whitespace is used generously to prevent cognitive overload, while bold color accents drive action.

## Colors
The palette is dominated by **Bright Orange (#FF6B00)**, symbolizing energy and the warmth of Yogyakarta’s hospitality. This is balanced by a soft **Light Blue (#E3F2FD)** used for secondary backgrounds and subtle accents to keep the interface feeling airy.

- **Primary:** Used for main actions (CTAs), active states, and brand-critical elements.
- **Secondary:** Used for container backgrounds or low-emphasis buttons.
- **Service Accents:** Green, Purple, and Yellow are reserved strictly for service-category iconography (e.g., Green for photography, Purple for gown rentals) to aid quick visual scanning.
- **Neutrals:** Deep greys for text to maintain high legibility without the harshness of pure black.

## Typography
This design system utilizes a dual-font strategy. **Lexend** is used for headlines and buttons to provide a friendly, structured, and modern look that aids readability. **Inter** is used for all body text and labels for its neutral, systematic clarity.

Headlines use tighter letter spacing to maintain a "punchy" editorial feel. On mobile devices, the largest headlines scale down to ensure content remains above the fold. Body text stays at a minimum of 14px to accommodate diverse user demographics, including parents and elderly relatives attending ceremonies.

## Layout & Spacing
The layout follows a **fluid grid** model optimized for mobile-first interaction. 

- **Margins:** A standard 20px (1.25rem) safe area is maintained on the left and right edges of the screen.
- **Vertical Rhythm:** Elements are stacked using an 8px base grid. Components are separated by 16px (sm) or 24px (lg) depending on their relationship.
- **Mobile Reflow:** For tablet views, the layout expands from a single column of cards into a 2-column masonry or grid arrangement, while maintaining the same 20px external margins.

## Elevation & Depth
The system uses **Tonal Layers** combined with **Ambient Shadows** to define hierarchy. 

- **Level 0 (Base):** Pure white (#FFFFFF) background.
- **Level 1 (Cards):** Surface cards use a very subtle, extra-diffused shadow (0px 4px 20px, 5% black opacity) to appear slightly lifted from the background.
- **Level 2 (Interactive/Floating):** Search bars and floating action buttons use a more pronounced shadow (0px 8px 24px, 12% primary color tint) to signal high interactivity.
- **Overlays:** Modals and bottom sheets use a 40% opacity neutral-dark backdrop blur to maintain context while focusing user attention.

## Shapes
The shape language is overtly **Rounded**. This mirrors the friendly and approachable brand persona.

- **Standard Components:** Buttons, input fields, and small cards use a 0.5rem (8px) radius.
- **Large Containers:** Service cards and main content modules use `rounded-lg` (1rem / 16px).
- **Featured Elements:** Top-level banners and promotional cards use `rounded-xl` (1.5rem / 24px) to create a distinct, soft visual profile that separates them from standard utility items.

## Components
Consistent component behavior is critical for the "super-app" feel:

- **Service Cards:** Use a vertical stack with a colored icon container (15% opacity of the service color) at the top, followed by a bold label. No borders; use Level 1 elevation.
- **Search Bar:** Fixed at the top of the home screen with 16px internal padding, a magnifying glass icon on the left, and a soft shadow. Background should be pure white.
- **Buttons:** 
  - *Primary:* Solid Orange with white text, 16px padding, 600 weight.
  - *Secondary:* Light Blue background with Primary Orange text for "Cancel" or "Save for later."
- **Bottom Navigation:** Uses a frosted glass effect (backdrop-blur) with a persistent primary orange tint for the active state icon.
- **Chips:** Small, rounded-pill tags used for status (e.g., "Confirmed," "In Progress") using 10% opacity versions of the tertiary colors.
- **Lists:** Service listings should be presented in horizontal scrolling rows (carousels) on the dashboard and vertical lists with dividers in sub-categories.