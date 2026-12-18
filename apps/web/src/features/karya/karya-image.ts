"use client";

import { useQuery } from "@tanstack/react-query";
import type { components, paths } from "@pulih/contracts";
import { apiRequest } from "@/lib/api/client";
import { getSupabaseBrowserClient } from "@/lib/supabase/client";

type UploadRequest = paths["/api/v1/partner/images"]["post"]["requestBody"]["content"]["multipart/form-data"];
type ImageKind = UploadRequest["kind"];
type UploadedImage = components["schemas"]["KaryaImageObjectDto"];
type SignedDownload = components["schemas"]["SignedDownloadDto"];

const MAX_IMAGE_BYTES = 2 * 1024 * 1024;
const uploadedImages = new WeakMap<File, { ownerId: string; kind: ImageKind; objectKey: string }>();

export function imageFileError(file: File): string | null {
  if (file.type !== "image/jpeg" && file.type !== "image/png") return "Pilih gambar JPEG atau PNG.";
  if (!file.size || file.size > MAX_IMAGE_BYTES) return "Ukuran gambar harus di bawah atau sama dengan 2 MB.";
  return null;
}

async function accessToken(): Promise<string | undefined> {
  return (await getSupabaseBrowserClient()?.auth.getSession())?.data.session?.access_token;
}

export async function uploadKaryaImage(file: File, kind: ImageKind, ownerId: string | null): Promise<string> {
  const invalid = imageFileError(file);
  if (invalid) throw new Error(invalid);
  if (!ownerId) throw new Error("Masuk kembali untuk mengunggah gambar.");

  const cached = uploadedImages.get(file);
  if (cached?.ownerId === ownerId && cached.kind === kind) return cached.objectKey;

  const body = new FormData();
  body.set("kind", kind);
  body.set("file", file);
  const { data } = await apiRequest<UploadedImage>("/partner/images", {
    method: "POST",
    body,
    accessToken: await accessToken(),
  });
  uploadedImages.set(file, { ownerId, kind, objectKey: data.objectKey });
  return data.objectKey;
}

export function useKaryaImageQuery(path: string, userId: string | null, available: boolean, revision?: number) {
  return useQuery({
    queryKey: ["user", userId, "karya-image", path, ...(revision === undefined ? [] : [revision])],
    enabled: Boolean(userId) && available,
    queryFn: async () => {
      const { data } = await apiRequest<SignedDownload>(path, {
        accessToken: await accessToken(),
        redirectOnUnauthorized: false,
      });
      return data.downloadUrl;
    },
    staleTime: 4 * 60_000,
    gcTime: 4 * 60_000,
    retry: false,
  });
}

export function useKaryaImage(path: string, userId: string | null, available: boolean) {
  return useKaryaImageQuery(path, userId, available).data;
}

export function jobCoverPath(jobId: string): string {
  return "/karya/jobs/" + encodeURIComponent(jobId) + "/cover";
}
