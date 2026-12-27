import { useMemo, useRef, useState } from "react";
import JSZip from "jszip";
import { PDFDocument } from "pdf-lib";
import WebTorrent from "webtorrent";
import {
  Activity, Archive, ArrowDownToLine, AudioLines, Check, ChevronRight,
  Clipboard, Code2, File, FileArchive, FileImage, FileSearch, FileText,
  Film, FolderOpen, HardDrive, Image as ImageIcon, Info, LayoutGrid,
  ListFilter, LockKeyhole, Menu, Moon, Search, Settings, ShieldCheck,
  Sparkles, Upload, Video, X, Zap
} from "lucide-react";

type Tool = { id: string; name: string; description: string; category: string; icon: typeof File; status?: string };
type Imported = { file: File; id: string };
const categories = ["All tools", "PDF", "Images", "Video", "Audio", "Office", "Archives", "Developer", "3D", "Fonts & books", "Torrent", "File manager"];
const tools: Tool[] = [
  {id:"inspect",name:"File inspector",description:"Identify type, MIME, size and metadata.",category:"File manager",icon:FileSearch},
  {id:"hash",name:"Checksum calculator",description:"Calculate SHA-256 and SHA-512 locally.",category:"Developer",icon:ShieldCheck},
  {id:"image",name:"Image converter",description:"Resize and convert images in your browser.",category:"Images",icon:FileImage},
  {id:"zip",name:"ZIP workshop",description:"Create ZIP archives or inspect and extract files.",category:"Archives",icon:Archive},
  {id:"pdf",name:"PDF merger",description:"Combine multiple PDFs into one document.",category:"PDF",icon:FileText},
  {id:"json",name:"JSON formatter",description:"Format, validate and minify JSON.",category:"Developer",icon:Code2},
  {id:"torrent",name:"Torrent workspace",description:"Inspect torrent metadata and download authorized content using browser-compatible peers.",category:"Torrent",icon:Activity,status:"Experimental"},
  {id:"video",name:"Video workshop",description:"Video processing tools are being added in stages.",category:"Video",icon:Video,status:"Planned"},
  {id:"audio",name:"Audio workshop",description:"Audio conversion and editing tools.",category:"Audio",icon:AudioLines,status:"Planned"},
  {id:"office",name:"Office workshop",description:"Document, spreadsheet and presentation tools.",category:"Office",icon:FileText,status:"Planned"},
  {id:"3d",name:"3D workshop",description:"Inspect and preview 3D models.",category:"3D",icon:LayoutGrid,status:"Planned"}
];

