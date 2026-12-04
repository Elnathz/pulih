"use client";

import * as React from "react";
import { Lock } from "lucide-react";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { Select } from "@/components/ui/select";
import { Textarea } from "@/components/ui/textarea";
import {
  POST_CATEGORIES,
  POST_MAX_LENGTH,
  type CommunityPostCategory,
} from "./constants";

interface PostComposerProps {
  /** Copy explaining why writing is closed; `null` when open. */
  writeBlockedReason: string | null;
  submitting: boolean;
  errorMessage: string | null;
  successMessage?: string | null;
  initialCategory?: CommunityPostCategory;
  initialBody?: string;
  submitLabel?: string;
  onSubmit: (payload: {
    category: CommunityPostCategory;
    body: string;
  }) => void;
  onCancel?: () => void;
}

/**
 * Text-only composer. The server strips invisible characters and rejects
 * links, contacts, and gambling promotion with `422`, so the counter here is
 * only a courtesy (PRD FR-02.1, TDD 6.2).
 *
 * Fields are seeded from props once; the parent remounts with a new `key` to
 * clear them after a submit, so no effect-driven state reset is needed.
 */
export function PostComposer({
  writeBlockedReason,
  submitting,
  errorMessage,
  successMessage,
  initialCategory = "JOURNEY",
  initialBody = "",
  submitLabel = "Kirim untuk ditinjau",
  onSubmit,
  onCancel,
}: PostComposerProps) {
  const [category, setCategory] =
    React.useState<CommunityPostCategory>(initialCategory);
  const [body, setBody] = React.useState(initialBody);

  const blocked = Boolean(writeBlockedReason);
  const tooLong = body.length > POST_MAX_LENGTH;
  const empty = body.trim().length === 0;
  const disabled = blocked || submitting || tooLong || empty;

  return (
    <form
      className="flex flex-col gap-3 rounded-lg border border-border bg-card p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled) return;
        onSubmit({ category, body });
      }}
    >
      <div className="flex flex-col gap-1">
        <h3 className="text-base font-semibold text-foreground">
          Tulis ceritamu
        </h3>
        <p className="text-sm text-muted-foreground">
          Hanya teks, maksimal {POST_MAX_LENGTH} karakter. Tautan, kontak, dan
          promosi judi akan ditolak. Kiriman tampil setelah disetujui moderator.
        </p>
      </div>

      {blocked ? (
        <p
          className="flex items-start gap-2 rounded-md border border-border bg-muted px-3 py-2 text-sm text-foreground"
          role="status"
        >
          <Lock className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{writeBlockedReason}</span>
        </p>
      ) : null}

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="post-category"
          className="text-sm font-medium text-foreground"
        >
          Kategori
        </label>
        <Select
          id="post-category"
          value={category}
          disabled={blocked || submitting}
          onChange={(event) =>
            setCategory(event.target.value as CommunityPostCategory)
          }
        >
          {POST_CATEGORIES.map((item) => (
            <option key={item.value} value={item.value}>
              {item.label}
            </option>
          ))}
        </Select>
        <FieldMessage>
          {POST_CATEGORIES.find((item) => item.value === category)?.description}
        </FieldMessage>
      </div>

      <div className="flex flex-col gap-1.5">
        <label
          htmlFor="post-body"
          className="text-sm font-medium text-foreground"
        >
          Isi kiriman
        </label>
        <Textarea
          id="post-body"
          value={body}
          rows={5}
          maxLength={POST_MAX_LENGTH + 100}
          disabled={blocked || submitting}
          aria-invalid={tooLong || undefined}
          aria-describedby="post-body-help"
          placeholder="Ceritakan prosesmu dengan kata-katamu sendiri."
          onChange={(event) => setBody(event.target.value)}
        />
        <FieldMessage
          id="post-body-help"
          invalid={tooLong}
          aria-live="polite"
        >
          {tooLong
            ? `Kurangi ${body.length - POST_MAX_LENGTH} karakter.`
            : `${body.length}/${POST_MAX_LENGTH} karakter`}
        </FieldMessage>
      </div>

      {errorMessage ? (
        <FieldMessage invalid role="alert">
          {errorMessage}
        </FieldMessage>
      ) : null}

      {successMessage ? (
        <p
          className="rounded-md border border-border bg-secondary px-3 py-2 text-sm text-secondary-foreground"
          role="status"
        >
          {successMessage}
        </p>
      ) : null}

      <div className="flex flex-col-reverse gap-2 sm:flex-row sm:justify-end">
        {onCancel ? (
          <Button
            type="button"
            variant="outline"
            className="min-h-11"
            onClick={onCancel}
            disabled={submitting}
          >
            Batal
          </Button>
        ) : null}
        <Button type="submit" className="min-h-11" disabled={disabled}>
          {submitting ? "Mengirim..." : submitLabel}
        </Button>
      </div>
    </form>
  );
}