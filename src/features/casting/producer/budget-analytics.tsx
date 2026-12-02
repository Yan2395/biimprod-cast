import { useMemo, useState } from "react";
import { Button } from "@/components/ui/button";
import { Bar, BarChart, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis, Legend, CartesianGrid } from "recharts";
import { formatKzt } from "../matching";
import { TAX_LABELS, type TaxStatus } from "../types";
import type { calculateBudget } from "./calculations";

type Budget = ReturnType<typeof calculateBudget>;
const COLORS = ["var(--chart-1)", "var(--chart-2)", "var(--chart-3)", "var(--chart-4)", "var(--chart-5)", "var(--primary)", "var(--muted-foreground)"];
const short = (n: number) => n >= 1e6 ? `${(n / 1e6).toFixed(1)} млн` : n >= 1e3 ? `${Math.round(n / 1e3)} тыс` : String(Math.round(n));
const tip = (v: unknown) => formatKzt(Number(Array.isArray(v) ? v[1] - v[0] : v));

function Panel({ title, children, wide }: { title: string; children: React.ReactNode; wide?: boolean }) {
  return <section className={`min-w-0 border-t border-border pt-4 ${wide ? "lg:col-span-2" : ""}`}><h3 className="mb-3 text-sm font-semibold">{title}</h3>{children}</section>;
}

