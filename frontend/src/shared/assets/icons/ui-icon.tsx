export type UiIconName = "eye" | "eyeOff" | "info" | "arrowLeft" | "shield";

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
      {name === "shield" && (
        <>
          <path d="M12 3 5 5.8v5.4c0 4.4 2.8 8 7 9.8 4.2-1.8 7-5.4 7-9.8V5.8L12 3Z" {...STROKE} />
          <path d="m8.8 12.2 2.3 2.3 4.2-4.4" {...STROKE} />
        </>
      )}
    </svg>
  );
}
