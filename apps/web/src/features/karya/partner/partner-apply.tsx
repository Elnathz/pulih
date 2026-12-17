"use client";

import * as React from "react";
import { Button } from "@/components/ui/button";
import { FieldMessage } from "@/components/ui/field-message";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { ImagePicker } from "./image-picker";
import { Textarea } from "@/components/ui/textarea";

interface PartnerApplyFormProps {
  submitting: boolean;
  errorMessage: string | null;
  onSubmit: (payload: {
    displayName: string;
    description: string;
    demoOnly: boolean;
    logo?: File;
  }) => void;
}

const DISPLAY_NAME_MIN = 2;
const DISPLAY_NAME_MAX = 120;
const DESCRIPTION_MIN = 10;
const DESCRIPTION_MAX = 1000;

/**
 * Partner application (`WBS 4.5.2`). Submitting creates a `PENDING` partner
 * profile; the account stays a normal user until an admin verifies it, so no
 * job editor is shown before that.
 */
export function PartnerApplyForm({
  submitting,
  errorMessage,
  onSubmit,
}: PartnerApplyFormProps) {
  const [displayName, setDisplayName] = React.useState("");
  const [description, setDescription] = React.useState("");
  const [logo, setLogo] = React.useState<File>();
  const [demoOnly, setDemoOnly] = React.useState(true);

  const nameError =
    displayName.length > 0 && displayName.trim().length < DISPLAY_NAME_MIN
      ? `Nama mitra minimal ${DISPLAY_NAME_MIN} karakter.`
      : undefined;
  const descriptionError =
    description.length > 0 && description.trim().length < DESCRIPTION_MIN
      ? `Deskripsi minimal ${DESCRIPTION_MIN} karakter.`
      : undefined;
  const disabled =
    submitting ||
    Boolean(nameError) ||
    Boolean(descriptionError) ||
    displayName.trim().length === 0 ||
    description.trim().length === 0;

  return (
    <form
      noValidate
      className="flex flex-col gap-4 rounded-lg border border-border bg-card p-4 sm:p-5"
      onSubmit={(event) => {
        event.preventDefault();
        if (disabled) return;
        onSubmit({
          displayName: displayName.trim(),
          description: description.trim(),
          demoOnly,
          ...(logo ? { logo } : {}),
        });
      }}
    >
      <div className="flex flex-col gap-1">
        <h2 className="text-lg font-semibold text-foreground">Daftar jadi mitra</h2>
        <p className="text-sm text-muted-foreground">
          Mitra hanya bisa memasang pekerjaan setelah admin memverifikasi
          pendanaan dan ketentuannya. Data kesehatan dan keuangan pekerja tidak
          pernah terlihat oleh mitra.
        </p>
      </div>

      <FormField
        id="partner-name"
        label="Nama organisasi"
        error={nameError}
        hint="Nama yang tampil di daftar Karya."
      >
        <Input
          id="partner-name"
          value={displayName}
          maxLength={DISPLAY_NAME_MAX}
          disabled={submitting}
          aria-invalid={nameError ? true : undefined}
          aria-describedby={describedBy(
            "partner-name-hint",
            nameError ? "partner-name-error" : undefined,
          )}
          onChange={(event) => setDisplayName(event.target.value)}
        />
      </FormField>

      <FormField
        id="partner-description"
        label="Deskripsi mitra"
        error={descriptionError}
        hint="Jelaskan jenis pekerjaan yang kamu tawarkan. Tanpa data pribadi pekerja."
      >
        <Textarea
          id="partner-description"
          value={description}
          rows={3}
          maxLength={DESCRIPTION_MAX}
          disabled={submitting}
          aria-invalid={descriptionError ? true : undefined}
          aria-describedby={describedBy(
            "partner-description-hint",
            descriptionError ? "partner-description-error" : undefined,
          )}
          onChange={(event) => setDescription(event.target.value)}
        />
      </FormField>

      <ImagePicker label="Logo organisasi" file={logo} onChange={setLogo} disabled={submitting} />

      <label className="flex min-h-11 items-center gap-2 text-sm text-foreground">
        <input
          type="checkbox"
          className="h-4 w-4 rounded border-input"
          checked={demoOnly}
          disabled={submitting}
          onChange={(event) => setDemoOnly(event.target.checked)}
        />
        Pekerjaan organisasi ini tidak membayarkan nominal yang ditampilkan
      </label>

      {errorMessage ? (
        <FieldMessage invalid role="alert">
          {errorMessage}
        </FieldMessage>
      ) : null}

      <div className="flex justify-end">
        <Button type="submit" className="min-h-11" disabled={disabled}>
          {submitting ? "Mengirim..." : "Kirim pendaftaran"}
        </Button>
      </div>
    </form>
  );
}
