import { describe, it, expect } from "vitest";
import { emptyIntake, normalizeInstagram, toRecord, RECORD_KEYS } from "@/features/intake/schema";
import { invalidFields, intakeInput } from "@/features/intake/validation";
import { steps } from "@/features/intake/fields";
import { initialFilters, matchesFilters } from "@/features/casting/filters";
import { autoMapColumns, rowsToActors } from "@/features/casting/import";
import { formatKzt } from "@/features/casting/matching";

const form = {...emptyIntake,legalName:"Тест",city:"Алматы",phone:"+77000000000",email:"test@example.com",dateOfBirth:"1990-01-01",height:"180",weight:"75",signature:"data:image/png;base64,dGVzdA==",consent:true};
describe("Intake rules",()=>{
 it("has five steps in all three languages",()=>{expect(steps).toHaveLength(5);expect(steps.flat().every(f=>f.labels.length===3)).toBe(true);});
 it("requires a signature",()=>{expect(invalidFields({...form,signature:""},4)).toContain("signature");});
 it("requires consent",()=>{expect(intakeInput.safeParse({...form,consent:false}).success).toBe(false);expect(intakeInput.safeParse(form).success).toBe(true);});
 it("exports invariant English keys",()=>{const record=toRecord(form);expect(Object.keys(record)).toEqual(RECORD_KEYS);expect(record["fullName"]).toBe("Тест");expect(record["heightCm"]).toBe(180);expect(record["weightKg"]).toBe(75);});
 it("normalizes Instagram profile links",()=>{expect(normalizeInstagram("@casting_test")).toBe("https://instagram.com/casting_test");});
 it("converts imperial units",()=>{const r=toRecord({...form,units:"imperial",height:"5",heightIn:"11",weight:"165"});expect(r["heightCm"]).toBe(180);expect(r["weightKg"]).toBe(75);});
 it("imports intake measurements without losing weight",()=>{const record=toRecord(form);const actors=rowsToActors([record],autoMapColumns(Object.keys(record)));expect(actors[0]?.fullName).toBe("Тест");expect(actors[0]?.height).toBe(180);expect(actors[0]?.weight).toBe(75);});
 it("filters weight only when requested",()=>{const actor=rowsToActors([toRecord(form)],autoMapColumns(RECORD_KEYS))[0];if(!actor)throw new Error("missing actor");expect(matchesFilters(actor,{...initialFilters,minWeight:70,maxWeight:80})).toBe(true);expect(matchesFilters(actor,{...initialFilters,minWeight:80,maxWeight:90})).toBe(false);const {weight:_weight,...unknown}=actor;expect(matchesFilters(unknown,initialFilters)).toBe(true);expect(matchesFilters(unknown,{...initialFilters,minWeight:70})).toBe(false);});
 it("formats all financial totals in tenge",()=>{expect(formatKzt(1500000)).toBe("1 500 000 ₸");});
});