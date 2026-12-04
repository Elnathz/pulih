import type { ReactNode } from "react";
import { PublicFooter } from "@/components/shell/public-footer";
import { PublicHeader } from "@/components/shell/public-header";

export default function PublicLayout({ children }: { children: ReactNode }) {
  return (
    <div className="flex min-h-screen flex-col">
      <PublicHeader />
      <main
        id="konten"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1280px] flex-1 px-5 py-10 focus:outline-none sm:px-8 sm:py-12"
      >
        {children}
      </main>
      <PublicFooter />
    </div>
  );
}
