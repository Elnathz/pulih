import Image from "next/image";
import { cn } from "@/lib/utils";

interface HeroDeviceProps {
  className?: string;
}

/**
 * Hero phone mockup traced from Figma 362:718/362:722: a 310×650 shell with a
 * 5px bezel, 37px outer radius, 32px screen radius, three side buttons and an
 * 80×20 notch with a 32×4 pill. The screen is a synthetic demo capture of the
 * app; no real user data is shown. Motion is transform/opacity only and stops
 * under prefers-reduced-motion.
 */
export function HeroDevice({ className }: HeroDeviceProps) {
  return (
    <div className={cn("relative mx-auto w-full max-w-[500px]", className)}>
      <div
        aria-hidden="true"
        className="hero-glow pointer-events-none absolute inset-[-24px] rounded-full bg-accent/60 blur-[64px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute right-2 top-4 size-72 rounded-full bg-warm-cta/10 blur-[64px]"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[9%] bottom-2 h-9 rounded-full bg-primary/20 blur-3xl"
      />

      <div className="hero-enter relative flex justify-center">
        <div className="hero-float relative">
          <div className="relative w-[300px] rounded-[37px] bg-device-shell p-[5px] drop-shadow-[0_24px_40px_var(--device-shadow)] ring-1 ring-primary-foreground/15 sm:w-[310px]">
            <div
              aria-hidden="true"
              className="absolute -left-[3px] top-[96px] h-7 w-[3px] rounded-l-sm bg-device-button"
            />
            <div
              aria-hidden="true"
              className="absolute -left-[3px] top-[144px] h-11 w-[3px] rounded-l-sm bg-device-button"
            />
            <div
              aria-hidden="true"
              className="absolute -right-[3px] top-[128px] h-14 w-[3px] rounded-r-sm bg-device-button"
            />

            <div className="relative overflow-hidden rounded-[32px] bg-device-shell">
              <Image
                src="/illustrations/app-screen.png"
                alt="Tampilan aplikasi Pulih di ponsel: Nyala, Jeda, dan ringkasan pemulihan."
                width={300}
                height={640}
                priority
                className="block h-auto w-full"
              />
              <div
                aria-hidden="true"
                className="absolute left-1/2 top-[10px] flex h-5 w-20 -translate-x-1/2 items-center justify-center rounded-full bg-device-shell"
              >
                <span className="h-1 w-8 rounded-full bg-primary-foreground/20" />
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
