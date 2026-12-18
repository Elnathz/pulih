import { z } from "zod";
import {
  JOB_LIMITS,
  type CreatePartnerJobInput,
  type UpdatePartnerJobInput,
} from "../constants";

const WIB_OFFSET_MS = 7 * 60 * 60 * 1000;

/** ISO instant -> `datetime-local` string in WIB (UTC+7), deterministic. */
export function toWibInput(iso: string): string {
  const ms = new Date(iso).getTime();
  if (Number.isNaN(ms)) return "";
  return new Date(ms + WIB_OFFSET_MS).toISOString().slice(0, 16);
}

/** `datetime-local` string in WIB -> RFC3339 instant with an explicit offset. */
export function fromWibInput(value: string): string {
  return `${value}:00+07:00`;
}

const skillRequirementSchema = z.object({
  skillCode: z.string().trim().min(2).max(48),
  minLevel: z.number().int().min(1).max(4),
});

/**
 * Mirror of `CreatePartnerJobDto` (TDD 6.2, WBS 4.5.2). The API stays the
 * source of truth; this only stops an obviously invalid draft early.
 */
export const jobFormSchema = z.object({
  title: z
    .string()
    .trim()
    .min(JOB_LIMITS.titleMin, `Judul minimal ${JOB_LIMITS.titleMin} karakter.`)
    .max(JOB_LIMITS.titleMax, `Judul maksimal ${JOB_LIMITS.titleMax} karakter.`),
  description: z
    .string()
    .trim()
    .min(JOB_LIMITS.descriptionMin, `Deskripsi minimal ${JOB_LIMITS.descriptionMin} karakter.`)
    .max(JOB_LIMITS.descriptionMax, `Deskripsi maksimal ${JOB_LIMITS.descriptionMax} karakter.`),
  instructions: z
    .string()
    .trim()
    .min(JOB_LIMITS.instructionsMin, `Instruksi minimal ${JOB_LIMITS.instructionsMin} karakter.`)
    .max(JOB_LIMITS.instructionsMax, `Instruksi maksimal ${JOB_LIMITS.instructionsMax} karakter.`),
  deliverableType: z.enum(["TEXT", "FILE", "TEXT_AND_FILE", "VIDEO"]),
  acceptanceCriteria: z
    .string()
    .trim()
    .min(
      JOB_LIMITS.acceptanceCriteriaMin,
      `Kriteria minimal ${JOB_LIMITS.acceptanceCriteriaMin} karakter.`,
    )
    .max(
      JOB_LIMITS.acceptanceCriteriaMax,
      `Kriteria maksimal ${JOB_LIMITS.acceptanceCriteriaMax} karakter.`,
    ),
  estimatedMinutes: z
    .number()
    .int()
    .min(JOB_LIMITS.estimatedMinutesMin, `Minimal ${JOB_LIMITS.estimatedMinutesMin} menit.`)
    .max(JOB_LIMITS.estimatedMinutesMax, `Maksimal ${JOB_LIMITS.estimatedMinutesMax} menit.`),
  rewardIdr: z
    .string()
    .trim()
    .regex(
      new RegExp(`^\\d{1,${JOB_LIMITS.rewardMaxDigits}}$`),
      `Tarif berupa angka bulat, maksimal ${JOB_LIMITS.rewardMaxDigits} digit.`,
    ),
  quota: z
    .number()
    .int()
    .min(JOB_LIMITS.quotaMin, `Kuota minimal ${JOB_LIMITS.quotaMin}.`)
    .max(JOB_LIMITS.quotaMax, `Kuota maksimal ${JOB_LIMITS.quotaMax}.`),
  deadlineAt: z
    .string()
    .min(1, "Tenggat wajib diisi.")
    .refine((value) => {
      const time = new Date(fromWibInput(value)).getTime();
      return !Number.isNaN(time) && time > Date.now();
    }, "Tenggat harus di masa depan."),
  revisionLimit: z
    .number()
    .int()
    .min(0)
    .max(JOB_LIMITS.revisionLimitMax, `Batas revisi maksimal ${JOB_LIMITS.revisionLimitMax}.`),
  paymentCommitment: z
    .string()
    .trim()
    .min(
      JOB_LIMITS.paymentCommitmentMin,
      `Komitmen pembayaran minimal ${JOB_LIMITS.paymentCommitmentMin} karakter.`,
    )
    .max(
      JOB_LIMITS.paymentCommitmentMax,
      `Komitmen pembayaran maksimal ${JOB_LIMITS.paymentCommitmentMax} karakter.`,
    ),
  demoOnly: z.boolean(),
  skillRequirements: z
    .array(skillRequirementSchema)
    .max(JOB_LIMITS.skillMax, `Maksimal ${JOB_LIMITS.skillMax} keterampilan.`),
});

export type JobFormValues = z.infer<typeof jobFormSchema>;

export function toCreatePayload(values: JobFormValues): CreatePartnerJobInput {
  return {
    title: values.title,
    description: values.description,
    instructions: values.instructions,
    deliverableType: values.deliverableType,
    acceptanceCriteria: values.acceptanceCriteria,
    estimatedMinutes: values.estimatedMinutes,
    rewardIdr: values.rewardIdr,
    quota: values.quota,
    deadlineAt: fromWibInput(values.deadlineAt),
    revisionLimit: values.revisionLimit,
    paymentCommitment: values.paymentCommitment,
    demoOnly: values.demoOnly,
    ...(values.skillRequirements.length > 0
      ? { skillRequirements: values.skillRequirements }
      : {}),
  };
}

/** `demoOnly` is fixed at creation, so PATCH deliberately omits it. */
export function toUpdatePayload(
  values: JobFormValues,
  revision: number,
): UpdatePartnerJobInput {
  const { demoOnly, ...rest } = toCreatePayload(values);
  void demoOnly;
  // Always send skills on PATCH so clearing every skill also persists (`[]`).
  return { revision, ...rest, skillRequirements: values.skillRequirements };
}