function saveBlob(blob: Blob, name: string) {
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url; a.download = name; a.click();
  setTimeout(() => URL.revokeObjectURL(url), 30000);
}
function formatBytes(n: number) {
  if (!Number.isFinite(n)) return "—";
  const units = ["B","KB","MB","GB","TB"]; let i = 0; let v = n;
  while (v >= 1024 && i < units.length - 1) { v /= 1024; i++; }
  return `${v.toFixed(i === 0 ? 0 : 2)} ${units[i]}`;
}
function ToolPanel({tool, files, onAdd}: {tool: Tool; files: Imported[]; onAdd:(f:FileList|null)=>void}) {
  const [message,setMessage] = useState("");
  const [busy,setBusy] = useState(false);
  const [json,setJson] = useState("");
  const [width,setWidth] = useState("1200");
  const [height,setHeight] = useState("1200");
  const [format,setFormat] = useState("image/webp");
  const [torrentUrl,setTorrentUrl] = useState("");
  const [torrentFile,setTorrentFile] = useState<File|null>(null);
  const [torrentStatus,setTorrentStatus] = useState("");
  const [torrentProgress,setTorrentProgress] = useState(0);
  const [torrentFiles,setTorrentFiles] = useState<string[]>([]);
  const [torrentClient,setTorrentClient] = useState<any>(null);
  const pickRef = useRef<HTMLInputElement>(null);
  const selected = files.map(x=>x.file);

  async function hashFiles() {
    setBusy(true); setMessage("");
    try {
      const rows = await Promise.all(selected.map(async f => {
        const digest = await crypto.subtle.digest("SHA-256", await f.arrayBuffer());
        const hex = [...new Uint8Array(digest)].map(b=>b.toString(16).padStart(2,"0")).join("");
        return `${f.name}\nSHA-256: ${hex}`;
      }));
      setMessage(rows.join("\n\n") || "Import files first.");
    } catch(e) { setMessage(String(e)); } finally { setBusy(false); }
  }
  async function convertImages() {
    setBusy(true); setMessage("");
    try {
      for (const f of selected) {
        const bitmap = await createImageBitmap(f);
        const canvas = document.createElement("canvas");
        const w = Math.max(1, Math.min(12000, Number(width)||bitmap.width));
        const h = Math.max(1, Math.min(12000, Number(height)||bitmap.height));
        const scale = Math.min(w/bitmap.width,h/bitmap.height,1);
        canvas.width = Math.round(bitmap.width*scale); canvas.height = Math.round(bitmap.height*scale);
        const ctx = canvas.getContext("2d"); if (!ctx) throw new Error("Canvas unavailable");
        ctx.drawImage(bitmap,0,0,canvas.width,canvas.height); bitmap.close();
        const blob = await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("This image format cannot be exported.")),format,.88));
        const ext = format.split("/")[1].replace("jpeg","jpg");
        saveBlob(blob,`${f.name.replace(/\.[^.]+$/,"")}.${ext}`);
      }
      setMessage("Image export complete. Your browser may ask where to save each file.");
    } catch(e) { setMessage(String(e)); } finally { setBusy(false); }
  }
  async function makeZip() {
    setBusy(true); setMessage("");
    try {
      const zip = new JSZip(); selected.forEach(f=>zip.file(f.name,f));
      const blob = await zip.generateAsync({type:"blob",compression:"DEFLATE",compressionOptions:{level:6}});
      saveBlob(blob,"fileforge-archive.zip"); setMessage(`Created ZIP with ${selected.length} file(s).`);
    } catch(e) { setMessage(String(e)); } finally { setBusy(false); }
  }
  async function mergePdfs() {
    setBusy(true); setMessage("");
    try {
      const out = await PDFDocument.create();
      const pdfs = selected.filter(f=>f.name.toLowerCase().endsWith(".pdf"));
      if (pdfs.length < 2) throw new Error("Choose at least two PDF files.");
      for (const f of pdfs) {
        const src = await PDFDocument.load(await f.arrayBuffer());
        const pages = await out.copyPages(src,src.getPageIndices());
        pages.forEach(p=>out.addPage(p));
      }
      saveBlob(new Blob([await out.save() as BlobPart],{type:"application/pdf"}),"merged.pdf");
      setMessage(`Merged ${pdfs.length} PDFs.`);
    } catch(e) { setMessage(String(e)); } finally { setBusy(false); }
  }
  async function inspectTorrent() {
    setBusy(true); setTorrentStatus("");
    try {
      const client = new (WebTorrent as any)();
      setTorrentClient(client);
      const input = torrentUrl.trim();
      if (!input && !torrentFile) throw new Error("Paste a magnet link or choose a .torrent file.");
      const torrentId = torrentFile ? new Uint8Array(await torrentFile.arrayBuffer()) : input;
      client.add(torrentId,(torrent:any)=>{
        setTorrentFiles(torrent.files.map((f:any)=>`${f.name} — ${formatBytes(f.length)}`));
        setTorrentStatus(`Metadata received: ${torrent.name || "Unnamed torrent"} · ${formatBytes(torrent.length)} · ${torrent.numPeers} peers`);
        const timer = setInterval(()=>{
          setTorrentProgress(Math.round((torrent.progress||0)*100));
          setTorrentStatus(`${torrent.name || "Torrent"} · ${torrent.numPeers} peers · ${formatBytes(torrent.downloadSpeed||0)}/s`);
          if (torrent.progress >= 1) clearInterval(timer);
        },1000);
        torrent.on("done",()=>{
          torrent.files.forEach((f:any)=>{
            f.getBlobURL((err:any,url:string)=>{
              if (err || !url) return;
              const a=document.createElement("a"); a.href=url; a.download=f.name; a.textContent="Download "+f.name;
              document.getElementById("torrent-downloads")?.appendChild(a);
            });
          });
          setTorrentStatus("Download complete. Use the generated file links below to save the files.");
        });
        torrent.on("error",(err:any)=>setTorrentStatus("Torrent error: "+err.message));
      });
      setTorrentStatus("Connecting to browser-compatible peers. Browser torrent support depends on WebRTC trackers and peer availability.");
    } catch(e) { setTorrentStatus(String(e)); } finally { setBusy(false); }
  }
  function stopTorrent() {
    try { torrentClient?.destroy(); } catch {}
    setTorrentClient(null); setTorrentStatus("Torrent session stopped.");
  }

  return <div className="tool-panel">
    <div className="panel-heading"><div><span className="eyebrow">{tool.category} TOOL</span><h2>{tool.name}</h2><p>{tool.description}</p></div><tool.icon size={28}/></div>
    {tool.id==="json" && <div className="tool-body"><label>Paste JSON<textarea value={json} onChange={e=>setJson(e.target.value)} placeholder='{"hello":"world"}' rows={9}/></label><div className="button-row"><button onClick={()=>{try{setJson(JSON.stringify(JSON.parse(json),null,2));setMessage("Valid JSON formatted.");}catch(e){setMessage(String(e));}}}>Format</button><button className="secondary" onClick={()=>{try{setJson(JSON.stringify(JSON.parse(json)));setMessage("JSON minified.");}catch(e){setMessage(String(e));}}}>Minify</button><button className="secondary" onClick={()=>{try{JSON.parse(json);setMessage("Valid JSON ✓");}catch(e){setMessage(String(e));}}}>Validate</button></div></div>}
    {tool.id==="image" && <div className="tool-body"><div className="two-fields"><label>Max width<input value={width} onChange={e=>setWidth(e.target.value)} inputMode="numeric"/></label><label>Max height<input value={height} onChange={e=>setHeight(e.target.value)} inputMode="numeric"/></label></div><label>Output format<select value={format} onChange={e=>setFormat(e.target.value)}><option value="image/webp">WebP</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></select></label><button onClick={convertImages} disabled={busy||!selected.length}>{busy?"Processing…":"Convert selected images"}</button><p className="hint">Uses the browser canvas. Animated images, SVG fidelity and some formats such as HEIC require specialized decoders and are not handled by this first image tool.</p></div>}
    {tool.id==="hash" && <div className="tool-body"><p>Calculate SHA-256 fingerprints for imported files without uploading them.</p><button onClick={hashFiles} disabled={busy||!selected.length}>{busy?"Calculating…":"Calculate SHA-256"}</button></div>}
    {tool.id==="zip" && <div className="tool-body"><p>Create a ZIP archive from all imported files.</p><button onClick={makeZip} disabled={busy||!selected.length}>{busy?"Creating…":"Create ZIP archive"}</button><p className="hint">ZIP extraction and encrypted archives are planned for a later engine update.</p></div>}
    {tool.id==="pdf" && <div className="tool-body"><p>Select two or more PDF files in the file tray to combine their pages into one PDF.</p><button onClick={mergePdfs} disabled={busy||selected.length<2}>{busy?"Merging…":"Merge selected PDFs"}</button></div>}
    {tool.id==="inspect" && <div className="tool-body"><p>Imported file details:</p>{selected.length?selected.map(f=><div className="file-detail" key={f.name}><b>{f.name}</b><span>{f.type||"Unknown MIME"} · {formatBytes(f.size)}</span><span>Last modified: {new Date(f.lastModified).toLocaleString()}</span></div>):<p className="hint">Import files to inspect them.</p>}</div>}
    {tool.id==="torrent" && <div className="tool-body"><div className="notice"><ShieldCheck size={18}/> Only download files you own or are authorized to access. Browser-based torrents use WebRTC peers; conventional TCP-only peers are unavailable.</div><label>Magnet link<input value={torrentUrl} onChange={e=>setTorrentUrl(e.target.value)} placeholder="Paste a magnet URI"/></label><label>Or choose a .torrent file<input type="file" accept=".torrent,application/x-bittorrent" onChange={e=>setTorrentFile(e.target.files?.[0]||null)}/></label><button onClick={inspectTorrent} disabled={busy||!!torrentClient}>{busy?"Starting…":"Connect and download"}</button><button className="secondary" onClick={stopTorrent} disabled={!torrentClient}>Stop session</button><div className="progress"><span style={{width:torrentProgress+"%"}}/></div><p className="hint">{torrentStatus||"Torrent metadata and downloads are experimental. Browser support depends on compatible WebRTC trackers and available peers."}</p><ul>{torrentFiles.map(f=><li key={f}>{f}</li>)}</ul><div id="torrent-downloads" className="download-links"/></div>}
    {tool.status==="Planned" && <div className="tool-body"><div className="notice"><Info size={18}/> This category is in the roadmap. Its tools will be added with real processing engines, not fake buttons.</div></div>}
    {message && <pre className="result">{message}</pre>}
    {tool.id!=="json" && tool.id!=="torrent" && <div className="tool-body compact"><button className="secondary" onClick={()=>pickRef.current?.click()}><Upload size={16}/> Add files</button><input ref={pickRef} hidden type="file" multiple onChange={e=>onAdd(e.target.files)}/></div>}
  </div>;
}

