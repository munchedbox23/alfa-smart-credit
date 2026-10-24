import { useId } from "react";

export function NotFoundIllustration() {
  const id = useId();
  const red = `${id}-red`;
  const indigo = `${id}-indigo`;

  return (
    <svg viewBox="0 0 520 420" aria-hidden="true" focusable="false">
      <defs>
        <linearGradient id={red} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--color-light-status-negative-inverted-hover)" />
          <stop offset="0.5" stopColor="var(--color-light-accent-primary)" />
          <stop offset="1" stopColor="var(--color-light-accent-primary-press)" />
        </linearGradient>
        <linearGradient id={indigo} x1="0" y1="0" x2="1" y2="1">
          <stop stopColor="var(--color-light-decorative-indigo-inverted-press)" />
          <stop offset="0.5" stopColor="var(--color-light-decorative-indigo)" />
          <stop offset="1" stopColor="var(--color-light-decorative-indigo-press)" />
        </linearGradient>
      </defs>
      <circle
        cx="263"
        cy="212"
        r="145"
        fill="var(--color-light-decorative-muted-alt-indigo)"
        opacity="0.55"
      />
      <ellipse
        cx="263"
        cy="344"
        rx="184"
        ry="18"
        fill="var(--color-light-decorative-muted-alt-indigo)"
        opacity="0.6"
      />
      <path
        d="M58 245c-8-73 83-138 204-151s216 36 223 109"
        fill="none"
        stroke="var(--color-light-base-bg-primary)"
        strokeWidth="3"
        strokeDasharray="7 10"
      />
      <g transform="rotate(12 377 100)">
        <rect
          x="339"
          y="59"
          width="80"
          height="98"
          rx="18"
          fill="var(--color-light-decorative-muted-alt-indigo)"
        />
        <rect
          x="332"
          y="50"
          width="80"
          height="98"
          rx="18"
          fill="var(--color-light-base-bg-primary)"
        />
        <path
          d="M350 75h22M350 92h44M350 109h32"
          stroke="var(--color-light-neutral-300)"
          strokeWidth="6"
          strokeLinecap="round"
        />
        <circle cx="401" cy="140" r="15" fill="var(--color-light-decorative-cyan)" />
        <path
          d="m395 140 4 4 8-9"
          fill="none"
          stroke="var(--color-static-text-primary-light)"
          strokeWidth="3"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
      <g fill="none" strokeWidth="30" strokeLinecap="round" strokeLinejoin="round">
        <path
          d="m124 156-52 89h92m-26-89v144"
          transform="translate(0 9)"
          stroke="var(--color-light-accent-primary-press)"
        />
        <path d="m124 156-52 89h92m-26-89v144" stroke={`url(#${red})`} />
        <path
          d="m414 156-52 89h92m-26-89v144"
          transform="translate(0 9)"
          stroke="var(--color-light-accent-primary-press)"
        />
        <path d="m414 156-52 89h92m-26-89v144" stroke={`url(#${red})`} />
      </g>
      <ellipse
        cx="263"
        cy="235"
        rx="52"
        ry="70"
        fill="none"
        stroke="var(--color-light-decorative-indigo-press)"
        strokeWidth="34"
      />
      <ellipse
        cx="263"
        cy="226"
        rx="52"
        ry="70"
        fill="var(--color-light-decorative-muted-indigo)"
        stroke={`url(#${indigo})`}
        strokeWidth="34"
      />
      <path
        d="M230 198c5-17 16-28 30-29"
        fill="none"
        stroke="var(--color-static-text-primary-light)"
        strokeOpacity="0.5"
        strokeWidth="5"
        strokeLinecap="round"
      />
      <path
        d="M88 87v24M76 99h24"
        stroke="var(--color-light-accent-primary)"
        strokeWidth="6"
        strokeLinecap="round"
      />
      <circle cx="438" cy="321" r="15" fill="var(--color-light-decorative-muted-orange)" />
      <circle cx="86" cy="324" r="7" fill="var(--color-light-decorative-cyan)" />
      <circle cx="450" cy="114" r="5" fill="var(--color-light-decorative-indigo)" />
    </svg>
  );
}
