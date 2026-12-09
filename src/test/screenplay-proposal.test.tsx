import { afterEach, expect, it } from 'vitest';
import { cleanup, fireEvent, render, screen } from '@testing-library/react';
import { SceneShiftProposal } from '@/features/casting/screenplay/shift-proposal';
import { useCastingStore } from '@/features/casting/store';
import { useCalc } from '@/features/casting/producer/calculator-store';
import { defaultPlan, actorCost, defaults } from '@/features/casting/producer/calculations';
import { useLocale } from '@/features/localization/locale';
const initial=useCastingStore.getState();
afterEach(()=>{cleanup();useCastingStore.setState(initial);useCalc.setState({plans:{},settings:defaults});});
it('changes only daytime shifts after explicit confirmation, preserving fixed fees',()=>{
 const actor=initial.actors[0];if(!actor)throw new Error('Fixture missing');useLocale.setState({lang:'ru'});
 useCastingStore.setState({roles:[{id:'r',title:'Алия',description:'',scriptScenes:{importId:'s',label:'Scenario',sceneNumbers:Array.from({length:11},(_,i)=>i+1)}}],assignments:{r:{[actor.id]:'applied'}}});
 const starting={...defaultPlan,nightShifts:2,prepDays:3,costMode:'fixed' as const,manualFee:2000000};
 useCalc.getState().setPlan(actor.id,starting);
 const actorId=actor.id;
 function Connected(){const plan=useCalc(s=>s.plans[actorId]);return plan?<SceneShiftProposal actorId={actorId} plan={plan}/>:null;}
 render(<Connected/>);
 expect(screen.getByLabelText('Сцен за смену')).toHaveValue('');
 fireEvent.change(screen.getByLabelText('Сцен за смену'),{target:{value:'3'}});
 expect(useCalc.getState().plans[actor.id]?.shifts).toBe(10);
 fireEvent.click(screen.getByRole('button',{name:'Применить смены'}));
 const applied=useCalc.getState().plans[actor.id];if(!applied)throw new Error('Plan missing');
 expect(applied.shifts).toBe(4);expect(applied.nightShifts).toBe(2);expect(applied.prepDays).toBe(3);
 expect(actorCost(actor,applied,defaults).fee).toBe(2000000);
 fireEvent.change(screen.getByLabelText('Сцен за смену'),{target:{value:'5'}});
 expect(useCalc.getState().plans[actor.id]?.shifts).toBe(4);
});