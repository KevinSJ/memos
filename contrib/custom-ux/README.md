# Custom UX Enhancements (`setting#system`)

Drop-in CSS and JavaScript snippets for Memos' **Settings → System → Custom code** fields. No repository source files need to be modified.

## What It Adds

- **Visible sticky mobile search bar (`< 768px`)**: Rendered inside the sticky mobile header on `/`, `/explore`, `/archived`, and `/u/:username`. Supports plain text queries and `#tag` tokens (e.g., `meeting #work`), uses `16px` input text to avoid iOS Safari auto-zoom, and stays synced with Memos' native `?filter=` URL state and filter chips.
- **Thumb-friendly mobile bottom navigation (`< 640px`) + floating Back-to-Top button**: Quick actions for **Home**, **Explore**, **New Memo (`+`)**, **Filters** (native explorer drawer), and **Menu** (native navigation drawer). Slides away automatically when the keyboard or a modal/sheet is open.
- **Collapsible pinned section (mobile & desktop)**: Collapsed by default (`Pinned [N] · Show ▸`) so the latest memos appear right below the composer. State persists in `localStorage` (`memos_ux_pinned_collapsed`). Auto-expands when filtering explicitly by `pinned`, and dispatches a `scroll` event on collapse so Memos fetches the next page if the first page was filled with pinned memos.
- **Desktop `/` shortcut**: Press `/` outside any input to focus the search bar.

## Installation

1. Open `/setting#system` in your Memos instance (admin required).
2. Under **Custom code**:
   - Paste the contents of [`custom-style.css`](./custom-style.css) into **Additional style**.
   - Paste the contents of [`custom-script.js`](./custom-script.js) into **Additional script**.
   - Do **not** wrap either snippet in `<style>` or `<script>` tags.
3. Click **Save**.

## Customization

To default the pinned section to **expanded** on first visit (until toggled), edit `isPinnedCollapsed()` in [`custom-script.js`](./custom-script.js):

```js
// Change:
return val === null ? true : val === "1";
// To:
return val === "1";
```
