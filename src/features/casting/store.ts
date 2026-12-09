import { useCalc } from "./producer/calculator-store";
import { create } from "zustand";
import { persist } from "zustand/middleware";
import { demoActors, defaultPdfConfig } from "./data";
import { defaultAssignments, defaultRoles, defaultStages, newId, type CastingRole, type PipelineStage, type RoleAssignments } from "./pipeline";
import type { ActorProfile, ActorStatus, PdfExportConfig } from "./types";
import type { ColumnMap } from "./import";
import { fieldLabel } from "@/features/intake/record-labels";

interface CastingState {
  actors: ActorProfile[];
  addActor: (actor: ActorProfile) => void;
  selectedIds: string[];
  sourceName: string;
  pdfConfig: PdfExportConfig;
  roles: CastingRole[];
  stages: PipelineStage[];
  assignments: RoleAssignments;
  pitchingMode: boolean;
  setPitchingMode: (v: boolean) => void;
  pairNotes: Record<string, string>;
  setPairNote: (a: string, b: string, note: string) => void;
  budgetShifts: number;
  setBudgetShifts: (n: number) => void;
  budgetOvertime: number;
  setBudgetOvertime: (n: number) => void;
  lastSheet: { url: string; mapping: ColumnMap } | null;
  setLastSheet: (value: { url: string; mapping: ColumnMap } | null) => void;
  replaceActors: (actors: ActorProfile[], sourceName: string) => void;
  toggleSelected: (id: string) => void;
  selectShortlist: () => void;
  clearSelected: () => void;
  updateActor: (id: string, patch: Partial<ActorProfile>) => void;
  setStatus: (id: string, status: ActorStatus) => void;
  setPdfConfig: (patch: Partial<PdfExportConfig>) => void;
  addRole: (title: string, description: string) => string;
  addRoles: (roles: Omit<CastingRole, "id">[]) => string[];
  updateRole: (id: string, patch: Partial<CastingRole>) => void;
  removeRole: (id: string) => void;
  setStages: (stages: PipelineStage[]) => void;
  assign: (roleId: string, actorId: string, stageId: string | null) => void;
}

export const pairKey = (a: string, b: string) => [a, b].sort().join("|");

export const useCastingStore = create<CastingState>()(
  persist(
    (set) => ({
      actors: demoActors,
      addActor: actor => set(s => ({actors:[...s.actors,actor]})),
      selectedIds: [],
      sourceName: "Демонстрационная база",
      pdfConfig: defaultPdfConfig,
      roles: defaultRoles,
      stages: defaultStages,
      assignments: defaultAssignments,
      lastSheet: null,
      pitchingMode: false,
      setPitchingMode: (pitchingMode) => set({ pitchingMode }),
      pairNotes: {},
      setPairNote: (a, b, note) => set((s) => ({ pairNotes: { ...s.pairNotes, [pairKey(a, b)]: note } })),
      budgetShifts: 10,
      setBudgetShifts: (budgetShifts) => set({ budgetShifts: Math.max(0, budgetShifts) }),
      budgetOvertime: 0,
      setBudgetOvertime: (budgetOvertime) => set({ budgetOvertime: Math.max(0, budgetOvertime) }),
      setLastSheet: (lastSheet) => set({ lastSheet }),
      replaceActors: (actors, sourceName) => set({ actors, sourceName, selectedIds: [], assignments: {} }),
      toggleSelected: (id) => set((state) => ({ selectedIds: state.selectedIds.includes(id) ? state.selectedIds.filter((item) => item !== id) : [...state.selectedIds, id] })),
      selectShortlist: () => set((state) => ({ selectedIds: state.actors.filter((actor) => actor.status === "shortlist").map((actor) => actor.id) })),
      clearSelected: () => set({ selectedIds: [] }),
      updateActor: (id, patch) => set((state) => ({ actors: state.actors.map((actor) => actor.id === id ? { ...actor, ...patch } : actor) })),
      setStatus: (id, status) => set((state) => ({ actors: state.actors.map((actor) => actor.id === id ? { ...actor, status } : actor) })),
      setPdfConfig: (patch) => set((state) => ({ pdfConfig: { ...state.pdfConfig, ...patch } })),
      addRole: (title, description) => { const id = newId("role"); set((s) => ({ roles: [...s.roles, { id, title, description }] })); return id; },
      addRoles: (roles) => { const created = roles.map(role => ({ ...role, id: newId("role") })); set(s => ({ roles: [...s.roles, ...created] })); return created.map(role => role.id); },
      updateRole: (id, patch) => set((s) => ({ roles: s.roles.map((r) => r.id === id ? { ...r, ...patch } : r) })),
      removeRole: (id) => { const calc = useCalc.getState(); for (const [actorId, plan] of Object.entries(calc.plans)) { if (plan.screenplay?.sources.some(source => source.roleId === id)) calc.setPlan(actorId, { screenplay: { ...plan.screenplay, sources: plan.screenplay.sources.filter(source => source.roleId !== id) } }); } set((s) => { const { [id]: _removed, ...rest } = s.assignments; return { roles: s.roles.filter((r) => r.id !== id), assignments: rest }; }); },
      setStages: (stages) => set((s) => {
        const valid = new Set(stages.map((st) => st.id)); const fallback = stages[0]?.id;
        const assignments: RoleAssignments = {};
        for (const [roleId, map] of Object.entries(s.assignments)) { assignments[roleId] = {}; for (const [actorId, stageId] of Object.entries(map)) { const next = valid.has(stageId) ? stageId : fallback; if (next) assignments[roleId][actorId] = next; } }
        return { stages, assignments };
      }),
      assign: (roleId, actorId, stageId) => set((s) => {
        const current = { ...(s.assignments[roleId] ?? {}) };
        if (stageId) current[actorId] = stageId; else delete current[actorId];
        return { assignments: { ...s.assignments, [roleId]: current } };
      }),
    }),
    { name: "casting-director-workspace-v1", version: 5, migrate: (persisted) => { const p = { roles: defaultRoles, stages: defaultStages, assignments: defaultAssignments, lastSheet: null, pitchingMode: false, pairNotes: {}, budgetShifts: 10, budgetOvertime: 0, ...(persisted as object) } as CastingState; const cfg = p.pdfConfig ?? defaultPdfConfig; if (cfg.projectTitle === "Пепел и свет") cfg.projectTitle = ""; return { ...p, actors:p.actors.map(a=>({...a,customFields:Object.fromEntries(Object.entries(a.customFields).map(([key,value])=>[fieldLabel(key),value]))})), pdfConfig: { ...cfg, visibleFields: { ...defaultPdfConfig.visibleFields, ...cfg.visibleFields } } } as never; } },
  ),
);
