"use client";

import * as React from "react";
import { Award, ChevronDown, ChevronUp } from "lucide-react";
import { Alert, AlertDescription } from "@/components/ui/alert";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Select } from "@/components/ui/select";
import { formatDateId } from "@/lib/format";
import {
  SELF_DECLARED_SKILL_LEVELS,
  USER_SKILL_SOURCE_LABELS,
  type KaryaSkill,
  type UserSkill,
} from "./constants";
import {
  karyaSkillErrorMessage,
  useDeleteMyKaryaSkill,
  useMyKaryaSkills,
  useUpsertMyKaryaSkill,
} from "./karya-api";

interface KaryaSkillsPanelProps {
  userId: string | null;
  skills: KaryaSkill[];
  enabled?: boolean;
}

/**
 * Self-declared & verified worker skill panel (`D-036`, `WBS 5.1/5.2`, `PRD FR-12.2`).
 * Relapse never reduces levels or revokes Karya access.
 */
export function KaryaSkillsPanel({
  userId,
  skills,
  enabled = true,
}: KaryaSkillsPanelProps) {
  const [expanded, setExpanded] = React.useState(false);
  const [actionError, setActionError] = React.useState<string | null>(null);
  const mySkillsQuery = useMyKaryaSkills(userId, enabled);
  const upsertSkill = useUpsertMyKaryaSkill(userId);
  const deleteSkill = useDeleteMyKaryaSkill(userId);

  const mySkillsMap = React.useMemo(() => {
    const map = new Map<string, UserSkill>();
    for (const item of mySkillsQuery.data ?? []) {
      map.set(item.skillCode, item);
    }
    return map;
  }, [mySkillsQuery.data]);

  const busy = upsertSkill.isPending || deleteSkill.isPending;
  const filledCount = mySkillsQuery.data?.length ?? 0;

  function handleChange(skillCode: string, nextValue: string) {
    setActionError(null);
    if (nextValue === "") {
      deleteSkill.mutate(skillCode, {
        onError: (error) => setActionError(karyaSkillErrorMessage(error)),
      });
      return;
    }
    const level = Number(nextValue);
    if (level !== 1 && level !== 2) return;
    upsertSkill.mutate(
      { skillCode, input: { level } },
      {
        onError: (error) => setActionError(karyaSkillErrorMessage(error)),
      },
    );
  }

  return (
    <section
      aria-label="Keterampilan saya"
      className="flex flex-col gap-3 rounded-lg border border-border bg-secondary/35 p-4"
    >
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 flex-col gap-1">
          <div className="flex flex-wrap items-center gap-2">
            <Award className="h-4 w-4 text-primary" aria-hidden="true" />
            <h2 className="text-base font-semibold text-foreground">
              Keterampilan saya
            </h2>
            <Badge variant="outline">
              {skills.length > 0
                ? `${filledCount} dari ${skills.length} keterampilan terisi`
                : `${filledCount} keterampilan terisi`}
            </Badge>
          </div>
          <p className="text-xs text-muted-foreground">
            {filledCount > 0
              ? (mySkillsQuery.data ?? [])
                  .map((s) => `${s.skillName} Lv.${s.level}`)
                  .join(", ")
              : "Tandai keterampilan dasar agar kecocokan pekerjaan langsung terlihat."}
          </p>
        </div>

        <Button
          type="button"
          variant="outline"
          size="sm"
          className="min-h-11 shrink-0"
          aria-expanded={expanded}
          onClick={() => setExpanded((prev) => !prev)}
        >
          {expanded ? (
            <>
              Tutup pengaturan
              <ChevronUp className="h-4 w-4" aria-hidden="true" />
            </>
          ) : (
            <>
              Atur keterampilan
              <ChevronDown className="h-4 w-4" aria-hidden="true" />
            </>
          )}
        </Button>
      </div>

      {expanded ? (
        <div className="flex flex-col gap-3 border-t border-border pt-3">
          <p className="text-xs leading-relaxed text-muted-foreground">
            Kamu bisa memilih pengakuan awal level 1 atau 2. Level yang lebih
            tinggi terbuka otomatis setelah pekerjaan Karya selesai dan dibayar.
            Kekambuhan tidak pernah menurunkan level atau mencabut akses Karya.
          </p>

          {mySkillsQuery.isError ? (
            <Alert variant="destructive">
              <AlertDescription>
                {karyaSkillErrorMessage(mySkillsQuery.error)}
              </AlertDescription>
            </Alert>
          ) : null}

          {actionError ? (
            <Alert variant="destructive">
              <AlertDescription>{actionError}</AlertDescription>
            </Alert>
          ) : null}

          {skills.length === 0 ? (
            <p className="text-sm text-muted-foreground">
              Katalog keterampilan belum tersedia.
            </p>
          ) : (
            <ul className="grid list-none gap-2.5 sm:grid-cols-2">
              {skills.map((skill) => {
                const current = mySkillsMap.get(skill.code);
                const lockedVerified =
                  current !== undefined && current.source !== "SELF_DECLARED";
                const selectId = `my-skill-${skill.code}`;
                return (
                  <li
                    key={skill.code}
                    className="flex flex-col justify-between gap-2 rounded-md border border-border bg-muted/20 p-3"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <label
                        htmlFor={selectId}
                        className="text-sm font-medium text-foreground"
                      >
                        <span className="sr-only">Level </span>
                        {skill.name}
                      </label>
                      {current ? (
                        <Badge
                          variant={lockedVerified ? "secondary" : "outline"}
                        >
                          {USER_SKILL_SOURCE_LABELS[current.source]} · Lv.
                          {current.level}
                        </Badge>
                      ) : null}
                    </div>

                    <Select
                      id={selectId}
                      aria-label={`Level ${skill.name}`}
                      disabled={busy || lockedVerified}
                      value={current ? String(current.level) : ""}
                      onChange={(event) =>
                        handleChange(skill.code, event.target.value)
                      }
                    >
                      <option value="">Belum diisi</option>
                      {SELF_DECLARED_SKILL_LEVELS.map((opt) => (
                        <option key={opt.level} value={String(opt.level)}>
                          {opt.label}
                        </option>
                      ))}
                      {lockedVerified && current.level > 2 ? (
                        <option value={String(current.level)}>
                          Level {current.level} (terverifikasi)
                        </option>
                      ) : null}
                    </Select>

                    {lockedVerified && current.verifiedAt ? (
                      <p className="text-xs text-muted-foreground">
                        Terkunci oleh verifikasi hasil kerja (
                        {formatDateId(current.verifiedAt)}).
                      </p>
                    ) : null}
                  </li>
                );
              })}
            </ul>
          )}
        </div>
      ) : null}
    </section>
  );
}
