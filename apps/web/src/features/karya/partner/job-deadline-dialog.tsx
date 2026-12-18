"use client";

import { useId, useState } from "react";
import { Button } from "@/components/ui/button";
import { Dialog, DialogClose, DialogContent, DialogDescription, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { FormField } from "@/components/ui/form-field";
import { Input } from "@/components/ui/input";
import { formatDeadline, type KaryaJob } from "../constants";
import { partnerErrorMessage, useUpdatePartnerJob } from "./partner-api";
import { fromWibInput } from "./partner-schema";

export function JobDeadlineDialog({ job, userId, disabled, onSaved }: {
  job: KaryaJob;
  userId: string | null;
  disabled: boolean;
  onSaved: (job: KaryaJob) => void;
}) {
  const inputId = useId();
  const update = useUpdatePartnerJob(userId, job.id);
  const [open, setOpen] = useState(false);
  const [deadline, setDeadline] = useState("");
  const [invalid, setInvalid] = useState(false);

  return (
    <Dialog open={open} onOpenChange={(next) => {
      if (update.isPending) return;
      setOpen(next);
      if (next) {
        setDeadline("");
        setInvalid(false);
        update.reset();
      }
    }}>
      <DialogTrigger asChild>
        <Button type="button" variant="outline" size="sm" className="min-h-11" disabled={disabled}>
          Perpanjang tenggat
        </Button>
      </DialogTrigger>
      <DialogContent>
        <DialogTitle>Perpanjang tenggat</DialogTitle>
        <DialogDescription>
          Tenggat sebelumnya {formatDeadline(job.deadlineAt)}. Tenggat baru berlaku untuk klaim berikutnya setelah draf disetujui admin.
        </DialogDescription>
        <form className="space-y-4" onSubmit={(event) => {
          event.preventDefault();
          const deadlineAt = fromWibInput(deadline);
          if (!(Date.parse(deadlineAt) > Date.now())) {
            setInvalid(true);
            return;
          }
          update.mutate({ revision: job.revision, deadlineAt }, {
            onSuccess: (saved) => {
              setOpen(false);
              onSaved(saved);
            },
          });
        }}>
          <FormField id={inputId} label="Tenggat baru (WIB)" error={invalid ? "Pilih tanggal dan waktu yang belum lewat." : undefined}>
            <Input id={inputId} type="datetime-local" value={deadline} aria-invalid={invalid || undefined} disabled={update.isPending}
              onChange={(event) => { setDeadline(event.target.value); setInvalid(false); }} />
          </FormField>
          {update.isError && <p role="alert" className="text-sm text-destructive">{partnerErrorMessage(update.error)}</p>}
          <div className="flex flex-wrap justify-end gap-2">
            <DialogClose asChild>
              <Button type="button" variant="outline" disabled={update.isPending}>Batal</Button>
            </DialogClose>
            <Button type="submit" disabled={update.isPending}>{update.isPending ? "Menyimpan..." : "Simpan sebagai draf"}</Button>
          </div>
        </form>
      </DialogContent>
    </Dialog>
  );
}
