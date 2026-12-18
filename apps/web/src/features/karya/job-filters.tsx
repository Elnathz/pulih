"use client";

import type { FormEvent } from "react";
import { Search, X } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import type { KaryaSkill } from "./constants";
import type { KaryaJobFilters } from "./karya-api";
import { groupKaryaSkills } from "./skill-groups";

interface JobFiltersProps {
  skills: readonly KaryaSkill[];
  filters: KaryaJobFilters;
  query: string;
  onQueryChange: (value: string) => void;
  onChange: (filters: KaryaJobFilters) => void;
  skillsDisabled?: boolean;
}

const SEARCH_MAX_LENGTH = 80;
const SORT_OPTIONS = [
  ["NEWEST", "Terbaru"],
  ["OLDEST", "Terlama"],
  ["PRICE_ASC", "Termurah"],
  ["PRICE_DESC", "Termahal"],
  ["DURATION_ASC", "Tercepat"],
  ["DURATION_DESC", "Durasi terlama"],
] as const satisfies readonly (readonly [NonNullable<KaryaJobFilters["sort"]>, string])[];

/**
 * The parent owns the applied filters so the query key stays in sync with the inputs.
 */
export function JobFilters({
  skills,
  filters,
  query,
  onQueryChange,
  onChange,
  skillsDisabled = false,
}: JobFiltersProps) {
  const hasFilters = Boolean(filters.q || filters.skillCode || filters.sort);
  const skillsByCategory = groupKaryaSkills(skills);

  function submitSearch(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const trimmed = query.trim().slice(0, SEARCH_MAX_LENGTH);
    onChange({ ...filters, q: trimmed || undefined });
  }

  function reset() {
    onQueryChange("");
    onChange({});
  }

  return (
    <form
      className="grid grid-cols-1 items-end gap-3 sm:grid-cols-2 lg:grid-cols-[minmax(0,2fr)_minmax(0,1fr)_minmax(0,1fr)]"
      onSubmit={submitSearch}
      role="search"
    >
      <div className="flex min-w-0 flex-col gap-1.5 sm:col-span-2 lg:col-span-1">
        <label htmlFor="karya-search" className="text-sm font-medium text-foreground">
          Cari pekerjaan
        </label>
        <div className="flex min-w-0 gap-2">
          <Input
            id="karya-search"
            type="search"
            value={query}
            maxLength={SEARCH_MAX_LENGTH}
            className="min-w-0"
            placeholder="Judul atau deskripsi"
            onChange={(event) => onQueryChange(event.target.value)}
          />
          <Button type="submit" className="min-h-11 shrink-0">
            <Search className="size-4" aria-hidden="true" />
            Cari
          </Button>
        </div>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <label htmlFor="karya-skill" className="text-sm font-medium text-foreground">
          Keterampilan
        </label>
        <Select
          id="karya-skill"
          value={filters.skillCode ?? ""}
          disabled={skillsDisabled}
          onChange={(event) => onChange({ ...filters, skillCode: event.target.value || undefined })}
        >
          <option value="">Semua</option>
          {[...skillsByCategory].map(([category, group]) => (
            <optgroup key={category} label={category}>
              {group.map((skill) => (
                <option key={skill.code} value={skill.code}>
                  {skill.name}
                </option>
              ))}
            </optgroup>
          ))}
        </Select>
      </div>

      <div className="flex min-w-0 flex-col gap-1.5">
        <label htmlFor="karya-sort" className="text-sm font-medium text-foreground">
          Urutkan
        </label>
        <Select
          id="karya-sort"
          value={filters.sort ?? ""}
          onChange={(event) => onChange({ ...filters, sort: (event.target.value || undefined) as KaryaJobFilters["sort"] })}
        >
          <option value="">Tenggat terdekat</option>
          {SORT_OPTIONS.map(([value, label]) => (
            <option key={value} value={value}>{label}</option>
          ))}
        </Select>
      </div>

      {hasFilters ? (
        <Button type="button" variant="ghost" className="col-span-full min-h-11 justify-self-start" onClick={reset}>
          <X className="size-4" aria-hidden="true" />
          Hapus filter
        </Button>
      ) : null}
    </form>
  );
}
