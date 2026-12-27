# FileForge

**One workshop. Every file.**

FileForge is a mobile-friendly, browser-based file workspace for GitHub Pages. Processing is local in the browser wherever possible; files are not uploaded to a FileForge server.

> **Status:** Early development. The feature list below separates implemented tools from experimental and unfinished work. Browser format support varies.

## Implemented tools

### 📄 PDF
- Merge multiple PDFs.
- Extract selected pages or page ranges into separate PDFs.
- Rotate all pages.
- Reorder pages and remove pages by specifying the desired page sequence.
- Update title, author and subject metadata.

### 🖼️ Images
- Resize and convert images to WebP, JPEG or PNG.
- Rotate and flip images; export transformed copies.

### 🎬 Video & 🎧 audio
- Inspect supported media duration, file type and size.
- Preview browser-supported media.
- Read video dimensions where the browser exposes them.

### 📝 Office & documents
- Convert CSV rows to JSON.
- Format, validate and minify JSON.
- Format and validate XML.
- Compare text line by line.
- Encode/decode Base64 and URL components.
- Generate UUID v4 values.

### 🗜️ Archives
- Create ZIP archives from imported files.
- Extract ZIP archive entries and download the extracted files as a new ZIP.

### 🧑‍💻 Developer & data
- Calculate SHA-256 checksums.
- Format, validate and minify JSON.
- Format and validate XML.
- CSV-to-JSON conversion.
- Text diff, Base64 and URL encoding/decoding.
- UUID generation.

### 🧲 Torrent
- Experimental browser-based WebTorrent workspace.
- Uses WebRTC-compatible peers only; it cannot connect to every conventional BitTorrent peer.
- Large downloads depend on browser memory/storage and compatible peers.
- Only use it for files you own or are authorized to download.

### 📁 File manager
- Inspect file names, MIME types, sizes and modification times.
- Find identical files using SHA-256.
- Batch rename imported files by packaging renamed copies in a ZIP.
- Manage the current in-memory file tray.

### 📚 Fonts & books
- Extract and display the reading text from EPUB files (basic text-only reader).
- Load a TTF, OTF, WOFF or WOFF2 font for a temporary in-session preview.

### ✨ Platform
- Responsive desktop and mobile interface.
- Dark/light theme preference saved in the browser.
- GitHub Pages build and deployment workflow.
- Installable PWA manifest and service worker; successfully fetched same-origin resources are cached for later offline reuse.

## Still unfinished

These features are not represented as working tools yet:
- PDF compression, OCR, form filling, annotation, page-to-image export and advanced metadata management.
- Image crop tools, advanced retouching, animated GIF editing and broader format decoding (including HEIC).
- Video trimming, transcoding, GIF creation and audio extraction.
- Audio trimming, joining, conversion, normalization and waveform editing.
- Full DOCX, XLSX and PPTX viewing/editing/conversion.
- Additional archive formats and encrypted archive support.
- 3D model preview and conversion.
- Full EPUB layout/CSS/image rendering and richer book navigation.
- Advanced font metadata editing.
- Persistent file storage, batch queue, Web Workers, accessibility/localization improvements and optional AI integrations. Offline access is limited to resources already cached by the service worker.

## Development

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
npm run build
npm run preview
```

## GitHub Pages

The workflow builds on pushes to `main` and deploys the `dist/` directory. In repository **Settings → Pages**, choose **GitHub Actions** as the source.

Expected site address: <https://beluuwuleo1.github.io/fileforge/>.

## Project principles

- Process files locally by default.
- Never upload files without explicit, clearly explained opt-in.
- Show actionable errors and label browser limitations.
- Test operations with real sample files before marking them available.
- Treat imported files as untrusted; never execute embedded scripts or macros.
- Respect dependency licenses and include third-party notices.

## License

The project license and third-party notices must be finalized before public release. Each dependency retains its own license.