export function BudgetAnalytics({ budget, productionBudget, contingencyPct }: { budget: Budget; productionBudget: number; contingencyPct: number }) {
  const [tax, setTax] = useState<TaxStatus | "all">("all");
  const [focus, setFocus] = useState<string | null>(null);
  const rows = useMemo(() => budget.rows.filter(r => (tax === "all" || (r.a.financials?.taxStatus ?? "self_employed") === tax) && (!focus || r.a.id === focus)), [budget.rows, tax, focus]);
  const k = budget.rows.length ? 1 : 0;
  const perActorWardrobe = k ? budget.wardrobe / budget.rows.length : 0;
  const sum = (f: (r: Budget["rows"][number]) => number) => rows.reduce((t, r) => t + f(r), 0);
  const filtered = tax !== "all" || !!focus;
  const parts: [string, number][] = filtered ? [
    ["Гонорары", sum(r => r.c.fee)], ["Налоги", sum(r => r.c.taxes)], ["Агентство", sum(r => r.c.agency)], ["Логистика", sum(r => r.c.logistics)], ["Питание", sum(r => r.c.catering)], ["Грим и костюм", perActorWardrobe * rows.length],
  ] : [["Гонорары", budget.fees], ["Налоги", budget.taxes], ["Агентство", budget.agency], ["Логистика", budget.logistics], ["Питание", budget.catering], ["Грим и костюм", budget.wardrobe], ["Выкуп прав", budget.buyout]];
  const sub = parts.reduce((t, [, v]) => t + v, 0);
  const total = filtered ? sub * (1 + contingencyPct / 100) : budget.grand;
  const shifts = rows.reduce((t, r) => t + r.plan.shifts + r.plan.nightShifts, 0);
  const pie = parts.filter(([, v]) => v > 0).map(([name, value]) => ({ name, value }));
  const actors = [...rows].sort((a, b) => b.c.total - a.c.total).slice(0, 12).map(r => ({ id: r.a.id, name: r.a.fullName.split(" ").slice(0, 2).join(" "), Гонорар: r.c.fee, Налоги: r.c.taxes, Агентство: r.c.agency, Логистика: r.c.logistics, Питание: r.c.catering, total: r.c.total }));
  let acc = 0;
  const waterfall = [...parts.filter(([, v]) => v > 0), ["Резерв", filtered ? sub * contingencyPct / 100 : budget.contingency] as [string, number]].map(([name, v]) => { const d = { name, range: [acc, acc + v] }; acc += v; return d; });
  waterfall.push({ name: "Итого", range: [0, acc] });
  const share = productionBudget > 0 ? Math.min(100, (budget.grand / productionBudget) * 100) : 0;
  const taxes = Array.from(new Set(budget.rows.map(r => r.a.financials?.taxStatus ?? "self_employed")));
  const axis = { fontSize: 11, fill: "var(--muted-foreground)" };

  if (!budget.rows.length) return <p className="py-8 text-center text-sm text-muted-foreground">Добавьте актёров в шорт-лист или пробы, чтобы увидеть аналитику.</p>;
  return <div className="space-y-4">
    <div className="flex flex-wrap items-center gap-2 text-xs">
      <span className="text-muted-foreground">Срез:</span>
      {(["all", ...taxes] as const).map(t => <Button variant="outline" size="sm" key={t} type="button" aria-pressed={tax === t} onClick={() => { setTax(t); setFocus(null); }} className={`rounded-full border px-3 py-1 ${tax === t ? "border-primary bg-primary text-primary-foreground" : "border-border"}`}>{t === "all" ? "Все" : TAX_LABELS[t]}</Button>)}
      {focus && <Button variant="outline" size="sm" type="button" onClick={() => setFocus(null)} className="rounded-full border border-border px-3 py-1">Сбросить актёра ✕</Button>}
    </div>
    <label className="block text-xs text-muted-foreground">Актёр<select aria-label="Актёр в аналитике" className="field mt-1 w-full sm:max-w-72" value={focus ?? ""} onChange={e => setFocus(e.target.value || null)}><option value="">Все актёры</option>{budget.rows.filter(r => tax === "all" || (r.a.financials?.taxStatus ?? "self_employed") === tax).map(r => <option key={r.a.id} value={r.a.id}>{r.a.fullName}</option>)}</select></label>
    {filtered && <p className="text-xs text-muted-foreground">Итого по выборке · без общего выкупа прав. Остаток — по всему проекту.</p>}
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {([["Итого", formatKzt(total)], ["Актёров", String(rows.length)], ["Средняя смена", formatKzt(shifts ? total / shifts : 0)], [productionBudget ? (productionBudget - budget.grand < 0 ? "Превышение" : "Остаток") : "Бюджет проекта", productionBudget ? formatKzt(Math.abs(productionBudget - budget.grand)) : "не задан"]] as [string, string][]).map(([l, v]) => <div key={l} className="min-w-0 rounded-lg border border-border bg-card p-3"><p className="text-xs text-muted-foreground">{l}</p><p className="mt-1 break-words text-base font-bold tabular-nums">{v}</p></div>)}
    </div>
    {productionBudget > 0 && <div aria-label="Использование бюджета проекта"><div className="flex justify-between text-xs text-muted-foreground"><span>Смета к бюджету проекта</span><span>{((budget.grand / productionBudget) * 100).toFixed(1)}%</span></div><div className="mt-1 h-3 overflow-hidden rounded-full bg-muted"><div className={`h-full ${budget.grand > productionBudget ? "bg-destructive" : "bg-primary"}`} style={{ width: `${share}%` }} /></div></div>}
    <div className="grid gap-4 lg:grid-cols-2">
      <Panel title="Структура расходов"><div className="h-64"><ResponsiveContainer><PieChart><Pie data={pie} dataKey="value" nameKey="name" innerRadius="55%" outerRadius="85%" paddingAngle={2}>{pie.map((p, i) => <Cell key={p.name} fill={COLORS[i % COLORS.length]} />)}</Pie><Tooltip formatter={tip} /><Legend wrapperStyle={{ fontSize: 11 }} /></PieChart></ResponsiveContainer></div></Panel>
      <Panel title="Стоимость по актёрам"><div className="h-64"><ResponsiveContainer><BarChart data={actors} layout="vertical" margin={{ left: 8, right: 8 }}><XAxis type="number" tickFormatter={short} tick={axis} /><YAxis type="category" dataKey="name" width={90} tick={axis} /><Tooltip formatter={tip} /><Bar dataKey="total" name="Итого" radius={[0, 4, 4, 0]} onClick={(d: { id?: string }) => d.id && setFocus(focus === d.id ? null : d.id)} cursor="pointer">{actors.map(a => <Cell key={a.id} fill={focus === a.id ? "var(--chart-2)" : "var(--chart-1)"} />)}</Bar></BarChart></ResponsiveContainer></div></Panel>
      <Panel title="Из чего складывается стоимость актёра" wide><div className="overflow-x-auto"><div className="h-72 min-w-[640px]"><ResponsiveContainer><BarChart data={actors}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" tick={axis} interval={0} angle={-20} textAnchor="end" height={50} /><YAxis tickFormatter={short} tick={axis} width={60} /><Tooltip formatter={tip} /><Legend wrapperStyle={{ fontSize: 11 }} />{["Гонорар", "Налоги", "Агентство", "Логистика", "Питание"].map((key, i) => <Bar key={key} dataKey={key} stackId="a" fill={COLORS[i]} />)}</BarChart></ResponsiveContainer></div></div></Panel>
      <Panel title="Каскад: от гонораров к итогу" wide><div className="overflow-x-auto"><div className="h-72 min-w-[640px]"><ResponsiveContainer><BarChart data={waterfall}><CartesianGrid strokeDasharray="3 3" stroke="var(--border)" /><XAxis dataKey="name" tick={axis} interval={0} angle={-20} textAnchor="end" height={50} /><YAxis tickFormatter={short} tick={axis} width={60} /><Tooltip formatter={tip} /><Bar dataKey="range" name="Сумма">{waterfall.map((w, i) => <Cell key={w.name} fill={w.name === "Итого" ? "var(--primary)" : COLORS[i % 5]} />)}</Bar></BarChart></ResponsiveContainer></div></div></Panel>
    </div>
  </div>;
}
