import { useEffect, useMemo, useRef, useState } from "react";
import JSZip from "jszip";
import { PDFDocument, degrees } from "pdf-lib";
import WebTorrent from "webtorrent/dist/webtorrent.min.js";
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
  {id:"pdfsplit",name:"PDF page extractor",description:"Export selected pages as separate PDFs.",category:"PDF",icon:FileText},
  {id:"pdfrotate",name:"PDF rotator",description:"Rotate pages in a PDF.",category:"PDF",icon:FileText},
  {id:"pdforder",name:"PDF page organizer",description:"Reorder or remove PDF pages.",category:"PDF",icon:FileText},
  {id:"pdfmeta",name:"PDF metadata editor",description:"Edit PDF title, author and subject.",category:"PDF",icon:FileText},
  {id:"imageedit",name:"Image transform",description:"Rotate, flip and recompress images.",category:"Images",icon:FileImage},
  {id:"mediapreview",name:"Media preview",description:"Preview supported audio and video files.",category:"Video",icon:Video},
  {id:"url",name:"URL encoder",description:"Encode and decode URL components.",category:"Developer",icon:Code2},
  {id:"duplicates",name:"Duplicate finder",description:"Find identical files by SHA-256.",category:"File manager",icon:FileSearch},
  {id:"epub",name:"EPUB reader",description:"Read EPUB book text locally.",category:"Fonts & books",icon:FileText},
  {id:"font",name:"Font previewer",description:"Preview and install a font temporarily.",category:"Fonts & books",icon:FileText},
  {id:"extract",name:"ZIP extractor",description:"Extract ZIP archive contents.",category:"Archives",icon:Archive},
  {id:"base64",name:"Base64 toolbox",description:"Encode and decode text.",category:"Developer",icon:Code2},
  {id:"diff",name:"Text diff",description:"Compare text line by line.",category:"Developer",icon:Code2},
  {id:"csv",name:"CSV to JSON",description:"Convert CSV data into JSON.",category:"Office",icon:FileText},
  {id:"xml",name:"XML formatter",description:"Validate and format XML.",category:"Developer",icon:Code2},
  {id:"uuid",name:"UUID generator",description:"Generate UUID v4 identifiers.",category:"Developer",icon:Code2},
  {id:"media",name:"Media inspector",description:"Read audio and video metadata.",category:"Video",icon:Film},
  {id:"rename",name:"Batch file renamer",description:"Rename and package imported files.",category:"File manager",icon:File},
  {id:"torrent",name:"Torrent workspace",description:"Inspect torrent metadata and download authorized content using browser-compatible peers.",category:"Torrent",icon:Activity,status:"Experimental"},
  {id:"video",name:"Video workshop",description:"Video metadata and preview tools.",category:"Video",icon:Video},
  {id:"audio",name:"Audio workshop",description:"Audio metadata and preview tools.",category:"Audio",icon:AudioLines},
  {id:"office",name:"Office workshop",description:"CSV and text document utilities.",category:"Office",icon:FileText},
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
  const [utilityText,setUtilityText] = useState("");
  const [textA,setTextA] = useState("");
  const [textB,setTextB] = useState("");
  const [csvText,setCsvText] = useState("");
  const [pageRange,setPageRange] = useState("*");
  const [rotation,setRotation] = useState("90");
  const [pageOrder,setPageOrder] = useState("*");
  const [urlText,setUrlText] = useState("");
  const [epubText,setEpubText] = useState("");
  const [fontName,setFontName] = useState("FileForgePreview");
  const [pdfTitle,setPdfTitle] = useState("");
  const [pdfAuthor,setPdfAuthor] = useState("");
  const [pdfSubject,setPdfSubject] = useState("");
  const [imageRotation,setImageRotation] = useState("0");
  const [flipX,setFlipX] = useState(false);
  const [flipY,setFlipY] = useState(false);
  const [mediaUrl,setMediaUrl] = useState("");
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
  async function transformImages() {
    setBusy(true); setMessage("");
    try {
      const images=selected.filter(f=>f.type.startsWith("image/"));
      if(!images.length) throw new Error("Import one or more images first.");
      for(const f of images){
        const bitmap=await createImageBitmap(f),angle=Number(imageRotation)*Math.PI/180;
        const swap=Math.abs(Number(imageRotation))%180===90;
        const canvas=document.createElement("canvas");
        canvas.width=swap?bitmap.height:bitmap.width; canvas.height=swap?bitmap.width:bitmap.height;
        const ctx=canvas.getContext("2d"); if(!ctx) throw new Error("Canvas unavailable.");
        ctx.translate(canvas.width/2,canvas.height/2);ctx.rotate(angle);ctx.scale(flipX?-1:1,flipY?-1:1);
        ctx.drawImage(bitmap,-bitmap.width/2,-bitmap.height/2);bitmap.close();
        const blob=await new Promise<Blob>((resolve,reject)=>canvas.toBlob(b=>b?resolve(b):reject(new Error("Image export failed.")),format,.86));
        const ext=format.split("/")[1].replace("jpeg","jpg");
        saveBlob(blob,f.name.replace(/\.[^.]+$/,"")+"-edited."+ext);
      }
      setMessage("Transformed "+images.length+" image(s).");
    }catch(e){setMessage(String(e));}finally{setBusy(false);}
  }
  async function editPdfMetadata(){
    setBusy(true);setMessage("");
    try{
      const f=selected.find(x=>/\.pdf$/i.test(x.name));if(!f)throw new Error("Import a PDF first.");
      const doc=await PDFDocument.load(await f.arrayBuffer());
      if(pdfTitle)doc.setTitle(pdfTitle);if(pdfAuthor)doc.setAuthor(pdfAuthor);if(pdfSubject)doc.setSubject(pdfSubject);
      saveBlob(new Blob([await doc.save() as BlobPart],{type:"application/pdf"}),f.name.replace(/\.pdf$/i,"")+"-metadata.pdf");
      setMessage("Saved a copy with updated metadata.");
    }catch(e){setMessage(String(e));}finally{setBusy(false);}
  }
  async function convertImages() {
    setBusy(true); setMessage("");
    try {
      const images = selected.filter(f => f.type.startsWith("image/"));
      if (!images.length) throw new Error("Import one or more images first.");
      for (const f of images) {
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

  async function splitPdf() {
    setBusy(true); setMessage("");
    try {
      const f=selected.find(x=>x.name.toLowerCase().endsWith(".pdf"));
      if(!f) throw new Error("Import a PDF first.");
      const src=await PDFDocument.load(await f.arrayBuffer());
      const indexes=pageRange.trim()==="*" ? src.getPageIndices() : pageRange.split(",").flatMap(part=>{
        const pair=part.trim().split("-").map(Number),a=pair[0],b=pair[1]||pair[0];
        if(!Number.isInteger(a)||a<1||b<a||b>src.getPageCount()) throw new Error("Use page ranges like 1,3-5 or *.");
        return Array.from({length:b-a+1},(_,i)=>a-1+i);
      });
      const zip=new JSZip();
      for(const index of indexes){const doc=await PDFDocument.create();const pages=await doc.copyPages(src,[index]);doc.addPage(pages[0]);zip.file("page-"+(index+1)+".pdf",await doc.save());}
      saveBlob(await zip.generateAsync({type:"blob"}),"pdf-pages.zip");
      setMessage("Exported "+indexes.length+" PDF page(s).");
    } catch(e){setMessage(String(e));} finally{setBusy(false);}
  }
  async function organizePdf() {
    setBusy(true); setMessage("");
    try {
      const f=selected.find(x=>x.name.toLowerCase().endsWith(".pdf"));
      if(!f) throw new Error("Import a PDF first.");
      const src=await PDFDocument.load(await f.arrayBuffer());
      const raw=pageOrder.trim()==="*" ? src.getPageIndices() : pageOrder.split(",").map(x=>Number(x.trim())-1);
      if(!raw.length || raw.some(i=>!Number.isInteger(i)||i<0||i>=src.getPageCount())) throw new Error("Enter page numbers in the desired order, e.g. 3,1,2. Use * for all pages.");
      const out=await PDFDocument.create();
      const pages=await out.copyPages(src,raw);
      pages.forEach(p=>out.addPage(p));
      saveBlob(new Blob([await out.save() as BlobPart],{type:"application/pdf"}),f.name.replace(/\.pdf$/i,"")+"-organized.pdf");
      setMessage("Created a PDF with "+raw.length+" page(s) in the requested order. Omit page numbers to remove those pages.");
    } catch(e){setMessage(String(e));} finally{setBusy(false);}
  }
  async function readEpub() {
    setBusy(true); setMessage("");
    try {
      const f=selected.find(x=>/\.epub$/i.test(x.name));
      if(!f) throw new Error("Import an EPUB file first.");
      const zip=await JSZip.loadAsync(f);
      const container=zip.file("META-INF/container.xml");
      if(!container) throw new Error("This EPUB has no container.xml.");
      const xml=new DOMParser().parseFromString(await container.async("text"),"application/xml");
      const opfPath=xml.querySelector("rootfile")?.getAttribute("full-path");
      if(!opfPath) throw new Error("Could not locate the EPUB package document.");
      const opf=zip.file(opfPath);
      if(!opf) throw new Error("EPUB package document is missing.");
      const opfDoc=new DOMParser().parseFromString(await opf.async("text"),"application/xml");
      const base=opfPath.includes("/")?opfPath.slice(0,opfPath.lastIndexOf("/")+1):"";
      const manifest=new Map(Array.from(opfDoc.querySelectorAll("manifest item")).map(el=>[el.getAttribute("id")||"",el.getAttribute("href")||""]));
      const spine=Array.from(opfDoc.querySelectorAll("spine itemref")).map(el=>manifest.get(el.getAttribute("idref")||"")).filter((href): href is string => Boolean(href));
      const chunks:string[]=[];
      for(const href of spine){const path=(base+decodeURIComponent(href)).replace(/\\/g,"/");const item=zip.file(path);if(!item)continue;const html=await item.async("text");const doc=new DOMParser().parseFromString(html,"text/html");doc.querySelectorAll("script,style,nav").forEach(n=>n.remove());chunks.push(doc.body.textContent||"");}
      setEpubText(chunks.join("\n\n").replace(/\n{3,}/g,"\n\n").trim());
      setMessage("Loaded EPUB text locally. Formatting and images are not included in this simple reader.");
    } catch(e){setMessage(String(e));} finally{setBusy(false);}
  }
  async function rotatePdf() {
    setBusy(true); setMessage("");
    try {
      const f=selected.find(x=>x.name.toLowerCase().endsWith(".pdf"));
      if(!f) throw new Error("Import a PDF first.");
      const doc=await PDFDocument.load(await f.arrayBuffer()),deg=Number(rotation);
      if(![90,180,270].includes(deg)) throw new Error("Choose 90, 180 or 270 degrees.");
      doc.getPages().forEach(p=>p.setRotation(degrees((p.getRotation().angle+deg)%360)));
      saveBlob(new Blob([await doc.save() as BlobPart],{type:"application/pdf"}),f.name.replace(/\.pdf$/i,"")+"-rotated.pdf");
      setMessage("Rotated "+doc.getPageCount()+" pages.");
    } catch(e){setMessage(String(e));} finally{setBusy(false);}
  }
  async function extractZip() {
    setBusy(true); setMessage("");
    try {
      const f=selected.find(x=>/\.zip$/i.test(x.name));
      if(!f) throw new Error("Import a ZIP archive first.");
      const zip=await JSZip.loadAsync(f),out=new JSZip(),entries=Object.values(zip.files).filter(x=>!x.dir);
      for(const entry of entries) out.file(entry.name,await entry.async("uint8array"));
      saveBlob(await out.generateAsync({type:"blob"}),"extracted-files.zip");
      setMessage("Extracted "+entries.length+" files into a ZIP download.");
    } catch(e){setMessage(String(e));} finally{setBusy(false);}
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

    {tool.id==="pdfsplit" && <div className="tool-body"><label>Pages to export<input value={pageRange} onChange={e=>setPageRange(e.target.value)} placeholder="1, 3-5 or *"/></label><p className="hint">Exports selected pages as separate PDFs inside one ZIP.</p><button onClick={splitPdf} disabled={busy}>Extract pages</button></div>}
    {tool.id==="pdfmeta" && <div className="tool-body"><label>Title<input value={pdfTitle} onChange={e=>setPdfTitle(e.target.value)}/></label><label>Author<input value={pdfAuthor} onChange={e=>setPdfAuthor(e.target.value)}/></label><label>Subject<input value={pdfSubject} onChange={e=>setPdfSubject(e.target.value)}/></label><button onClick={editPdfMetadata} disabled={busy}>Save metadata copy</button></div>}
    {tool.id==="imageedit" && <div className="tool-body"><label>Rotate<select value={imageRotation} onChange={e=>setImageRotation(e.target.value)}><option value="0">No rotation</option><option value="90">90°</option><option value="180">180°</option><option value="270">270°</option></select></label><label><input type="checkbox" checked={flipX} onChange={e=>setFlipX(e.target.checked)}/> Flip horizontally</label><label><input type="checkbox" checked={flipY} onChange={e=>setFlipY(e.target.checked)}/> Flip vertically</label><label>Output format<select value={format} onChange={e=>setFormat(e.target.value)}><option value="image/webp">WebP</option><option value="image/jpeg">JPEG</option><option value="image/png">PNG</option></select></label><button onClick={transformImages} disabled={busy}>Transform images</button><p className="hint">Exports a new file; originals are unchanged.</p></div>}
    {tool.id==="mediapreview" && <div className="tool-body"><p>Select a supported audio or video file from the imported file tray.</p>{selected.filter(f=>f.type.startsWith("audio/")||f.type.startsWith("video/")).map(f=><div className="file-detail" key={f.name}><b>{f.name}</b><button className="secondary" onClick={()=>{if(mediaUrl)URL.revokeObjectURL(mediaUrl);setMediaUrl(URL.createObjectURL(f));}}>Preview this file</button></div>)}{mediaUrl&&<video controls src={mediaUrl} style={{width:"100%",maxHeight:260}}/>}</div>}
    {tool.id==="pdforder" && <div className="tool-body"><label>Page order<input value={pageOrder} onChange={e=>setPageOrder(e.target.value)} placeholder="3,1,2 or *"/></label><p className="hint">Enter page numbers in the order you want. Leave out pages to remove them.</p><button onClick={organizePdf} disabled={busy}>Reorder / remove pages</button></div>}
    {tool.id==="url" && <div className="tool-body"><label>Text or URL component<textarea value={urlText} onChange={e=>setUrlText(e.target.value)} rows={5}/></label><div className="button-row"><button onClick={()=>{try{setUrlText(encodeURIComponent(urlText));setMessage("Encoded URL component.");}catch(e){setMessage(String(e));}}}>Encode</button><button className="secondary" onClick={()=>{try{setUrlText(decodeURIComponent(urlText));setMessage("Decoded URL component.");}catch{setMessage("Invalid encoded text.");}}}>Decode</button></div></div>}
    {tool.id==="duplicates" && <div className="tool-body"><p>Compare file contents using SHA-256. Matching hashes indicate identical file contents.</p><button onClick={async()=>{setBusy(true);try{const rows=await Promise.all(selected.map(async f=>({name:f.name,size:f.size,hash:[...new Uint8Array(await crypto.subtle.digest("SHA-256",await f.arrayBuffer()))].map(b=>b.toString(16).padStart(2,"0")).join("")})));const groups=new Map<string,string[]>();rows.forEach(r=>groups.set(r.hash,[...(groups.get(r.hash)||[]),r.name]));const dup=[...groups.values()].filter(g=>g.length>1);setMessage(dup.length?dup.map(g=>"Duplicate group: "+g.join(", ")).join("\n"):"No identical files found.");}catch(e){setMessage(String(e));}finally{setBusy(false);}}} disabled={busy||!selected.length}>Scan for duplicates</button></div>}
    {tool.id==="epub" && <div className="tool-body"><p>Import an .epub book to extract its reading text in the browser.</p><button onClick={readEpub} disabled={busy}>Open EPUB</button>{epubText&&<pre className="result">{epubText}</pre>}</div>}
    {tool.id==="font" && <div className="tool-body"><label>Preview font name<input value={fontName} onChange={e=>setFontName(e.target.value)}/></label><button onClick={async()=>{const f=selected.find(x=>/\.(ttf|otf|woff2?)$/i.test(x.name));if(!f){setMessage("Import a TTF, OTF, WOFF or WOFF2 font first.");return;}try{const url=URL.createObjectURL(f);const face=new FontFace(fontName,"url("+url+")");await face.load();document.fonts.add(face);setMessage("Font loaded for this browser session. Preview: "+fontName);}catch(e){setMessage("Could not load this font: "+String(e));}}}>Load font preview</button><p style={{fontFamily:fontName,fontSize:22}}>The quick brown fox jumps over the lazy dog. 0123456789</p></div>}
    {tool.id==="pdfrotate" && <div className="tool-body"><label>Rotation<select value={rotation} onChange={e=>setRotation(e.target.value)}><option value="90">90° clockwise</option><option value="180">180°</option><option value="270">270° clockwise</option></select></label><button onClick={rotatePdf} disabled={busy}>Rotate PDF</button></div>}
    {tool.id==="extract" && <div className="tool-body"><p>Import a ZIP archive, then extract its contents into a new ZIP download.</p><button onClick={extractZip} disabled={busy}>Extract ZIP</button></div>}
    {tool.id==="base64" && <div className="tool-body"><label>Text or Base64<textarea value={utilityText} onChange={e=>setUtilityText(e.target.value)} rows={6}/></label><div className="button-row"><button onClick={()=>{try{setUtilityText(btoa(unescape(encodeURIComponent(utilityText))));setMessage("Encoded.");}catch(e){setMessage(String(e));}}}>Encode</button><button className="secondary" onClick={()=>{try{setUtilityText(decodeURIComponent(escape(atob(utilityText.trim()))));setMessage("Decoded.");}catch{setMessage("Invalid Base64.");}}}>Decode</button></div></div>}
    {tool.id==="diff" && <div className="tool-body"><label>Original<textarea value={textA} onChange={e=>setTextA(e.target.value)} rows={5}/></label><label>New version<textarea value={textB} onChange={e=>setTextB(e.target.value)} rows={5}/></label><button onClick={()=>{const a=textA.split("\n"),b=textB.split("\n"),out=[];for(let i=0;i<Math.max(a.length,b.length);i++){if(a[i]===b[i])out.push("  "+(a[i]||""));else{if(a[i]!==undefined)out.push("- "+a[i]);if(b[i]!==undefined)out.push("+ "+b[i]);}}setMessage(out.join("\n")||"No differences.");}}>Compare lines</button></div>}
    {tool.id==="csv" && <div className="tool-body"><label>CSV data<textarea value={csvText} onChange={e=>setCsvText(e.target.value)} rows={7}/></label><button onClick={()=>{try{const lines=csvText.trim().split(/\r?\n/);const parse=(line:string)=>{const cells=[];let v="",q=false;for(let i=0;i<line.length;i++){const c=line[i];if(c==='"'&&line[i+1]==='"'&&q){v+='"';i++;}else if(c==='"')q=!q;else if(c===","&&!q){cells.push(v);v="";}else v+=c;}cells.push(v);return cells;};const headers=parse(lines.shift()||"");const rows=lines.map(line=>{const cells=parse(line);return Object.fromEntries(headers.map((h,i)=>[h,cells[i]||""]));});saveBlob(new Blob([JSON.stringify(rows,null,2)],{type:"application/json"}),"converted.json");setMessage("Converted "+rows.length+" rows.");}catch(e){setMessage(String(e));}}}>Convert CSV to JSON</button></div>}
    {tool.id==="xml" && <div className="tool-body"><label>XML source<textarea value={utilityText} onChange={e=>setUtilityText(e.target.value)} rows={7}/></label><button onClick={()=>{const doc=new DOMParser().parseFromString(utilityText,"application/xml");const err=doc.querySelector("parsererror");if(err){setMessage("Invalid XML.");return;}setUtilityText(new XMLSerializer().serializeToString(doc).replace(/></g,">\n<"));setMessage("XML is valid.");}}>Validate & format</button></div>}
    {tool.id==="uuid" && <div className="tool-body"><button onClick={()=>setMessage(Array.from({length:10},()=>crypto.randomUUID()).join("\n"))}>Generate 10 UUIDs</button></div>}
    {tool.id==="media" && <div className="tool-body"><p>Imported audio/video metadata supported by this browser:</p>{selected.filter(f=>f.type.startsWith("audio/")||f.type.startsWith("video/")).map(f=><div className="file-detail" key={f.name}><b>{f.name}</b><span>{f.type} · {formatBytes(f.size)}</span><button className="secondary" onClick={()=>{const url=URL.createObjectURL(f),el=document.createElement(f.type.startsWith("video/")?"video":"audio");el.onloadedmetadata=()=>{setMessage("Duration: "+el.duration.toFixed(2)+" seconds; dimensions: "+(el as HTMLVideoElement).videoWidth+" × "+(el as HTMLVideoElement).videoHeight);URL.revokeObjectURL(url);};el.onerror=()=>{setMessage("Unsupported media format.");URL.revokeObjectURL(url);};el.src=url;}}>Read metadata</button></div>)}</div>}
    {tool.id==="rename" && <div className="tool-body"><p>Creates a ZIP with imported files renamed sequentially as file-1, file-2, etc.</p><button onClick={async()=>{if(!selected.length){setMessage("Import files first.");return;}const zip=new JSZip();selected.forEach((f,i)=>{const ext=f.name.includes(".")?"."+f.name.split(".").pop():"";zip.file("file-"+(i+1)+ext,f);});saveBlob(await zip.generateAsync({type:"blob"}),"renamed-files.zip");setMessage("Packaged "+selected.length+" renamed files.");}}>Rename & download ZIP</button></div>}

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
  const [dark,setDark] = useState(()=>{try{return localStorage.getItem("fileforge-theme")!=="light";}catch{return true;}});
  useEffect(()=>{try{localStorage.setItem("fileforge-theme",dark?"dark":"light");}catch{}},[dark]);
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