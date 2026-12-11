import Image from "next/image";
import { cn } from "@/lib/utils";

interface HeroDeviceProps {
  className?: string;
}

/**
 * Hero phone mockup traced from Figma 362:718/362:722: a 310×650 shell with a
 * 5px bezel, 37px outer radius, 32px screen radius, three side buttons and an
 * 80×20 notch with a 32×4 pill. Framed on a calm architectural stage instead
 * of multi-layer blur blobs. Motion is transform/opacity only and stops under
 * prefers-reduced-motion.
 */
export function HeroDevice({ className }: HeroDeviceProps) {
  return (
    <div className={cn("relative mx-auto w-full max-w-[460px]", className)}>
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-4 inset-y-8 rounded-lg border border-border/70 bg-secondary/55"
      />
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-x-[18%] bottom-4 h-6 rounded-full bg-primary/15 blur-xl"
      />

      <div className="hero-enter relative flex justify-center py-2">
        <div className="hero-float relative">
          <div className="relative w-[296px] rounded-[37px] bg-device-shell p-[5px] drop-shadow-[0_20px_36px_var(--device-shadow)] ring-1 ring-primary-foreground/15 sm:w-[310px]">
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
