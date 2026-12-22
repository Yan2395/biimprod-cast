import { useState } from "react";
import { Save } from "lucide-react";
import { z } from "zod";
import { Button } from "@/components/ui/button";
import { steps, label, copy } from "@/features/intake/fields";
import { emptyIntake, toRecord, type IntakeForm } from "@/features/intake/schema";
import { fieldLabel, recordKey } from "@/features/intake/record-labels";
import { choose, useLocale } from "@/features/localization/locale";
import { PhotoField } from "@/features/intake/photo-field";
import { MimicryAtlas } from "@/features/intake/mimicry-atlas";
import { validAtlas } from "@/features/intake/atlas";
import { isPhotoValue } from "@/features/intake/photo";
import { useCastingStore } from "./store";
import { autoMapColumns, rowsToActors } from "./import";
import type { ActorProfile } from "./types";
function actorDraft(actor: ActorProfile): IntakeForm {
  const custom = Object.fromEntries(Object.entries(actor.customFields).map(([key, value]) => [recordKey(key), value]));
  const draft = { ...emptyIntake };
  for (const key of Object.keys(draft) as (keyof IntakeForm)[])
    if (typeof draft[key] === "string" && typeof custom[key] === "string") Object.assign(draft, { [key]: custom[key] });
  return {
    ...draft,
    legalName: actor.fullName,
    gender: actor.gender,
    height: String(actor.height),
    weight: actor.weight ? String(actor.weight) : "",
    city: actor.location,
    phone: actor.contacts.phone ?? "",
    showreelUrl: actor.videoShowreelUrl ?? "",
    primaryPhotoUrl: actor.primaryPhotoUrl,
    filmography: actor.experienceText ?? draft.filmography,
    dayRate: String(actor.financials?.dayRate ?? ""),
    mimicryAtlas: JSON.stringify(actor.mimicryAtlas ?? []),
    travelReady: actor.logistics?.readyForExpeditions ?? false,
    shoeSize: actor.wardrobe?.shoeSize ?? "",
    jacketSize: actor.wardrobe?.clothingSize ?? "",
    dateOfBirth: actor.dateOfBirth ?? draft.dateOfBirth,
  };
}

