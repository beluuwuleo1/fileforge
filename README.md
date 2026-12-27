# FileForge

**One workshop. Every file.**

FileForge is an offline-first, mobile-friendly browser workspace for inspecting, converting, editing, organizing and processing files. It is designed for static hosting on GitHub Pages.

> Early development build. Unfinished categories are labelled as planned; only tested tools should be advertised as available.

## Current implementation

- Responsive React + TypeScript workspace
- Local file import and file details
- SHA-256 checksum calculation
- Image resize/export to WebP, JPEG or PNG using browser Canvas
- ZIP archive creation
- PDF merging with pdf-lib
- JSON formatting, minification and validation
- Experimental browser torrent workspace for WebRTC-compatible swarms
- GitHub Pages deployment workflow

## Planned workshops

PDF; images; video; audio; office documents; spreadsheets; presentations; archives; developer/data tools; 3D; fonts; e-books; universal file manager; AI-assisted tools; workflow automation; file inspection; batch processing; media library; plugin system; PWA/offline mode; accessibility and localization.

## Torrent support and limitations

The torrent workspace is intended only for content the user owns or is authorized to download, such as open-source distributions and public-domain media. Browser torrent clients use WebRTC peers and WebSocket tracker support; they cannot connect to every conventional BitTorrent peer. Large downloads can exceed browser memory/storage limits, and background downloads are not guaranteed. A torrent being accessible does not establish that downloading it is lawful.

## Development

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
npm run build
npm run preview
```

## GitHub Pages

The included workflow builds on pushes to `main` and deploys `dist/`. In repository Settings → Pages, set the source to **GitHub Actions**.

Expected site address after a successful deployment: `https://beluuwuleo1.github.io/fileforge/`.

## Principles

- Browser-local processing by default.
- Never upload files without explicit, clearly explained opt-in.
- Use Web Workers for CPU-heavy operations.
- Stream/chunk large files where supported.
- Display real progress and actionable errors.
- Clearly label unsupported formats and browser limitations.
- Test every operation with real sample files.
- Respect dependency licenses and include notices.
- Keep processing engines modular.

## Security

Treat imported files as untrusted. Do not execute embedded scripts, macros or active content. Do not render arbitrary HTML/SVG without sanitization. Limit torrent downloads to authorized content. Validate output formats and resource limits.

## License

Project license and third-party notices must be finalized before public release. Each dependency retains its own license.
