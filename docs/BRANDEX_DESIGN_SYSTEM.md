# Brandex Workflow Design-System Reference

**Status:** Consolidation reference. This documents the existing Workflow implementation and proposed differences for the CMS foundation. It does not authorize a visual redesign.

## Workflow theme

| Item | Existing Workflow value |
|---|---|
| Page background | Warm Cream `#F0E8D0` |
| Alternate section | Deep Cream `#E8DFC7` |
| Card/input | Off-White `#FAF6EE` |
| Ink | Near-Black `#0C0C0C` |
| Primary action | Burnt Orange `#C94A00` |
| Success | Dark Teal `#0A6B52` / Bright Teal `#0D9970` |
| Warning | Bold Yellow `#D4A800` |
| Logo | Maroon `#7A1F1F` square and Gold `#C9A227` ring |
| Display font | Bebas Neue |
| Body font | Space Grotesk |
| Label font | DM Mono |

## Chrome and components

- The sticky navbar is Near-Black, approximately 60px high, with desktop links and a mobile menu.
- Cards, forms, tables, buttons and badges use visible outlines and hard bottom-right shadows.
- Standard border is 3px solid Near-Black; compact components often use 2px or 2.5px.
- Standard shadow is `5px 5px 0 #0C0C0C`; small shadow is `3px 3px 0 #0C0C0C`.
- Corners are restrained: 0-6px for inputs and cards.
- Hover moves controls by `-3px,-3px`; active moves them by `+3px,+3px`.
- The footer is Near-Black with cream/white text and repository/contact links.
- Mobile navigation becomes a two-column menu; wide tables receive overflow or card layouts.

## CMS differences

The current CMS foundation uses a distinct visual system:

- background `#F5F7FA`, ink `#293A50`, accent `#C63D33`, gold `#805D33`, and teal `#0F766E`;
- Inter/Manrope-style sans text, Space Mono/DM Mono labels;
- 12px root radius and soft blurred shadows rather than Workflow's hard neo-brutalist shadows.

The consolidated app remains on the CMS foundation at this milestone. Any palette, shadow, radius or typography migration must be separately reviewed against staff workflow and accessibility.

## Staff terminology requirement

Display complete names. Internal values remain stored only for compatibility:

- `STAGE 1` is displayed as **Stage 1 - Filing and Acknowledgement**.
- `STAGE 2` is displayed as **Stage 2 - Assignment and Outcome**.
- `STAGE 3` is displayed as **Stage 3 - Publication and Demand Note**.
- `STAGE 4` is displayed as **Stage 4 - Certificate Processing**.
- `D-Note Received/Submitted` is displayed as **Demand Note Received/Submitted**.
- `CER Acknowledge/Received/Dispatch` is displayed as **Certificate Acknowledgement/Received/Dispatched**.
- `TM56`/`TM57` are never assigned a full meaning or assumed as an extension form unless owner-approved.
