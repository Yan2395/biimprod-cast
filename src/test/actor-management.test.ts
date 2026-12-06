import { describe, expect, it } from 'vitest';
import { emptyIntake, toRecord, toCsv } from '@/features/intake/schema';
import { readableRecord } from '@/features/intake/record-labels';
import { autoMapColumns, rowsToActors } from '@/features/casting/import';
import { initialFilters, matchesFilters } from '@/features/casting/filters';
import { validAtlas, parseAtlas } from '@/features/intake/atlas';
import { invalidFields } from '@/features/intake/validation';
import { calculateBudget } from '@/features/casting/producer/calculations';
import { defaults } from '@/features/casting/producer/calculations';
import { useCastingStore } from '@/features/casting/store';
const photo='data:image/jpeg;base64,/9j/2Q==';
const record=toRecord({...emptyIntake,legalName:'Dana',city:'Almaty',height:'176',weight:'65',dayRate:'125000.5',languages:'English C1, Қазақша',stuntSkills:'Swimming',eyeColor:'Green',travelReady:true,mimicryAtlas:JSON.stringify([{label:'Joy',photo}])});
function actor() { const result=rowsToActors([record],autoMapColumns(Object.keys(record)))[0]; if(!result) throw new Error('Actor missing'); return result; }
describe('Actor management rules',()=>{
 it('intake fees feed the producer budget without losing decimals',()=>{const a={...actor(),status:'shortlist' as const};expect(a.financials?.dayRate).toBe(125000.5);expect(calculateBudget([a],{}, {...defaults,catering:0,wardrobe:0,agencyPct:0,contingencyPct:0}).fees).toBeGreaterThanOrEqual(125000.5);});
 it('fee filters include the exact maximum and reject more expensive actors',()=>{expect(matchesFilters(actor(),{...initialFilters,maxFee:125000.5})).toBe(true);expect(matchesFilters(actor(),{...initialFilters,maxFee:125000})).toBe(false);});
 it('skills filters use the intake skill field',()=>{expect(matchesFilters(actor(),{...initialFilters,skills:'Swimming'})).toBe(true);expect(matchesFilters(actor(),{...initialFilters,skills:'Flying'})).toBe(false);});
 it('language filters use the intake language field',()=>{expect(matchesFilters(actor(),{...initialFilters,languages:'English'})).toBe(true);expect(matchesFilters(actor(),{...initialFilters,languages:'French'})).toBe(false);});
 it('travel readiness comes from intake',()=>{expect(matchesFilters(actor(),{...initialFilters,travelReady:true})).toBe(true);expect(matchesFilters({...actor(),logistics:{cityOfOrigin:'Almaty',readyForExpeditions:false,unavailabilityDates:[]}},{...initialFilters,travelReady:true})).toBe(false);});
 it('atlas filters use the saved expression gallery',()=>{expect(actor().mimicryAtlas?.[0]?.photo).toBe(photo);expect(matchesFilters(actor(),{...initialFilters,hasAtlas:true})).toBe(true);expect(matchesFilters({...actor(),mimicryAtlas:[]},{...initialFilters,hasAtlas:true})).toBe(false);});
 it('exported records round trip through all three languages',()=>{for(const lang of ['en','ru','kk'] as const){const exported=readableRecord(record,lang);expect(Object.keys(exported).some(k=>k.includes('.'))).toBe(false);const result=rowsToActors([exported],autoMapColumns(Object.keys(exported)))[0];expect(result?.fullName).toBe('Dana');expect(result?.height).toBe(176);expect(result?.financials?.dayRate).toBe(125000.5);expect(result?.mimicryAtlas?.[0]?.photo).toBe(photo);expect(toCsv([record],lang)).not.toContain('wardrobe.chest');}});
 it('validates fees rather than accepting negative values',()=>{expect(invalidFields({...emptyIntake,dayRate:'-1'},4)).toContain('dayRate');expect(invalidFields({...emptyIntake,dayRate:'12,5'},4)).not.toContain('dayRate');});
 it('blocks unsafe atlas URLs and preserves valid JPEGs',()=>{expect(validAtlas(JSON.stringify([{label:'Joy',photo}]))).toBe(true);expect(validAtlas(JSON.stringify([{label:'Joy',photo:'javascript:alert(1)'}]))).toBe(false);expect(parseAtlas('broken')).toEqual([]);});
 it('persists user-defined project names with the workspace',()=>{useCastingStore.getState().setPdfConfig({projectTitle:'My Production'});const saved=JSON.parse(localStorage.getItem('casting-director-workspace-v1')??'{}') as {state?:{pdfConfig?:{projectTitle?:string}}};expect(saved.state?.pdfConfig?.projectTitle).toBe('My Production');});
});
