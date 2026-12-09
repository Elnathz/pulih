import { z } from "zod";
import {
  DESCRIPTION_MAX_LENGTH,
  PLATFORM_MAX_LENGTH,
  PLATFORM_MIN_LENGTH,
  REPORT_CATEGORIES,
  TARGET_MAX_LENGTH,
  TARGET_MIN_LENGTH,
} from "./constants";

const categoryValues = REPORT_CATEGORIES.map((item) => item.id) as [
  (typeof REPORT_CATEGORIES)[number]["id"],
  ...(typeof REPORT_CATEGORIES)[number]["id"][],
];

/**
 * Public report form (`D-035`, PRD F08). Mirrors the API DTO lengths so the user
 * gets feedback before the request; the API still re-validates everything.
 */
export const reportFormSchema = z.object({
  category: z.enum(categoryValues, {
    error: "Pilih jenis yang dilaporkan.",
  }),
  platform: z
    .string()
    .trim()
    .min(
      PLATFORM_MIN_LENGTH,
      `Sebutkan tempatnya, minimal ${PLATFORM_MIN_LENGTH} karakter.`,
    )
    .max(
      PLATFORM_MAX_LENGTH,
      `Maksimal ${PLATFORM_MAX_LENGTH} karakter.`,
    ),
  target: z
    .string()
    .trim()
    .min(TARGET_MIN_LENGTH, "Tuliskan yang ingin dilaporkan.")
    .max(TARGET_MAX_LENGTH, `Maksimal ${TARGET_MAX_LENGTH} karakter.`)
    // The API rejects raw HTML; catching it here saves a round trip.
    .refine((value) => !/[<>]/.test(value), "Tanda < dan > tidak dipakai di sini."),
  description: z
    .string()
    .trim()
    .max(
      DESCRIPTION_MAX_LENGTH,
      `Catatan maksimal ${DESCRIPTION_MAX_LENGTH} karakter.`,
    )
    .optional(),
  observedAt: z.string().min(1, "Isi kapan kamu melihatnya."),
  enableTracking: z.boolean(),
});

export type ReportFormValues = z.infer<typeof reportFormSchema>;
