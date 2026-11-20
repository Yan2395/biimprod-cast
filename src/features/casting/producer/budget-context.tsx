import { createContext, useContext } from "react";
export interface BudgetCloudState { userId: string | null; status: "local" | "loading" | "saving" | "saved" | "error" | "conflict"; message: string; retry: () => void; signOut: () => Promise<void> }
export const BudgetCloudContext = createContext<BudgetCloudState>({ userId: null, status: "local", message: "", retry: () => {}, signOut: async () => {} });
export const useBudgetCloud = () => useContext(BudgetCloudContext);
