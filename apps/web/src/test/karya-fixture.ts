import type { components } from "@pulih/contracts";

type Assignment = components["schemas"]["KaryaAssignmentItemDto"];

/**
 * Synthetic worker assignment for Karya UI specs. Kept out of `features/` so it
 * is never bundled; only specs import it. Values are fully fabricated.
 */
export function makeAssignment(
  partial: Partial<Assignment> = {},
): Assignment {
  return {
    id: "aaaaaaaa-aaaa-4aaa-8aaa-aaaaaaaaaaaa",
    jobId: "55555555-5555-4555-8555-555555555555",
    partnerId: "66666666-6666-4666-8666-666666666666",
    partner: {
      id: "66666666-6666-4666-8666-666666666666",
      displayName: "Mitra Uji",
      demoOnly: true,
      status: "VERIFIED",
      verifiedAt: "2026-12-02T00:00:00.000Z",
    },
    workerId: "worker-1",
    workerUsername: "pekerja_uji",
    status: "ASSIGNED",
    titleSnapshot: "Tulis ringkasan artikel",
    instructionsSnapshot: "Ikuti instruksi ini.",
    deliverableTypeSnapshot: "TEXT",
    criteriaSnapshot: "Kriteria contoh yang jelas.",
    rewardSnapshot: "20000",
    deadlineSnapshot: "2026-12-31T00:00:00.000Z",
    revisionLimitSnapshot: 2,
    paymentCommitmentSnapshot: "Dibayar penuh setelah kiriman disetujui.",
    demoOnlySnapshot: true,
    fundingStatusSnapshot: "SANDBOX_FUNDED",
    fundingLabel: "Dana sandbox",
    nonEscrowNotice: "Pembayaran dilakukan di luar Pulih, bukan escrow.",
    revisionsUsed: 0,
    assignedAt: "2026-12-01T00:00:00.000Z",
    startedAt: null,
    expiresAt: null,
    updatedAt: "2026-12-01T00:00:00.000Z",
    ...partial,
  };
}
