"use client";

import * as React from "react";
import { zodResolver } from "@hookform/resolvers/zod";
import { useForm, useWatch } from "react-hook-form";
import { ImagePicker } from "./image-picker";
import { jobCoverPath, useKaryaImage } from "../karya-image";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  DELIVERABLE_TYPES,
  JOB_LIMITS,
  type KaryaJob,
  type KaryaSkill,
} from "../constants";
import {
  jobFormSchema,
  toWibInput,
  type JobFormValues,
} from "./partner-schema";

interface JobEditorProps {
  mode: "create" | "edit";
  job?: KaryaJob;
  skills: readonly KaryaSkill[];
  userId: string | null;
  submitting: boolean;
  errorMessage: string | null;
  /** Demo-only partner: sandbox stays forced on, so the checkbox is locked. */
  demoOnlyLocked?: boolean;
  onSubmit: (values: JobFormValues, cover?: File) => void;
  onCancel: () => void;
}

const DEFAULT_VALUES: JobFormValues = {
  title: "",
  description: "",
  instructions: "",
  deliverableType: "TEXT",
  acceptanceCriteria: "",
  estimatedMinutes: 60,
  rewardIdr: "",
  quota: 1,
  deadlineAt: "",
  revisionLimit: 2,
  paymentCommitment: "",
  demoOnly: true,
  skillRequirements: [],
};

/**
 * Draft job editor (`WBS 4.5.2`, PRD F04 FR-04.1). A new or edited job always
 * starts as `DRAFT`; funding is decided by the backend and admin review, never
 * by this form, so `demoOnly` is only editable at creation.
 */
