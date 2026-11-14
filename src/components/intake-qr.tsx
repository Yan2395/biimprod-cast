import { useEffect, useState } from 'react';
import QRCode from 'qrcode';
export function IntakeQr({url,label}:{url:string;label:string}) {
 const [qr,setQr]=useState('');useEffect(()=>{let live=true;QRCode.toDataURL(url,{width:180,margin:2}).then(v=>{if(live)setQr(v);}).catch(()=>setQr(''));return()=>{live=false;};},[url]);
 return qr ? <figure className="flex flex-col items-center gap-2"><img src={qr} alt={label} width={180} height={180} className="rounded-lg"/><figcaption className="text-xs text-muted-foreground">{label}</figcaption></figure> : null;
}
