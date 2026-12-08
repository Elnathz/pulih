import type { Metadata } from "next";
import { PostDetail } from "@/features/community/post-detail";

export const metadata: Metadata = {
  title: "Kiriman Ruang Cerita — Pulih",
  robots: { index: false, follow: false },
};

interface PostDetailPageProps {
  params: Promise<{ id: string }>;
}

// The post id comes from the URL and the shell reads `usePathname()`, so this
// segment keeps blocking on the server (Next 16 "blocking-prerender-dynamic").
export const instant = false;

/** Protected post detail and comments (`WBS 3.3.1`, TDD 6.2). */
export default async function PostDetailPage({ params }: PostDetailPageProps) {
  const { id } = await params;
  return <PostDetail postId={id} />;
}