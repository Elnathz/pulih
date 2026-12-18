import type { QueryClient } from "@tanstack/react-query";

export type QueryScope = "public" | `user:${string}`;

/**
 * Scoped TanStack Query keys so cached personal data is isolated per user
 * and cleanly purged on logout (AGENTS 8.1, TDD 7).
 */
export const queryKeys = {
  health: () => ["public", "health"] as const,
  publicArticles: (search?: string) =>
    ["public", "articles", { search: search ?? "" }] as const,
  interventionTemplates: (trigger?: string, urgeLevel?: number | null) =>
    [
      "public",
      "interventions",
      "templates",
      { trigger: trigger ?? "all", urgeLevel: urgeLevel ?? null },
    ] as const,
  screeningInstrument: () => ["public", "screening", "instrument"] as const,
  userScope: (userId: string): QueryScope => `user:${userId}`,
  me: (userId: string) => ["user", userId, "me"] as const,
  consents: (userId: string) => ["user", userId, "consents"] as const,
  consentVersions: (userId: string) =>
    ["user", userId, "consent-versions"] as const,
  optionalConsentVersions: (userId: string) =>
    ["user", userId, "optional-consent-versions"] as const,
  interventionSessions: (userId: string) =>
    ["user", userId, "interventions", "sessions"] as const,
  dashboard: (userId: string) => ["user", userId, "dashboard"] as const,
  dashboardWindow: (userId: string, windowDays: number) =>
    ["user", userId, "dashboard", { windowDays }] as const,
  recoverySummary: (userId: string) =>
    ["user", userId, "recovery", "summary"] as const,
  checkins: (userId: string, monthKey: string) =>
    ["user", userId, "checkins", monthKey] as const,
  karyaJobs: (userId: string, filterKey?: string) =>
    ["user", userId, "karya", "jobs", filterKey ?? "all"] as const,
  karyaJob: (userId: string, jobId: string) =>
    ["user", userId, "karya", "job", jobId] as const,
  karyaSkills: (userId: string) =>
    ["user", userId, "karya", "skills"] as const,
  karyaMySkills: (userId: string) =>
    ["user", userId, "karya", "my-skills"] as const,
  karyaAssignments: (userId: string, filterKey: string) =>
    ["user", userId, "karya", "assignments", filterKey] as const,
  karyaAssignment: (userId: string, assignmentId: string) =>
    ["user", userId, "karya", "assignment", assignmentId] as const,
  assignmentConversation: (userId: string, assignmentId: string) =>
    ["user", userId, "karya", "assignment", assignmentId, "conversation"] as const,
  conversationList: (userId: string) =>
    ["user", userId, "conversations", "list"] as const,
  conversationMessages: (userId: string, conversationId: string) =>
    ["user", userId, "conversations", conversationId, "messages"] as const,
  partnerProfile: (userId: string) =>
    ["user", userId, "partner", "profile"] as const,
  partnerJobs: (userId: string) =>
    ["user", userId, "partner", "jobs"] as const,
  financeSummary: (userId: string, period: string) =>
    ["user", userId, "finance", "summary", period] as const,
  financeCategories: (userId: string, directionKey: string) =>
    ["user", userId, "finance", "categories", directionKey] as const,
  financeTransactions: (userId: string, filterKey: string) =>
    ["user", userId, "finance", "transactions", filterKey] as const,
  financeDebts: (userId: string, statusKey: string) =>
    ["user", userId, "finance", "debts", statusKey] as const,
  financeDebtProjection: (userId: string, debtId: string, inputKey: string) =>
    ["user", userId, "finance", "debts", debtId, "projection", inputKey] as const,
  financeGoals: (userId: string, statusKey: string) =>
    ["user", userId, "finance", "goals", statusKey] as const,
  financePayday: (userId: string, cycleMonth?: string) =>
    ["user", userId, "finance", "payday", cycleMonth ?? "current"] as const,
  financeKaryaImports: (userId: string) =>
    ["user", userId, "finance", "karya-imports"] as const,
  communityStatus: (userId: string) =>
    ["user", userId, "community", "status"] as const,
  communityFeed: (userId: string, filterKey: string) =>
    ["user", userId, "community", "feed", filterKey] as const,
  communityMine: (userId: string) =>
    ["user", userId, "community", "mine"] as const,
  communityPost: (userId: string, postId: string) =>
    ["user", userId, "community", "post", postId] as const,
  communityComments: (userId: string, postId: string) =>
    ["user", userId, "community", "post", postId, "comments"] as const,
  communityBlocks: (userId: string) =>
    ["user", userId, "community", "blocks"] as const,
  communityCircles: (userId: string) =>
    ["user", userId, "community", "circles"] as const,
  moderationQueue: (userId: string, scope: string, statusKey: string) =>
    ["user", userId, "moderation", "queue", scope, statusKey] as const,
  moderationSanctions: (userId: string, activeOnly: boolean) =>
    ["user", userId, "moderation", "sanctions", { activeOnly }] as const,
  moderationWriteFlag: (userId: string) =>
    ["user", userId, "moderation", "write-flag"] as const,
  moderationAudit: (userId: string, entityType: string) =>
    ["user", userId, "moderation", "audit", entityType] as const,
  myReports: (userId: string) =>
    ["user", userId, "reports", "mine"] as const,
  notificationsScope: (userId: string) =>
    ["user", userId, "notifications"] as const,
  notifications: (userId: string, unreadOnly = false) =>
    [
      "user",
      userId,
      "notifications",
      unreadOnly ? "unread" : "all",
    ] as const,
  moderationReportQueue: (userId: string, statusKey: string) =>
    ["user", userId, "moderation", "gambling-reports", statusKey] as const,
  adminPartners: (userId: string, statusKey: string) =>
    ["user", userId, "admin", "partners", statusKey] as const,
  adminJobs: (userId: string, statusKey: string) =>
    ["user", userId, "admin", "jobs", statusKey] as const,
  adminDisputes: (userId: string, statusKey: string) =>
    ["user", userId, "admin", "disputes", statusKey] as const,
  adminArticles: (userId: string, statusKey: string) =>
    ["user", userId, "admin", "articles", statusKey] as const,
  adminArticle: (userId: string, articleId: string) =>
    ["user", userId, "admin", "articles", articleId] as const,
  consultationProfessionals: (userId: string) =>
    ["user", userId, "consultation", "professionals"] as const,
  professionalSlots: (userId: string, professionalId: string) =>
    ["user", userId, "consultation", "professionals", professionalId, "slots"] as const,
  consultationAppointments: (userId: string) =>
    ["user", userId, "consultation", "appointments"] as const,
} as const;

/** Clear all user-scoped queries when ending a session. */
export function clearPrivateQueryCache(queryClient: QueryClient): void {
  queryClient.removeQueries({
    predicate: (query) => query.queryKey[0] === "user",
  });
}
