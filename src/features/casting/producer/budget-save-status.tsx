import { t as tr, useLocale } from '@/features/localization/locale';
import { Link } from "@tanstack/react-router";
import { Cloud, LoaderCircle, LogOut, RefreshCw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { useBudgetCloud } from "./budget-context";
export function BudgetSaveStatus() {
  useLocale();
  const { userId, status, message, retry, signOut } = useBudgetCloud();
  return <div className="flex max-w-full flex-wrap items-center gap-2 text-xs text-muted-foreground">
    <span role="status" className="flex items-center gap-1.5">{status === "saving" || status === "loading" ? <LoaderCircle className="size-3.5 animate-spin" /> : <Cloud className="size-3.5" />}
      {status === "local" ? tr("Черновик на устройстве") : status === "loading" ? tr("Загрузка бюджета…") : status === "saving" ? tr("Сохранение…") : status === "saved" ? tr("Сохранено в аккаунте") : tr(message)}
    </span>
    {!userId ? <Button variant="outline" size="sm" asChild><Link to="/auth">{tr("Войти и сохранить")}</Link></Button> : <>
      {(status === "error" || status === "conflict") && <Button size="sm" variant="outline" onClick={retry}><RefreshCw />{status === "conflict" ? tr("Загрузить из аккаунта") : tr("Повторить")}</Button>}
      <Button variant="ghost" size="icon" className="size-8" title={tr("Выйти из аккаунта")} aria-label={tr("Выйти из аккаунта")} disabled={status === "loading" || status === "saving"} onClick={() => void signOut()}><LogOut /></Button>
    </>}
  </div>;
}
