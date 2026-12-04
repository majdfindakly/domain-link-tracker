'use client';
import { useEffect, useRef, useState } from 'react';

type Link = {id:string;title:string;destination:string};
function Modal({title,onClose,children}:{title:string;onClose:()=>void;children:React.ReactNode}) {
 const ref=useRef<HTMLDialogElement>(null);
 useEffect(()=>{const dialog=ref.current!;dialog.showModal();return()=>dialog.close();},[]);
 return <dialog ref={ref} className="link-dialog" aria-labelledby="link-dialog-title" onCancel={e=>{e.preventDefault();onClose();}}>
  <div className="dialog-heading"><h2 id="link-dialog-title">{title}</h2><button className="text-button" onClick={onClose} aria-label="Close dialog">Close</button></div>
  {children}
 </dialog>;
}

export function EditLinkDialog({link,onClose,onSaved}:{link:Link;onClose:()=>void;onSaved:()=>void}) {
 const [title,setTitle]=useState(link.title),[destination,setDestination]=useState(link.destination);
 const [busy,setBusy]=useState(false),[error,setError]=useState('');
 async function save(e:React.FormEvent) {
  e.preventDefault();setBusy(true);setError('');
  try {
   const response=await fetch('/api/links?id='+encodeURIComponent(link.id),{method:'PATCH',headers:{'Content-Type':'application/json'},body:JSON.stringify({title,destination})});
   const result=await response.json() as {error?:string};
   if(!response.ok)throw new Error(result.error || 'Could not save changes.');
   onSaved();
  } catch(e){setError(e instanceof Error?e.message:'Could not save changes.');}
  finally{setBusy(false);}
 }
 return <Modal title="Edit link" onClose={()=>{if(!busy)onClose();}}>
  <p>The shared URL <code>/r/{link.id}</code> and its QR code stay the same. Future visits use the new destination.</p>
  {error&&<div className="alert" role="alert">{error}</div>}
  <form onSubmit={save}>
   <label>Link name<input autoFocus required maxLength={100} value={title} onChange={e=>setTitle(e.target.value)}/></label>
   <label>Destination URL<input type="url" required maxLength={2048} value={destination} onChange={e=>setDestination(e.target.value)}/></label>
   <div className="actions"><button disabled={busy}>{busy?'Saving…':'Save changes'}</button><button type="button" className="secondary" disabled={busy} onClick={onClose}>Cancel</button></div>
  </form>
 </Modal>;
}

export function QrDialog({link,onClose}:{link:Link;onClose:()=>void}) {
 const [image,setImage]=useState(''),[url,setUrl]=useState(''),[error,setError]=useState('');
 useEffect(()=>{
  let active=true;
  const target=window.location.origin+'/r/'+link.id;
  setUrl(target);
  import('qrcode').then(qr=>qr.toDataURL(target,{width:1024,margin:4,errorCorrectionLevel:'M'}))
   .then(data=>{if(active)setImage(data);}).catch(()=>{if(active)setError('Could not generate the QR code. Close this dialog and try again.');});
  return()=>{active=false;};
 },[link.id]);
 return <Modal title="Link QR code" onClose={onClose}>
  <p><strong>{link.title}</strong></p>
  {error?<div role="alert" className="alert">{error}</div>:image?<img className="qr-image" src={image} alt={'QR code for '+link.title} width={256} height={256}/>:<p role="status">Generating QR code…</p>}
  <code className="qr-url">{url}</code>
  <p>Generated in your browser. Open the dashboard on your custom domain before downloading. Scan it once before printing.</p>
  {image&&<a className="download-button" href={image} download={link.id+'-qr.png'}>Download PNG</a>}
 </Modal>;
}
