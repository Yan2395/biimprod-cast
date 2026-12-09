import { afterEach, describe, expect, it } from 'vitest';
import { screenplayInput, validateScreenplayResult, roleFromExtraction, uniqueSceneCount, suggestShifts, type ExtractedRole } from '@/features/casting/screenplay/schema';
import { checkScriptText, readScriptFile } from '@/features/casting/screenplay/read-file';
import { useCastingStore } from '@/features/casting/store';
import { useCalc } from '@/features/casting/producer/calculator-store';
import { defaultPlan, defaults, normalizePlan } from '@/features/casting/producer/calculations';
import { makeBudgetSnapshot, budgetSnapshotSchema } from '@/features/casting/producer/budget-snapshot';
import { demoActors } from '@/features/casting/data';
const original = useCastingStore.getState();
afterEach(()=>{useCastingStore.setState(original);useCalc.setState({plans:{},settings:defaults});});
const role:ExtractedRole={name:'Алия',gender:'female',ageMin:null,ageMax:null,description:'Решительная',assumptions:'',sceneNumbers:[1,2,2]};
describe('Screenplay extraction',()=>{
 it('counts unique scene participation instead of repeated references',()=>{
   const result=validateScreenplayResult({scenes:[{number:1,heading:'INT ROOM'},{number:2,heading:'EXT ROAD'}],roles:[role],warning:''});
   expect(result.roles[0]?.sceneNumbers).toEqual([1,2]);
 });
 it('rejects references to scenes absent from the result',()=>{
   expect(()=>validateScreenplayResult({scenes:[{number:1,heading:'INT ROOM'}],roles:[role],warning:''})).toThrow('unknown-scene');
 });
 it('rejects ambiguous duplicate scene identifiers instead of silently undercounting',()=>{
   expect(()=>validateScreenplayResult({scenes:[{number:1,heading:'INT ROOM'},{number:1,heading:'EXT ROAD'}],roles:[],warning:''})).toThrow('duplicate-scene');
 });
 it('keeps unknown ages unset and unknown gender unrestricted',()=>{
   const created=roleFromExtraction({...role,gender:'any'},'import','Scenario');
   expect(created.targetGender).toBe('any');expect(created).not.toHaveProperty('targetAgeRange');
 });
 it('adds only selected extracted roles without changing existing stages or actors',()=>{
   const before=useCastingStore.getState();
   const ids=before.addRoles([roleFromExtraction(role,'import','Scenario')]);
   expect(ids).toHaveLength(1);expect(useCastingStore.getState().roles).toHaveLength(before.roles.length+1);
   expect(useCastingStore.getState().roles.at(-1)?.scriptScenes?.sceneNumbers).toEqual([1,2]);
   expect(useCastingStore.getState().stages).toEqual(before.stages);expect(useCastingStore.getState().actors).toEqual(before.actors);
 });
 it('rejects empty and oversized scenario text rather than truncating',()=>{
   expect(screenplayInput.safeParse({text:'',language:'ru'}).success).toBe(false);
   expect(()=>checkScriptText('a'.repeat(200001))).toThrow('text');
 });
 it('rejects unsupported files and files larger than 10 MB',async()=>{
   await expect(readScriptFile(new File(['x'],'script.docx'))).rejects.toThrow('type');
   await expect(readScriptFile(new File([new Uint8Array(10*1024*1024+1)],'script.txt'))).rejects.toThrow('size');
 });
});
describe('Scene-based shift planning',()=>{
 it('proposes four shifts for eleven scenes at three scenes per shift',()=>{expect(suggestShifts(11,3)).toBe(4);});
 it.each([0,-1,NaN,Infinity])('does not calculate with invalid productivity %s',norm=>{expect(suggestShifts(11,norm)).toBeNull();});
 it('does not calculate without a user-entered norm or scene data',()=>{expect(suggestShifts(11)).toBeNull();expect(suggestShifts(0,3)).toBeNull();});
 it('deduplicates scenes shared by roles but keeps separate imports distinct',()=>{
   const a={roleId:'a',roleName:'Алия',importId:'one',sceneNumbers:[1,2]};
   expect(uniqueSceneCount([a,{...a,roleId:'b',sceneNumbers:[2,3]}])).toBe(3);
   expect(uniqueSceneCount([a,{...a,importId:'two'}])).toBe(4);
 });
 it('restores scene provenance and productivity from a budget snapshot',()=>{
   const actor=demoActors[0];if(!actor)throw new Error('Fixture missing');
   const screenplay={sources:[{roleId:'a',roleName:'Алия',importId:'one',sceneNumbers:[1,2]}],scenesPerShift:3};
   const snapshot=makeBudgetSnapshot([{...actor,status:'shortlist'}],'Scenario',defaults,{[actor.id]:{...defaultPlan,screenplay}});
   const restored=budgetSnapshotSchema.parse(JSON.parse(JSON.stringify(snapshot)));
   expect(normalizePlan(restored.plans[actor.id]).screenplay).toEqual(screenplay);
   expect(normalizePlan(restored.plans[actor.id]).shifts).toBe(10);
 });
 it('removing a role clears its proposal source without changing confirmed shifts',()=>{
   const current=useCastingStore.getState();const id=current.addRole('Алия','');
   useCalc.getState().setPlan('actor',{shifts:4,screenplay:{sources:[{roleId:id,roleName:'Алия',importId:'one',sceneNumbers:[1]}],scenesPerShift:3}});
   useCastingStore.getState().removeRole(id);
   expect(useCalc.getState().plans['actor']?.shifts).toBe(4);
   expect(useCalc.getState().plans['actor']?.screenplay?.sources).toEqual([]);
 });
});