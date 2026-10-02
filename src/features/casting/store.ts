import { create } from "zustand";
import { persist } from "zustand/middleware";
import { demoActors, defaultPdfConfig } from "./data";
import { defaultAssignments, defaultRoles, defaultStages, newId, type CastingRole, type PipelineStage, type RoleAssignments } from "./pipeline";
import type { ActorProfile, ActorStatus, PdfExportConfig } from "./types";

interface CastingState {
  actors: ActorProfile[];
  selectedIds: string[];
  sourceName: string;
  pdfConfig: PdfExportConfig;
  roles: CastingRole[];
  stages: PipelineStage[];
  assignments: RoleAssignments;
  replaceActors: (actors: ActorProfile[], sourceName: string) => void;
  toggleSelected: (id: string) => void;
  selectShortlist: () => void;
  clearSelected: () => void;
  updateActor: (id: string, patch: Partial<ActorProfile>) => void;
  setStatus: (id: string, status: ActorStatus) => void;
  setPdfConfig: (patch: Partial<PdfExportConfig>) => void;
  addRole: (title: string, description: string) => string;
  updateRole: (id: string, patch: Partial<CastingRole>) => void;
  removeRole: (id: string) => void;
  setStages: (stages: PipelineStage[]) => void;
  assign: (roleId: string, actorId: string, stageId: string | null) => void;
}

export const useCastingStore = create<CastingState>()(
  persist(
    (set) => ({
      actors: demoActors,
      selectedIds: [],
      sourceName: "Демонстрационная база",
      pdfConfig: defaultPdfConfig,
      roles: defaultRoles,
      stages: defaultStages,
      assignments: defaultAssignments,
      replaceActors: (actors, sourceName) => set({ actors, sourceName, selectedIds: [], assignments: {} }),
      toggleSelected: (id) => set((state) => ({ selectedIds: state.selectedIds.includes(id) ? state.selectedIds.filter((item) => item !== id) : [...state.selectedIds, id] })),
      selectShortlist: () => set((state) => ({ selectedIds: state.actors.filter((actor) => actor.status === "shortlist").map((actor) => actor.id) })),
      clearSelected: () => set({ selectedIds: [] }),
      updateActor: (id, patch) => set((state) => ({ actors: state.actors.map((actor) => actor.id === id ? { ...actor, ...patch } : actor) })),
      setStatus: (id, status) => set((state) => ({ actors: state.actors.map((actor) => actor.id === id ? { ...actor, status } : actor) })),
      setPdfConfig: (patch) => set((state) => ({ pdfConfig: { ...state.pdfConfig, ...patch } })),
      addRole: (title, description) => { const id = newId("role"); set((s) => ({ roles: [...s.roles, { id, title, description }] })); return id; },
      updateRole: (id, patch) => set((s) => ({ roles: s.roles.map((r) => r.id === id ? { ...r, ...patch } : r) })),
      removeRole: (id) => set((s) => { const { [id]: _removed, ...rest } = s.assignments; return { roles: s.roles.filter((r) => r.id !== id), assignments: rest }; }),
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
    { name: "casting-director-workspace-v1", version: 2, migrate: (persisted) => ({ roles: defaultRoles, stages: defaultStages, assignments: defaultAssignments, ...(persisted as object) }) as never },
  ),
);
