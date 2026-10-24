export type LandingIconName = "arrow" | "check" | "sparkles";

interface IProps {
  name: LandingIconName;
  size?: number;
}

export function LandingIcon(props: IProps) {
  const { name, size = 20 } = props;

  if (name === "arrow") {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
        <path
          d="M5 12h13M13 7l5 5-5 5"
          fill="none"
          stroke="currentColor"
          strokeWidth="1.8"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  if (name === "check") {
    return (
      <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
        <path
          d="m7 12.4 3.1 3.1L17.5 8"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
    );
  }

  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        d="m12 2 1.5 5.1L18 9l-4.5 1.9L12 16l-1.5-5.1L6 9l4.5-1.9zM18.5 15l.8 2.7L22 19l-2.7 1.3-.8 2.7-.8-2.7L15 19l2.7-1.3z"
        fill="currentColor"
      />
    </svg>
  );
}
