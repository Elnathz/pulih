import type { Metadata } from "next";
import { Suspense } from "react";
import { OnboardingFlow } from "@/features/auth/onboarding-flow";

export const metadata: Metadata = {
  title: "Lengkapi akun | Pulih",
};

export default function OnboardingPage() {
  return (
    <div className="flex flex-col gap-6">
      <div className="flex flex-col gap-1">
        <h1 className="text-2xl font-semibold tracking-tight">
          Lengkapi pengaturan akun
        </h1>
        <p className="text-sm text-muted-foreground">
          Selesaikan profil dan persetujuan dasar sebelum masuk ke ruang
          pemulihan.
        </p>
      </div>

      <Suspense fallback={null}>
        <OnboardingFlow />
      </Suspense>
    </div>
  );
}
