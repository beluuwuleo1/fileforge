# FileForge

**One workshop. Every file.**

FileForge is a mobile-friendly, browser-based file workspace designed for GitHub Pages. Its goal is to bring useful file tools together in clearly organized categories, with local processing wherever the browser supports it.

> **Project status:** Early development. The lists below distinguish working features from experimental and planned work. A category heading does not mean every tool in that category is already implemented.

## Feature directory

### 📄 PDF
- **PDF merger** — combine pages from multiple PDF files into one document. **Available**

Planned:
- Split and extract pages
- Rotate, reorder and delete pages
- Compress PDFs
- Add, remove and manage PDF metadata
- Convert PDF pages to images
- OCR and searchable text
- Fill forms and annotate documents

### 🖼️ Images
- **Image converter** — resize and export images as WebP, JPEG or PNG using browser Canvas. **Available**

Planned:
- Crop, rotate and flip
- Batch conversion and resizing
- Image compression
- Metadata viewer and remover
- Color and format inspection
- GIF tools and image-to-PDF
- Advanced format support where browser decoders permit it

### 🎬 Video
Planned:
- Video metadata inspector
- Trim and clip
- Extract audio
- Create GIF previews
- Change container or codec when browser support allows
- Generate thumbnails

### 🎧 Audio
Planned:
- Audio metadata inspector
- Trim and join clips
- Convert supported audio formats
- Adjust volume and normalize
- Extract audio from video
- Waveform visualization

### 📝 Office & documents
Planned:
- Document preview and conversion
- Spreadsheet preview and CSV tools
- Presentation preview
- Text and Markdown tools
- Document metadata inspection

### 🗜️ Archives
- **ZIP workshop** — create ZIP archives from imported files. **Available**

Planned:
- Browse and extract ZIP archives
- Create and inspect other archive formats
- Batch archive operations
- Password-protected archive support where practical

### 🧑‍💻 Developer & data
- **JSON formatter** — format, minify and validate JSON. **Available**
- **Checksum calculator** — calculate SHA-256 fingerprints for imported files. **Available**

Planned:
- YAML, XML and CSV utilities
- Base64 and URL encoding tools
- Text diff and comparison
- UUID and timestamp utilities
- Additional checksum algorithms

### 🧲 Torrent
- **Torrent workspace** — experimental metadata inspection and downloading through browser-compatible WebRTC peers. **Experimental**

Limitations:
- Browser torrent support depends on WebRTC trackers and available peers.
- It cannot connect to every conventional BitTorrent peer.
- Large transfers may run into browser memory or storage limits.
- Background downloading is not guaranteed.
- Only use it for content you own or are authorized to download.

### 📁 File manager & inspection
- **File inspector** — show imported file names, MIME types, sizes and modification times. **Available**
- **Local file tray** — view and remove files imported into the current workspace. **Available**

Planned:
- Sort, filter and group files
- Batch rename
- Duplicate detection
- File previews
- Folder and batch workflows, subject to browser permissions

### 🧊 3D, fonts & books
Planned:
- 3D model preview and metadata
- Font information and previews
- E-book metadata and reading tools
- Format conversion where supported

### ✨ Platform & productivity
- **Responsive interface** — desktop and mobile layouts. **Available**
- **Theme toggle** — dark and light appearance. **Available**
- **GitHub Pages deployment workflow** — build and deploy the site from the `main` branch. **Configured**

Planned:
- Installable PWA and improved offline support
- Batch processing queue
- Web Workers for intensive tasks
- Saved presets and settings
- Optional AI-assisted tools with explicit user configuration
- Plugin and workflow system
- Accessibility and localization improvements

## At a glance

| Category | Available now | Status |
|---|---|---|
| PDF | Merge PDFs | Partial |
| Images | Resize and export | Partial |
| Video | — | Planned |
| Audio | — | Planned |
| Office | — | Planned |
| Archives | Create ZIP | Partial |
| Developer & data | JSON tools, SHA-256 | Partial |
| Torrent | WebRTC-based workspace | Experimental |
| File manager | Inspect and manage current file tray | Partial |
| 3D, fonts & books | — | Planned |
| Platform | Responsive UI, themes, Pages workflow | Partial |

## Development

Requirements: Node.js 22+ and npm.

```bash
npm install
npm run dev
npm run build
npm run preview
```

## GitHub Pages

The included workflow builds the app on pushes to `main` and deploys the `dist/` directory. In repository **Settings → Pages**, set the source to **GitHub Actions**.

Expected site address after a successful deployment: <https://beluuwuleo1.github.io/fileforge/>.

## Project principles

- Process files locally by default.
- Never upload files without explicit, clearly explained opt-in.
- Show real progress and actionable errors.
- Clearly label unsupported formats and browser limitations.
- Test operations with real sample files before marking them available.
- Keep processing engines modular.
- Treat imported files as untrusted; never execute embedded scripts or macros.
- Respect dependency licenses and include third-party notices.

## License

The project license and third-party notices must be finalized before public release. Each dependency retains its own license.
