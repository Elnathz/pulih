import { cn } from "@/lib/utils";

interface PulihMascotCalmProps {
  className?: string;
}

/**
 * Calm companion variant derived from Pulih's original Figma mascot geometry
 * (`pulih-mascot-404.svg`), rendered inline with semantic theme tokens and
 * paired with subtle floating motion plus ground shadow.
 */
export function PulihMascotCalm({ className }: PulihMascotCalmProps) {
  return (
    <div
      aria-hidden="true"
      className={cn(
        "relative flex select-none flex-col items-center justify-end",
        className,
      )}
    >
      <svg
        viewBox="0 0 320 300"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="mascot-float h-auto w-full drop-shadow-[0_18px_22px_rgba(24,71,53,0.18)]"
      >
        {/* Warm aura behind mascot */}
        <circle
          cx="162"
          cy="146"
          r="94"
          fill="var(--secondary)"
          fillOpacity="0.85"
        />

        {/* Subtle botanical sprout accent */}
        <path
          d="M238 66C247 51 264 47 271 54C276 62 267 77 248 80C244 81 240 74 238 66Z"
          fill="var(--primary)"
          fillOpacity="0.22"
        />
        <path
          d="M232 82C236 74 244 68 255 62"
          stroke="var(--primary)"
          strokeOpacity="0.45"
          strokeWidth="2.5"
          strokeLinecap="round"
        />

        {/* Legs (seated calmly) */}
        <path
          d="M126 218C121 241 110 256 96 260C88 262 88 271 99 271C116 271 131 258 141 226"
          fill="var(--primary)"
        />
        <path
          d="M196 218C201 241 212 256 226 260C234 262 234 271 223 271C206 271 191 258 181 226"
          fill="var(--primary)"
        />

        {/* Left waving arm */}
        <path
          d="M84 164C59 156 44 137 49 116C52 105 64 103 69 113C74 123 75 140 93 148"
          fill="var(--primary)"
        />
        <circle cx="56" cy="110" r="10.5" fill="var(--primary)" />
        <path
          d="M47 104L41 93M56 100L54 88M64 104L68 94"
          stroke="var(--primary)"
          strokeWidth="3.6"
          strokeLinecap="round"
        />

        {/* Right arm holding a warm terracotta mug */}
        <path
          d="M236 164C257 166 272 156 275 140C277 129 266 125 260 134C254 143 246 148 232 148"
          fill="var(--primary)"
        />

        {/* Signature Pulih rounded-square body */}
        <rect
          x="84"
          y="78"
          width="154"
          height="152"
          rx="44"
          transform="rotate(-2.5 161 154)"
          fill="var(--primary)"
        />

        {/* Soft top highlight arc matching original mascot */}
        <path
          d="M114 91L198 87C216 86 229 99 230 117"
          stroke="var(--primary-foreground)"
          strokeOpacity="0.14"
          strokeWidth="4"
          strokeLinecap="round"
        />

        {/* Relaxed calm eyebrows */}
        <path
          d="M116 121C123 115 133 115 140 120"
          stroke="var(--secondary)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />
        <path
          d="M174 118C181 113 191 114 198 120"
          stroke="var(--secondary)"
          strokeWidth="4.2"
          strokeLinecap="round"
        />

        {/* Expressive Pulih twin capsule eyes (white left, soft sage right) */}
        <rect
          x="119"
          y="131"
          width="24"
          height="42"
          rx="12"
          transform="rotate(-3 131 152)"
          fill="var(--card)"
        />
        <circle cx="133" cy="153" r="6.2" fill="var(--primary)" />
        <circle cx="135" cy="150" r="2.1" fill="var(--card)" />

        <rect
          x="175"
          y="128"
          width="24"
          height="42"
          rx="12"
          transform="rotate(-3 187 149)"
          fill="var(--secondary)"
        />
        <circle cx="189" cy="150" r="6.2" fill="var(--primary)" />
        <circle cx="191" cy="147" r="2.1" fill="var(--card)" />

        {/* Warm calm smile */}
        <path
          d="M148 184C155 193 171 192 178 183"
          stroke="var(--secondary)"
          strokeWidth="5"
          strokeLinecap="round"
        />

        {/* Soft rosy-terracotta cheek warmth */}
        <ellipse
          cx="111"
          cy="177"
          rx="9"
          ry="5"
          fill="var(--warm-cta)"
          fillOpacity="0.45"
        />
        <ellipse
          cx="211"
          cy="173"
          rx="9"
          ry="5"
          fill="var(--warm-cta)"
          fillOpacity="0.45"
        />

        {/* Warm terracotta teacup in right hand */}
        <g transform="translate(245 126)">
          <path
            d="M27 8C34 8 36 14 35 19C34 24 30 26 26 26"
            stroke="var(--warm-cta)"
            strokeWidth="3.5"
            strokeLinecap="round"
          />
          <rect
            x="0"
            y="4"
            width="28"
            height="28"
            rx="7"
            fill="var(--warm-cta)"
          />
          <ellipse cx="14" cy="6" rx="11" ry="3.2" fill="var(--card)" fillOpacity="0.7" />
          {/* Gentle steam */}
          <path
            d="M10 -2C8 -7 12 -10 10 -15M18 -3C16 -8 20 -11 18 -16"
            stroke="var(--warm-cta)"
            strokeOpacity="0.65"
            strokeWidth="2.2"
            strokeLinecap="round"
          />
        </g>

        {/* Small floating warm sparkles */}
        <circle cx="72" cy="70" r="3.5" fill="var(--warm-cta)" fillOpacity="0.75" />
        <path
          d="M91 56L84 44"
          stroke="var(--warm-cta)"
          strokeOpacity="0.7"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </svg>

      {/* Breathing ground shadow synced with floating motion */}
      <div className="mascot-shadow -mt-3 h-3.5 w-36 rounded-full bg-primary/14 blur-[3px]" />
    </div>
  );
}
