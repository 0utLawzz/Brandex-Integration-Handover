# Brandex Workflow Design System Investigation

**Status:** Reference document for module integration.

## 1. Source of truth

The workflow repository defines the Neo-Brutalism theme in `THEME.md`. The rendered implementation in `app/globals.css`, Tailwind utility classes, `Navbar.tsx`, `Footer.tsx`, and application pages adds some values not present in the theme document.

## 2. Exact palette

| Name | Hex | CSS or implementation use |
|---|---|---|
| Near-Black | `#0C0C0C` | `--bg2`, `--black`; navbar, borders, shadows, dark text |
| Warm Cream | `#F0E8D0` | `--bg`; page background |
| Deep Cream | `#E8DFC7` | `--bg-alt`; alternate sections and rows |
| Off-White | `#FAF6EE` | `--panel`; cards and inputs |
| Burnt Orange | `#C94A00` | `--accent`; active navigation and calls to action |
| Dark Teal | `#0A6B52` | `--accent4`; success and section fills |
| Bright Teal | `#0D9970` | `--accent2`; links and badges |
| Bold Yellow | `#D4A800` | `--accent3`; stamps and warnings |
| Maroon mark | `#7A1F1F` | Logo square |
| Gold mark | `#C9A227` | Logo ring and subtitle |

Additional implementation colors include white, `#666666`, `#888888`, dark green `#15803D`, red `#DC2626` / `#991B1B`, yellow `#D4A800`, and multiple translucent white/black overlays.

## 3. Typography

- Display: Bebas Neue for headings and stamps.
- Body: Space Grotesk at 400, 500, and 700.
- Labels: DM Mono 500 for badges, navigation, and uppercase labels.
- Workflow labels and body text are globally uppercase because `body { text-transform: uppercase; }`.
- The implementation imports all three font families from Google Fonts.

## 4. Borders, shadows, radii and spacing

- Thick border: 3px solid Near-Black.
- Standard component borders commonly use 2px or 2.5px solid Near-Black.
- Hard shadow: `5px 5px 0 #0C0C0C`.
- Small hard shadow: `3px 3px 0 #0C0C0C`.
- Cards and buttons use up to 6px radius; inputs include 0px radius or 4px in smaller components.
- Hover moves elements by `-3px,-3px` and adds a larger hard shadow.
- Active moves elements by `+3px,+3px` and removes or reduces the shadow.
- The theme forbids gradients, blur shadows, and glassmorphism.
- The implementation is generally dense, with 12-24px page/card padding and 8-16px control gaps.

## 5. Navigation and footer

- Sticky Near-Black header, about 60px high.
- Header contains a brand mark, wordmark/tagline, desktop navigation, settings/sign-out actions, and a mobile menu.
- Desktop navigation becomes a two-column mobile menu below 768px.
- Active navigation is Burnt Orange.
- Breadcrumb navigation appears below the header on desktop and mobile.
- Footer uses Near-Black and cream text, a 3px top border, repository links, office cities, and contact details.
- Workflow navigation labels are Home, Clients, Cases, Create Case, with Settings and Sign Out actions.

## 6. Components and status colors

- Buttons use outlined, hard-shadow patterns or border/flat variants.
- Cards use cream/off-white backgrounds, black outlines, and hard shadows.
- Forms use cream/off-white fields, thick black borders, and uppercase labels.
- Tables use strong borders and restrained cream/alternate-row fills.
- Badges use DM Mono, bold uppercase text, outlined backgrounds, and compact radii.
- Success: Dark Teal / Bright Teal.
- Warning: Bold Yellow.
- Danger: red/maroon.
- Loading, disabled, focus, and hover states retain the outlined/hard-shadow visual pattern.

## 7. Responsive behavior

- Tailwind breakpoints are used extensively.
- Navigation collapses at the medium breakpoint; the implementation's active nav may use both `sm` and `md` variants.
- Footer and repository links wrap on small screens.
- Tables and wide workflows receive horizontal overflow or card-based mobile layouts.
- Modals and picker dialogs remain viewport constrained.
- Reduced-motion settings disable checkmark and ring animations.
- Google Picker dialogs are forced above app modals.

## 8. THEME.md versus implementation

| Difference | Observed implementation |
|---|---|
| Header height | THEME.md says 58px; Navbar implementation uses at least 60px. |
| Logo | THEME.md describes a maroon square and gold circle R; implementation loads configurable brand settings and an uploaded/default image. |
| Header/breadcrumb | THEME.md is concise; actual Navbar adds settings, sign-out, mobile menu, and breadcrumb navigation. |
| Footer | THEME.md lists cream background, but implementation footer is Near-Black with cream/white text. |
| Radius | THEME.md says 0px inputs and 6px max; implementation uses some 4px, 6px, and rounded logo utilities. |
| Header shadow | THEME.md forbids blur; implementation uses a 4px near-black shadow on the navbar rather than the generic 5px component shadow. |
| Additional colors | THEME.md omits `#666666`, red, white, dark green, and translucent overlays used in implementation. |

## 9. Consolidated CMS current implementation

The Brandex-Database-CMS foundation is not identical to the Workflow design system:

- Page background is currently `#F5F7FA`, not Workflow warm cream.
- Main ink is `#293A50`, not Workflow Near-Black `#0C0C0C`.
- Primary accent is `#C63D33`, not Workflow Burnt Orange `#C94A00`.
- Gold is `#805D33`, not `#C9A227`.
- Teal is `#0F766E`, not `#0A6B52`/`#0D9970`.
- Typography is primarily Inter/Manrope, with Space Mono and DM Mono for labels.
- Root radius is 12px and components use soft shadows, which differs materially from Workflow's hard shadows and neo-brutalist outlines.
- Navigation, data cards, tables, and footer remain dense CMS patterns rather than a full visual migration.

No visual redesign or wholesale palette replacement is proposed at this stage. Reuse the CMS foundation and adopt Workflow design elements only through an explicitly reviewed theme migration.
