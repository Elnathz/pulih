import { z } from "zod";
import { INTERVENTION_TRIGGER_OPTIONS } from "./constants";

const triggerCodes = INTERVENTION_TRIGGER_OPTIONS.map((item) => item.code) as [
  (typeof INTERVENTION_TRIGGER_OPTIONS)[number]["code"],
  ...(typeof INTERVENTION_TRIGGER_OPTIONS)[number]["code"][],
];

export const urgeLevelSchema = z.number().int().min(0).max(10);

export const createInterventionSessionSchema = z.object({
  templateId: z.string().uuid(),
  triggerCode: z.enum(triggerCodes),
  beforeLevel: urgeLevelSchema.optional(),
  afterLevel: urgeLevelSchema.optional(),
  chosenActions: z.array(z.string().min(1).max(64)).max(20),
  skippedSteps: z.boolean().optional(),
  readyForKarya: z.boolean().optional(),
  completed: z.boolean().optional(),
});

export type CreateInterventionSessionInput = z.infer<
  typeof createInterventionSessionSchema
>;
