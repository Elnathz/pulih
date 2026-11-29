"use client";

import * as React from "react";
import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { Button } from "@/components/ui/button";
import { FormField, describedBy } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { Select } from "@/components/ui/select";
import { profileSchema, type ProfileInput } from "./schema";

/**
 * IANA timezone options. Short list covering Indonesia plus common diaspora
 * zones; replace with the full tz database if users outside these need it.
 */
const TIMEZONES = [
  "Asia/Jakarta",
  "Asia/Makassar",
  "Asia/Jayapura",
  "Asia/Pontianak",
  "Asia/Singapore",
  "Asia/Kuala_Lumpur",
  "Asia/Tokyo",
  "Australia/Sydney",
  "Europe/Amsterdam",
  "America/New_York",
] as const;

export function ProfileForm() {
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting, isSubmitSuccessful },
  } = useForm<ProfileInput>({
    resolver: zodResolver(profileSchema),
    defaultValues: { pseudonym: "", timezone: "Asia/Jakarta" },
  });

  // ponytail: local only until PATCH /me (WBS 1.8) exists.
  const onSubmit = handleSubmit(() => undefined);

  return (
    <form onSubmit={onSubmit} noValidate className="flex flex-col gap-4">
      <FormField
        id="pseudonym"
        label="Nama samaran"
        error={errors.pseudonym?.message}
        hint="Nama publik di Ruang Cerita dan komentar."
      >
        <Input
          id="pseudonym"
          aria-invalid={errors.pseudonym ? true : undefined}
          aria-describedby={describedBy(
            "pseudonym-hint",
            errors.pseudonym ? "pseudonym-error" : undefined,
          )}
          {...register("pseudonym")}
        />
      </FormField>

      <FormField
        id="timezone"
        label="Zona waktu"
        error={errors.timezone?.message}
        hint="Dipakai untuk menentukan awal hari pada check-in Nyala."
      >
        <Select
          id="timezone"
          aria-invalid={errors.timezone ? true : undefined}
          aria-describedby={describedBy(
            "timezone-hint",
            errors.timezone ? "timezone-error" : undefined,
          )}
          {...register("timezone")}
        >
          {TIMEZONES.map((zone) => (
            <option key={zone} value={zone}>
              {zone}
            </option>
          ))}
        </Select>
      </FormField>

      <div className="flex items-center gap-3">
        <Button type="submit" disabled={isSubmitting}>
          Simpan profil
        </Button>
        {isSubmitSuccessful ? (
          <p role="status" className="text-xs text-muted-foreground">
            Tersimpan lokal. Pengiriman ke server menunggu WBS 1.8.
          </p>
        ) : null}
      </div>
    </form>
  );
}