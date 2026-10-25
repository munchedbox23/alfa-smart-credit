export type UiIconName =
  | "eye"
  | "eyeOff"
  | "info"
  | "arrowLeft"
  | "shield"
  | "check"
  | "bell"
  | "lock"
  | "chevronDown"
  | "send"
  | "logout";

interface IProps {
  name: UiIconName;
  size?: number;
}

const STROKE = {
  fill: "none",
  stroke: "currentColor",
  strokeWidth: 1.6,
  strokeLinecap: "round",
  strokeLinejoin: "round",
} as const;

export function UiIcon(props: IProps) {
  const { name, size = 20 } = props;

  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      {name === "eye" && (
        <>
          <path d="M2 12s3.6-6.5 10-6.5S22 12 22 12s-3.6 6.5-10 6.5S2 12 2 12Z" {...STROKE} />
          <circle cx="12" cy="12" r="3" {...STROKE} />
        </>
      )}
      {name === "eyeOff" && (
        <>
          <path d="M3 3l18 18" {...STROKE} />
          <path
            d="M10.6 5.6A10 10 0 0 1 12 5.5c6.4 0 10 6.5 10 6.5a17 17 0 0 1-3.1 3.9M6.5 7.4A16.5 16.5 0 0 0 2 12s3.6 6.5 10 6.5a9.6 9.6 0 0 0 3.6-.7"
            {...STROKE}
          />
          <path d="M9.9 9.9a3 3 0 0 0 4.2 4.2" {...STROKE} />
        </>
      )}
      {name === "info" && (
        <>
          <circle cx="12" cy="12" r="9" {...STROKE} />
          <path d="M12 11v5.5" {...STROKE} />
          <circle cx="12" cy="7.8" r="1" fill="currentColor" />
        </>
      )}
      {name === "arrowLeft" && <path d="M19 12H6M11 7l-5 5 5 5" {...STROKE} />}
      {name === "check" && <path d="m5 12.5 4.5 4.5L19 7.5" {...STROKE} />}
      {name === "bell" && (
        <>
          <path d="M6 17V11a6 6 0 0 1 12 0v6l1.5 2h-15L6 17Z" {...STROKE} />
          <path d="M10 21a2 2 0 0 0 4 0" {...STROKE} />
        </>
      )}
      {name === "lock" && (
        <>
          <rect x="5" y="10.5" width="14" height="10" rx="2.5" {...STROKE} />
          <path d="M8.5 10.5V8a3.5 3.5 0 0 1 7 0v2.5" {...STROKE} />
        </>
      )}
      {name === "logout" && (
        <>
          <path d="M14 4h3.5A2.5 2.5 0 0 1 20 6.5v11a2.5 2.5 0 0 1-2.5 2.5H14" {...STROKE} />
          <path d="M4 12h10m-3.5-3.5L14 12l-3.5 3.5" {...STROKE} />
        </>
      )}
      {name === "chevronDown" && <path d="m6 9.5 6 6 6-6" {...STROKE} />}
      {name === "send" && (
        <path d="m20.5 3.5-17 7.2 6.4 2.4 2.4 6.4 8.2-16Zm-10.6 9.6 5.4-5.4" {...STROKE} />
      )}
      {name === "shield" && (
        <>
          <path d="M12 3 5 5.8v5.4c0 4.4 2.8 8 7 9.8 4.2-1.8 7-5.4 7-9.8V5.8L12 3Z" {...STROKE} />
          <path d="m8.8 12.2 2.3 2.3 4.2-4.4" {...STROKE} />
        </>
      )}
    </svg>
  );
}
