import { useEffect, useRef, useState, type ReactNode } from "react";
import { useServerFn } from "@tanstack/react-start";
import { useMutation, useQueryClient } from "@tanstack/react-query";
import { useRouter } from "@tanstack/react-router";
import { supabase } from "@/integrations/supabase/client";
import { loadProducerBudget, saveProducerBudget } from "@/lib/producer-budget.functions";
import { BudgetCloudContext, type BudgetCloudState } from "./budget-context";
import { useCalc } from "./calculator-store";
import { useCastingStore } from "../store";
import { defaults } from "./calculations";
import { budgetSnapshotSchema, makeBudgetSnapshot, restoreBudgetActors } from "./budget-snapshot";

function snapshot() {
  const calc = useCalc.getState(); const casting = useCastingStore.getState();
  return makeBudgetSnapshot(calc.budgetActors ?? casting.actors, calc.budgetSource ?? casting.sourceName, calc.settings, calc.plans);
}
export function BudgetCloudProvider({ children }: { children: ReactNode }) {
  const router = useRouter(); const queryClient = useQueryClient();
  const load = useServerFn(loadProducerBudget); const save = useServerFn(saveProducerBudget);
  const mutation = useMutation({ mutationFn: save });
  const loadRef = useRef(load); loadRef.current = load;
  const saveRef = useRef(mutation.mutateAsync); saveRef.current = mutation.mutateAsync;
  const [userId, setUserId] = useState<string | null>(null);
  const [status, setStatus] = useState<BudgetCloudState["status"]>("local");
  const [message, setMessage] = useState(""); const [attempt, setAttempt] = useState(0);
  const owner = useRef<string | null>(null);
  useEffect(() => {
    let active = true;
    const identity = (id: string | null) => { if (!active || owner.current === id) return; owner.current = id; setStatus(id ? "loading" : "local"); setUserId(id); };
    const { data } = supabase.auth.onAuthStateChange((event, session) => {
      if (event !== "SIGNED_IN" && event !== "SIGNED_OUT" && event !== "USER_UPDATED") return;
      if (event === "SIGNED_OUT") {
        owner.current = null; queryClient.clear();
        useCalc.setState({ ownerId: null, settings: defaults, plans: {}, budgetActors: [], budgetSource: null });
        setUserId(null); setStatus("local");
      } else identity(session?.user.id ?? null);
      void router.invalidate();
      if (event !== "SIGNED_OUT") void queryClient.invalidateQueries();
    });
    void supabase.auth.getUser().then(({ data }) => { if (active) {
      if (!data.user && useCalc.getState().ownerId) useCalc.setState({ ownerId: null, settings: defaults, plans: {}, budgetActors: [], budgetSource: null });
      identity(data.user?.id ?? null);
    } });
    return () => { active = false; data.subscription.unsubscribe(); };
  }, [queryClient, router]);

  useEffect(() => {
    if (!userId) return;
    let active = true, ready = false, busy = false, blocked = false;
    let revision = 0, saved = "", timer: ReturnType<typeof setTimeout> | undefined;
    const key = `producer-budget-draft:${userId}`;
    const current = () => active && owner.current === userId;
    const draft = () => { const value = snapshot(); localStorage.setItem(key, JSON.stringify({ snapshot: value, revision, dirty: JSON.stringify(value) !== saved })); return value; };
    const queue = () => {
      if (!current() || !ready || blocked) return;
      draft(); setStatus("saving"); clearTimeout(timer);
      timer = setTimeout(() => { void flush(); }, 700);
    };
    const flush = async () => {
      if (!current() || busy || blocked || !ready) return;
      const value = draft(); const serialized = JSON.stringify(value);
      if (serialized === saved) { setStatus("saved"); return; }
      busy = true;
      try {
        const result = await saveRef.current({ data: { snapshot: value, revision } });
        if (!current()) return;
        if (result.conflict) { blocked = true; setStatus("conflict"); setMessage("Бюджет изменён на другом устройстве. Местный черновик сохранён отдельно."); return; }
        revision = result.revision; saved = serialized; draft();
        if (JSON.stringify(snapshot()) === saved) setStatus("saved"); else queue();
      } catch { if (current()) { blocked = true; setStatus("error"); setMessage("Не удалось сохранить. Черновик на устройстве; повторите при восстановлении связи."); } }
      finally { busy = false; }
    };
    const unsubCalc = useCalc.subscribe(queue);
    const unsubCasting = useCastingStore.subscribe((next, previous) => {
      if (next.actors === previous.actors && next.sourceName === previous.sourceName) return;
      if (!ready || !current()) return;
      const restored = useCalc.getState().budgetActors;
      if (restored && next.sourceName === previous.sourceName) {
        // Only matching financial/status changes affect restored budget rows; unrelated profile edits do not replace the saved roster.
        const updated = restored.map(a => {
          const changed = next.actors.find(n => n.id === a.id);
          const before = previous.actors.find(n => n.id === a.id);
          return changed && before && (changed.status !== before.status || changed.financials !== before.financials || changed.logistics !== before.logistics)
            ? { ...a, status: changed.status, ...(changed.financials ? { financials: changed.financials } : {}), ...(changed.logistics ? { logistics: changed.logistics } : {}) } : a;
        });
        const known = new Set(updated.map(a=>a.id));
        const added = next.actors.filter(a=>!known.has(a.id) && (a.status === "shortlist" || a.status === "audition") && previous.actors.find(p=>p.id===a.id)?.status !== a.status);
        useCalc.setState({ budgetActors: [...updated,...added] });
      } else useCalc.setState({ budgetActors: null, budgetSource: null });
      queue();
    });
    setStatus("loading"); setMessage("");
    void loadRef.current().then(remote => {
      if (!current()) return;
      revision = remote?.revision ?? 0;
      let cached: { snapshot: ReturnType<typeof snapshot>; revision: number; dirty: boolean } | null = null;
      try { const text = localStorage.getItem(key); if (text) { const parsed = JSON.parse(text); cached = { snapshot: budgetSnapshotSchema.parse(parsed.snapshot), revision: parsed.revision, dirty: parsed.dirty === true }; } } catch { /* Invalid drafts cannot replace Cloud data. */ }
      const restore = cached?.dirty && cached.revision === revision ? cached.snapshot : remote?.snapshot;
      if (restore) {
        useCalc.setState({ ownerId: userId, settings: restore.settings, plans: restore.plans, budgetActors: restoreBudgetActors(restore), budgetSource: restore.sourceName });
        const local = useCastingStore.getState();
        if (restore.actors.length > 0 && restore.actors.every(a => local.actors.some(l => l.id === a.id))) {
          const restored = new Map(restore.actors.map(a => [a.id, a]));
          useCastingStore.setState({ actors: local.actors.map(a => { const found = restored.get(a.id); return found ? { ...a, status: found.status, financials: found.financials } : (a.status === "shortlist" || a.status === "audition") ? { ...a, status: "new" } : a; }) });
          useCalc.setState({ budgetActors: null, budgetSource: null });
        }
      } else {
        const calc = useCalc.getState();
        if (calc.ownerId && calc.ownerId !== userId) useCalc.setState({ settings: defaults, plans: {}, budgetActors: [], budgetSource: null });
        useCalc.setState({ ownerId: userId });
      }
      saved = remote ? JSON.stringify(remote.snapshot) : "";
      ready = true;
      if (cached?.dirty && cached.revision !== revision) {
        localStorage.setItem(`${key}:conflict`, JSON.stringify(cached));
        setMessage("Загружена версия из аккаунта; более ранний черновик сохранён отдельно на устройстве.");
      }
      queue();
    }).catch(() => { if (current()) { setStatus("error"); setMessage("Не удалось загрузить бюджет. Повторите попытку; местные расчёты не изменены."); } });
    const online = () => { if (blocked || !ready) setAttempt(n => n + 1); else queue(); };
    window.addEventListener("online", online);
    return () => { active = false; clearTimeout(timer); unsubCalc(); unsubCasting(); window.removeEventListener("online", online); };
  }, [userId, attempt]);

  const signOut = async () => {
    if (status === "saving" || status === "loading") return;
    await queryClient.cancelQueries(); queryClient.clear();
    await supabase.auth.signOut();
    await router.navigate({ to: "/auth", replace: true });
  };
  return <BudgetCloudContext.Provider value={{ userId, status, message, retry: () => setAttempt(n => n + 1), signOut }}>{children}</BudgetCloudContext.Provider>;
}
