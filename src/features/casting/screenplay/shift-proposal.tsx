import { useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { NumericInput } from '@/components/numeric-input';
import { useLocale } from '@/features/localization/locale';
import { useCastingStore } from '../store';
import { useCalc } from '../producer/calculator-store';
import { useBudgetCloud } from '../producer/budget-context';
import type { ActorPlan } from '../producer/calculations';
import { uniqueSceneCount, suggestShifts, type ScenePlan } from './schema';
import { scriptLabel as l } from './labels';

export function SceneShiftProposal({ actorId, plan }: { actorId: string; plan: ActorPlan }) {
  useLocale(); const cloud=useBudgetCloud(); const { roles, assignments, actors }=useCastingStore(); const setPlan=useCalc(s=>s.setPlan);
  const live:ScenePlan['sources']=roles.flatMap(role=>role.scriptScenes&&assignments[role.id]?.[actorId]?[{roleId:role.id,roleName:role.title,importId:role.scriptScenes.importId,sceneNumbers:role.scriptScenes.sceneNumbers}]:[]);
  const stored=plan.screenplay?.sources??[];
  const known=stored.some(source=>roles.some(role=>role.id===source.roleId));
  const sources=live.length||known?live:(!actors.some(a=>a.id===actorId)||stored.length>0?stored:[]);
  const sourceKey=JSON.stringify(sources);const storedKey=JSON.stringify(stored);
  const locked=cloud.status==='loading'||cloud.status==='error'||cloud.status==='conflict';
  useEffect(()=>{
    if(locked||sourceKey===storedKey)return;
    setPlan(actorId,{screenplay:{...plan.screenplay,sources}});
  },[actorId,sourceKey,storedKey,locked,setPlan]);
  if(!sources.length)return null;
  const count=uniqueSceneCount(sources);const norm=plan.screenplay?.scenesPerShift;const suggested=suggestShifts(count,norm);
  return <section className="mt-4 space-y-3 border-t border-border pt-4" aria-label={l('estimate')}>
    <div><h4 className="text-sm font-medium">{l('estimate')}</h4><p className="mt-1 break-words text-xs text-muted-foreground">{sources.map(s=>s.roleName).join(' · ')} · {l('scenes')}: {count}</p></div>
    <label className="block max-w-xs"><span className="field-label">{l('norm')}</span><NumericInput className="field" value={norm} max={10000} onChange={value=>setPlan(actorId,{screenplay:{sources,...(value>0?{scenesPerShift:value}:{})}})} /></label>
    {suggested!==null&&<div className="flex flex-wrap items-center justify-between gap-3"><p className="text-xs">{l('current')}: {plan.shifts} · {l('proposal')}: <strong>{suggested}</strong></p><Button size="sm" variant="outline" disabled={locked} onClick={()=>setPlan(actorId,{shifts:suggested,screenplay:{sources,...(norm===undefined?{}:{scenesPerShift:norm})}})}>{l('apply')}</Button></div>}
    <p className="text-xs leading-relaxed text-muted-foreground">{l('confirmNote')} {plan.costMode==='fixed'?l('fixed'):''}</p>
  </section>;
}
