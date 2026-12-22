import { formatAge, candidateLabel } from "@/features/localization/plurals";
import { t as tr } from "@/features/localization/locale";
import { choose, useLocale } from "@/features/localization/locale";
import { LanguageControl } from "@/features/localization/language-control";
import { ProjectIdentity } from "@/features/casting/project-identity";
import { AyanexMark } from "./ayanex-mark";
import { ProfileEditor } from "@/features/casting/profile-editor";
import { MimicryAtlas } from "@/features/intake/mimicry-atlas";
import { NumericInput } from "./numeric-input";
import { Link } from "@tanstack/react-router";
import { Button } from "@/components/ui/button";
import { Modal } from "./casting-modal";
export { Modal } from "./casting-modal";
import { ActorPhoto } from "@/features/casting/actor-photo";
import { profileFields } from "@/features/casting/profile-fields";
import { PhotoField } from "@/features/intake/photo-field";
import { Slider } from "@/components/ui/slider";
import { SiteFooter } from "./site-footer";
import { IntakeQr } from "./intake-qr";
import { SITE_ORIGIN } from "@/lib/site";
import { initialFilters, matchesFilters } from "@/features/casting/filters";
import { useMemo, useRef, useState, type ChangeEvent, import { useEffect, useMemo, useRef, useState, type ChangeEvent, type Dispatch, type DragEvent, type SetStateAction } from "react";
import QRCode from "qrcode";

import {
  Columns3,
  Download,
  FileSpreadsheet,
  KanbanSquare,
  Sparkles,
  Filter,
  Grid2X2,
  List,
  Library,
  RefreshCw,
  Eye,
  EyeOff,
  Users,
  HeartHandshake,
  Play,
  Search,
  Star,
  Upload,
  UserRound,
  X,
  Clapperboard,
  Shield,
  UploadCloud,
  ZoomIn,
  FileText,
} from "lucide-react";
import {
  autoMapColumns,
  fetchGoogleSheet,
  parseActorFile,
  rowsToActors,
  type ColumnMap,
} from "@/features/casting/import";
import { DigitalShelf } from "@/features/casting/shelf/digital-shelf";
import { BookDossierModal } from "@/features/casting/shelf/book-dossier-modal";
import { AiMatchModal, CompareModal, PipelineModal } from "./casting-workflow";
import { CharacterBreakdown } from "@/features/casting/breakdown/character-breakdown";
import { ChemistryBoard } from "@/features/casting/chemistry/chemistry-board";
import { LogisticsPanel } from "@/features/casting/logistics/logistics-panel";
import {
  ProducerCalculator,
  ProducerBudgetSummary,
  CalculatorIcon,
} from "@/features/casting/producer/producer-calculator";
import { useProducerBudget } from "@/features/casting/producer/use-producer-budget";
import { useCalc } from "@/features/casting/producer/calculator-store";
import { useBudgetCloud } from "@/features/casting/producer/budget-context";
import {
  createBudgetReport,
  budgetAttachmentLabel,
  budgetUnavailableLabel,
  budgetWarningLabel,
} from "@/features/casting/producer/budget-report";
import { BudgetPdfPreview } from "@/features/casting/budget-pdf-preview";
import { exportCastingPdf } from "@/features/casting/pdf";
import { useCastingStore } from "@/features/casting/store";
import { BottomNav, type NavSection } from "./bottom-nav";
import {
  STATUS_LABELS,
  type ActorGender,
  type ActorProfile,
  type ActorStatus,
  type Filters,
  type SortMode,
  type ViewMode,
} from "@/features/casting/types";

const statuses = Object.keys(STATUS_LABELS) as ActorStatus[];

function Toggle({ checked, onChange, label }: { checked: boolean; onChange: (value: boolean) => void; label: string }) {
  useLocale();
  return (
    <label className="flex cursor-pointer items-center justify-between gap-4 py-1.5 text-sm">
      <span>{tr(label)}</span>
      <input
        type="checkbox"
        checked={checked}
        onChange={(event) => onChange(event.target.checked)}
        className="size-4 accent-primary"
      />
    </label>
  );
}

export function ActorImage({ actor, className = "" }: { actor: ActorProfile; className?: string }) {
  useLocale();
  return <ActorPhoto src={actor.primaryPhotoUrl} name={actor.fullName} className={className} />;
}

function ActorCard({ actor, selected, onOpen }: { actor: ActorProfile; selected: boolean; onOpen: () => void }) {
  useLocale();
  const { toggleSelected, setStatus, updateActor } = useCastingStore();
  return (
    <article
      className={`group relative overflow-hidden rounded-xl border bg-card transition ${selected ? "border-primary shadow-glow" : "border-border hover:border-border-strong"}`}
    >
      <div className="relative aspect-[4/5]">
        <ActorImage actor={actor} className="h-full" />
        <label className="absolute left-2 top-2 grid size-8 cursor-pointer place-items-center rounded-lg bg-background/80 backdrop-blur">
          <input
            aria-label={`${tr("Выбрать ")}${actor.fullName}`}
            type="checkbox"
            checked={selected}
            onChange={() => toggleSelected(actor.id)}
            className="size-4 accent-primary"
          />
        </label>
        <Button
          variant="ghost"
          onClick={onOpen}
          className="absolute inset-x-3 bottom-3 flex items-center justify-center gap-2 rounded-lg bg-background/85 px-3 py-2 text-xs font-medium opacity-100 backdrop-blur sm:opacity-0 sm:transition sm:group-hover:opacity-100"
        >
          <UserRound className="size-4" />
          {tr("Открыть профиль")}
        </Button>
      </div>
      <div className="p-3">
        <h3 className="font-display text-[13px] font-medium leading-tight">{actor.fullName}</h3>
        <p className="mt-1 text-xs text-muted-foreground">
          {formatAge(actor.age)} · {actor.location} · {actor.height} {tr("см")}
        </p>
        <div className="mt-3 flex items-center justify-between gap-2">
          <Button
            variant="ghost"
            title={tr("Изменить рейтинг")}
            className="flex items-center gap-1 text-xs font-semibold text-rating"
            onClick={() =>
              updateActor(actor.id, { rating: actor.rating >= 5 ? 0 : Math.round((actor.rating + 0.5) * 10) / 10 })
            }
          >
            <Star className="size-3.5 fill-current" /> {actor.rating.toFixed(1)}
          </Button>
          <select
            aria-label={`${tr("Статус: ")}${actor.fullName}`}
            value={actor.status}
            onChange={(event) => setStatus(actor.id, event.target.value as ActorStatus)}
            className={`status status-${actor.status}`}
          >
            {statuses.map((status) => (
              <option key={status} value={status}>
                {tr(STATUS_LABELS[status])}
              </option>
            ))}
          </select>
        </div>
      </div>
    </article>
  );
}

function FiltersPanel({ filters, setFilters }: { filters: Filters; setFilters: Dispatch<SetStateAction<Filters>> }) {
  useLocale();
  const toggleArray = <T,>(values: T[], value: T) =>
    values.includes(value) ? values.filter((item) => item !== value) : [...values, value];
  return (
    <div className="space-y-5">
      <div>
        <label className="field-label">{tr("Поиск")}</label>
        <div className="relative">
          <Search className="absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
          <input
            value={filters.search}
            onChange={(event) => setFilters((f) => ({ ...f, search: event.target.value }))}
            className="field pl-9"
            placeholder={tr("Имя, образование, навыки")}
            maxLength={100}
          />
        </div>
      </div>
      <div>
        <span className="field-label">{tr("Пол")}</span>
        <div className="flex flex-wrap gap-2">
          {(
            [
              ["male", tr("Мужской")],
              ["female", tr("Женский")],
              ["other", tr("Другой")],
            ] as [ActorGender, string][]
          ).map(([value, label]) => (
            <Button
              variant="ghost"
              key={value}
              onClick={() => setFilters((f) => ({ ...f, genders: toggleArray(f.genders, value) }))}
              className={`chip ${filters.genders.includes(value) ? "chip-active" : ""}`}
            >
              {tr(label)}
            </Button>
          ))}
        </div>
      </div>
      <div className="space-y-6">
        {(
          [
            { label: tr("Возраст"), unit: tr("лет"), min: 0, max: 100, lo: "minAge", hi: "maxAge" },
            { label: tr("Рост"), unit: tr("см"), min: 100, max: 230, lo: "minHeight", hi: "maxHeight" },
            { label: tr("Вес"), unit: tr("кг"), min: 0, max: 250, lo: "minWeight", hi: "maxWeight" },
          ] as const
        ).map((r) => (
          <div key={r.lo}>
            <div className="mb-3 flex justify-between text-xs">
              <span>{tr(r.label)}</span>
              <strong>
                {filters[r.lo]}–{filters[r.hi]} {r.unit}
              </strong>
            </div>
            <Slider
              aria-label={r.label}
              min={r.min}
              max={r.max}
              step={1}
              value={[filters[r.lo], filters[r.hi]]}
              onValueChange={(v) => {
                const [lo, hi] = v;
                if (lo === undefined || hi === undefined) return;
                setFilters((f) => ({ ...f, [r.lo]: lo, [r.hi]: hi }));
              }}
            />
          </div>
        ))}
      </div>
      <div>
        <span className="field-label">{tr("Статус")}</span>
        <div className="flex flex-wrap gap-2">
          {statuses.map((status) => (
            <Button
              variant="ghost"
              key={status}
              onClick={() => setFilters((f) => ({ ...f, statuses: toggleArray(f.statuses, status) }))}
              className={`chip ${filters.statuses.includes(status) ? "chip-active" : ""}`}
            >
              {tr(STATUS_LABELS[status])}
            </Button>
          ))}
        </div>
      </div>
      <div className="space-y-3">
        {(
          [
            ["location", "City", tr("Город"), tr("Қала")],
            ["skills", "Skills", tr("Навыки"), tr("Дағдылар")],
            ["languages", "Languages", tr("Языки"), tr("Тілдер")],
            ["eyeColor", "Eye color", tr("Цвет глаз"), tr("Көз түсі")],
            ["hairColor", "Hair color", tr("Цвет волос"), tr("Шаш түсі")],
          ] as const
        ).map(([key, en, ru, kk]) => (
          <label key={key}>
            <span className="field-label">{choose(en, ru, kk)}</span>
            <input
              className="field"
              maxLength={100}
              value={filters[key] ?? ""}
              onChange={(e) => setFilters((f) => ({ ...f, [key]: e.target.value }))}
            />
          </label>
        ))}
        <label>
          <span className="field-label">
            {choose("Maximum fee, ₸ / shift", "Максимальный гонорар, ₸ / смена", "Ең жоғары гонорар, ₸ / ауысым")}
          </span>
          <NumericInput
            aria-label={choose("Maximum actor fee", "Максимальный гонорар актёра", "Ең жоғары актёр гонорары")}
            value={filters.maxFee}
            onChange={(maxFee) => setFilters((f) => ({ ...f, maxFee }))}
            onBlur={(e) => {
              if (!e.target.value.trim())
                setFilters((f) => {
                  const { maxFee, ...rest } = f;
                  return rest;
                });
            }}
          />
        </label>
        <Toggle
          checked={Boolean(filters.travelReady)}
          onChange={(travelReady) => setFilters((f) => ({ ...f, travelReady }))}
          label={choose("Available to travel", "Готовность к экспедициям", "Іссапарға дайын")}
        />
        <Toggle
          checked={Boolean(filters.hasAtlas)}
          onChange={(hasAtlas) => setFilters((f) => ({ ...f, hasAtlas }))}
          label={choose("Has mimicry atlas", "С атласом мимики", "Мимика атласы бар")}
        />
      </div>
      <Toggle
        checked={filters.hasVideo}
        onChange={(hasVideo) => setFilters((f) => ({ ...f, hasVideo }))}
        label={tr("Только с видеовизиткой")}
      />
      <Button variant="ghost" className="secondary-button w-full" onClick={() => setFilters(initialFilters)}>
        {tr("Сбросить фильтры")}
      </Button>
    </div>
  );
}

function ImportModal({ onClose }: { onClose: () => void }) {
  useLocale();
  const replaceActors = useCastingStore((s) => s.replaceActors);
  const inputRef = useRef<HTMLInputElement>(null);
  const [rows, setRows] = useState<Record<string, unknown>[]>([]);
  const [mapping, setMapping] = useState<ColumnMap>({});
  const [source, setSource] = useState("");
  const [sheetUrl, setSheetUrl] = useState("");
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const headers = useMemo(() => (rows[0] ? Object.keys(rows[0]) : []), [rows]);
  const acceptRows = (data: Record<string, unknown>[], name: string) => {
    if (!data.length) throw new Error(tr("В источнике нет строк с данными."));
    setRows(data);
    setMapping(autoMapColumns(Object.keys(data[0] ?? {})));
    setSource(name);
  };
  const loadFile = async (file: File) => {
    setBusy(true);
    setError("");
    try {
      acceptRows(await parseActorFile(file), file.name);
    } catch (e) {
      setError(e instanceof Error ? e.message : tr("Не удалось прочитать файл."));
    } finally {
      setBusy(false);
    }
  };
  const importNow = () => {
    if (!mapping.fullName) {
      setError(tr("Укажите колонку с именем актёра."));
      return;
    }
    replaceActors(rowsToActors(rows, mapping), source);
    useCastingStore
      .getState()
      .setLastSheet(sheetUrl && !/\.(csv|xlsx?|xls)$/i.test(source) ? { url: sheetUrl, mapping } : null);
    onClose();
  };
  const handleFileInput = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (file) void loadFile(file);
  };
  const handleDrop = (event: DragEvent<HTMLDivElement>) => {
    event.preventDefault();
    const file = event.dataTransfer.files[0];
    if (file) void loadFile(file);
  };
  return (
    <Modal title={tr("Импорт базы актёров")} onClose={onClose}>
      <div className="space-y-5 p-5">
        {!rows.length ? (
          <>
            <div
              onDragOver={(e) => e.preventDefault()}
              onDrop={handleDrop}
              className="rounded-xl border border-dashed border-border-strong p-8 text-center"
            >
              <Upload className="mx-auto size-8 text-primary" />
              <p className="mt-3 font-medium">{tr("Перетащите CSV, XLSX или XLS")}</p>
              <p className="mt-1 text-xs text-muted-foreground">{tr("До 15 МБ, первая строка — названия колонок")}</p>
              <input
                ref={inputRef}
                type="file"
                className="hidden"
                accept=".csv,.xlsx,.xls"
                onChange={handleFileInput}
              />
              <Button variant="ghost" onClick={() => inputRef.current?.click()} className="primary-button mt-4">
                {tr("Выбрать файл")}
              </Button>
            </div>
            <div className="relative flex items-center">
              <span className="h-px flex-1 bg-border" />
              <span className="px-3 text-xs text-muted-foreground">{tr("или публичная Google Таблица")}</span>
              <span className="h-px flex-1 bg-border" />
            </div>
            <div className="flex gap-2">
              <input
                className="field"
                placeholder="https://docs.google.com/spreadsheets/d/…"
                value={sheetUrl}
                onChange={(e) => setSheetUrl(e.target.value)}
              />
              <Button
                variant="ghost"
                disabled={busy}
                className="secondary-button shrink-0"
                onClick={async () => {
                  setBusy(true);
                  setError("");
                  try {
                    acceptRows(await fetchGoogleSheet(sheetUrl), tr("Google Таблица"));
                  } catch (e) {
                    setError(e instanceof Error ? e.message : tr("Не удалось загрузить таблицу."));
                  } finally {
                    setBusy(false);
                  }
                }}
              >
                {tr("Загрузить")}
              </Button>
            </div>
          </>
        ) : (
          <>
            <p className="text-sm text-muted-foreground">
              {tr("Проверьте найденные соответствия. Имя обязательно, остальные поля можно оставить пустыми.")}
            </p>
            <div className="grid gap-3 sm:grid-cols-2">
              {(
                [
                  "fullName",
                  "gender",
                  "age",
                  "height",
                  "weight",
                  "location",
                  "primaryPhotoUrl",
                  "videoShowreelUrl",
                  "contacts",
                ] as const
              ).map((field) => (
                <label key={field}>
                  <span className="field-label">
                    {
                      {
                        fullName: tr("Имя актёра *"),
                        gender: tr("Пол"),
                        age: tr("Возраст"),
                        height: tr("Рост"),
                        weight: tr("Вес"),
                        location: tr("Город"),
                        primaryPhotoUrl: tr("Главное фото"),
                        videoShowreelUrl: tr("Видеовизитка"),
                        contacts: tr("Контакты"),
                      }[field]
                    }
                  </span>
                  <select
                    className="field"
                    value={mapping[field] ?? ""}
                    onChange={(e) =>
                      setMapping((m) => {
                        const next = { ...m };
                        if (e.target.value) next[field] = e.target.value;
                        else delete next[field];
                        return next;
                      })
                    }
                  >
                    <option value="">{tr("Не импортировать")}</option>
                    {headers.map((header) => (
                      <option key={header} value={header}>
                        {header}
                      </option>
                    ))}
                  </select>
                </label>
              ))}
            </div>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table className="w-full text-left text-xs">
                <thead className="bg-muted/40">
                  <tr>
                    {headers.slice(0, 5).map((h) => (
                      <th key={h} className="p-2 font-medium">
                        {h}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.slice(0, 3).map((row, i) => (
                    <tr key={i} className="border-t border-border">
                      {headers.slice(0, 5).map((h) => (
                        <td key={h} className="max-w-32 truncate p-2 text-muted-foreground">
                          {String(row[h] ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="flex justify-end gap-2">
              <Button variant="ghost" className="secondary-button" onClick={() => setRows([])}>
                {tr("Назад")}
              </Button>
              <Button variant="ghost" className="primary-button" onClick={importNow}>
                {tr("Импортировать")}
                {rows.length}
              </Button>
            </div>
          </>
        )}
        {busy && <p className="text-sm text-primary">{tr("Загрузка данных…")}</p>}
        {error && (
          <p role="alert" className="rounded-lg bg-destructive/15 p-3 text-sm text-destructive">
            {error}
          </p>
        )}
      </div>
    </Modal>
  );
}
function MiniQr({ url, size }: { url: string; size: number }) {
  const [src, setSrc] = useState("");
  useEffect(() => {
    let live = true;
    QRCode.toDataURL(url, { margin: 1, width: size * 3 })
      .then((v) => { if (live) setSrc(v); })
      .catch(() => setSrc(""));
    return () => { live = false; };
  }, [url, size]);
  return src ? <img src={src} alt="QR" width={size} height={size} className="rounded bg-white p-0.5" /> : null;
}

function PdfModal({ onClose }: { onClose: () => void }) {
  useLocale();
  const store = useCastingStore();
  const { actors, selectedIds, pdfConfig, setPdfConfig, roles } = store;

  const selected = useMemo(() => {
    const checked = actors.filter((a) => selectedIds.includes(a.id));
    return checked.length > 0 ? checked : actors.slice(0, 12);
  }, [actors, selectedIds]);

  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const [zoom] = useState(100);
  const [currentPage, setCurrentPage] = useState(1);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const budget = useProducerBudget();
  const settings = useCalc((s) => s.settings);
  const cloud = useBudgetCloud();
  const [includeBudget, setIncludeBudget] = useState(false);
  const available =
    budget.rows.length > 0 && cloud.status !== "loading" && cloud.status !== "error" && cloud.status !== "conflict";
  const report = includeBudget && available ? createBudgetReport(budget, settings) : undefined;

  const visible = pdfConfig.visibleFields;
  const patchVisible = (patch: Partial<typeof visible>) => setPdfConfig({ visibleFields: { ...visible, ...patch } });

  const [logoName, setLogoName] = useState(() => (pdfConfig.logoUrl ? "custom_logo.png" : ""));
  const [logoSize, setLogoSize] = useState(() => (pdfConfig.logoUrl ? "Ready" : ""));

  const handleLogoUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === "string") {
        setPdfConfig({ logoUrl: reader.result });
        setLogoName(file.name);
        setLogoSize(`${Math.round(file.size / 1024)} KB`);
      }
    };
    reader.readAsDataURL(file);
  };

  const clearLogo = () => {
    setPdfConfig({ logoUrl: "" });
    setLogoName("");
    setLogoSize("");
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const perPage =
    pdfConfig.layoutTemplate === "hero_single" ? 1 : pdfConfig.layoutTemplate === "compact_table" ? 12 : 4;
  const totalPages = Math.max(1, Math.ceil(selected.length / perPage)) + (report ? 1 : 0);
  const safePage = Math.min(currentPage, totalPages);
  const pageActors = selected.slice((safePage - 1) * perPage, safePage * perPage);
  const currentRole = roles[0];

  return (
    <Modal title="" onClose={onClose} wide>
      <div className="grid min-h-[82vh] lg:grid-cols-[380px_1fr] bg-[#0c1017] text-slate-100 rounded-xl overflow-hidden -m-4 sm:-m-6">
        {/* ЛЕВАЯ КОЛОНКА: НАСТРОЙКИ */}
        <div className="flex flex-col border-b border-slate-800 lg:border-b-0 lg:border-r border-slate-800 bg-[#101520] p-6 space-y-5 overflow-y-auto max-h-[85vh]">
          <div>
            <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
              {choose("PDF PRESENTATION SETTINGS", "НАСТРОЙКИ PDF-ПРЕЗЕНТАЦИИ", "PDF ТҰСАУКЕСЕР БАПТАУЛАРЫ")}
            </h2>
          </div>

          <div className="space-y-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {choose("Project Title", "Название проекта", "Жоба атауы")}
              </label>
              <div className="relative flex items-center">
                <Clapperboard className="absolute left-3 size-4 text-emerald-400" />
                <input
                  type="text"
                  className="w-full rounded-lg border border-slate-700 bg-slate-900/90 pl-9 pr-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                  placeholder="Almaty Noir"
                  value={pdfConfig.projectTitle}
                  onChange={(e) => setPdfConfig({ projectTitle: e.target.value })}
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {choose("Client / Producer", "Клиент / Продюсер", "Тапсырыс беруші / Продюсер")}
              </label>
              <input
                type="text"
                className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                placeholder="Qazaqfilm / Studio"
                value={pdfConfig.clientName}
                onChange={(e) => setPdfConfig({ clientName: e.target.value })}
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {choose("Agency", "Агентство / Продакшн", "Агенттік / Продакшн")}
              </label>
              <input
                type="text"
                className="w-full rounded-lg border border-slate-700 bg-slate-900/90 px-3 py-2 text-sm text-white placeholder-slate-500 focus:border-emerald-400 focus:outline-none focus:ring-1 focus:ring-emerald-400"
                placeholder="Biim Production"
                value={pdfConfig.agencyName}
                onChange={(e) => setPdfConfig({ agencyName: e.target.value })}
              />
            </div>

            {/* Загрузка логотипа */}
            <div>
              <label className="block text-xs font-medium text-slate-300 mb-1.5">
                {choose("Logo Upload", "Логотип студии", "Студия логотипі")}
              </label>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/png,image/jpeg,image/webp"
                className="hidden"
                onChange={handleLogoUpload}
              />
              {pdfConfig.logoUrl ? (
                <div className="flex items-center justify-between rounded-lg border border-slate-700 bg-slate-900/80 p-2.5">
                  <div className="flex items-center gap-2.5 min-w-0">
                    <img
                      src={pdfConfig.logoUrl}
                      alt="Logo"
                      className="size-8 rounded border border-slate-700 object-contain bg-white/5 p-0.5"
                    />
                    <div className="min-w-0 text-left">
                      <p className="truncate text-xs font-medium text-slate-200">{logoName || "custom_logo.png"}</p>
                      <p className="text-[10px] text-slate-400">{logoSize || "Ready"}</p>
                    </div>
                  </div>
                  <div className="flex items-center gap-1.5 shrink-0">
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-2 text-[11px] text-slate-300 hover:text-white"
                      onClick={() => fileInputRef.current?.click()}
                    >
                      {choose("Replace", "Заменить", "Ауыстыру")}
                    </Button>
                    <Button
                      variant="ghost"
                      size="sm"
                      className="h-7 px-1.5 text-slate-400 hover:text-red-400"
                      onClick={clearLogo}
                    >
                      <X className="size-3.5" />
                    </Button>
                  </div>
                </div>
              ) : (
                <div
                  onClick={() => fileInputRef.current?.click()}
                  className="cursor-pointer rounded-lg border border-dashed border-slate-700 bg-slate-900/40 p-3.5 text-center hover:border-emerald-400/70 transition-colors"
                >
                  <UploadCloud className="mx-auto size-5 text-slate-400" />
                  <p className="mt-1 text-xs font-medium text-slate-200">
                    {choose("Upload studio logo", "Загрузить логотип студии", "Студия логотипін жүктеу")}
                  </p>
                  <p className="text-[10px] text-slate-500">PNG, JPG, SVG (Data URL)</p>
                </div>
              )}
            </div>
          </div>

          {/* DOCUMENT THEME */}
          <div>
            <label className="block text-[11px] font-semibold tracking-wider text-slate-400 uppercase mb-1.5">
              {choose("DOCUMENT THEME", "ТЕМА ОФОРМЛЕНИЯ", "ҚҰЖАТ ТЕМАСЫ")}
            </label>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 p-1">
              {[
                ["dark", choose("Dark", "Тёмная", "Күңгірт")],
                ["light", choose("Light", "Светлая", "Ашық")],
                ["minimal", choose("Minimalist", "Минимал", "Минималды")],
              ].map(([themeVal, themeLabel]) => (
                <button
                  key={themeVal}
                  type="button"
                  onClick={() => setPdfConfig({ colorTheme: themeVal as any })}
                  className={`rounded-md py-1.5 text-xs font-medium transition-all ${
                    pdfConfig.colorTheme === themeVal
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {themeLabel}
                </button>
              ))}
            </div>
          </div>

          {/* CARD LAYOUT */}
          <div>
            <label className="block text-[11px] font-semibold tracking-wider text-slate-400 uppercase mb-1.5">
              {choose("CARD LAYOUT", "МАКЕТ КАРТОЧЕК", "КАРТОЧКАЛАР ҮЛГІСІ")}
            </label>
            <div className="grid grid-cols-3 gap-1.5 rounded-lg border border-slate-800 bg-slate-900/90 p-1">
              {[
                ["hero_single", choose("Hero", "Герой", "Басты")],
                ["2x2_grid", "2×2 Grid"],
                ["compact_table", choose("List", "Список", "Тізім")],
              ].map(([layoutVal, layoutLabel]) => (
                <button
                  key={layoutVal}
                  type="button"
                  onClick={() => {
                    setPdfConfig({ layoutTemplate: layoutVal as any });
                    setCurrentPage(1);
                  }}
                  className={`rounded-md py-1.5 text-xs font-medium transition-all ${
                    pdfConfig.layoutTemplate === layoutVal
                      ? "bg-emerald-500/20 text-emerald-400 border border-emerald-500/40"
                      : "text-slate-400 hover:text-slate-200"
                  }`}
                >
                  {layoutLabel}
                </button>
              ))}
            </div>
          </div>

          {/* ТОГГЛЫ ПАРАМЕТРОВ */}
          <div className="space-y-2.5 pt-2 border-t border-slate-800">
            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-xs text-slate-300 group-hover:text-white">
                {choose(
                  "External Mode (Hide Contacts & Fees)",
                  "Внешний режим (скрыть контакты и ставки)",
                  "Сыртқы режим (байланыстарды жасыру)",
                )}
              </span>
              <input
                type="checkbox"
                className="size-4 accent-emerald-400 rounded cursor-pointer"
                checked={pdfConfig.externalMode}
                onChange={(e) => setPdfConfig({ externalMode: e.target.checked })}
              />
            </label>

            <div className="space-y-1">
              <label className="flex items-center justify-between cursor-pointer group">
                <span className="text-xs text-slate-300 group-hover:text-white">
                  {choose("Attach Budget Estimate Sheet", "Приложить лист сметы калькулятора", "Смета парағын қосу")}
                </span>
                <input
                  type="checkbox"
                  className="size-4 accent-emerald-400 rounded cursor-pointer"
                  checked={includeBudget}
                  onChange={(e) => setIncludeBudget(e.target.checked)}
                />
              </label>
              {!available && (
                <p className="text-[10px] text-amber-400/80">
                  {choose(
                    "Requires assigned actors in Budget Calculator",
                    "Требуются назначенные актёры в калькуляторе",
                    "Калькуляторда тағайындалған актёрлер қажет",
                  )}
                </p>
              )}
            </div>

            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-xs text-slate-300 group-hover:text-white">
                {choose("Show Physical Metrics", "Показывать рост и параметры", "Бойы мен параметрлерін көрсету")}
              </span>
              <input
                type="checkbox"
                className="size-4 accent-emerald-400 rounded cursor-pointer"
                checked={visible.showHeight && visible.showAge}
                onChange={(e) => patchVisible({ showHeight: e.target.checked, showAge: e.target.checked })}
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-xs text-slate-300 group-hover:text-white">
                {choose("Show Actor Notes", "Показывать заметки режиссёра", "Режиссер жазбаларын көрсету")}
              </span>
              <input
                type="checkbox"
                className="size-4 accent-emerald-400 rounded cursor-pointer"
                checked={visible.showNotes}
                onChange={(e) => patchVisible({ showNotes: e.target.checked })}
              />
            </label>

            <label className="flex items-center justify-between cursor-pointer group">
              <span className="text-xs text-slate-300 group-hover:text-white">
                {choose("Include Video QR Codes", "Включать QR-коды шоурилов", "Шоурил QR-кодтарын қосу")}
              </span>
              <input
                type="checkbox"
                className="size-4 accent-emerald-400 rounded cursor-pointer"
                checked={visible.showQrCodeVideo}
                onChange={(e) => patchVisible({ showQrCodeVideo: e.target.checked })}
              />
            </label>
          </div>

          {error && (
            <p className="text-xs text-rose-400 bg-rose-950/40 p-2.5 rounded-lg border border-rose-800">{error}</p>
          )}

          {/* КНОПКА СКАЧИВАНИЯ */}
          <div className="pt-2">
            <Button
              disabled={busy || !selected.length}
              onClick={async () => {
                setBusy(true);
                setError("");
                try {
                  await exportCastingPdf(selected, pdfConfig, report);
                } catch (e) {
                  setError(e instanceof Error ? e.message : "Не удалось создать PDF");
                } finally {
                  setBusy(false);
                }
              }}
              className="w-full bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-semibold py-3 h-auto rounded-lg shadow-lg shadow-emerald-500/20 flex flex-col items-center justify-center gap-0.5"
            >
              <span className="flex items-center gap-2 text-sm font-bold">
                <Download className="size-4" />
                {busy
                  ? choose("Generating PDF...", "Создание PDF...", "PDF дайындалуда...")
                  : choose("Download PDF Presentation", "Скачать PDF-презентацию", "PDF тұсаукесерін жүктеу")}
              </span>
              <span className="text-[10px] font-normal opacity-80">
                {choose(
                  "Generates high-res A4 document (15mm safe margins)",
                  "Формат А4 высокой чёткости (поля 15 мм)",
                  "А4 жоғары сапалы форматы (15 мм жиектер)",
                )}
              </span>
            </Button>
          </div>
        </div>

        {/* ПРАВАЯ КОЛОНКА: ИНТЕРАКТИВНЫЙ ЛИСТ A4 */}
        <div className="flex flex-col bg-[#090d14] p-4 lg:p-6 overflow-y-auto max-h-[85vh]">
          {/* Тулбар */}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4 pb-3 border-b border-slate-800/80">
            <div className="flex items-center gap-3">
              <span className="text-xs font-semibold tracking-wider text-slate-300">
                {choose("DOCUMENT PREVIEW", "ПРЕДПРОСМОТР ДОКУМЕНТА", "ҚҰЖАТТЫ АЛДЫН АЛА ҚАРАУ")} —{" "}
                {choose("PAGE", "СТРАНИЦА", "БЕТ")} {safePage} {choose("OF", "ИЗ", "/")} {totalPages}
              </span>
              {totalPages > 1 && (
                <div className="flex items-center gap-1 text-xs">
                  <button
                    disabled={safePage <= 1}
                    onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 disabled:opacity-40 hover:bg-slate-700"
                  >
                    ←
                  </button>
                  <button
                    disabled={safePage >= totalPages}
                    onClick={() => setCurrentPage((p) => Math.min(totalPages, p + 1))}
                    className="px-2 py-0.5 rounded bg-slate-800 text-slate-300 disabled:opacity-40 hover:bg-slate-700"
                  >
                    →
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center gap-2">
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/80 text-[11px] text-slate-300 border border-slate-700/60">
                <ZoomIn className="size-3 text-slate-400" />
                {zoom}%
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-slate-800/80 text-[11px] text-slate-300 border border-slate-700/60">
                <FileText className="size-3 text-slate-400" />
                A4 Portrait
              </span>
              <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-md bg-emerald-500/10 text-[11px] text-emerald-400 border border-emerald-500/30">
                <Shield className="size-3" />
                Confidentiality: Strict NDA
              </span>
            </div>
          </div>

          {/* Холст */}
          <div className="flex-1 flex items-start justify-center p-2 rounded-xl bg-[radial-gradient(#1e293b_1px,transparent_1px)] [background-size:16px_16px] overflow-auto">
            {selected.length === 0 ? (
              <div className="p-12 text-center text-slate-400 max-w-sm rounded-xl border border-dashed border-slate-800 my-auto">
                <p className="text-sm font-medium">
                  {choose("No actors available", "Нет доступных актёров", "Қолжетімді актёрлер жоқ")}
                </p>
              </div>
            ) : safePage === totalPages && report ? (
              <div className="w-full max-w-[620px] shadow-2xl my-auto">
                <BudgetPdfPreview report={report} config={pdfConfig} firstPage={safePage} />
              </div>
            ) : (
              /* НАСТОЯЩИЙ ЛИСТ А4 */
              <div
                className={`w-full max-w-[640px] aspect-[210/297] shadow-2xl rounded-sm p-7 flex flex-col justify-between transition-all select-none my-auto ${
                  pdfConfig.colorTheme === "dark"
                    ? "bg-[#0b0f19] text-slate-100 border border-slate-800"
                    : pdfConfig.colorTheme === "minimal"
                      ? "bg-white text-neutral-900 border border-neutral-200 font-serif"
                      : "bg-[#fcfbf9] text-[#1c1f26] border border-slate-200"
                }`}
              >
                {/* ШАПКА А4 С ВЫВОДОМ ЛОГОТИПА */}
                <div className="border-b border-slate-300/80 dark:border-slate-800 pb-2.5">
                  <div className="flex items-center justify-between text-[10px] tracking-wider uppercase font-semibold text-slate-500">
                    <div className="flex items-center gap-2.5">
                      {pdfConfig.logoUrl ? (
                        <img
                          src={pdfConfig.logoUrl}
                          alt="Studio Logo"
                          className="size-8 rounded object-contain bg-white/10 p-0.5 border border-slate-300/50 dark:border-slate-700"
                        />
                      ) : (
                        <div className="size-8 rounded flex items-center justify-center font-bold text-xs bg-slate-200 dark:bg-slate-800 text-slate-700 dark:text-slate-200 border border-slate-300 dark:border-slate-700">
                          {(pdfConfig.projectTitle || "C").charAt(0).toUpperCase()}
                        </div>
                      )}

                      <div>
                        <p className="text-xs font-bold tracking-tight text-slate-900 dark:text-white">
                          {pdfConfig.projectTitle || "CASTING PRESENTATION"}
                        </p>
                        <p className="text-[9px] text-slate-400">CASTING PRESENTATION</p>
                      </div>
                    </div>
                    <div className="text-center font-medium">CONFIDENTIAL — CASTING DEPARTMENT</div>
                    <div className="text-right">
                      PAGE {safePage} OF {totalPages}
                      {(pdfConfig.clientName || pdfConfig.agencyName || pdfConfig.projectTitle) && (
                        <span>
                          {" "}
                          · {(pdfConfig.clientName || pdfConfig.agencyName || pdfConfig.projectTitle).toUpperCase()}
                        </span>
                      )}
                    </div>
                  </div>
                </div>

                {/* БАННЕР CHARACTER BREAKDOWN */}
                <div className="my-2.5 py-1.5 px-3 rounded bg-slate-100 dark:bg-slate-900/80 border border-slate-200/80 dark:border-slate-800">
                  <p className="text-[11px] font-bold uppercase tracking-wide text-slate-900 dark:text-emerald-400">
                    CHARACTER BREAKDOWN · {currentRole ? currentRole.title.toUpperCase() : "LEAD ROLE"}
                  </p>
                  <p className="text-[9px] text-slate-500 dark:text-slate-400 mt-0.5">
                    Role Type: Lead Protagonist ·{" "}
                    {currentRole?.scriptScenes ? `${currentRole.scriptScenes} Scenes` : "18 Shooting Days"} · Character:
                    Independent Storyline
                  </p>
                </div>

                {/* МАКЕТЫ ОТОБРАЖЕНИЯ (HERO / 2x2 / LIST) */}
                {pdfConfig.layoutTemplate === "hero_single" ? (
                  /* HERO LAYOUT */
                  <div className="flex-1 flex gap-5 py-2 items-center">
                    {pageActors[0] && (
                      <>
                        <div className="w-1/2 aspect-[3/4] rounded-lg overflow-hidden bg-slate-200 dark:bg-slate-800 relative shadow-md">
                          <ActorPhoto
                            src={pageActors[0].primaryPhotoUrl}
                            name={pageActors[0].fullName}
                            className="size-full object-cover"
                          />
                        </div>
                        <div className="w-1/2 space-y-3">
                          <div>
                            <span className="text-[10px] font-mono text-emerald-500 dark:text-emerald-400 font-bold">
                              #{String(safePage).padStart(2, "0")} · HERO PROTAGONIST
                            </span>
                            <h3 className="text-base font-extrabold tracking-tight mt-0.5">
                              {pageActors[0].fullName.toUpperCase()}
                            </h3>
                            <p className="text-xs text-slate-500 dark:text-slate-400 mt-1 font-medium">
                              {formatAge(pageActors[0].age)} · {pageActors[0].height} cm · {pageActors[0].location}
                            </p>
                          </div>

                          {visible.showNotes && (
                            <div className="p-3 rounded-lg bg-slate-100 dark:bg-slate-900/60 border border-slate-200 dark:border-slate-800">
                              <p className="text-[10px] text-slate-600 dark:text-slate-300 italic leading-relaxed">
                                {pageActors[0].directorNotes ||
                                  "Experienced drama lead, cinematic screen test approved. High emotional intensity for lead role."}
                              </p>
                            </div>
                          )}

                          {visible.showQrCodeVideo && (
                            <div className="flex items-center gap-3 pt-2">
                              <div className="size-10 rounded bg-slate-900 dark:bg-white p-1 flex items-center justify-center shadow">
                                <div className="size-full bg-emerald-400/20 border border-emerald-400/50 rounded-[2px]" />
                              </div>
                              <div>
                                <p className="text-[10px] font-bold text-slate-700 dark:text-slate-200 uppercase tracking-wider">
                                  Video Showreel
                                </p>
                                <p className="text-[8px] text-slate-400">Scan to watch auditions</p>
                              </div>
                            </div>
                          )}
                        </div>
                      </>
                    )}
                  </div>
                ) : pdfConfig.layoutTemplate === "compact_table" ? (
                  /* LIST / COMPACT TABLE LAYOUT */
                  <div className="flex-1 flex flex-col py-1 overflow-hidden">
                    <div className="divide-y divide-slate-200 dark:divide-slate-800">
                      {pageActors.map((actor, idx) => {
                        const num = String((safePage - 1) * perPage + idx + 1).padStart(2, "0");
                        return (
                          <div key={actor.id} className="py-1.5 flex items-center justify-between text-xs gap-3">
                            <div className="flex items-center gap-2.5 min-w-0">
                              <span className="font-mono text-[10px] text-slate-400 w-4">{num}</span>
                              <div className="size-7 rounded overflow-hidden bg-slate-200 dark:bg-slate-800 shrink-0">
                                <ActorPhoto
                                  src={actor.primaryPhotoUrl}
                                  name={actor.fullName}
                                  className="size-full object-cover"
                                />
                              </div>
                              <div className="truncate">
                                <p className="font-bold text-[11px] truncate leading-tight">{actor.fullName}</p>
                                <p className="text-[9px] text-slate-500 dark:text-slate-400 truncate">
                                  {formatAge(actor.age)} · {actor.height} cm · {actor.location}
                                </p>
                              </div>
                            </div>
                            <div className="text-right shrink-0">
                              {!pdfConfig.externalMode && actor.contacts.phone && (
                                <p className="text-[9px] text-slate-400 font-mono">{actor.contacts.phone}</p>
                              )}
                              <span className="text-[8px] uppercase tracking-wider px-1.5 py-0.5 rounded bg-emerald-500/10 text-emerald-500 font-semibold">
                                Shortlist
                              </span>
                            </div>
                          </div>
                        );
                      })}
                    </div>
                  </div>
                ) : (
                  /* 2x2 GRID LAYOUT */
                  <div className="flex-1 grid grid-cols-2 gap-3.5 py-1 content-start">
                    {pageActors.map((actor, idx) => {
                      const num = String((safePage - 1) * perPage + idx + 1).padStart(2, "0");
                      return (
                        <div
                          key={actor.id}
                          className="rounded-lg border border-slate-200 dark:border-slate-800 bg-white/80 dark:bg-slate-900/50 p-2.5 flex flex-col justify-between shadow-sm"
                        >
                          <div>
                            <div className="aspect-[4/4.8] w-full rounded-md overflow-hidden bg-slate-200 dark:bg-slate-800 relative">
                              <ActorPhoto
                                src={actor.primaryPhotoUrl}
                                name={actor.fullName}
                                className="size-full object-cover"
                              />
                            </div>

                            <div className="mt-2">
                              <p className="text-[11px] font-bold tracking-tight leading-snug">
                                {num}. {actor.fullName.toUpperCase()}
                              </p>
                            </div>

                            <p className="text-[10px] text-slate-500 dark:text-slate-400 font-medium mt-0.5">
                              {formatAge(actor.age)} · {actor.height} cm · {actor.location}
                            </p>

                            {visible.showNotes && (
                              <p className="text-[9px] text-slate-600 dark:text-slate-300 mt-1 line-clamp-2 leading-relaxed italic">
                                {actor.directorNotes ||
                                  "Experienced drama lead, cinematic test approved. Ready for shift schedule."}
                              </p>
                            )}
                          </div>

                          {visible.showQrCodeVideo && (
                            <div className="mt-2 pt-1.5 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between">
                              <span className="text-[8px] uppercase tracking-wider text-slate-400">
                                Verified Profile
                              </span>
                              <div className="text-center">
                                <div className="size-6 rounded bg-slate-900 dark:bg-white p-0.5 mx-auto flex items-center justify-center">
                                  <div className="size-full bg-emerald-400/20 border border-emerald-400/40 rounded-[2px]" />
                                </div>
                                <span className="text-[7px] text-slate-400 mt-0.5 block font-mono">Showreel</span>
                              </div>
                            </div>
                          )}
                        </div>
                      );
                    })}
                  </div>
                )}

                {/* ПОДВАЛ А4 */}
                <div className="border-t border-slate-300/80 dark:border-slate-800 pt-2 text-[8px] text-slate-400 flex items-center justify-between uppercase tracking-wider font-mono">
                  <span>
                    © {new Date().getFullYear()}{" "}
                    {[pdfConfig.clientName, pdfConfig.agencyName].filter(Boolean).join(" · ") ||
                      (pdfConfig.projectTitle ? `${pdfConfig.projectTitle} PRODUCTION` : "CASTING DEPARTMENT")}
                  </span>
                  <span className="font-semibold text-slate-500 dark:text-slate-400">
                    FOR CASTING REVIEW ONLY · STRICTLY CONFIDENTIAL
                  </span>
                  <span>ALL RIGHTS RESERVED</span>
                </div>
              </div>
            )}
          </div>
        </div>
      </div>
    </Modal>
  );
}

export function CastingDashboard() {
  useLocale();

  const store = useCastingStore();
  const [view, setView] = useState<ViewMode>("grid");
  const [sort, setSort] = useState<SortMode>("date");
  const [filters, setFilters] = useState(initialFilters);
  const [filtersOpen, setFiltersOpen] = useState(false);
  const [importOpen, setImportOpen] = useState(false);
  const [pdfOpen, setPdfOpen] = useState(false);
  const [active, setActive] = useState<ActorProfile | null>(null);
  const [pipelineOpen, setPipelineOpen] = useState(false);
  const [compareOpen, setCompareOpen] = useState(false);
  const [aiRole, setAiRole] = useState<string | null>(null);
  const [book, setBook] = useState<ActorProfile | null>(null);
  const [syncing, setSyncing] = useState(false);
  const [syncError, setSyncError] = useState("");
  const [roleFilter, setRoleFilter] = useState("");
  const [moreOpen, setMoreOpen] = useState(false);
  const [navShort, setNavShort] = useState(false);
  const [calcOpen, setCalcOpen] = useState(false);
  const [qrOpen, setQrOpen] = useState(false);
  const section: NavSection = moreOpen
    ? "more"
    : navShort
      ? "shortlist"
      : view === "breakdown"
        ? "roles"
        : view === "chemistry"
          ? "chemistry"
          : "base";
  const onNav = (s: NavSection) => {
    setMoreOpen(false);
    setNavShort(s === "shortlist");
    if (s === "more") {
      setMoreOpen(true);
      return;
    }
    if (s === "roles") setView("breakdown");
    else if (s === "chemistry") setView("chemistry");
    else {
      if (view === "breakdown" || view === "chemistry") setView("grid");
      if (s === "shortlist")
        setTimeout(
          () => document.getElementById("shortlist-section")?.scrollIntoView({ behavior: "smooth", block: "start" }),
          50,
        );
      else window.scrollTo({ top: 0, behavior: "smooth" });
    }
  };
  const resync = async () => {
    const ls = store.lastSheet;
    if (!ls) return;
    setSyncing(true);
    setSyncError("");
    try {
      const rows = await fetchGoogleSheet(ls.url);
      store.replaceActors(rowsToActors(rows, ls.mapping), store.sourceName);
    } catch (e) {
      setSyncError(e instanceof Error ? e.message : tr("Не удалось обновить таблицу."));
    } finally {
      setSyncing(false);
    }
  };
  const males = store.actors.filter((a) => a.gender === "male").length;
  const females = store.actors.filter((a) => a.gender === "female").length;
  const malePct = males + females ? Math.round((males / (males + females)) * 100) : 50;
  const filtered = useMemo(
    () =>
      store.actors
        .filter((actor) => {
          return matchesFilters(actor, filters) && (!roleFilter || Boolean(store.assignments[roleFilter]?.[actor.id]));
        })
        .sort((a, b) =>
          sort === "age-asc"
            ? a.age - b.age
            : sort === "age-desc"
              ? b.age - a.age
              : sort === "height-asc"
                ? a.height - b.height
                : sort === "height-desc"
                  ? b.height - a.height
                  : sort === "fee-asc"
                    ? (a.financials?.dayRate ?? 0) - (b.financials?.dayRate ?? 0)
                    : sort === "fee-desc"
                      ? (b.financials?.dayRate ?? 0) - (a.financials?.dayRate ?? 0)
                      : sort === "rating-desc"
                        ? b.rating - a.rating
                        : b.createdAt - a.createdAt,
        ),
    [store.actors, filters, sort, roleFilter, store.assignments],
  );
  const shortlist = store.actors.filter((actor) => actor.status === "shortlist");
  const activeFilterCount =
    filters.genders.length +
    filters.statuses.length +
    (filters.hasVideo ? 1 : 0) +
    (filters.search ? 1 : 0) +
    (filters.minAge !== 0 || filters.maxAge !== 100 ? 1 : 0) +
    (filters.minHeight !== 100 || filters.maxHeight !== 230 ? 1 : 0) +
    (filters.minWeight !== 0 || filters.maxWeight !== 250 ? 1 : 0) +
    [
      filters.location,
      filters.skills,
      filters.languages,
      filters.eyeColor,
      filters.hairColor,
      filters.maxFee,
      filters.travelReady,
      filters.hasAtlas,
    ].filter((v) => v !== undefined && v !== false && v !== " ".trim()).length;
  return (
    <main className="min-h-screen pb-40 md:pb-24">
      <header className="sticky top-0 z-30 border-b border-border bg-background/75 backdrop-blur-xl">
        <div className="mx-auto max-w-screen-2xl px-4 py-3">
          <div className="flex items-center justify-between gap-3">
            <div className="flex min-w-0 items-center gap-2.5">
              <AyanexMark />
              <div className="min-w-0">
                <ProjectIdentity editable />
              </div>
            </div>
            <div className="flex shrink-0 items-center gap-2">
              <LanguageControl />
              <Button
                variant="ghost"
                aria-label={tr("Режим питчинга")}
                title={
                  store.pitchingMode
                    ? tr("Режим питчинга включён — контакты, ставки и заметки скрыты")
                    : tr("Режим питчинга")
                }
                onClick={() => store.setPitchingMode(!store.pitchingMode)}
                className={`toolbar-button hidden md:flex ${store.pitchingMode ? "border-primary text-primary" : ""}`}
              >
                {store.pitchingMode ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                <span className="hidden md:inline">
                  {store.pitchingMode ? tr("Питчинг вкл.") : tr("Режим питчинга")}
                </span>
              </Button>
              <Button
                className={`h-10 shrink-0 ${store.selectedIds.length ? "hidden" : ""}`}
                onClick={() => setPdfOpen(true)}
              >
                <Download className="size-4" />
                <span className="hidden sm:inline">{tr("Экспорт PDF")}</span>
                <span className="sm:hidden">PDF</span>
              </Button>
            </div>
          </div>
          <div className="mt-3 grid grid-cols-2 gap-2 sm:max-w-3xl sm:grid-cols-5">
            <div className="metric">
              <strong>{store.actors.length}</strong>
              <span>{candidateLabel(store.actors.length)}</span>
            </div>
            <div className="metric">
              <strong>{shortlist.length}</strong>
              <span>{tr("в шорт-листе")}</span>
            </div>
            <div className="metric">
              <strong className="text-rating">{store.actors.filter((a) => a.status === "audition").length}</strong>
              <span>{tr("на пробах")}</span>
            </div>
            <div className="metric">
              <strong className="text-destructive">{store.actors.filter((a) => a.status === "rejected").length}</strong>
              <span>{tr("отклонены")}</span>
            </div>
            <div className="metric" title={`${tr("Мужчины ")}${males}${tr(", женщины ")}${females}`}>
              <div className="mt-1 flex h-2 overflow-hidden rounded-full bg-muted">
                <div className="bg-primary" style={{ width: `${malePct}%` }} />
                <div className="flex-1 bg-rating" />
              </div>
              <span>
                {tr("М ")}
                {males} {tr("· Ж ")}
                {females}
              </span>
            </div>
          </div>
          {store.lastSheet && (
            <div className="mt-2 hidden md:flex items-center gap-2 text-xs">
              <Button variant="ghost" className="toolbar-button h-8" onClick={resync} disabled={syncing}>
                <RefreshCw className={`size-3.5 ${syncing ? "animate-spin" : ""}`} />
                {syncing ? tr("Обновление…") : tr("Обновить из Google Таблицы")}
              </Button>
              {syncError && <span className="text-destructive">{syncError}</span>}
            </div>
          )}
        </div>
      </header>
      <div className="mx-auto max-w-screen-2xl px-4">
        <div className="mt-4 flex flex-wrap items-center justify-between gap-4 border-b border-border pb-4">
          <Link to="/intake" className="text-sm font-medium text-primary">
            {choose("New actor profile", "Новая анкета актёра", "Жаңа актёр анкетасы")}
          </Link>
          <div className="hidden gap-2 md:flex">
            <Button variant="ghost" onClick={() => setQrOpen(true)}>
              QR
            </Button>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2 py-3">
          <Button variant="ghost" className="toolbar-button hidden md:flex" onClick={() => setImportOpen(true)}>
            <FileSpreadsheet className="size-4" />
            <span className="max-w-40 truncate">{store.sourceName}</span>
          </Button>
          <Button variant="ghost" className="toolbar-button hidden md:flex" onClick={() => setPipelineOpen(true)}>
            <KanbanSquare className="size-4" />
            {tr("Роли и этапы")}
          </Button>
          <Button variant="ghost" className="toolbar-button hidden md:flex" onClick={() => setAiRole("")}>
            <Sparkles className="size-4 text-primary" />
            {tr("AI-подбор")}
          </Button>
          <Button variant="ghost" className="toolbar-button hidden md:flex" onClick={() => setCalcOpen(true)}>
            <CalculatorIcon className="size-4 text-rating" />
            {tr("Калькулятор продюсера")}
          </Button>
          <Button variant="ghost" className="toolbar-button lg:hidden" onClick={() => setFiltersOpen(true)}>
            <Filter className="size-4" />
            {tr("Фильтры")}
            {activeFilterCount > 0 && <span className="counter">{activeFilterCount}</span>}
          </Button>
          <select
            aria-label={tr("Фильтр по роли")}
            className="toolbar-button"
            value={roleFilter}
            onChange={(e) => setRoleFilter(e.target.value)}
          >
            <option value="">{tr("Все роли")}</option>
            {store.roles.map((r) => (
              <option key={r.id} value={r.id}>
                {r.title}
              </option>
            ))}
          </select>
          <select
            aria-label={tr("Сортировка")}
            className="toolbar-button"
            value={sort}
            onChange={(e) => setSort(e.target.value as SortMode)}
          >
            <option value="date">{tr("Сначала новые")}</option>
            <option value="rating-desc">{tr("По рейтингу")}</option>
            <option value="age-asc">{tr("Возраст ↑")}</option>
            <option value="age-desc">{tr("Возраст ↓")}</option>
            <option value="height-asc">{tr("Рост ↑")}</option>
            <option value="height-desc">{tr("Рост ↓")}</option>
            <option value="fee-asc">{choose("Fee ↑", "Гонорар ↑", "Гонорар ↑")}</option>
            <option value="fee-desc">{choose("Fee ↓", "Гонорар ↓", "Гонорар ↓")}</option>
          </select>
          <div className="ml-auto flex rounded-lg border border-border bg-muted/30 p-1">
            <Button
              variant="ghost"
              aria-label={tr("Сетка")}
              title={tr("Сетка")}
              onClick={() => setView("grid")}
              className={`view-button ${view === "grid" ? "view-button-active" : ""}`}
            >
              <Grid2X2 className="size-4" />
            </Button>
            <Button
              variant="ghost"
              aria-label={tr("Таблица")}
              title={tr("Таблица")}
              onClick={() => setView("table")}
              className={`view-button ${view === "table" ? "view-button-active" : ""}`}
            >
              <List className="size-4" />
            </Button>
            <Button
              variant="ghost"
              aria-label={tr("Полка")}
              title={tr("Цифровая полка")}
              onClick={() => setView("shelf")}
              className={`view-button ${view === "shelf" ? "view-button-active" : ""}`}
            >
              <Library className="size-4" />
            </Button>
            <Button
              variant="ghost"
              className={`view-button hidden md:grid ${view === "breakdown" ? "view-button-active" : ""}`}
              aria-label={tr("Разбор ролей")}
              title={tr("Разбор ролей")}
              onClick={() => setView("breakdown")}
            >
              <Users className="size-4" />
            </Button>
            <Button
              variant="ghost"
              className={`view-button hidden md:grid ${view === "chemistry" ? "view-button-active" : ""}`}
              aria-label={tr("Доска химии")}
              title={tr("Доска химии")}
              onClick={() => setView("chemistry")}
            >
              <HeartHandshake className="size-4" />
            </Button>
          </div>
        </div>
        {!store.pitchingMode && <ProducerBudgetSummary />}
        {shortlist.length > 0 && (
          <section id="shortlist-section" className="scroll-mt-40 pb-5">
            <div className="mb-2 flex items-center justify-between">
              <h2 className="font-display text-sm font-medium">{tr("Шорт-лист")}</h2>
              <Button variant="ghost" className="text-xs text-primary" onClick={store.selectShortlist}>
                {tr("Выбрать всех")}
              </Button>
            </div>
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4">
              {shortlist.map((actor) => (
                <Button
                  variant="ghost"
                  key={actor.id}
                  onClick={() => setActive(actor)}
                  className="flex h-auto min-h-[84px] w-full min-w-0 items-center gap-3 whitespace-normal rounded-lg border border-border bg-card px-3.5 py-3 text-left"
                >
                  <ActorImage actor={actor} className="aspect-[4/5] w-14 shrink-0 rounded-lg" />
                  <span className="min-w-0 flex-1">
                    <strong className="block break-words font-display text-xs leading-normal">{actor.fullName}</strong>
                    <span className="mt-1 block text-[11px] text-muted-foreground">
                      {formatAge(actor.age)} · {actor.location}
                    </span>
                    <span className="mt-1 flex items-center gap-1 text-[11px] text-rating">
                      <Star className="size-3 fill-current" />
                      {actor.rating}
                    </span>
                  </span>
                </Button>
              ))}
            </div>
          </section>
        )}
        <div className="grid min-w-0 grid-cols-1 gap-5 lg:grid-cols-[260px_1fr]">
          <aside className="hidden self-start rounded-xl border border-border bg-card p-4 lg:sticky lg:top-44 lg:block">
            <div className="mb-4 flex items-center gap-2 font-display text-sm">
              <Filter className="size-4 text-primary" />
              {tr("Фильтры")}
            </div>
            <FiltersPanel filters={filters} setFilters={setFilters} />
          </aside>
          <section className="min-w-0">
            <div className="mb-3 flex items-end justify-between">
              <div>
                <h2 className="font-display text-sm font-medium">{tr("Все кандидаты")}</h2>
                <p className="mt-1 text-xs text-muted-foreground">
                  {tr("Найдено: ")}
                  {filtered.length}
                </p>
              </div>
            </div>
            {filtered.length === 0 ? (
              <div className="grid min-h-64 place-items-center rounded-xl border border-dashed border-border text-center">
                <div>
                  <Search className="mx-auto size-8 text-muted-foreground" />
                  <p className="mt-2 text-sm">{tr("По этим условиям никого не найдено")}</p>
                  <Button
                    variant="ghost"
                    className="mt-3 text-sm text-primary"
                    onClick={() => setFilters(initialFilters)}
                  >
                    {tr("Сбросить фильтры")}
                  </Button>
                </div>
              </div>
            ) : view === "breakdown" ? (
              <CharacterBreakdown actors={filtered} onOpenActor={setActive} />
            ) : view === "chemistry" ? (
              <ChemistryBoard actors={filtered} />
            ) : view === "shelf" ? (
              <DigitalShelf
                actors={filtered}
                selectedIds={store.selectedIds}
                onOpen={setBook}
                onToggle={store.toggleSelected}
              />
            ) : view === "grid" ? (
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 xl:grid-cols-4 2xl:grid-cols-5">
                {filtered.map((actor) => (
                  <ActorCard
                    key={actor.id}
                    actor={actor}
                    selected={store.selectedIds.includes(actor.id)}
                    onOpen={() => setActive(actor)}
                  />
                ))}
              </div>
            ) : (
              <div className="overflow-x-auto rounded-xl border border-border">
                <table className="w-full min-w-[760px] text-left text-sm">
                  <thead className="bg-muted/35 text-xs text-muted-foreground">
                    <tr>
                      <th className="p-3">{tr("Выбор")}</th>
                      <th className="p-3">{tr("Актёр")}</th>
                      <th className="p-3">{tr("Возраст")}</th>
                      <th className="p-3">{tr("Рост")}</th>
                      <th className="p-3">{tr("Город")}</th>
                      <th className="p-3">{tr("Статус")}</th>
                      <th className="p-3">{tr("Рейтинг")}</th>
                    </tr>
                  </thead>
                  <tbody>
                    {filtered.map((actor) => (
                      <tr key={actor.id} className="border-t border-border hover:bg-muted/20">
                        <td className="p-3">
                          <input
                            type="checkbox"
                            checked={store.selectedIds.includes(actor.id)}
                            onChange={() => store.toggleSelected(actor.id)}
                            className="size-4 accent-primary"
                          />
                        </td>
                        <td className="p-3">
                          <Button
                            variant="ghost"
                            className="flex items-center gap-3 text-left"
                            onClick={() => setActive(actor)}
                          >
                            <ActorImage actor={actor} className="size-10 rounded-lg" />
                            <strong>{actor.fullName}</strong>
                          </Button>
                        </td>
                        <td className="p-3">{actor.age}</td>
                        <td className="p-3">
                          {actor.height} {tr("см")}
                        </td>
                        <td className="p-3">{actor.location}</td>
                        <td className="p-3">
                          <select
                            value={actor.status}
                            onChange={(e) => store.setStatus(actor.id, e.target.value as ActorStatus)}
                            className={`status status-${actor.status}`}
                          >
                            {statuses.map((s) => (
                              <option key={s} value={s}>
                                {tr(STATUS_LABELS[s])}
                              </option>
                            ))}
                          </select>
                        </td>
                        <td className="p-3 text-rating">★ {actor.rating.toFixed(1)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </section>
        </div>
      </div>
      {store.selectedIds.length > 0 && (
        <div className="fixed inset-x-0 bottom-24 z-30 px-4 pb-4 md:bottom-0">
          <div className="mx-auto flex max-w-xl items-center gap-3 rounded-xl border border-border bg-background/85 p-2 shadow-2xl backdrop-blur-xl">
            <div className="flex -space-x-2">
              {store.actors
                .filter((a) => store.selectedIds.includes(a.id))
                .slice(0, 3)
                .map((actor) => (
                  <ActorImage key={actor.id} actor={actor} className="size-8 rounded-full border-2 border-background" />
                ))}
            </div>
            <span className="text-sm text-muted-foreground">
              {tr("Выбрано")}
              <strong className="text-foreground">{store.selectedIds.length}</strong>
            </span>
            <Button
              variant="ghost"
              aria-label={tr("Очистить выбор")}
              title={tr("Очистить выбор")}
              className="icon-button"
              onClick={store.clearSelected}
            >
              <X className="size-4" />
            </Button>
            <Button
              variant="ghost"
              disabled={store.selectedIds.length < 2}
              title={tr("Сравнить 2–4 актёров")}
              className="secondary-button ml-auto flex items-center gap-2"
              onClick={() => setCompareOpen(true)}
            >
              <Columns3 className="size-4" />
              <span className="hidden sm:inline">{tr("Сравнить")}</span>
            </Button>
            <Button variant="ghost" className="primary-button" onClick={() => setPdfOpen(true)}>
              PDF
            </Button>
          </div>
        </div>
      )}
      {filtersOpen && (
        <Modal title={tr("Фильтры")} onClose={() => setFiltersOpen(false)}>
          <div className="p-5">
            <FiltersPanel filters={filters} setFilters={setFilters} />
            <Button variant="ghost" className="primary-button mt-5 w-full" onClick={() => setFiltersOpen(false)}>
              {tr("Показать ")}
              {filtered.length}
            </Button>
          </div>
        </Modal>
      )}
      {calcOpen && (
        <Modal title={tr("Калькулятор продюсера · ₸")} onClose={() => setCalcOpen(false)} wide>
          <ProducerCalculator />
        </Modal>
      )}
      {importOpen && <ImportModal onClose={() => setImportOpen(false)} />}
      {pdfOpen && <PdfModal onClose={() => setPdfOpen(false)} />}
      {pipelineOpen && (
        <PipelineModal
          onClose={() => setPipelineOpen(false)}
          onOpenActor={setActive}
          onAiMatch={(id) => {
            setPipelineOpen(false);
            setAiRole(id);
          }}
        />
      )}
      {compareOpen && <CompareModal ids={store.selectedIds} onClose={() => setCompareOpen(false)} />}
      {aiRole !== null && (
        <AiMatchModal
          {...(aiRole ? { initialRoleId: aiRole } : {})}
          onClose={() => setAiRole(null)}
          onOpenActor={setActive}
        />
      )}
      {book && (
        <BookDossierModal actor={store.actors.find((a) => a.id === book.id) ?? book} onClose={() => setBook(null)} />
      )}
      {active && (
        <BookDossierModal
          actor={store.actors.find((a) => a.id === active.id) ?? active}
          onClose={() => setActive(null)}
        />
      )}
      <SiteFooter />
      {qrOpen && (
        <Modal title={tr("Анкета актёра · QR")} onClose={() => setQrOpen(false)}>
          <div className="space-y-4 p-5">
            <IntakeQr url={`${SITE_ORIGIN}/intake`} label={tr("Анкета актёра")} />
            <Button asChild className="w-full">
              <Link to="/intake">{tr("Открыть анкету")}</Link>
            </Button>
          </div>
        </Modal>
      )}
      <BottomNav active={section} badge={store.selectedIds.length || shortlist.length} onSelect={onNav} />
      {moreOpen && (
        <div className="fixed inset-0 z-50 md:hidden" role="dialog" aria-label={tr("Ещё")}>
          <Button
            variant="ghost"
            aria-label={tr("Закрыть")}
            className="absolute inset-0 bg-overlay"
            onClick={() => setMoreOpen(false)}
          />
          <div
            className="absolute inset-x-0 bottom-0 animate-fade-in rounded-t-3xl border-t border-border bg-background p-4"
            style={{ paddingBottom: "max(1.5rem, env(safe-area-inset-bottom))" }}
          >
            <div className="mx-auto mb-4 h-1 w-10 rounded-full bg-muted" />
            <h2 className="mb-3 font-display text-sm font-medium">{tr("Ещё")}</h2>
            <div className="grid gap-2">
              {(
                [
                  { Icon: UserRound, label: tr("Анкета актёра · QR"), fn: () => setQrOpen(true) },
                  { Icon: Upload, label: tr("Импорт таблицы"), fn: () => setImportOpen(true) },
                  ...(store.lastSheet
                    ? [
                        {
                          Icon: RefreshCw,
                          label: syncing ? tr("Обновление…") : tr("Обновить из Google Таблицы"),
                          fn: resync,
                        },
                      ]
                    : []),
                  { Icon: Sparkles, label: tr("AI-подбор актёров"), fn: () => setAiRole("") },
                  { Icon: KanbanSquare, label: tr("Роли и этапы"), fn: () => setPipelineOpen(true) },
                  {
                    Icon: store.pitchingMode ? EyeOff : Eye,
                    label: store.pitchingMode ? tr("Выключить режим питчинга") : tr("Режим питчинга"),
                    fn: () => store.setPitchingMode(!store.pitchingMode),
                  },
                  { Icon: CalculatorIcon, label: tr("Калькулятор продюсера (₸)"), fn: () => setCalcOpen(true) },
                ] as { Icon: typeof Upload; label: string; fn: () => unknown }[]
              ).map(({ Icon, label, fn }) => (
                <Button
                  variant="ghost"
                  key={label}
                  className="flex items-center gap-3 rounded-xl border border-border bg-muted/25 px-4 py-3 text-left text-sm"
                  onClick={() => {
                    setMoreOpen(false);
                    void fn();
                  }}
                >
                  <Icon className="size-4 text-primary" />
                  {tr(label)}
                </Button>
              ))}
            </div>
          </div>
        </div>
      )}
    </main>
  );
}
