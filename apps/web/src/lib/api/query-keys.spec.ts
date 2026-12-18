import { QueryClient } from "@tanstack/react-query";
import { describe, expect, it } from "vitest";
import { clearPrivateQueryCache, queryKeys } from "./query-keys";

describe("queryKeys and clearPrivateQueryCache", () => {
  it("scopes private keys with userId and removes only user queries on logout", () => {
    const queryClient = new QueryClient();

    queryClient.setQueryData(queryKeys.health(), { data: { status: "ok" } });
    queryClient.setQueryData(
      queryKeys.interventionTemplates("STRESS", 4),
      { data: [] },
    );
    queryClient.setQueryData(queryKeys.screeningInstrument(), {
      mode: "REFLECTION_ONLY",
    });
    queryClient.setQueryData(queryKeys.me("user-1"), { pseudonym: "Budi" });
    queryClient.setQueryData(queryKeys.dashboard("user-1"), { streak: 2 });
    queryClient.setQueryData(queryKeys.dashboardWindow("user-1", 30), {
      windowDays: 30,
    });
    queryClient.setQueryData(queryKeys.optionalConsentVersions("user-1"), []);
    queryClient.setQueryData(queryKeys.interventionSessions("user-1"), []);
    queryClient.setQueryData(queryKeys.recoverySummary("user-1"), {
      totalCheckins: 1,
    });
    queryClient.setQueryData(queryKeys.financeSummary("user-1", "2026-12-01:2026-12-06"), {
      netCashflowIdr: "0",
    });
    queryClient.setQueryData(queryKeys.financeKaryaImports("user-1"), []);
    queryClient.setQueryData(queryKeys.communityCircles("user-1"), []);
    queryClient.setQueryData(queryKeys.notifications("user-1"), []);
    queryClient.setQueryData(
      queryKeys.assignmentConversation("user-1", "assign-1"),
      {},
    );
    queryClient.setQueryData(
      queryKeys.conversationMessages("user-1", "conv-1"),
      [],
    );
    queryClient.setQueryData(
      queryKeys.consultationProfessionals("user-1"),
      [],
    );
    queryClient.setQueryData(
      queryKeys.professionalSlots("user-1", "prof-1"),
      [],
    );
    queryClient.setQueryData(
      queryKeys.consultationAppointments("user-1"),
      [],
    );

    clearPrivateQueryCache(queryClient);

    expect(queryClient.getQueryData(queryKeys.health())).toEqual({
      data: { status: "ok" },
    });
    expect(
      queryClient.getQueryData(queryKeys.interventionTemplates("STRESS", 4)),
    ).toEqual({ data: [] });
    expect(
      queryClient.getQueryData(queryKeys.screeningInstrument()),
    ).toEqual({ mode: "REFLECTION_ONLY" });
    expect(queryClient.getQueryData(queryKeys.me("user-1"))).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.dashboard("user-1")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.dashboardWindow("user-1", 30)),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.optionalConsentVersions("user-1")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.interventionSessions("user-1")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.recoverySummary("user-1")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(
        queryKeys.financeSummary("user-1", "2026-12-01:2026-12-06"),
      ),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.financeKaryaImports("user-1")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.communityCircles("user-1")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.notifications("user-1")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(
        queryKeys.assignmentConversation("user-1", "assign-1"),
      ),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(
        queryKeys.conversationMessages("user-1", "conv-1"),
      ),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.consultationProfessionals("user-1")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.professionalSlots("user-1", "prof-1")),
    ).toBeUndefined();
    expect(
      queryClient.getQueryData(queryKeys.consultationAppointments("user-1")),
    ).toBeUndefined();
  });

  it("lets the notifications scope cover both the all and unread buckets", () => {
    // Regression guard: `invalidateQueries` matches by prefix, so a scope key
    // that stops being a prefix of both buckets would silently leave the unread
    // list stale after a mark-read.
    const scope = queryKeys.notificationsScope("user-1");
    const all = queryKeys.notifications("user-1", false);
    const unread = queryKeys.notifications("user-1", true);

    expect(all.slice(0, scope.length)).toEqual([...scope]);
    expect(unread.slice(0, scope.length)).toEqual([...scope]);
    expect(all).not.toEqual(unread);
  });
});