export function JobEditor({
  mode,
  job,
  skills,
  userId,
  submitting,
  errorMessage,
  demoOnlyLocked = false,
  onSubmit,
  onCancel,
}: JobEditorProps) {
  const [cover, setCover] = React.useState<File>();
  const currentCover = useKaryaImage(jobCoverPath(job?.id ?? ""), userId, Boolean(job?.hasCover));
  const form = useForm<JobFormValues>({
    resolver: zodResolver(jobFormSchema),
    defaultValues: job
      ? {
          title: job.title,
          description: job.description,
          instructions: job.instructions,
          deliverableType: job.deliverableType,
          acceptanceCriteria: job.acceptanceCriteria,
          estimatedMinutes: job.estimatedMinutes,
          rewardIdr: job.rewardIdr,
          quota: job.quota,
          deadlineAt: toWibInput(job.deadlineAt),
          revisionLimit: job.revisionLimit,
          paymentCommitment: job.paymentCommitment,
          demoOnly: job.demoOnly,
          skillRequirements: job.skills.map((skill) => ({
            skillCode: skill.skillCode,
            minLevel: skill.minLevel,
          })),
        }
      : DEFAULT_VALUES,
  });

  const selectedSkills =
    useWatch({ control: form.control, name: "skillRequirements" }) ?? [];
  const { errors } = form.formState;
  const atSkillLimit = selectedSkills.length >= JOB_LIMITS.skillMax;

  function toggleSkill(code: string, checked: boolean) {
    const next = checked
      ? [...selectedSkills, { skillCode: code, minLevel: 1 }]
      : selectedSkills.filter((item) => item.skillCode !== code);
    form.setValue("skillRequirements", next, { shouldValidate: true });
  }

  function setSkillLevel(code: string, minLevel: number) {
    form.setValue(
      "skillRequirements",
      selectedSkills.map((item) =>
        item.skillCode === code ? { ...item, minLevel } : item,
      ),
      { shouldValidate: true },
    );
  }

  function skillsError(): string | undefined {
    const message = errors.skillRequirements;
    if (!message) return undefined;
    if (message.message) return message.message;
    return `Maksimal ${JOB_LIMITS.skillMax} keterampilan.`;
  }

  return (
    <form
      noValidate
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
      onSubmit={form.handleSubmit((values) => onSubmit(values, cover))}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">
          {mode === "edit" ? "Sunting draf pekerjaan" : "Buat draf pekerjaan"}
        </h2>
        <p className="text-sm text-muted-foreground">
          Draf tidak tayang sampai kamu kirim untuk ditinjau dan admin menyetujui
          pendanaannya.
        </p>
      </div>

      <ImagePicker label="Sampul pekerjaan" file={cover} onChange={setCover} currentSrc={currentCover} disabled={submitting} />

      <FormField id="job-title" label="Judul" error={errors.title?.message}>
        <Input
          id="job-title"
          maxLength={JOB_LIMITS.titleMax}
          aria-invalid={errors.title ? true : undefined}
          aria-describedby={describedBy(errors.title ? "job-title-error" : undefined)}
          {...form.register("title")}
        />
      </FormField>

      <FormField
        id="job-description"
        label="Deskripsi"
        error={errors.description?.message}
      >
        <Textarea
          id="job-description"
          rows={3}
          maxLength={JOB_LIMITS.descriptionMax}
          aria-invalid={errors.description ? true : undefined}
          aria-describedby={describedBy(
            errors.description ? "job-description-error" : undefined,
          )}
          {...form.register("description")}
        />
      </FormField>

      <FormField
        id="job-instructions"
        label="Instruksi kerja"
        error={errors.instructions?.message}
      >
        <Textarea
          id="job-instructions"
          rows={4}
          maxLength={JOB_LIMITS.instructionsMax}
          aria-invalid={errors.instructions ? true : undefined}
          aria-describedby={describedBy(
            errors.instructions ? "job-instructions-error" : undefined,
          )}
          {...form.register("instructions")}
        />
      </FormField>

      <FormField
        id="job-criteria"
        label="Kriteria diterima"
        error={errors.acceptanceCriteria?.message}
      >
        <Textarea
          id="job-criteria"
          rows={3}
          maxLength={JOB_LIMITS.acceptanceCriteriaMax}
          aria-invalid={errors.acceptanceCriteria ? true : undefined}
          aria-describedby={describedBy(
            errors.acceptanceCriteria ? "job-criteria-error" : undefined,
          )}
          {...form.register("acceptanceCriteria")}
        />
      </FormField>

      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
        <FormField
          id="job-deliverable"
          label="Bentuk hasil"
          error={errors.deliverableType?.message}
        >
          <Select id="job-deliverable" {...form.register("deliverableType")}>
            {DELIVERABLE_TYPES.map((item) => (
              <option key={item.value} value={item.value}>
                {item.label}
              </option>
            ))}
          </Select>
        </FormField>

        <FormField
          id="job-estimated"
          label="Perkiraan waktu (menit)"
          error={errors.estimatedMinutes?.message}
        >
          <Input
            id="job-estimated"
            type="number"
            inputMode="numeric"
            min={JOB_LIMITS.estimatedMinutesMin}
            max={JOB_LIMITS.estimatedMinutesMax}
            step={1}
            aria-invalid={errors.estimatedMinutes ? true : undefined}
            aria-describedby={describedBy(
              errors.estimatedMinutes ? "job-estimated-error" : undefined,
            )}
            {...form.register("estimatedMinutes", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          id="job-reward"
          label="Tarif (IDR, angka bulat)"
          error={errors.rewardIdr?.message}
        >
          <Input
            id="job-reward"
            inputMode="numeric"
            placeholder="20000"
            aria-invalid={errors.rewardIdr ? true : undefined}
            aria-describedby={describedBy(
              errors.rewardIdr ? "job-reward-error" : undefined,
            )}
            {...form.register("rewardIdr")}
          />
        </FormField>

        <FormField
          id="job-quota"
          label="Kuota pekerja"
          error={errors.quota?.message}
        >
          <Input
            id="job-quota"
            type="number"
            inputMode="numeric"
            min={JOB_LIMITS.quotaMin}
            max={JOB_LIMITS.quotaMax}
            step={1}
            aria-invalid={errors.quota ? true : undefined}
            aria-describedby={describedBy(
              errors.quota ? "job-quota-error" : undefined,
            )}
            {...form.register("quota", { valueAsNumber: true })}
          />
        </FormField>

        <FormField
          id="job-deadline"
          label="Tenggat (WIB)"
          error={errors.deadlineAt?.message}
        >
          <Input
            id="job-deadline"
            type="datetime-local"
            aria-invalid={errors.deadlineAt ? true : undefined}
            aria-describedby={describedBy(
              errors.deadlineAt ? "job-deadline-error" : undefined,
            )}
            {...form.register("deadlineAt")}
          />
        </FormField>

        <FormField
          id="job-revision"
          label="Batas revisi"
          error={errors.revisionLimit?.message}
        >
          <Input
            id="job-revision"
            type="number"
            inputMode="numeric"
            min={0}
            max={JOB_LIMITS.revisionLimitMax}
            step={1}
            aria-invalid={errors.revisionLimit ? true : undefined}
            aria-describedby={describedBy(
              errors.revisionLimit ? "job-revision-error" : undefined,
            )}
            {...form.register("revisionLimit", { valueAsNumber: true })}
          />
        </FormField>
      </div>

      <FormField
        id="job-commitment"
        label="Komitmen pembayaran"
        hint="Jelaskan bagaimana dan kapan upah dibayar di luar Pulih."
        error={errors.paymentCommitment?.message}
      >
        <Textarea
          id="job-commitment"
          rows={2}
          maxLength={JOB_LIMITS.paymentCommitmentMax}
          aria-invalid={errors.paymentCommitment ? true : undefined}
          aria-describedby={describedBy(
            "job-commitment-hint",
            errors.paymentCommitment ? "job-commitment-error" : undefined,
          )}
          {...form.register("paymentCommitment")}
        />
      </FormField>

      <fieldset className="flex flex-col gap-2">
        <legend className="text-sm font-medium text-foreground">
          Keterampilan (maksimal {JOB_LIMITS.skillMax})
        </legend>
        {skills.length === 0 ? (
          <FieldMessage>Belum ada daftar keterampilan.</FieldMessage>
        ) : (
          <div className="flex flex-col gap-2">
            {skills.map((skill) => {
              const selected = selectedSkills.find(
                (item) => item.skillCode === skill.code,
              );
              return (
                <div
                  key={skill.code}
                  className="flex flex-wrap items-center gap-3 rounded-md border border-border px-3 py-2"
                >
                  <label className="flex min-h-11 flex-1 items-center gap-2 text-sm text-foreground">
                    <input
                      type="checkbox"
                      className="h-4 w-4 rounded border-input"
                      checked={Boolean(selected)}
                      disabled={!selected && atSkillLimit}
                      onChange={(event) =>
                        toggleSkill(skill.code, event.target.checked)
                      }
                    />
                    {skill.name}
                  </label>
                  {selected ? (
                    <label className="flex items-center gap-2 text-sm text-muted-foreground">
                      Level
                      <Select
                        className="w-24"
                        value={String(selected.minLevel)}
                        onChange={(event) =>
                          setSkillLevel(skill.code, Number(event.target.value))
                        }
                      >
                        {[1, 2, 3, 4].map((level) => (
                          <option key={level} value={level}>
                            {level}
                          </option>
                        ))}
                      </Select>
                    </label>
                  ) : (
                    <Badge variant="outline">belum dipilih</Badge>
                  )}
                </div>
              );
            })}
          </div>
        )}
        {skillsError() ? (
          <FieldMessage invalid role="alert">
            {skillsError()}
          </FieldMessage>
        ) : null}
      </fieldset>

      <label className="flex min-h-11 items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-input"
          disabled={mode === "edit" || demoOnlyLocked}
          {...form.register("demoOnly")}
        />
        Nominal pekerjaan ini tidak dibayarkan
      </label>
      {mode === "edit" ? (
        <FieldMessage>
          Jenis pendanaan tetap mengikuti pilihan saat draf dibuat.
        </FieldMessage>
      ) : demoOnlyLocked ? (
        <FieldMessage>
          Nominal dari organisasi ini tidak dibayarkan.
        </FieldMessage>
      ) : null}

      {errorMessage ? (
        <FieldMessage invalid role="alert">
          {errorMessage}
        </FieldMessage>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        <Button
          type="button"
          variant="outline"
          className="min-h-11"
          disabled={submitting}
          onClick={onCancel}
        >
          Batal
        </Button>
        <Button type="submit" className="min-h-11" disabled={submitting}>
          {submitting
            ? "Menyimpan..."
            : mode === "edit"
              ? "Simpan draf"
              : "Buat draf"}
        </Button>
      </div>
    </form>
  );
}