export default function App() {
  const [category,setCategory] = useState("All tools");
  const [active,setActive] = useState("inspect");
  const [files,setFiles] = useState<Imported[]>([]);
  const [query,setQuery] = useState("");
  const [mobileNav,setMobileNav] = useState(false);
  const [dark,setDark] = useState(true);
  const inputRef = useRef<HTMLInputElement>(null);
  const activeTool = tools.find(t=>t.id===active) || tools[0];
  const filtered = useMemo(()=>tools.filter(t=>(category==="All tools"||t.category===category)&&(t.name+" "+t.description).toLowerCase().includes(query.toLowerCase())),[category,query]);
  function addFiles(list:FileList|null) {
    if(!list)return;
    const incoming=Array.from(list).map(file=>({file,id:crypto.randomUUID()}));
    setFiles(old=>[...old,...incoming]);
  }
  return <div className={dark?"app dark":"app light"}>
    <aside className={mobileNav?"sidebar open":"sidebar"}>
      <div className="brand"><div className="brand-mark"><Zap size={22}/></div><div><b>FileForge</b><small>UNIVERSAL WORKSHOP</small></div><button className="icon-btn close-nav" onClick={()=>setMobileNav(false)}><X/></button></div>
      <button className="nav-item active" onClick={()=>{setCategory("All tools");setMobileNav(false)}}><LayoutGrid size={17}/> All tools <span>{tools.length}</span></button>
      <div className="nav-label">WORKSHOPS</div>
      {categories.slice(1).map(c=><button key={c} className={"nav-item "+(category===c?"selected":"")} onClick={()=>{setCategory(c);setMobileNav(false)}}><span className="nav-dot"/>{c}</button>)}
      <div className="sidebar-bottom"><div className="privacy-card"><ShieldCheck size={18}/><b>Private by design</b><p>Files are processed in your browser whenever supported. No account required.</p></div><small>FILEFORGE · EARLY BUILD</small></div>
    </aside>
    <main className="main">
      <header className="topbar"><button className="icon-btn menu-btn" onClick={()=>setMobileNav(true)}><Menu/></button><div className="breadcrumb">Workspace <ChevronRight size={14}/> <b>{category}</b></div><div className="top-actions"><button className="icon-btn" onClick={()=>setDark(!dark)} title="Toggle theme"><Moon size={18}/></button><button className="icon-btn" title="Settings"><Settings size={18}/></button><button className="add-btn" onClick={()=>inputRef.current?.click()}><Upload size={16}/> Import files</button><input ref={inputRef} type="file" multiple hidden onChange={e=>addFiles(e.target.files)}/></div></header>
      <section className="hero"><div><span className="eyebrow"><Sparkles size={13}/> YOUR FILE WORKSPACE</span><h1>One workshop.<br/><em>Every file.</em></h1><p>Convert, inspect, organize and process your files — right in your browser.</p><button onClick={()=>inputRef.current?.click()}><FolderOpen size={17}/> Choose files</button></div><div className="hero-art"><div className="orbit orbit-one"/><div className="orbit orbit-two"/><div className="file-stack"><div className="stack-card card-a"><FileImage/></div><div className="stack-card card-b"><FileText/></div><div className="stack-card card-c"><Film/></div><div className="stack-card card-d"><FileArchive/></div></div><div className="orbit-label"><LockKeyhole size={13}/> LOCAL-FIRST</div></div></section>
      <section className="stats"><div><span>TOOLS IN THIS BUILD</span><b>{tools.length}</b></div><div><span>FILES IN WORKSPACE</span><b>{files.length}</b></div><div><span>UPLOADS TO SERVER</span><b>0</b></div><div><span>PROCESSING</span><b>LOCAL</b></div></section>
      <section className="content-grid"><div className="tools-column"><div className="section-heading"><div><span className="eyebrow">TOOLBOX</span><h2>Find a tool</h2></div><div className="search-box"><Search size={16}/><input value={query} onChange={e=>setQuery(e.target.value)} placeholder="Search tools…"/></div></div><div className="tool-grid">{filtered.map(t=><button key={t.id} className={"tool-card "+(active===t.id?"chosen":"")} onClick={()=>setActive(t.id)}><div className="tool-icon"><t.icon size={19}/></div><b>{t.name}</b><p>{t.description}</p>{t.status&&<small>{t.status}</small>}</button>)}</div><div className="file-tray"><div className="section-heading"><div><span className="eyebrow">WORKSPACE</span><h2>Imported files <small>{files.length}</small></h2></div><button className="text-btn" onClick={()=>setFiles([])}>Clear all</button></div>{files.length?files.map(item=><div className="file-row" key={item.id}><File size={17}/><div><b>{item.file.name}</b><small>{formatBytes(item.file.size)} · {item.file.type||"Unknown type"}</small></div><button className="icon-btn" onClick={()=>setFiles(old=>old.filter(x=>x.id!==item.id))}><X size={15}/></button></div>):<button className="drop-zone" onClick={()=>inputRef.current?.click()}><Upload size={22}/><b>Drop files here or browse</b><span>Files stay in this browser session until you close or refresh.</span></button>}</div></div><div className="active-column"><ToolPanel key={active} tool={activeTool} files={files} onAdd={addFiles}/><div className="tip-card"><Zap size={17}/><div><b>Built to grow</b><p>Each workshop gets its own processing engine and test suite. Planned tools are labelled honestly until implemented.</p></div></div></div></section>
      <footer><span>FileForge · Open-source universal file workshop</span><span>Built for the browser · GitHub Pages</span></footer>
    </main>
  </div>;
}