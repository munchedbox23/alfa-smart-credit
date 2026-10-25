interface IProps {
  size?: number;
}

const DEFAULT_SIZE = 24;
const STAR_OFFSET = 1.5;

export function AssistantMark(props: IProps) {
  const { size = DEFAULT_SIZE } = props;

  return (
    <svg viewBox="0 0 24 24" width={size} height={size} aria-hidden="true" focusable="false">
      <path
        transform={`translate(${STAR_OFFSET} ${STAR_OFFSET})`}
        d="M10.5 0C11.25 6.75 14.25 9.75 21 10.5C14.25 11.25 11.25 14.25 10.5 21C9.75 14.25 6.75 11.25 0 10.5C6.75 9.75 9.75 6.75 10.5 0Z"
        fill="var(--cabinet-accent)"
      />
      <circle cx="20.25" cy="3.75" r="2.25" fill="var(--cabinet-violet)" />
    </svg>
  );
}
