import { z } from "zod";
import { CHECKIN_TRIGGER_OPTIONS, GAMBLING_STATUS_OPTIONS } from "./constants";

const statusValues = GAMBLING_STATUS_OPTIONS.map((item) => item.value) as [
  (typeof GAMBLING_STATUS_OPTIONS)[number]["value"],
  ...(typeof GAMBLING_STATUS_OPTIONS)[number]["value"][],
];

const triggerValues = CHECKIN_TRIGGER_OPTIONS.map((item) => item.code) as [
  (typeof CHECKIN_TRIGGER_OPTIONS)[number]["code"],
  ...(typeof CHECKIN_TRIGGER_OPTIONS)[number]["code"][],
];

export const checkinFormSchema = z.object({
  gamblingStatus: z.enum(statusValues, {
    error: "Pilih status kondisi hari ini terlebih dahulu.",
  }),
  urgeLevel: z.number().int().min(0).max(10).nullable(),
  triggers: z
    .array(z.enum(triggerValues))
    .max(5, "Pilih maksimal 5 pemicu.")
    .refine(
      (items) => new Set(items).size === items.length,
      "Pemicu tidak boleh duplikat.",
    ),
  note: z
    .string()
    .trim()
    .max(1000, "Catatan pribadi maksimal 1000 karakter."),
});

export type CheckinFormValues = z.infer<typeof checkinFormSchema>;
