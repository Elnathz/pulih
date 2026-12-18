"use client";

import { useId, useState } from "react";
import { Search, SlidersHorizontal } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { JOB_LIMITS, type KaryaJob, type KaryaSkill } from "../constants";
import { groupKaryaSkills } from "../skill-groups";
import type { JobFormValues } from "./partner-schema";

type Requirements = JobFormValues["skillRequirements"];

export function JobSkillPicker({ skills, saved, selected, disabled, onApply }: {
  skills: readonly KaryaSkill[] | undefined;
  saved?: KaryaJob["skills"];
  selected: Requirements;
  disabled: boolean;
  onApply: (value: Requirements) => void;
}) {
  const id = useId();
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [category, setCategory] = useState("");
  const [pending, setPending] = useState<Requirements>([]);
  const available = skills ?? [];
  const groups = groupKaryaSkills(available);
  const searchText = search.trim().toLocaleLowerCase("id");
  const visibleGroups = Array.from(groups).filter(([name]) => !category || name === category)
    .map(([name, items]) => ({
      name, items: items.filter((skill) => `${name} ${skill.name}`.toLocaleLowerCase("id").includes(searchText)),
    }))
    .filter(({ items }) => items.length > 0);
  function skillName(code: string) {
    return available.find((skill) => skill.code === code)?.name
      ?? saved?.find(({ skillCode }) => skillCode === code)?.skillName
      ?? code;
  }
  const unavailable = pending.filter(({ skillCode }) => !available.some(({ code }) => code === skillCode));

  return (
    <div className="space-y-2">
      {selected.length > 0 && (
        <p className="break-words text-sm text-muted-foreground">{selected.map(({ skillCode }) => skillName(skillCode)).join(", ")}</p>
      )}
      <Dialog open={open} onOpenChange={(next) => {
        setOpen(next);
        if (next) {
          setPending(selected);
          setSearch("");
          setCategory("");
        }
      }}>
        <DialogTrigger asChild>
          <Button type="button" variant="outline" className="min-h-11" disabled={disabled || !skills || (!skills.length && !selected.length)}>
            <SlidersHorizontal aria-hidden="true" /> Pilih keterampilan
          </Button>
        </DialogTrigger>
        <DialogContent className="max-h-[calc(100dvh-2rem)] max-w-xl gap-0 overflow-hidden p-0">
          <header className="space-y-4 border-b border-border p-4 sm:p-6">
            <div className="pr-10">
              <DialogTitle>Pilih keterampilan</DialogTitle>
              <DialogDescription className="mt-1">Pilih hingga {JOB_LIMITS.skillMax} keterampilan yang dibutuhkan.</DialogDescription>
            </div>
            <div className="grid gap-2 sm:grid-cols-[minmax(0,1fr)_minmax(0,11rem)]">
              <label className="relative">
                <span className="sr-only">Cari keterampilan</span>
                <Search aria-hidden="true" className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />
                <Input type="search" className="pl-9" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Cari keterampilan" />
              </label>
              <Select aria-label="Kategori keterampilan" value={category} onChange={(event) => setCategory(event.target.value)}>
                <option value="">Semua kategori</option>
                {Array.from(groups.keys(), (name) => <option key={name} value={name}>{name}</option>)}
              </Select>
            </div>
          </header>
          <div className="min-h-0 overflow-y-auto overscroll-contain px-4 sm:px-6">
            {unavailable.length > 0 && (
              <section className="border-b border-border py-3">
                <h3 className="text-sm font-semibold">Keterampilan yang tidak tersedia</h3>
                <ul>
                  {unavailable.map(({ skillCode }) => (
                    <li key={skillCode} className="flex min-h-11 items-center justify-between gap-2 text-sm">
                      <span className="wrap-anywhere">{skillName(skillCode)}</span>
                      <Button type="button" variant="ghost" aria-label={`Hapus ${skillName(skillCode)}`}
                        onClick={() => setPending((current) => current.filter((value) => value.skillCode !== skillCode))}>
                        Hapus
                      </Button>
                    </li>
                  ))}
                </ul>
              </section>
            )}
            {visibleGroups.length === 0 && <p className="py-6 text-sm text-muted-foreground">Tidak ada keterampilan yang cocok.</p>}
            {visibleGroups.map(({ name, items }) => (
              <section key={name} className="py-3">
                <h3 className="pb-1 text-sm font-semibold text-primary">{name}</h3>
                <ul className="divide-y divide-border">
                  {items.map((skill) => {
                    const item = pending.find(({ skillCode }) => skillCode === skill.code);
                    const checkboxId = `${id}-${skill.code}`;
                    return (
                      <li key={skill.code} className="flex min-h-12 flex-wrap items-center gap-x-4">
                        <label htmlFor={checkboxId} className="flex min-h-11 flex-1 items-center gap-3 py-1 text-sm">
                          <Checkbox id={checkboxId} checked={Boolean(item)} disabled={!item && pending.length >= JOB_LIMITS.skillMax}
                            onChange={(event) => {
                              const checked = event.target.checked;
                              setPending((current) => checked
                                ? [...current, { skillCode: skill.code, minLevel: 1 }]
                                : current.filter(({ skillCode }) => skillCode !== skill.code));
                            }} />
                          {skill.name}
                        </label>
                        {item && (
                          <Select aria-label={`Tingkat minimum ${skill.name}`} value={String(item.minLevel)} className="w-auto"
                            onChange={(event) => {
                              const minLevel = Number(event.target.value);
                              setPending((current) => current.map((value) =>
                                value.skillCode === skill.code ? { ...value, minLevel } : value));
                            }}>
                            {[1, 2, 3, 4].map((level) => <option key={level} value={level}>Tingkat {level}</option>)}
                          </Select>
                        )}
                      </li>
                    );
                  })}
                </ul>
              </section>
            ))}
          </div>
          <footer className="flex flex-wrap items-center justify-between gap-2 border-t border-border p-4 sm:px-6">
            <p className="text-sm text-muted-foreground" role="status">{pending.length} dari {JOB_LIMITS.skillMax} dipilih</p>
            <div className="flex gap-2">
              <DialogClose asChild><Button type="button" variant="ghost">Batal</Button></DialogClose>
              <Button type="button" onClick={() => { onApply(pending); setOpen(false); }}>Simpan pilihan</Button>
            </div>
          </footer>
        </DialogContent>
      </Dialog>
    </div>
  );
}
