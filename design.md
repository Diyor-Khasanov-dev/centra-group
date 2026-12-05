# Dargoh Residence design system

Dargoh Residence is a private operations portal. Staff use phones to record transactions and deliveries, check stock, and review invoices. The director uses the same interface to monitor operations, decide approval requests, manage workers, and set stock minimums. A user should be able to find the next action, identify the record it affects, and see the outcome in either Uzbek or Russian.

The implementation lives in [app/globals.css](app/globals.css), [app/layout.tsx](app/layout.tsx), [the dashboard shell](app/dashboard/nav.tsx), and [the shared components](app/ui). Brand assets live in [public/brand](public/brand). Use those sources when changing a documented value.

## Visual identity

| Token or color | Value | Use |
| --- | --- | --- |
| `--ink` | `#252a34` | Body text, sidebar, branded panels, primary chart series |
| `--ink-deep` | `#1c2028` | Mobile navigation and text on gold |
| `--gold` | `#f2c564` | Primary actions, current navigation, brand accents |
| `--gold-hover` | `#e9b74f` | Hover on gold actions |
| `--gold-ink` | `#6e4b12` | Links, accent text, focus outlines on light surfaces |
| `--gold-soft` | `#fbf1db` | Active filters, highlighted metrics, informational states |
| `--surface` | `#ffffff` | Cards, dialogs, controls and top bar |
| `--canvas` | `#faf9f6` | Dashboard background and browser theme color |
| `--surface-muted` | `#f4f1ec` | Table headers and choice groups |
| `--surface-hover` | `#fcfaf5` | Light hover surface |
| `--muted` | `#5c6069` | Secondary text, metadata and field help |
| `--line` / `--line-soft` | `#d7d2c8` / `#e8e4dc` | Control boundaries and quiet dividers |
| Positive | `#185636` on `#e5f4eb` | Verified, active, settled and in-stock records |
| Attention | `#674913` on `#f9f0d9` | Scheduled and low-stock records |
| Critical | `#882722` on `#fae9e8` | Blocked, out of stock and destructive actions |

Use ink on solid gold and gold on charcoal. Use gold-ink for text on light surfaces. Pair status colors with localized text. The wordmark belongs on the login panel, expanded desktop sidebar, and mobile navigation drawer. The compact mark identifies the collapsed sidebar. The geometric brand pattern is decorative and belongs on dark brand and welcome panels. Preserve the aspect ratio of the wordmark and mark.

## Typography, sizing and shape

| Element | Design rule |
| --- | --- |
| Interface | Self-hosted Manrope Variable with Segoe UI and Arial fallbacks. Keep body copy readable at 1rem and use weights around 600–800 for controls and emphasis. |
| Display | Self-hosted Playfair Display Variable with Georgia fallback. Login title scales from 2.125rem to 3.75rem. Dashboard titles scale from 1.75rem to 2.5rem. |
| Support text | Use roughly .875rem for controls and descriptions and .75–.85rem for compact metadata, card field labels, and status chips. |
| Numeric data | Use tabular numerals for money and key inventory values. Keep the currency or unit available beside the value or in its heading. Allow long amounts and names to wrap. |
| Spacing | Work in rems and preserve browser zoom. Use gaps of about .5–.75rem between related controls, .85–1rem inside cards, and 1–2rem between sections. |
| Page gutters | `clamp(.875rem, 3vw, 3rem)`. Extend mobile gutters to account for left and right safe areas. Work lists use the available width. Account forms cap at 50rem. |
| Touch | Target at least 2.75rem (44px at the default root size) for primary actions, toolbar controls, dropdown choices and navigation. Use at least 1rem for editable text on phones to avoid automatic input-focus zoom. |
| Shape | Controls use roughly .55rem corners, card rows .85rem and dialogs 1rem. Reserve pill shapes for compact selections and statuses, and circles for avatar and notification controls. |
| Depth | Use borders for cards. Popovers use `0 .5rem 1.5rem rgb(37 42 52 / 15%)`. Dialogs use `0 1.5rem 4.5rem rgb(37 42 52 / 30%)`. A modal backdrop uses 36% charcoal with 4px blur. |

## Layout by available space

