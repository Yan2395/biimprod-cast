import { t as tr, useLocale } from '@/features/localization/locale';
import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { LovableMark } from "@lovable.dev/cloud-auth-js/react";
import { lovable } from "@/integrations/lovable";
import { Button } from "@/components/ui/button";
import { useBudgetCloud } from "@/features/casting/producer/budget-context";
import { siteHead } from "@/lib/site";
export const Route = createFileRoute("/auth")({ head: () => siteHead(tr("Вход и сохранение бюджета — Кастинг-директор"), tr("Вход в аккаунт кастинг-директора для сохранения сметы проекта в тенге и восстановления расчётов."), "/auth"), component: Auth });
function Auth() {
  useLocale();
  const { userId, signOut, status } = useBudgetCloud(); const navigate = useNavigate();
  const [busy, setBusy] = useState(false); const [error, setError] = useState("");
  const login = async (provider: "google" | "lovable") => {
    setBusy(true); setError("");
    try { const result = await lovable.auth.signInWithOAuth(provider, { redirect_uri: window.location.origin });
      if (result.error) { setError(tr("Не удалось войти. Попробуйте ещё раз.")); return; }
      if (!result.redirected) await navigate({ to: "/" });
    } catch { setError(tr("Не удалось войти. Проверьте соединение.")); } finally { setBusy(false); }
  };
  return <main className="mx-auto max-w-md px-5 py-12"><Link to="/" className="text-sm text-muted-foreground">{tr("← Рабочая база")}</Link><h1 className="mt-8 text-2xl font-semibold">{tr("Кастинг-директор")}</h1><p className="mt-3 text-sm text-muted-foreground">{userId ? tr("Вы вошли в аккаунт") : tr("Бюджет проекта · вход в аккаунт")}</p>
    <div className="mt-8 flex flex-col gap-3">{userId ? <><Button asChild><Link to="/">{tr("Вернуться к расчётам")}</Link></Button><Button variant="outline" disabled={status === "loading" || status === "saving"} onClick={() => void signOut()}>{tr("Выйти из аккаунта")}</Button></> : <>
      <Button variant="outline" disabled={busy} onClick={() => void login("google")}><svg aria-hidden="true" width="18" height="18" viewBox="0 0 24 24"><path fill="#4285F4" d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"/><path fill="#34A853" d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"/><path fill="#FBBC05" d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"/><path fill="#EA4335" d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"/></svg>{tr("Продолжить с Google")}</Button>
      <Button variant="outline" disabled={busy} onClick={() => void login("lovable")}><LovableMark />{tr("Продолжить с Lovable")}</Button>
    </>}</div>{error && <p role="alert" className="mt-4 text-sm text-destructive">{error}</p>}
  </main>;
}
