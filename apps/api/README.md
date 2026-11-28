# @pulih/api

Backend NestJS untuk Pulih. Base path `/api/v1`, port 3001. PIC: Farros.

Cara menjalankan dan perintah umum ada di [README root](../../README.md). Desain modul, skema, dan katalog endpoint ada di [docs/TDD.md](../../docs/TDD.md).

| Perintah (dari root) | Fungsi |
|---|---|
| `pnpm dev:api` | Server dengan hot reload |
| `pnpm --filter @pulih/api test` | Tes unit (`src/**/*.spec.ts`) |
| `pnpm --filter @pulih/api test:e2e` | Tes e2e (`test/**/*.e2e-spec.ts`) |
| `pnpm --filter @pulih/api build` | Build ke `dist/` |

Catatan:
- Prefix dan CORS diatur di `src/app.setup.ts`, dipanggil oleh `main.ts` dan tes e2e supaya keduanya sama.
- Semua kode ESM. Import relatif memakai akhiran `.js`.
- Skill NestJS untuk coding agent ada di `.claude/skills` (Claude Code) dan `.agents/skills` (agen lain). Isinya sama.