| Layout | Rules |
| --- | --- |
| Phone up to 36rem | Use padded single-column pages. Group page actions in a wrapping toolbar, with a full-width primary action. Keep record fields in a two-column grid inside each card and let record names and complex actions span the card. Keep form actions reachable as content scrolls. |
| Compact up to 44rem | Use a stacked sign-in screen and bottom-anchored dialogs. Give forms a scrollable body, a persistent title and close button, and clearance for the bottom safe area. |
| Tablet and compact workspace up to 52rem | Use a left navigation drawer opened by the menu button in the sticky header. Forms and dashboard metrics may use multiple columns when the available space supports them. Match left and right gutters. |
| Desktop above 52rem | Use a sticky 16.5rem sidebar that collapses to a 4.75rem rail. Keep the header visible while the page scrolls. Expand the content area up to its padded edges. Center forms in dialogs of up to 42rem. |
| Table content below 49rem | Render one card per row based on the dashboard content width, including when an expanded desktop sidebar leaves less space. Keep the same cells, order and actions. Give associated column headers and rows explicit semantics as their CSS display changes. |
| Table content from 49rem | Show aligned columns and a distinct header row. Keep horizontal scrolling for unusually wide desktop tables within the named, keyboard-focusable table region. |

Test widths around 320, 360, 390, 768, 834 and 1440 CSS px. Check short landscapes, large text, longer words in both languages, wide amounts, and forms with the on-screen keyboard. The document should fit the viewport. The desktop table region and zoomed invoice stage are intentional horizontal scroll areas.

## Navigation and page hierarchy

- Keep the header for the current section, language, updates where the role can receive them, and profile. Use a compact language flag and text code in the dashboard and full language names in the picker.
- Open the charcoal navigation drawer from the menu button at the start of the header. Show every destination available to the role, with icons, text, and a visible current-page state. Keep sign-out at the bottom and let the link list scroll on short screens. Close after navigation, on Escape, or when the user taps outside. Return focus to the menu button on dismissal.
- On desktop, keep sign-out at the bottom of the sidebar and use the brand mark as the expansion control when collapsed. Focus, active state, and unread counts remain visible in both sidebar modes.
- Begin each page with the title, short context, and the relevant actions. Use one gold primary action for the main task in that section. Use outlined secondary controls for Excel, import, cancel and auxiliary navigation.
- Keep filters near their results. Use disclosure panels for dense filter forms and choice groups for quick sorting, statuses and periods. Indicate when filters are applied and provide a clear action. Export uses the filter and sort state of the displayed table and includes every matching row across pages.

## Component rules

| Component | Interaction and content |
| --- | --- |
| Buttons and links | Use buttons for form submission and in-place interactions. Use links for navigation and downloads. Use a label for every icon-only control. Reflect pending state and prevent duplicate submissions. |
| Fields | Use persistent labels. Put restrictions, such as rate, unit, deadline or file format, next to the relevant field. Use a date input, decimal keyboard or file picker when appropriate. Let conditional fields appear near the choice that revealed them. |
| Dropdowns | Reuse the Radix-based shared dropdown with focus, keyboard selection, wrapping labels, a checked indicator, and viewport collision handling. Use flag graphics as supplemental cues to language names. |
| Dialogs and sheets | Use the shared native dialog for record actions. Keep a named heading, close control, Escape handling, contained focus and focus restoration. Use scrollable content with viewport-height constraints. Keep destructive confirmations and approval requests explicit. |
| Tables and cards | Give each row a stable key and meaningful header. Show the field name beside each card value. Keep status, currency, unit, and actions available on mobile. Tab order follows source order. |
| Metrics and charts | Keep metric names and values paired. Distinguish balance and pending items with a warm highlight. Use labels, values and a legend alongside chart colors. Keep warehouse charts in the warehouseman overview. |
| Invoice review | Show a thumbnail trigger, loading state, fitted image, zoom, and a close control. Use a locally scrollable stage for zoom. Keep verification context alongside the image. Use the authenticated image endpoint. |
| Empty and feedback states | Name the empty collection or tell the user that no results match. Show validation messages near the failed task. Use alert or status semantics when applicable. Keep approvals, reminders and activity readable as lists. |

## Accessibility, localization and role boundaries

- Maintain a visible 3px keyboard focus outline with a 3px offset. Use dark gold on white and light gold on charcoal. Keep the skip link, `main`, landmarks, heading hierarchy and current-page announcements. Preserve page zoom and avoid animation that conveys required information.
- Write all user-facing text in [lib/messages.ts](lib/messages.ts). Use the current language for dates, quantities, payment methods, state labels, and Excel headers. Use locale-aware formatters and the Asia/Tashkent business calendar where the workflow uses business dates.
- Use words with icons and colors for meaningful states. Test keyboard access to disclosures, picker, dialog close, and active navigation. Test that the document and its controls reflow at narrow widths or when enlarged.
- Show creation, editing, verification, approval, and personal-settings actions only to the roles allowed to use them. Keep enforcement on the server. A responsive layout preserves the same record scope and the same permissions.
