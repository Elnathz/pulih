"use client";

import * as React from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { KaryaSkill } from "./constants";
import type { KaryaJobFilters } from "./karya-api";
interface JobFiltersProps {
  skills: readonly KaryaSkill[];
  filters: KaryaJobFilters;
  onChange: (filters: KaryaJobFilters) => void;
  disabled?: boolean;
}

const SEARCH_MAX_LENGTH = 80;

/**
 * Search, skill, and sandbox filters for the Karya listing. Only what the API
 * accepts is sent (`q` max 80, `skillCode` max 48, `demoOnly` boolean); the
 * parent owns the state so the query key stays in sync with the inputs.
 */
export function JobFilters({
  skills,
  filters,
  onChange,
  disabled = false,
}: JobFiltersProps) {
  // Local draft keeps typing cheap; the committed value only changes on submit.
  const [query, setQuery] = React.useState(filters.q ?? "");

  const hasFilters =
    Boolean(filters.q) || Boolean(filters.skillCode) || Boolean(filters.demoOnly);

  function submitSearch(event: React.FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim().slice(0, SEARCH_MAX_LENGTH);
    onChange({ ...filters, ...(trimmed ? { q: trimmed } : { q: undefined }) });
  }

  function reset() {
    setQuery("");
    onChange({});
  }

  return (
    <form
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
      onSubmit={submitSearch}
      role="search"
    >
      <div className="flex flex-col gap-2 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label
            htmlFor="karya-search"
            className="text-sm font-medium text-foreground"
          >
            Cari pekerjaan
          </label>
          <Input
            id="karya-search"
            type="search"
            value={query}
            maxLength={SEARCH_MAX_LENGTH}
            disabled={disabled}
            placeholder="Judul atau deskripsi pekerjaan"
            aria-describedby="karya-filter-help"
            onChange={(event) => setQuery(event.target.value)}
          />
        </div>
        <Button type="submit" className="min-h-11 sm:w-auto" disabled={disabled}>
          <Search className="h-4 w-4" aria-hidden="true" />
          Cari
        </Button>
      </div>

      <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
        <div className="flex min-w-0 flex-1 flex-col gap-1.5">
          <label
            htmlFor="karya-skill"
            className="text-sm font-medium text-foreground"
          >
            Keterampilan
          </label>
          <Select
            id="karya-skill"
            value={filters.skillCode ?? ""}
            disabled={disabled}
            onChange={(event) =>
              onChange({
                ...filters,
                skillCode: event.target.value || undefined,
              })
            }
          >
            <option value="">Semua keterampilan</option>
            {skills.map((skill) => (
              <option key={skill.code} value={skill.code}>
                {skill.name}
              </option>
            ))}
          </Select>
        </div>

        <label className="flex min-h-11 items-center gap-2 text-sm text-foreground">
          <input
            type="checkbox"
            className="h-4 w-4 rounded border-input"
            checked={Boolean(filters.demoOnly)}
            disabled={disabled}
            onChange={(event) =>
              onChange({
                ...filters,
                demoOnly: event.target.checked ? true : undefined,
              })
            }
          />
          Hanya pekerjaan sandbox
        </label>

        {hasFilters ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11 sm:ml-auto"
            disabled={disabled}
            onClick={reset}
          >
            <X className="h-4 w-4" aria-hidden="true" />
            Hapus filter
          </Button>
        ) : null}
      </div>

      <p id="karya-filter-help" className="text-xs text-muted-foreground">
        Pencarian maksimal {SEARCH_MAX_LENGTH} karakter. Pekerjaan sandbox tidak
        memakai uang sungguhan.
      </p>
    </form>
  );
}
