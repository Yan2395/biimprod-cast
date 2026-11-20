import { Link } from "@tanstack/react-router";
import { Cloud, LoaderCircle, LogOut, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBudgetCloud } from "./budget-context";
export function BudgetSaveStatus() {
  const { userId, status, message, retry, signOut } = useBudgetCloud();
  return <div className="flex max-w-full flex-wrap items-center gap-2 text-xs text-muted-foreground">
    <span role="status" className="flex items-center gap-1.5">{status === "saving" || status === "loading" ? <LoaderCircle className="size-3.5 animate-spin" /> : <Cloud className="size-3.5" />}
      {status === "local" ? "Черновик на устройстве" : status === "loading" ? "Загрузка бюджета…" : status === "saving" ? "Сохранение…" : status === "saved" ? "Сохранено в аккаунте" : message}
    </span>
    {!userId ? <Button variant="outline" size="sm" asChild><Link to="/auth">Войти и сохранить</Link></Button> : <>
      {(status === "error" || status === "conflict") && <Button size="sm" variant="outline" onClick={retry}><RefreshCw />{status === "conflict" ? "Загрузить из аккаунта" : "Повторить"}</Button>}
      <Button variant="ghost" size="icon" className="size-8" title="Выйти из аккаунта" aria-label="Выйти из аккаунта" disabled={status === "loading" || status === "saving"} onClick={() => void signOut()}><LogOut /></Button>
    </>}
  </div>;
}
