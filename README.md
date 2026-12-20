<div align="center">

<a href="https://focusblur.vercel.app/">
  <img src="assets/cover.png" alt="Focus Blur: sharp subject, soft background" width="100%" />
</a>

<br />

# Focus Blur

*A free, private browser photo editor for selective background blur and censoring sensitive details.*

[![Live App](https://img.shields.io/badge/Live_App-focusblur.vercel.app-3B82F6?style=for-the-badge)](https://focusblur.vercel.app/)
[![Privacy](https://img.shields.io/badge/Privacy-100%25_Local-10B981?style=for-the-badge)](https://focusblur.vercel.app/privacy.html)
[![Discord](https://img.shields.io/badge/Discord-Join_Hub-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.gg/54JrhCmmNs)
[![License: MIT](https://img.shields.io/badge/License-MIT-64748B?style=for-the-badge)](LICENSE)

</div>

---

## Features

- **Blur Background or Blur Inside (`I`):** Keep your subject crisp for a portrait look, or invert the blur to hide faces, emails, and license plates.
- **3 Selection Tools:** Circle (`C`), Rectangle (`R`), and Freehand (`F`) with draggable move and resize handles.
- **Draw & Label:** Brush (`B`) and inline Text (`T`) tools with custom size and color.
- **Full-Resolution Export:** Copy straight to clipboard (`Ctrl+C`) or download as **PNG** or **JPG** (`Ctrl+S`).
- **Fast Input:** Upload, drag and drop, paste from clipboard (`Ctrl+V`), or click **Try sample photo** to test it instantly. Supports **JPG, PNG, and WebP**.
- **Undo & Redo:** Toolbar buttons plus `Ctrl+Z` / `Ctrl+Y` (`0–40px` blur slider).
- **100% Private & Local:** Zero uploads, zero accounts, zero ads, and zero tracking. Everything runs in your browser with HTML5 Canvas.

---

## Quick Start

Use it live at **[focusblur.vercel.app](https://focusblur.vercel.app/)**, or run it locally:

```bash
cd app
npx serve .
```

*(Zero build step, zero npm dependencies.)*

---

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `V` | Move / Select tool |
| `C` | Circle selection |
| `R` | Rectangle selection |
| `F` | Freehand selection |
| `B` | Brush tool |
| `T` | Text tool |
| `I` | Switch Blur BG / Blur Inside |
| `P` | Toggle full-res preview |
| `Ctrl+Z` / `Ctrl+Y` | Undo / Redo |
| `Ctrl+V` / `Ctrl+C` | Paste / Copy image |
| `Ctrl+S` | Save image |
| `+` / `-` / `Ctrl+0` | Zoom in / out / Fit |

---

## Repository Structure

| Path | Description |
| :--- | :--- |
| [`app/`](app) | Zero-build HTML5 Canvas editor (deployed on Vercel) |
| [`website/`](website) | Static privacy policy & legal assets |
| [`assets/`](assets) | Repository cover banner |
| [`marketing/`](marketing) | Launch & screenshot assets |
| [`.github/workflows/`](.github/workflows) | CI syntax checks & GitHub Pages workflow |

---

## Contributing & Support

- **Contributions:** Ideas and fixes are welcome. Reach out on [Discord](https://discord.gg/54JrhCmmNs) first to align before opening large pull requests.
- **Support:** Tips help keep Focus Blur free and actively maintained on [Buy Me a Coffee](https://buymeacoffee.com/tryomar). Supporter wall badges and the `Supporter` Discord role are added manually after donating.

---

## Links

- **Live App:** https://focusblur.vercel.app/
- **Privacy Policy:** https://focusblur.vercel.app/privacy.html
- **GitHub:** https://github.com/TryOmar/Focus-Blur
- **Discord (AmeerJoy Hub):** https://discord.gg/54JrhCmmNs
- **Support:** https://buymeacoffee.com/tryomar

---

## License

Licensed under the [MIT License](LICENSE).
