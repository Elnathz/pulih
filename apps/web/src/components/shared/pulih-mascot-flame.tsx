import { cn } from "@/lib/utils";

interface PulihMascotFlameProps {
  /** Emphasizes the flame warmth when an active streak is underway. */
  lit?: boolean;
  className?: string;
}

/**
 * Nyala companion variant derived from Pulih's original Figma mascot geometry
 * (`pulih-mascot-404.svg`), rendered inline with semantic theme tokens and
 * paired with calm floating + gentle flame flicker motion.
 */
export function PulihMascotFlame({
  lit = true,
  className,
}: PulihMascotFlameProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex select-none flex-col items-center justify-end",
        className,
      )}
    >
      <svg
        viewBox="0 0 330 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mascot-float h-auto w-full drop-shadow-[0_18px_24px_rgba(24,71,53,0.18)]"
      >
        {/* Soft sage companion aura */}
        <circle
          cx="154"
          cy="152"
          r="94"
          fill="var(--secondary)"
          fillOpacity="0.88"
        />

        {/* Warm glowing halo behind the Nyala flame */}
        <circle
          cx="256"
          cy="104"
          r={lit ? "52" : "40"}
          fill="var(--warm-cta)"
          fillOpacity={lit ? "0.14" : "0.08"}
          className="flame-glow"
        />
        <circle
          cx="256"
          cy="106"
          r={lit ? "34" : "26"}
          fill="var(--warm-cta)"
          fillOpacity={lit ? "0.18" : "0.1"}
          className="flame-glow"
        />

        {/* Legs (steady grounded stance) */}
        <path
          d="M118 220C113 243 102 258 88 262C80 264 80 273 91 273C108 273 123 260 133 228"
          fill="var(--primary)"
        />
        <path
          d="M188 220C193 243 204 258 218 262C226 264 226 273 215 273C198 273 183 260 173 228"
          fill="var(--primary)"
        />

        {/* Left friendly arm */}
        <path
          d="M76 168C55 162 42 146 47 128C50 118 61 117 66 126C71 135 72 149 86 154"
          fill="var(--primary)"
        />
        <circle cx="54" cy="124" r="9.5" fill="var(--primary)" />

        {/* Right arm cradling the Nyala flame */}
        <path
          d="M226 168C246 170 262 162 268 147C272 137 262 131 255 139C248 147 239 152 224 152"
          fill="var(--primary)"
        />
        <ellipse cx="256" cy="147" rx="14" ry="8" fill="var(--primary)" />

        {/* Signature Pulih rounded-square body */}
        <rect
          x="76"
          y="80"
          width="154"
          height="152"
          rx="44"
          transform="rotate(-2 153 156)"
          fill="var(--primary)"
        />

        {/* Soft top highlight arc */}
        <path
          d="M106 93L190 89C208 88 221 101 222 119"
          stroke="var(--primary-foreground)"
          strokeOpacity="0.15"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Encouraging calm eyebrows */}
        <path
          d="M108 122C116 116 126 116 133 121"
          stroke="var(--secondary)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M167 119C174 114 184 115 191 121"
          stroke="var(--secondary)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />

        {/* Signature twin capsule eyes looking gently toward the flame */}
        <rect
          x="111"
          y="132"
          width="24"
          height="42"
          rx="12"
          transform="rotate(-2 123 153)"
          fill="var(--card)"
        />
        <circle cx="127" cy="152" r="6.2" fill="var(--primary)" />
        <circle cx="129" cy="149" r="2.1" fill="var(--card)" />

        <rect
          x="167"
          y="129"
          width="24"
          height="42"
          rx="12"
          transform="rotate(-2 179 150)"
          fill="var(--secondary)"
        />
        <circle cx="183" cy="149" r="6.2" fill="var(--primary)" />
        <circle cx="185" cy="146" r="2.1" fill="var(--card)" />

        {/* Warm gentle smile */}
        <path
          d="M140 185C148 195 164 194 172 184"
          stroke="var(--secondary)"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Rosy terracotta cheek warmth */}
        <ellipse
          cx="103"
          cy="178"
          rx="9"
          ry="5"
          fill="var(--warm-cta)"
          fillOpacity="0.48"
        />
        <ellipse
          cx="203"
          cy="174"
          rx="9"
          ry="5"
          fill="var(--warm-cta)"
          fillOpacity="0.48"
        />

        {/* Warm Nyala flame rising above right palm */}
        <g
          className="flame-flicker"
          style={{ transformOrigin: "256px 138px" }}
        >
          {/* Outer flame silhouette (Warm Terracotta) */}
          <path
            d="M256 54C266 72 287 88 287 110C287 128 273 141 256 141C239 141 225 128 225 110C225 96 232 85 240 77C239 87 244 92 248 92C245 78 249 65 256 54Z"
            fill="var(--warm-cta)"
            fillOpacity={lit ? "1" : "0.75"}
          />
          {/* Mid flame warmth */}
          <path
            d="M256 79C263 91 275 101 275 114C275 125 267 134 256 134C245 134 237 125 237 114C237 104 244 96 250 91C250 96 252 98 254 98C253 91 254 84 256 79Z"
            fill="var(--card)"
            fillOpacity={lit ? "0.42" : "0.3"}
          />
          {/* Calm inner droplet core */}
          <path
            d="M256 102C260 109 265 114 265 120C265 126 261 130 256 130C251 130 247 126 247 120C247 114 252 109 256 102Z"
            fill="var(--card)"
            fillOpacity={lit ? "0.92" : "0.75"}
          />
        </g>

        {/* Rising soft sparks */}
        <circle
          cx="236"
          cy="60"
          r="3.2"
          fill="var(--warm-cta)"
          fillOpacity={lit ? "0.75" : "0.4"}
          className="ember-rise"
        />
        <circle
          cx="278"
          cy="68"
          r="2.6"
          fill="var(--warm-cta)"
          fillOpacity={lit ? "0.6" : "0.3"}
          className="ember-rise"
          style={{ animationDelay: "1.1s" }}
        />
        <path
          d="M84 68L77 56"
          stroke="var(--warm-cta)"
          strokeOpacity="0.65"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <circle cx="65" cy="80" r="3" fill="var(--primary)" fillOpacity="0.35" />
      </svg>

      {/* Breathing ground shadow synced with floating motion */}
      <div className="mascot-shadow -mt-3 h-3.5 w-36 rounded-full bg-primary/14 blur-[3px]" />
    </div>
  );
}
