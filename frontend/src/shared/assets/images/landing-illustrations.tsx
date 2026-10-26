function IllustrationDefs(props: { prefix: string }) {
  const { prefix } = props;

  return (
    <defs>
      <linearGradient id={`${prefix}-red-face`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#ff8b70" />
        <stop offset=".36" stopColor="#ff432e" />
        <stop offset="1" stopColor="#d81d16" />
      </linearGradient>
      <linearGradient id={`${prefix}-red-edge`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#f9573d" />
        <stop offset="1" stopColor="#a91214" />
      </linearGradient>
      <linearGradient id={`${prefix}-blue-face`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#c9f4ff" />
        <stop offset=".48" stopColor="#62c8ff" />
        <stop offset="1" stopColor="#5483eb" />
      </linearGradient>
      <linearGradient id={`${prefix}-blue-edge`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#67c4f4" />
        <stop offset="1" stopColor="#3660b6" />
      </linearGradient>
      <linearGradient id={`${prefix}-purple-face`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#e2c7ff" />
        <stop offset=".42" stopColor="#bf8bff" />
        <stop offset="1" stopColor="#8650dd" />
      </linearGradient>
      <linearGradient id={`${prefix}-purple-edge`} x1="0" y1="0" x2="0" y2="1">
        <stop stopColor="#a36dec" />
        <stop offset="1" stopColor="#5a31a0" />
      </linearGradient>
      <linearGradient id={`${prefix}-paper-face`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#fff" />
        <stop offset="1" stopColor="#ebeef6" />
      </linearGradient>
      <linearGradient id={`${prefix}-paper-edge`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#dde4ef" />
        <stop offset="1" stopColor="#afb8cd" />
      </linearGradient>
      <linearGradient id={`${prefix}-gold-face`} x1="0" y1="0" x2="1" y2="1">
        <stop stopColor="#fff4b9" />
        <stop offset=".5" stopColor="#ffd975" />
        <stop offset="1" stopColor="#d99835" />
      </linearGradient>
    </defs>
  );
}

export function HeroCreditCardsIllustration() {
  const prefix = "hero-cards";

  return (
    <svg viewBox="0 0 340 305" role="img" aria-label="Объёмные кредитные карты">
      <IllustrationDefs prefix={prefix} />
      <ellipse cx="173" cy="283" rx="162" ry="18" fill="#7c5b65" opacity=".06" />
      <ellipse cx="173" cy="283" rx="125" ry="10" fill="#7c5b65" opacity=".07" />
      <g transform="rotate(10 202 131)">
        <rect x="105" y="4" width="215" height="245" rx="31" fill={`url(#${prefix}-blue-edge)`} />
        <rect
          x="100"
          width="215"
          height="239"
          rx="31"
          fill={`url(#${prefix}-blue-face)`}
          stroke="#d4f3ff"
          strokeWidth="2"
        />
        <path
          d="M120 24h174"
          stroke="#fff"
          strokeOpacity=".6"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
      <g transform="rotate(-12 144 170)">
        <rect x="27" y="59" width="238" height="218" rx="30" fill={`url(#${prefix}-purple-edge)`} />
        <rect
          x="22"
          y="52"
          width="238"
          height="218"
          rx="30"
          fill={`url(#${prefix}-purple-face)`}
          stroke="#e7cfff"
          strokeWidth="2"
        />
      </g>
      <g transform="rotate(8 165 180)">
        <rect x="59" y="82" width="237" height="191" rx="27" fill={`url(#${prefix}-red-edge)`} />
        <rect
          x="53"
          y="76"
          width="237"
          height="191"
          rx="27"
          fill={`url(#${prefix}-red-face)`}
          stroke="#ffb0a0"
          strokeWidth="1.5"
        />
        <path
          d="M76 95h191"
          stroke="#fff"
          strokeOpacity=".5"
          strokeWidth="2"
          strokeLinecap="round"
        />
        <text x="83" y="120" fontFamily="Arial, sans-serif" fontSize="13" fill="#fff">
          ДЛЯ ВАШЕГО ДЕЛА
        </text>
        <text
          x="146"
          y="214"
          fontFamily="Inter, system-ui, -apple-system, 'Segoe UI', Roboto, sans-serif"
          fontSize="112"
          fontWeight="500"
          fill="#fff"
        >
          ₽
        </text>
        <rect x="76" y="231" width="47" height="8" rx="4" fill="#fff" opacity=".35" />
      </g>
    </svg>
  );
}

export function ProductGrowthIllustration() {
  const prefix = "product-growth";

  return (
    <svg viewBox="0 0 130 105" aria-hidden="true" focusable="false">
      <IllustrationDefs prefix={prefix} />
      <ellipse cx="64" cy="92" rx="58" ry="6" fill="#30323a" opacity=".06" />
      <g transform="rotate(-9 42 59)">
        <circle cx="42" cy="62" r="31" fill="#c28b32" />
        <circle
          cx="38"
          cy="57"
          r="31"
          fill={`url(#${prefix}-gold-face)`}
          stroke="#fff0ad"
          strokeWidth="1.5"
        />
        <circle cx="38" cy="57" r="23" fill="none" stroke="#fff4c0" strokeWidth="2" />
        <path
          d="M32 42v30m0-29h10q11 0 11 9t-11 9H27m0 6h17"
          fill="none"
          stroke="#b67c2b"
          strokeWidth="3.5"
          strokeLinecap="round"
        />
      </g>
      <path
        d="m55 64 17-20 12 10 20-25-12-2 2-15 29 4-3 30-13-1-22 31-13-10-9 11Z"
        fill={`url(#${prefix}-red-edge)`}
      />
      <path
        d="m50 59 17-20 12 10 20-25-12-2 2-15 29 4-3 30-13-1-22 31-13-10-9 11Z"
        fill={`url(#${prefix}-red-face)`}
        stroke="#ffad99"
        strokeWidth="1.2"
      />
    </svg>
  );
}

export function ProductSecuredIllustration() {
  const prefix = "product-secured";

  return (
    <svg viewBox="0 0 130 105" aria-hidden="true" focusable="false">
      <IllustrationDefs prefix={prefix} />
      <ellipse cx="64" cy="92" rx="58" ry="6" fill="#30323a" opacity=".06" />
      <g transform="rotate(-7 61 47)">
        <path d="m19 41 40-33 42 33v43H19Z" fill={`url(#${prefix}-purple-edge)`} />
        <path
          d="m14 35 40-33 42 33v43H14Z"
          fill={`url(#${prefix}-blue-face)`}
          stroke="#bce9ff"
          strokeWidth="1.5"
        />
        <path
          d="m7 36 47-38 49 38-7 8-42-33-40 33Z"
          fill={`url(#${prefix}-purple-face)`}
          stroke="#e4d0ff"
          strokeWidth="1.5"
        />
        <rect x="38" y="44" width="28" height="34" rx="5" fill={`url(#${prefix}-purple-edge)`} />
      </g>
      <circle cx="96" cy="68" r="24" fill="#c28b32" />
      <circle
        cx="93"
        cy="64"
        r="24"
        fill={`url(#${prefix}-gold-face)`}
        stroke="#fff0ad"
        strokeWidth="1.5"
      />
      <path
        d="m83 64 8 7 13-16"
        fill="none"
        stroke="#fff9df"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

function ProductGoldBadge(props: { prefix: string; cx: number; cy: number; r: number }) {
  const { prefix, cx, cy, r } = props;

  return (
    <>
      <circle cx={cx + 3} cy={cy + 4} r={r} fill="#c28b32" />
      <circle
        cx={cx}
        cy={cy}
        r={r}
        fill={`url(#${prefix}-gold-face)`}
        stroke="#fff0ad"
        strokeWidth="1.5"
      />
      <path
        d={`m${cx - r * 0.45} ${cy} ${r * 0.33} ${r * 0.3} ${r * 0.58}-${r * 0.66}`}
        fill="none"
        stroke="#fff9df"
        strokeWidth="4.5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </>
  );
}

export function ProductLineIllustration(props: { secured?: boolean }) {
  const { secured = false } = props;
  const prefix = secured ? "product-line-secured" : "product-line";

  return (
    <svg viewBox="0 0 130 105" aria-hidden="true" focusable="false">
      <IllustrationDefs prefix={prefix} />
      <ellipse cx="64" cy="92" rx="58" ry="6" fill="#30323a" opacity=".06" />
      <g transform="rotate(12 76 48)">
        <rect x="42" y="12" width="64" height="52" rx="9" fill={`url(#${prefix}-blue-edge)`} />
        <rect
          x="40"
          y="8"
          width="64"
          height="52"
          rx="9"
          fill={`url(#${prefix}-blue-face)`}
          stroke="#bce9ff"
          strokeWidth="1.5"
        />
      </g>
      <g transform="rotate(-4 60 56)">
        <rect x="24" y="26" width="68" height="54" rx="9" fill={`url(#${prefix}-purple-edge)`} />
        <rect
          x="22"
          y="22"
          width="68"
          height="54"
          rx="9"
          fill={`url(#${prefix}-purple-face)`}
          stroke="#e4d0ff"
          strokeWidth="1.5"
        />
      </g>
      <g transform="rotate(-14 44 62)">
        <rect x="10" y="40" width="68" height="50" rx="9" fill={`url(#${prefix}-red-edge)`} />
        <rect
          x="8"
          y="36"
          width="68"
          height="50"
          rx="9"
          fill={`url(#${prefix}-red-face)`}
          stroke="#ffad99"
          strokeWidth="1.2"
        />
        <path
          d="M17 49h30"
          stroke="#fff"
          strokeOpacity=".55"
          strokeWidth="3"
          strokeLinecap="round"
        />
      </g>
      {secured ? (
        <ProductGoldBadge prefix={prefix} cx={100} cy={72} r={21} />
      ) : (
        <g>
          <path
            d="M84 60a17 17 0 1 1 5 16"
            fill="none"
            stroke="#a91214"
            strokeWidth="8"
            strokeLinecap="round"
            opacity=".35"
            transform="translate(3 3)"
          />
          <path
            d="M84 60a17 17 0 1 1 5 16"
            fill="none"
            stroke={`url(#${prefix}-red-face)`}
            strokeWidth="8"
            strokeLinecap="round"
          />
          <path
            d="m76 56 9 10 9-12Z"
            fill={`url(#${prefix}-red-face)`}
            stroke="#ffad99"
            strokeWidth="1"
            strokeLinejoin="round"
          />
        </g>
      )}
    </svg>
  );
}

export function ProductOverdraftIllustration() {
  const prefix = "product-overdraft";

  return (
    <svg viewBox="0 0 130 105" aria-hidden="true" focusable="false">
      <IllustrationDefs prefix={prefix} />
      <ellipse cx="64" cy="92" rx="58" ry="6" fill="#30323a" opacity=".06" />
      <g transform="rotate(-8 56 52)">
        <rect x="14" y="22" width="86" height="58" rx="11" fill={`url(#${prefix}-red-edge)`} />
        <rect
          x="10"
          y="16"
          width="86"
          height="58"
          rx="11"
          fill={`url(#${prefix}-red-face)`}
          stroke="#ffad99"
          strokeWidth="1.2"
        />
        <path
          d="M20 30h34"
          stroke="#fff"
          strokeOpacity=".55"
          strokeWidth="3"
          strokeLinecap="round"
        />
        <rect x="20" y="52" width="26" height="6" rx="3" fill="#fff" opacity=".4" />
      </g>
      <circle cx="94" cy="64" r="24" fill="#3660b6" />
      <circle
        cx="91"
        cy="60"
        r="24"
        fill={`url(#${prefix}-blue-face)`}
        stroke="#d4f3ff"
        strokeWidth="1.5"
      />
      <path
        d="M91 47v24m-9-9 9 9 9-9"
        fill="none"
        stroke="#fff"
        strokeWidth="5"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}

export function ProductBusinessCardIllustration() {
  const prefix = "product-business-card";

  return (
    <svg viewBox="0 0 130 105" aria-hidden="true" focusable="false">
      <IllustrationDefs prefix={prefix} />
      <ellipse cx="64" cy="92" rx="58" ry="6" fill="#30323a" opacity=".06" />
      <g transform="rotate(-11 62 54)">
        <rect x="12" y="24" width="96" height="62" rx="11" fill={`url(#${prefix}-purple-edge)`} />
        <rect
          x="8"
          y="18"
          width="96"
          height="62"
          rx="11"
          fill={`url(#${prefix}-purple-face)`}
          stroke="#e4d0ff"
          strokeWidth="1.2"
        />
        <rect x="8" y="30" width="96" height="11" fill="#5a31a0" opacity=".45" />
      </g>
      <g transform="rotate(7 78 56)">
        <rect x="30" y="34" width="94" height="60" rx="11" fill={`url(#${prefix}-red-edge)`} />
        <rect
          x="26"
          y="28"
          width="94"
          height="60"
          rx="11"
          fill={`url(#${prefix}-red-face)`}
          stroke="#ffad99"
          strokeWidth="1.2"
        />
        <rect x="38" y="40" width="22" height="17" rx="4" fill={`url(#${prefix}-gold-face)`} />
        <path d="M38 48.5h22M49 40v17" stroke="#c28b32" strokeWidth="1" opacity=".7" />
        <rect x="38" y="68" width="40" height="6" rx="3" fill="#fff" opacity=".45" />
        <rect x="84" y="68" width="22" height="6" rx="3" fill="#fff" opacity=".45" />
      </g>
    </svg>
  );
}

export function BusinessDataIllustration() {
  const prefix = "business-data";

  return (
    <svg viewBox="-24 -24 368 273" role="img" aria-label="Документ с подтверждением">
      <IllustrationDefs prefix={prefix} />
      <ellipse cx="158" cy="208" rx="144" ry="14" fill="#57416d" opacity=".05" />
      <ellipse cx="158" cy="208" rx="112" ry="8" fill="#57416d" opacity=".06" />
      <g transform="rotate(8 170 113)">
        <rect x="63" y="33" width="215" height="156" rx="24" fill={`url(#${prefix}-blue-edge)`} />
        <rect
          x="59"
          y="27"
          width="215"
          height="156"
          rx="24"
          fill={`url(#${prefix}-blue-face)`}
          stroke="#d0efff"
          strokeWidth="2"
        />
        <path
          d="M74 72h183M74 113h183M112 42v126M160 42v126M208 42v126"
          stroke="#fff"
          strokeOpacity=".23"
          strokeWidth="2"
        />
      </g>
      <g transform="rotate(-9 127 100)">
        <rect x="62" y="9" width="131" height="174" rx="18" fill={`url(#${prefix}-paper-edge)`} />
        <rect
          x="57"
          y="3"
          width="131"
          height="174"
          rx="18"
          fill={`url(#${prefix}-paper-face)`}
          stroke="#fff"
          strokeWidth="2"
        />
        <rect x="78" y="36" width="77" height="9" rx="4" fill="#acb7cb" />
        <rect x="78" y="61" width="89" height="6" rx="3" fill="#d1d8e5" />
        <rect x="78" y="80" width="74" height="6" rx="3" fill="#d1d8e5" />
        <rect x="78" y="99" width="89" height="6" rx="3" fill="#d1d8e5" />
        <rect x="78" y="132" width="53" height="21" rx="7" fill="#ffe0d8" />
      </g>
      <g transform="translate(176 120) rotate(12)">
        <circle cx="44" cy="46" r="48" fill="#7b45c5" />
        <circle
          cx="41"
          cy="39"
          r="48"
          fill={`url(#${prefix}-purple-face)`}
          stroke="#eacfff"
          strokeWidth="2"
        />
        <path
          d="m19 39 15 15 29-31"
          fill="none"
          stroke="#fff"
          strokeWidth="9"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </g>
    </svg>
  );
}

export function AssistantMessagesIllustration() {
  const prefix = "assistant-messages";

  return (
    <svg viewBox="-24 -24 368 273" role="img" aria-label="Сообщения ассистента">
      <IllustrationDefs prefix={prefix} />
      <ellipse cx="165" cy="208" rx="142" ry="13" fill="#7c5c48" opacity=".06" />
      <ellipse cx="165" cy="208" rx="103" ry="7" fill="#7c5c48" opacity=".06" />
      <g transform="rotate(4 171 96)">
        <rect x="92" width="176" height="162" rx="28" fill={`url(#${prefix}-blue-edge)`} />
        <rect
          x="87"
          y="-5"
          width="176"
          height="162"
          rx="28"
          fill={`url(#${prefix}-blue-face)`}
          stroke="#def6ff"
          strokeWidth="2"
        />
      </g>
      <path
        d="M151 76h126q20 0 20 20v62q0 20-20 20h-17v30l-42-30h-67q-20 0-20-20V96q0-20 20-20Z"
        fill={`url(#${prefix}-purple-edge)`}
      />
      <path
        d="M145 70h126q20 0 20 20v62q0 20-20 20h-17v30l-42-30h-67q-20 0-20-20V90q0-20 20-20Z"
        fill={`url(#${prefix}-purple-face)`}
        stroke="#eacfff"
        strokeWidth="2"
      />
      <path
        d="M39 39h132q22 0 22 22v66q0 22-22 22H99l-38 31v-31H39q-22 0-22-22V61q0-22 22-22Z"
        fill={`url(#${prefix}-red-edge)`}
      />
      <path
        d="M34 33h132q22 0 22 22v66q0 22-22 22H94l-38 31v-31H34q-22 0-22-22V55q0-22 22-22Z"
        fill={`url(#${prefix}-red-face)`}
        stroke="#ffaf98"
        strokeWidth="2"
      />
      <rect x="38" y="63" width="119" height="12" rx="3" fill="#fff" />
      <rect x="38" y="93" width="119" height="12" rx="3" fill="#fff" />
    </svg>
  );
}
