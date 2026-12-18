"use client";

import Image from "next/image";
import { useEffect, useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { imageFileError } from "../karya-image";

interface ImagePickerProps {
  label: string;
  file: File | undefined;
  onChange: (file: File | undefined) => void;
  disabled?: boolean;
  currentSrc?: string;
}

export function ImagePicker({ label, file, onChange, disabled, currentSrc }: ImagePickerProps) {
  const id = useId();
  const [preview, setPreview] = useState<string>();
  const [error, setError] = useState<string | null>(null);

  useEffect(() => () => {
    if (preview) URL.revokeObjectURL(preview);
  }, [preview]);

  const imageSrc = file ? preview : currentSrc;
  return (
    <div className="flex min-w-0 flex-col gap-2 rounded-lg border border-border bg-muted/40 p-3 sm:p-4">
      <label htmlFor={id} className="font-medium text-foreground">{label}</label>
      <p id={id + "-hint"} className="text-sm text-muted-foreground">Opsional. JPEG atau PNG, maksimal 2 MB.</p>
      {imageSrc && (
        <Image src={imageSrc} alt="Pratinjau gambar" width={224} height={126} unoptimized
          className="h-24 w-40 rounded-md border border-border bg-card object-contain" />
      )}
      <Input
        id={id}
        type="file"
        accept="image/jpeg,image/png"
        disabled={disabled}
        aria-invalid={Boolean(error)}
        aria-describedby={id + "-hint" + (error ? " " + id + "-error" : "")}
        onChange={(event) => {
          const selected = event.target.files?.[0];
          const issue = selected ? imageFileError(selected) : null;
          setError(issue);
          if (issue) event.target.value = "";
          setPreview(!issue && selected ? URL.createObjectURL(selected) : undefined);
          onChange(issue ? undefined : selected);
        }}
      />
      {error && <p id={id + "-error"} role="alert" className="text-sm text-destructive">{error}</p>}
      {file && (
        <Button type="button" variant="ghost" size="sm" disabled={disabled} className="min-h-11 w-fit"
          onClick={() => {
            const input = document.getElementById(id);
            if (input instanceof HTMLInputElement) input.value = "";
            setPreview(undefined);
            setError(null);
            onChange(undefined);
          }}>
          Batal pilih gambar
        </Button>
      )}
    </div>
  );
}
