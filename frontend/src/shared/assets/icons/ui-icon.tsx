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
  | "logout"
  | "inbox"
  | "chart"
  | "scale"
  | "box"
  | "search"
  | "clock"
  | "users"
  | "key"
  | "close"
  | "plus"
  | "warning"
  | "sparkle"
  | "message"
  | "journal"
  | "arrowRight"
  | "chevronRight"
  | "menu"
  | "history"
  | "attach"
  | "file"
  | "download";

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
      {name === "inbox" && (
        <>
          <path d="M3.5 13.5 6 5.5h12l2.5 8" {...STROKE} />
          <path
            d="M3.5 13.5v4a2 2 0 0 0 2 2h13a2 2 0 0 0 2-2v-4h-5.2a3.3 3.3 0 0 1-6.6 0H3.5Z"
            {...STROKE}
          />
        </>
      )}
      {name === "chart" && (
        <>
          <path d="M4 20V4" {...STROKE} />
          <path d="M4 20h16" {...STROKE} />
          <path d="M8 16v-4m4 4V8m4 8v-6" {...STROKE} />
        </>
      )}
      {name === "scale" && (
        <>
          <path d="M12 4v16M7 20h10M5 7h14" {...STROKE} />
          <path d="m5 7-3 7a3.5 3.5 0 0 0 6 0L5 7Zm14 0-3 7a3.5 3.5 0 0 0 6 0l-3-7Z" {...STROKE} />
        </>
      )}
      {name === "box" && (
        <>
          <path d="m12 3 8 4.2v9.6L12 21l-8-4.2V7.2L12 3Z" {...STROKE} />
          <path d="m4 7.2 8 4.3 8-4.3M12 11.5V21" {...STROKE} />
        </>
      )}
      {name === "search" && (
        <>
          <circle cx="11" cy="11" r="6.5" {...STROKE} />
          <path d="m16 16 4.5 4.5" {...STROKE} />
        </>
      )}
      {name === "clock" && (
        <>
          <circle cx="12" cy="12" r="9" {...STROKE} />
          <path d="M12 7v5l3.2 2" {...STROKE} />
        </>
      )}
      {name === "users" && (
        <>
          <circle cx="9" cy="8.5" r="3.3" {...STROKE} />
          <path d="M3 19c.5-3.2 3-5 6-5s5.5 1.8 6 5" {...STROKE} />
          <path d="M16 5.4a3.2 3.2 0 0 1 0 6.2M18 14.4c1.7.6 2.7 2 3 4.1" {...STROKE} />
        </>
      )}
      {name === "key" && (
        <>
          <circle cx="8" cy="15" r="4" {...STROKE} />
          <path d="m11 12 8-8m-3 3 2.5 2.5M14 9l2 2" {...STROKE} />
        </>
      )}
      {name === "close" && <path d="m6 6 12 12M18 6 6 18" {...STROKE} />}
      {name === "plus" && <path d="M12 5v14M5 12h14" {...STROKE} />}
      {name === "warning" && (
        <>
          <path d="M12 4 2.8 19.5h18.4L12 4Z" {...STROKE} />
          <path d="M12 10v4.5" {...STROKE} />
          <circle cx="12" cy="17" r="0.9" fill="currentColor" />
        </>
      )}
      {name === "sparkle" && (
        <path
          d="M12 3c.6 4.7 2.3 6.4 7 7-4.7.6-6.4 2.3-7 7-.6-4.7-2.3-6.4-7-7 4.7-.6 6.4-2.3 7-7ZM19 16.5c.2 1.5.8 2 2.3 2.2-1.5.2-2.1.8-2.3 2.3-.2-1.5-.8-2.1-2.3-2.3 1.5-.200 2.1-.700 2.3-2.2Z"
          {...STROKE}
        />
      )}
      {name === "message" && (
        <path
          d="M4 5.5h16a1.5 1.5 0 0 1 1.5 1.5v9a1.5 1.5 0 0 1-1.5 1.5h-8L7 21v-3.5H4A1.5 1.5 0 0 1 2.5 16V7A1.5 1.5 0 0 1 4 5.5Z"
          {...STROKE}
        />
      )}
      {name === "journal" && (
        <>
          <path d="M6 3.5h11a1.5 1.5 0 0 1 1.5 1.5v14A1.5 1.5 0 0 1 17 20.5H6V3.5Z" {...STROKE} />
          <path d="M9.5 8h6M9.5 12h6M9.5 16h3.5" {...STROKE} />
        </>
      )}
      {name === "arrowRight" && <path d="M5 12h13m-5-5 5 5-5 5" {...STROKE} />}
      {name === "chevronRight" && <path d="m9.5 6 6 6-6 6" {...STROKE} />}
      {name === "menu" && <path d="M4 7h16M4 12h16M4 17h16" {...STROKE} />}
      {name === "history" && (
        <>
          <path d="M4 12a8 8 0 1 0 2.7-6" {...STROKE} />
          <path d="M4 4.5v4h4M12 8v4.5l3 1.8" {...STROKE} />
        </>
      )}
      {name === "attach" && (
        <path
          d="m20 11.5-8.2 8.2a5 5 0 0 1-7-7l8.6-8.6a3.4 3.4 0 0 1 4.8 4.8l-8.6 8.6a1.8 1.8 0 0 1-2.6-2.6l8-8"
          {...STROKE}
        />
      )}
      {name === "file" && (
        <>
          <path
            d="M6.5 3h7.2L19 8.3V19a2 2 0 0 1-2 2H6.5a2 2 0 0 1-2-2V5a2 2 0 0 1 2-2Z"
            {...STROKE}
          />
          <path d="M13.5 3.2V8.5H19M8.5 13h7M8.5 16.5h5" {...STROKE} />
        </>
      )}
      {name === "download" && <path d="M12 4v11m-4.5-4.5L12 15l4.5-4.5M5 19.5h14" {...STROKE} />}
      {name === "shield" && (
        <>
          <path d="M12 3 5 5.8v5.4c0 4.4 2.8 8 7 9.8 4.2-1.8 7-5.4 7-9.8V5.8L12 3Z" {...STROKE} />
          <path d="m8.8 12.2 2.3 2.3 4.2-4.4" {...STROKE} />
        </>
      )}
    </svg>
  );
}