export function ProfileEditor({ actor, onDone }: { actor: ActorProfile; onDone: () => void }) {
  const { lang } = useLocale();
  const [draft, setDraft] = useState(() => actorDraft(actor));
  const [page, setPage] = useState(0);
  const [error, setError] = useState("");
  const [busy, setBusy] = useState(false);
  const updateActor = useCastingStore((s) => s.updateActor);
  const patch = (key: keyof IntakeForm, value: string | boolean) => setDraft((s) => ({ ...s, [key]: value }));
  const save = () => {
    const numeric = (value: string) =>
      value === "" || (Number.isFinite(Number(value.replace(",", "."))) && Number(value.replace(",", ".")) >= 0);
    if (
      !z.string().trim().min(1).max(150).safeParse(draft.legalName).success ||
      !["height", "weight", "dayRate", "playableAgeMin", "playableAgeMax"].every((key) =>
        numeric(String(draft[key as keyof IntakeForm])),
      ) ||
      (draft.primaryPhotoUrl !== actor.primaryPhotoUrl && !isPhotoValue(draft.primaryPhotoUrl)) ||
      !validAtlas(draft.mimicryAtlas)
    ) {
      setError(
        choose(
          "Check the name, numbers and photos.",
          "Проверьте имя, числа и фотографии.",
          "Атын, сандарды және фотосуреттерді тексеріңіз.",
        ),
      );
      return;
    }
    const record = toRecord(draft);
    for (const key of ["submittedAt", "signed", "consent", "intimacyBoundary"]) delete record[key];
    const parsed = rowsToActors([record], autoMapColumns(Object.keys(record)))[0];
    if (!parsed) return;
    const customFields = {
      ...Object.fromEntries(Object.entries(actor.customFields).map(([key, value]) => [fieldLabel(key), value])),
      ...parsed.customFields,
    };
    // Core fields stay in their typed locations, rather than duplicated in extra fields.
    for (const key of [
      "fullName",
      "heightCm",
      "weightKg",
      "city",
      "primaryPhotoUrl",
      "dayRate",
      "mimicryAtlas",
      "phone",
    ])
      delete customFields[fieldLabel(key)];
    updateActor(actor.id, {
      ...parsed,
      id: actor.id,
      createdAt: actor.createdAt,
      status: actor.status,
      rating: actor.rating,
      directorNotes: actor.directorNotes,
      customFields,
      dateOfBirth:       ...((draft.dateOfBirth || actor.dateOfBirth)
        ? { dateOfBirth: draft.dateOfBirth || actor.dateOfBirth }
        : {}),
      age: draft.dateOfBirth ? parsed.age : actor.age,
      contacts: { ...actor.contacts, ...parsed.contacts },
      financials: {
        overtimeHourlyRate: 0,
        taxStatus: "self_employed",
        buyoutRights: "",
        ...actor.financials,
        ...parsed.financials,
        dayRate: parsed.financials?.dayRate ?? 0,
      },
      logistics: {
        unavailabilityDates: [],
        ...actor.logistics,
        ...parsed.logistics,
        cityOfOrigin: draft.city,
        readyForExpeditions: draft.travelReady,
      },
    });
    onDone();
  };
  return (
    <div className="space-y-5">
      <div
        className="grid grid-cols-5 gap-1"
        role="tablist"
        aria-label={choose("Profile sections", "Разделы анкеты", "Анкета бөлімдері")}
      >
        {copy[lang].steps.map((title, index) => (
          <Button
            key={index}
            variant={page === index ? "default" : "ghost"}
            size="sm"
            role="tab"
            aria-selected={page === index}
            className="h-auto min-h-10 whitespace-normal px-1 text-[10px]"
            onClick={() => setPage(index)}
          >
            {title}
          </Button>
        ))}
      </div>
      <form
        className="space-y-5"
        onSubmit={(e) => {
          e.preventDefault();
          save();
        }}
      >
        {page === 2 && (
          <>
            <PhotoField
              value={draft.primaryPhotoUrl}
              lang={lang}
              onChange={(value) => patch("primaryPhotoUrl", value)}
              onBusyChange={setBusy}
            />
            <MimicryAtlas
              value={draft.mimicryAtlas}
              onChange={(value) => patch("mimicryAtlas", value)}
              onBusyChange={setBusy}
            />
          </>
        )}
        {page === 1 && (
          <label>
            <span className="field-label">{copy[lang].gender}</span>
            <select className="field" value={draft.gender} onChange={(e) => patch("gender", e.target.value)}>
              {["male", "female", "other"].map((gender, index) => (
                <option key={gender} value={gender}>
                  {copy[lang].genders[index + 1]}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="grid gap-4 sm:grid-cols-2">
          {steps[page]
            ?.filter((f) => f.key !== "heightIn")
            .map((f) => (
              <label key={f.key} className={f.type === "textarea" ? "sm:col-span-2" : ""}>
                <span className="field-label">{label(f.labels, lang).replace(/\s*\*$/, "")}</span>
                {f.type === "checkbox" ? (
                  <input
                    type="checkbox"
                    checked={Boolean(draft[f.key])}
                    onChange={(e) => patch(f.key, e.target.checked)}
                    className="size-5 accent-primary"
                  />
                ) : f.type === "textarea" ? (
                  <textarea
                    className="field min-h-24"
                    maxLength={5000}
                    value={String(draft[f.key])}
                    onChange={(e) => patch(f.key, e.target.value)}
                  />
                ) : (
                  <input
                    className="field"
                    type={f.type === "number" ? "text" : f.type}
                    inputMode={f.type === "number" ? "decimal" : undefined}
                    maxLength={5000}
                    value={String(draft[f.key])}
                    onChange={(e) => patch(f.key, e.target.value)}
                  />
                )}
              </label>
            ))}
        </div>
        {error && (
          <p role="alert" className="text-sm text-destructive">
            {error}
          </p>
        )}
        <div className="flex justify-end gap-2 border-t border-border pt-4">
          <Button variant="outline" type="button" onClick={onDone}>
            {choose("Cancel", "Отмена", "Бас тарту")}
          </Button>
          <Button type="submit" disabled={busy}>
            <Save />
            {choose("Save profile", "Сохранить анкету", "Анкетаны сақтау")}
          </Button>
        </div>
      </form>
    </div>
  );
}
