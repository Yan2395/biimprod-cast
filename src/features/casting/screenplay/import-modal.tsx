import { useRef, useState } from 'react';
import { useServerFn } from '@tanstack/react-start';
import { Link } from '@tanstack/react-router';
import { FileUp, Sparkles } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Modal } from '@/components/casting-dashboard';
import { useLocale } from '@/features/localization/locale';
import { useBudgetCloud } from '../producer/budget-context';
import { useCastingStore } from '../store';
import { analyzeScreenplay } from '@/lib/screenplay.functions';
import { readScriptFile, ScriptReadError } from './read-file';
import { scriptLabel as l } from './labels';
import { screenplayInput, extractedRoleSchema, normalizedRoleName, roleFromExtraction, type ExtractedRole, type ScreenplayResult } from './schema';

type Draft = { role: ExtractedRole; selected: boolean; sceneText: string; ageMin: string; ageMax: string };
export function ScreenplayImportModal({ onClose, onAdded }: { onClose: () => void; onAdded: (id: string) => void }) {
  const { lang } = useLocale(); const cloud = useBudgetCloud(); const run = useServerFn(analyzeScreenplay);
  const roles = useCastingStore(s=>s.roles); const addRoles = useCastingStore(s=>s.addRoles);
  const [text,setText]=useState(''); const [source,setSource]=useState(''); const [busy,setBusy]=useState(false); const [reading,setReading]=useState(false); const [error,setError]=useState('');
  const [result,setResult]=useState<ScreenplayResult|null>(null); const [drafts,setDrafts]=useState<Draft[]>([]);
  const fileInput=useRef<HTMLInputElement>(null); const added=useRef(false);
  const patch=(index:number, update:Partial<Draft>)=>setDrafts(rows=>rows.map((d,i)=>i===index?{...d,...update}:d));
  const analyze=async()=>{
    if(!screenplayInput.safeParse({text,language:lang}).success){setError(l('input'));return;}
    setBusy(true);setError('');
    try { const response=await run({data:{text,language:lang}}); if(response.error){setError(l(response.error==='invalid'?'analysisInvalid':response.error));return;} const value=response.result;
      setResult(value);setDrafts(value.roles.map(role=>({role,selected:!roles.some(r=>normalizedRoleName(r.title)===normalizedRoleName(role.name)),sceneText:role.sceneNumbers.join(', '),ageMin:role.ageMin===null?'':String(role.ageMin),ageMax:role.ageMax===null?'':String(role.ageMax)})));
    } catch { setError(l('unknown')); } finally {setBusy(false);}
  };
  const upload=async(file:File)=>{setReading(true);setError('');try{setText(await readScriptFile(file));setSource(file.name);}catch(e){setError(l(e instanceof ScriptReadError ? e.code==='text'?'tooLong':e.code : 'unreadable'));}finally{setReading(false);}};
  const add=()=>{
    if(!result||added.current)return;
    const selected=drafts.filter(d=>d.selected);if(!selected.length)return;
    const parsed=selected.map(d=>extractedRoleSchema.safeParse({...d.role,ageMin:d.ageMin.trim()?Number(d.ageMin):null,ageMax:d.ageMax.trim()?Number(d.ageMax):null,sceneNumbers:d.sceneText.trim()?d.sceneText.split(',').map(n=>Number(n.trim())):[]}));
    const sceneIds=new Set(result.scenes.map(s=>s.number));
    if(parsed.some(p=>!p.success || p.data.sceneNumbers.some(n=>!sceneIds.has(n)) || (p.data.ageMin!==null && p.data.ageMax!==null && p.data.ageMin>p.data.ageMax))){setError(l('invalid'));return;}
    const importId=crypto.randomUUID();const values=parsed.flatMap(p=>p.success?[roleFromExtraction(p.data,importId,source||l('text'))]:[]);
    added.current=true;const ids=addRoles(values); const first=ids[0]; if(first)onAdded(first);
  };
  return <Modal title={l('title')} onClose={()=>{if(!busy&&!reading)onClose();}} wide><div className="space-y-4 p-4 sm:p-5">
    {!result ? <><div className="flex flex-wrap items-center justify-between gap-3"><Button variant="outline" disabled={busy||reading} onClick={()=>fileInput.current?.click()}><FileUp className="size-4"/>{l('upload')}</Button><span className="break-all text-xs text-muted-foreground">{source}</span><input ref={fileInput} type="file" accept=".txt,.pdf" className="hidden" onChange={e=>{const file=e.target.files?.[0];if(file)void upload(file);e.target.value='';}}/></div>
      <label className="block"><span className="field-label">{l('text')}</span><textarea className="field min-h-72 resize-y" disabled={busy||reading} value={text} onChange={e=>setText(e.target.value)}/></label>
      <div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs text-muted-foreground">{reading?l('reading'):l('creditsNote')}</p>{cloud.userId?<Button disabled={busy||reading||text.trim().length<30} onClick={()=>void analyze()}><Sparkles className="size-4"/>{busy?l('busy'):l('analyze')}</Button>:<Button asChild><Link to="/auth">{l('signIn')}</Link></Button>}</div>{busy&&<p role="status" className="text-sm text-primary">{l('busy')}</p>}</> : <>
      {result.warning&&<p className="border-l-2 border-warning p-3 text-sm text-warning">{result.warning}</p>}
      <div className="flex flex-wrap items-center justify-between gap-3"><label className="flex items-center gap-2 text-sm"><input type="checkbox" checked={drafts.length>0&&drafts.every(d=>d.selected)} onChange={e=>setDrafts(ds=>ds.map(d=>({...d,selected:e.target.checked})))}/>{l('all')}</label><Button variant="outline" onClick={()=>{setResult(null);setError('');}}>{l('back')}</Button></div>
      {!drafts.length&&<p className="py-8 text-center text-muted-foreground">{l('empty')}</p>}
      <div className="space-y-3">{drafts.map((d,index)=><fieldset key={index} className="min-w-0 rounded-lg border border-border bg-card p-4"><legend className="px-2"><label className="flex items-center gap-2 text-sm"><input aria-label={d.role.name} type="checkbox" checked={d.selected} onChange={e=>patch(index,{selected:e.target.checked})}/>{d.role.name} · {l('scenes')}: {new Set(d.sceneText.trim()?d.sceneText.split(',').map(n=>n.trim()):[]).size}</label></legend>
        <div className="grid min-w-0 gap-3 sm:grid-cols-2"><label><span className="field-label">{l('name')}</span><input className="field" maxLength={200} value={d.role.name} onChange={e=>patch(index,{role:{...d.role,name:e.target.value}})}/></label><label><span className="field-label">{l('gender')}</span><select className="field" value={d.role.gender} onChange={e=>{const gender=e.target.value;if(gender==='male'||gender==='female'||gender==='any')patch(index,{role:{...d.role,gender}});}}>{(['male','female','any'] as const).map(g=><option key={g} value={g}>{l(g)}</option>)}</select></label>
        <label><span className="field-label">{l('ageMin')}</span><input className="field" inputMode="numeric" value={d.ageMin} onChange={e=>patch(index,{ageMin:e.target.value})}/></label><label><span className="field-label">{l('ageMax')}</span><input className="field" inputMode="numeric" value={d.ageMax} onChange={e=>patch(index,{ageMax:e.target.value})}/></label>
        <label className="sm:col-span-2"><span className="field-label">{l('description')}</span><textarea className="field min-h-20" maxLength={4000} value={d.role.description} onChange={e=>patch(index,{role:{...d.role,description:e.target.value}})}/></label>
        <label className="sm:col-span-2"><span className="field-label">{l('refs')}</span><input className="field" value={d.sceneText} onChange={e=>patch(index,{sceneText:e.target.value})}/></label></div>
        {d.role.assumptions&&<p className="mt-3 text-xs text-muted-foreground">{l('assumptions')}: {d.role.assumptions}</p>}
        {roles.some(r=>normalizedRoleName(r.title)===normalizedRoleName(d.role.name))&&<p className="mt-3 text-xs text-warning">{l('duplicate')}</p>}
      </fieldset>)}</div>
      <details><summary className="cursor-pointer text-sm">{l('scenes')} · {result.scenes.length}</summary><ol className="mt-3 space-y-2 text-xs text-muted-foreground">{result.scenes.map(s=><li key={s.number}>{s.number}. {s.heading}</li>)}</ol></details>
      <div className="sticky bottom-0 flex justify-end border-t border-border bg-popover py-3"><Button disabled={!drafts.some(d=>d.selected)} onClick={add}>{l('add')} · {drafts.filter(d=>d.selected).length}</Button></div>
    </>}{error&&<p role="alert" className="text-sm text-destructive">{error}</p>}
  </div></Modal>;
}
