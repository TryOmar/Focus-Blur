# Focus Blur

<div align="center">

![Focus Blur Logo](app/favicon.svg)

**A free, browser-based image editor for selective background blurring.**

*Keep your subject sharp while blurring everything around it, right in your browser.*

[![Live App](https://img.shields.io/badge/Live-Demo-10B981?style=for-the-badge)](https://tryomar.github.io/Focus-Blur/)
[![License: MIT](https://img.shields.io/badge/License-MIT-blue.svg?style=for-the-badge)](LICENSE)
[![Discord](https://img.shields.io/badge/Discord-Join%20Hub-5865F2?style=for-the-badge&logo=discord&logoColor=white)](https://discord.gg/54JrhCmmNs)

[Live App](https://tryomar.github.io/Focus-Blur/) &middot; [Privacy Policy](https://tryomar.github.io/Focus-Blur/privacy.html) &middot; [Discord](https://discord.gg/54JrhCmmNs) &middot; [Support](https://buymeacoffee.com/tryomar)

</div>

## Monorepo Layout

```text
focus-blur/
├── app/                         # Zero-build HTML5 Canvas editor (deployed to GitHub Pages)
├── website/                     # Legal and static web assets (privacy.html)
├── marketing/                   # Screenshots and launch assets
├── .github/workflows/           # CI syntax checks & GitHub Pages deployment
├── .gitignore
├── focus-blur.code-workspace    # Multi-root IDE workspace
├── LICENSE                      # MIT License
└── README.md
```

## Features

- **Selection Tools:** Circle, Rectangle, and Free Draw selections to keep your subject crisp.
- **Drawing & Overlays:** Brush tool and Text tool with adjustable size and color.
- **Core Controls:** Move/Select tool, blur intensity slider (0-20px), real-time preview toggle, and zoom controls.
- **Fast Input & Export:** Drag & drop upload, paste from clipboard (`Ctrl+V`), copy result (`Ctrl+C`), and direct download.
- **Dark Interface:** Clean, responsive, zero-dependency vanilla JavaScript editor.

## Quick Start

Open [`app/index.html`](app/index.html) directly in any modern browser, or run a local static server:

```powershell
cd app
npx serve .
```

## Keyboard Shortcuts

| Shortcut | Action |
| :--- | :--- |
| `V` | Move / Select Tool |
| `C` | Circle Selection |
| `R` | Rectangle Selection |
| `F` | Free Draw Selection |
| `B` | Brush Tool |
| `T` | Text Tool |
| `P` | Toggle Preview |
| `Ctrl+V` | Paste Image |
| `Ctrl+C` | Copy to Clipboard |
| `+` / `-` | Zoom In / Out |

## Free, Privacy & Local-First

- **100% Free & Ad-Free:** No accounts, no subscriptions, and no tracking scripts.
- **Local-First Processing:** Every image stays inside your own browser using HTML5 Canvas. See [`website/privacy.html`](website/privacy.html).

## Contributing & Support

- **Contributions:** Ideas and pull requests are welcome. Please reach out on [Discord](https://discord.gg/54JrhCmmNs) first to align on scope before opening large PRs.
- **Support:** You can help keep Focus Blur free and actively maintained on [Buy Me a Coffee](https://buymeacoffee.com/tryomar). Supporters receive the `Supporter` Discord role and optional listing on the supporters wall (added manually after donating).

## Links

- **Live App:** https://tryomar.github.io/Focus-Blur/
- **Privacy Policy:** https://tryomar.github.io/Focus-Blur/privacy.html
- **GitHub:** https://github.com/TryOmar/Focus-Blur
- **Discord (AmeerJoy Hub):** https://discord.gg/54JrhCmmNs
- **Support:** https://buymeacoffee.com/tryomar

## License

Licensed under the [MIT License](LICENSE).
