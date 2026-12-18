"use client";

import { useState, type FormEvent } from "react";
import { useMutation, useQuery, useQueryClient } from "@tanstack/react-query";
import type { components } from "@pulih/contracts";
import { Button } from "@/components/ui/button";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { apiRequest } from "@/lib/api/client";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type Catalog = components["schemas"]["SkillCatalogDto"];
type SaveEntry = { kind: "skill-categories" | "skills"; code: string; input: { name: string; categoryCode?: string; active?: boolean } };

async function getAccessToken() {
  const client = getSupabaseBrowserClient();
  return (await client?.auth.getSession())?.data.session?.access_token;
}

function catalogCode(name: string) {
  const code = name.normalize("NFD").replace(/\p{Diacritic}/gu, "").toUpperCase()
    .replace(/[^A-Z0-9]+/g, "_").replace(/^_+|_+$/g, "");
  return (code.length > 1 && /^[A-Z]/.test(code) ? code : `K_${code}`).slice(0, 48);
}

const emptySkill = { code: "", name: "", categoryCode: "", active: true };

export function SkillCatalogPanel({ userId }: { userId: string }) {
  const queryClient = useQueryClient();
  const queryKey = ["user", userId, "admin", "karya-skills"] as const;
  const [category, setCategory] = useState({ code: "", name: "" });
  const [skill, setSkill] = useState(emptySkill);
  const [feedback, setFeedback] = useState<{ text: string; error: boolean }>();
  const catalog = useQuery({
    queryKey,
    queryFn: async () => (await apiRequest<Catalog>("/admin/karya/skill-catalog", { accessToken: await getAccessToken() })).data,
  });
  const save = useMutation({
    mutationFn: async ({ kind, code, input }: SaveEntry) => (await apiRequest<Catalog>(
      `/admin/karya/${kind}/${encodeURIComponent(code)}`,
      { method: "PUT", accessToken: await getAccessToken(), body: input },
    )).data,
    onSuccess: async (data, { kind }) => {
      queryClient.setQueryData(queryKey, data);
      if (kind === "skills") setSkill(emptySkill);
      else setCategory({ code: "", name: "" });
      setFeedback({ text: "Perubahan tersimpan.", error: false });
      await queryClient.invalidateQueries({ predicate: ({ queryKey }) => queryKey.includes("skills") });
    },
    onError: () => setFeedback({ text: "Perubahan gagal disimpan. Coba lagi.", error: true }),
  });

  if (catalog.isPending) return <p role="status">Memuat katalog keterampilan…</p>;
  if (catalog.isError) return (
    <div className="flex flex-wrap items-center gap-3">
      <p role="alert">Katalog keterampilan gagal dimuat.</p>
      <Button variant="outline" onClick={() => void catalog.refetch()}>Coba lagi</Button>
    </div>
  );

  function submit(event: FormEvent, entry: SaveEntry, hasDuplicate: boolean) {
    event.preventDefault();
    if (hasDuplicate) {
      setFeedback({ text: "Nama ini sudah dipakai. Gunakan tombol Sunting pada daftar.", error: true });
      return;
    }
    setFeedback(undefined);
    save.mutate(entry);
  }

  const { categories, skills } = catalog.data;
  const categoryCode = category.code || catalogCode(category.name);
  const skillCode = skill.code || catalogCode(skill.name);

  return (
    <section className="grid gap-5 py-2 lg:grid-cols-[minmax(14rem,1fr)_minmax(0,2fr)]" aria-label="Kelola keterampilan Karya">
      {feedback && <p role={feedback.error ? "alert" : "status"} className={feedback.error ? "text-sm text-destructive lg:col-span-2" : "text-sm text-primary lg:col-span-2"}>{feedback.text}</p>}
      <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">Kategori</h2>
        <form className="grid gap-2" onSubmit={(event) => submit(event, {
          kind: "skill-categories", code: categoryCode, input: { name: category.name.trim() },
        }, !category.code && categories.some(({ code }) => code === categoryCode))}>
          <label htmlFor="karya-category-name" className="text-sm font-medium">Nama kategori</label>
          <Input id="karya-category-name" value={category.name} onChange={(event) => setCategory({ ...category, name: event.target.value })} required minLength={2} maxLength={100} />
          <div className="flex flex-wrap gap-2">
            <Button disabled={save.isPending || category.name.trim().length < 2}>{category.code ? "Simpan kategori" : "Tambah kategori"}</Button>
            {category.code && <Button type="button" variant="ghost" onClick={() => setCategory({ code: "", name: "" })}>Batal</Button>}
          </div>
        </form>
        <ul className="divide-y divide-border">
          {categories.map((entry) => (
            <li key={entry.code} className="flex items-center justify-between gap-2 text-sm">
              <span className="wrap-anywhere">{entry.name}</span>
              <Button variant="ghost" size="sm" aria-label={`Sunting kategori ${entry.name}`} onClick={() => setCategory(entry)}>Sunting</Button>
            </li>
          ))}
        </ul>
      </div>
      <div className="min-w-0 space-y-4 rounded-xl border border-border bg-card p-4">
        <h2 className="font-semibold">Keterampilan</h2>
        <form className="grid gap-2" onSubmit={(event) => submit(event, {
          kind: "skills", code: skillCode, input: { name: skill.name.trim(), categoryCode: skill.categoryCode, active: skill.active },
        }, !skill.code && skills.some(({ code }) => code === skillCode))}>
          <label htmlFor="karya-skill-name" className="text-sm font-medium">Nama keterampilan</label>
          <Input id="karya-skill-name" value={skill.name} onChange={(event) => setSkill({ ...skill, name: event.target.value })} required minLength={2} maxLength={100} />
          <label htmlFor="karya-skill-category" className="text-sm font-medium">Kategori keterampilan</label>
          <Select id="karya-skill-category" value={skill.categoryCode} onChange={(event) => setSkill({ ...skill, categoryCode: event.target.value })} required>
            <option value="">Pilih kategori</option>
            {categories.map(({ code, name }) => <option key={code} value={code}>{name}</option>)}
          </Select>
          <label className="flex min-h-11 items-center gap-2 text-sm">
            <Checkbox checked={skill.active} onChange={(event) => setSkill({ ...skill, active: event.target.checked })} />
            Tersedia untuk dipilih
          </label>
          <div className="flex flex-wrap gap-2">
            <Button disabled={save.isPending || !skill.categoryCode || skill.name.trim().length < 2}>{skill.code ? "Simpan keterampilan" : "Tambah keterampilan"}</Button>
            {skill.code && <Button type="button" variant="ghost" onClick={() => setSkill(emptySkill)}>Batal</Button>}
          </div>
        </form>
        <ul className="divide-y divide-border">
          {skills.map((entry) => (
            <li key={entry.code} className="flex items-center justify-between gap-2 py-1.5 text-sm">
              <div className="min-w-0 wrap-anywhere">
                <p className="font-medium">{entry.name}</p>
                <p className="text-xs text-muted-foreground">{entry.category ?? "Belum dikelompokkan"}{entry.active ? "" : " · Nonaktif"}</p>
              </div>
              <Button variant="ghost" size="sm" aria-label={`Sunting keterampilan ${entry.name}`} onClick={() => setSkill({
                code: entry.code, name: entry.name, categoryCode: entry.categoryCode ?? "", active: entry.active,
              })}>Sunting</Button>
            </li>
          ))}
        </ul>
      </div>
    </section>
  );
}
