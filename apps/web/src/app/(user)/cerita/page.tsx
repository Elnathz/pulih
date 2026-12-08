import type { Metadata } from "next";
import { CommunityWorkspace } from "@/features/community/community-workspace";

export const metadata: Metadata = {
  title: "Ruang Cerita — Pulih",
  description:
    "Feed komunitas berbasis teks yang dimoderasi sebelum tayang, tanpa pesan pribadi dan tanpa gambar.",
};

/** Protected Ruang Cerita route (`WBS 3.3.1`, PRD F02). */
export default function CeritaPage() {
  return <CommunityWorkspace />;
}