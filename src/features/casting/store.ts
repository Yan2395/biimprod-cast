import { create } from "zustand";
import { persist } from "zustand/middleware";
import { demoActors, defaultPdfConfig } from "./data";
import type { ActorProfile, ActorStatus, PdfExportConfig } from "./types";

interface CastingState {
  actors: ActorProfile[];
  selectedIds: string[];
  sourceName: string;
  pdfConfig: PdfExportConfig;
  replaceActors: (actors: ActorProfile[], sourceName: string) => void;
  toggleSelected: (id: string) => void;
  selectShortlist: () => void;
  clearSelected: () => void;
  updateActor: (id: string, patch: Partial<ActorProfile>) => void;
  setStatus: (id: string, status: ActorStatus) => void;
  setPdfConfig: (patch: Partial<PdfExportConfig>) => void;
}

export const useCastingStore = create<CastingState>()(
  persist(
    (set) => ({
      actors: demoActors,
      selectedIds: [],
      sourceName: "Демонстрационная база",
      pdfConfig: defaultPdfConfig,
      replaceActors: (actors, sourceName) => set({ actors, sourceName, selectedIds: [] }),
      toggleSelected: (id) => set((state) => ({ selectedIds: state.selectedIds.includes(id) ? state.selectedIds.filter((item) => item !== id) : [...state.selectedIds, id] })),
      selectShortlist: () => set((state) => ({ selectedIds: state.actors.filter((actor) => actor.status === "shortlist").map((actor) => actor.id) })),
      clearSelected: () => set({ selectedIds: [] }),
      updateActor: (id, patch) => set((state) => ({ actors: state.actors.map((actor) => actor.id === id ? { ...actor, ...patch } : actor) })),
      setStatus: (id, status) => set((state) => ({ actors: state.actors.map((actor) => actor.id === id ? { ...actor, status } : actor) })),
      setPdfConfig: (patch) => set((state) => ({ pdfConfig: { ...state.pdfConfig, ...patch } })),
    }),
    { name: "casting-director-workspace-v1" },
  ),
);
