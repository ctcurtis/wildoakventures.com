# wildoakventures.com

One static page. No build step, no tracking, no ads.

| File | What it is |
| --- | --- |
| `index.html` | All the words, the contact email, and the sharing-preview tags |
| `styles.css` | Colours (sampled from the logo), fonts, layout |
| `rings.js` | The growth-ring animation and the "Copy address" button. Optional: the page works without it |
| `img/` | Logo, favicons, and `og.png` (the picture shown when the link is shared) |
| `fonts/` | Libre Caslon Text and Jost, self-hosted (SIL Open Font License) |

## Common edits
- **Change the description or email:** edit `index.html`. The email appears in the `mailto:` link, the visible link text, and the `Organization` block in `<head>`. The description appears in the visible text and in three `description` tags.
- **Change the sharing picture:** replace `img/og.png` (1200 × 630).
- **Preview locally:** from this folder run `python3 -m http.server 8787`, then open http://localhost:8787.

Publishing: GitHub Pages serves this folder. Every change merged to `main` goes live in about a minute.
