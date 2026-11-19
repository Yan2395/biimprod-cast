import { createServerFn } from "@tanstack/react-start";
import { z } from "zod";
import { requireSupabaseAuth } from "@/integrations/supabase/auth-middleware";
import { budgetSnapshotSchema } from "@/features/casting/producer/budget-snapshot";

export const loadProducerBudget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .handler(async ({ context }) => {
    const { data, error } = await context.supabase.from("producer_budgets").select("snapshot, revision, updated_at").eq("user_id", context.userId).maybeSingle();
    if (error) throw new Error("Не удалось загрузить бюджет. Попробуйте ещё раз.");
    return data ? { snapshot: budgetSnapshotSchema.parse(data.snapshot), revision: data.revision, updatedAt: data.updated_at } : null;
  });

const saveSchema = z.object({ snapshot: budgetSnapshotSchema, revision: z.number().int().min(0) });
export const saveProducerBudget = createServerFn({ method: "POST" })
  .middleware([requireSupabaseAuth])
  .inputValidator((input: unknown) => saveSchema.parse(input))
  .handler(async ({ context, data }) => {
    const row = { user_id: context.userId, snapshot: data.snapshot, revision: data.revision + 1, updated_at: new Date().toISOString() };
    const result = data.revision === 0
      ? await context.supabase.from("producer_budgets").insert(row).select("revision, updated_at").single()
      : await context.supabase.from("producer_budgets").update(row).eq("user_id", context.userId).eq("revision", data.revision).select("revision, updated_at").maybeSingle();
    if (result.error?.code === "23505" || (!result.error && !result.data)) return { conflict: true as const };
    if (result.error || !result.data) throw new Error("Бюджет не сохранён. Проверьте соединение и повторите.");
    return { conflict: false as const, revision: result.data.revision, updatedAt: result.data.updated_at };
  });