import styled from "styled-components";

export type WorkTone = "neutral" | "violet" | "amber" | "blue" | "green" | "red";

const TONES: Record<WorkTone, { bg: string; fg: string }> = {
  neutral: { bg: "#eceef5", fg: "var(--bank-muted)" },
  violet: { bg: "var(--bank-violet-soft)", fg: "var(--bank-violet)" },
  amber: { bg: "var(--bank-amber-soft)", fg: "var(--bank-amber)" },
  blue: { bg: "var(--bank-blue-soft)", fg: "var(--bank-blue)" },
  green: { bg: "var(--bank-green-soft)", fg: "var(--bank-green)" },
  red: { bg: "var(--bank-red-soft)", fg: "var(--bank-red)" },
};

export const Card = styled.section<{ $flush?: boolean }>`
  display: grid;
  align-content: start;
  gap: 20px;
  min-width: 0;
  padding: ${({ $flush }) => ($flush ? "0" : "24px")};
  overflow: ${({ $flush }) => ($flush ? "hidden" : "visible")};
  border: 1px solid var(--bank-line);
  border-radius: var(--bank-radius-lg);
  background: var(--bank-card);
  box-shadow: var(--bank-shadow);

  @media (width <= 767px) {
    padding: ${({ $flush }) => ($flush ? "0" : "18px 16px")};
  }
`;

export const Heading = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: baseline;
  justify-content: space-between;
`;

export const HeadingTitle = styled.h2`
  color: var(--bank-ink);
  font-size: 18px;
  font-weight: 700;
  line-height: 22px;
`;

export const HeadingNote = styled.p`
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 18px;
`;

export const Tag = styled.span<{ $tone: WorkTone; $dot?: boolean }>`
  display: inline-flex;
  gap: 6px;
  align-items: center;
  min-height: 24px;
  padding: 0 10px;
  border-radius: 8px;
  background: ${({ $tone }) => TONES[$tone].bg};
  color: ${({ $tone }) => TONES[$tone].fg};
  font-size: 12px;
  font-weight: 700;
  line-height: 15px;
  white-space: nowrap;

  &::before {
    content: "";
    display: ${({ $dot }) => ($dot ? "block" : "none")};
    width: 6px;
    height: 6px;
    border-radius: 50%;
    background: currentcolor;
  }
`;

export const Empty = styled.div`
  display: grid;
  gap: 8px;
  justify-items: center;
  padding: 48px 24px;
  color: var(--bank-muted);
  font-size: 14px;
  line-height: 21px;
  text-align: center;
`;

export const EmptyTitle = styled.p`
  color: var(--bank-ink);
  font-size: 16px;
  font-weight: 700;
  line-height: 20px;
`;

export const Pill = styled.button<{ $active?: boolean }>`
  display: inline-flex;
  gap: 8px;
  align-items: center;
  min-height: 38px;
  padding: 0 14px;
  border: 1px solid ${({ $active }) => ($active ? "var(--bank-ink)" : "var(--bank-line-strong)")};
  border-radius: var(--bank-radius-sm);
  background: ${({ $active }) => ($active ? "var(--bank-ink)" : "var(--bank-card)")};
  color: ${({ $active }) => ($active ? "#fff" : "var(--bank-text)")};
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease;

  &:disabled {
    opacity: 0.55;
    cursor: not-allowed;
  }

  &:hover:not(:disabled) {
    border-color: var(--bank-ink);
  }
`;

export const Button = styled.button<{ $kind?: "primary" | "ghost" | "danger" | "ink" }>`
  display: inline-flex;
  gap: 8px;
  align-items: center;
  justify-content: center;
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid transparent;
  border-radius: var(--bank-radius-md);
  font-size: 14px;
  font-weight: 700;
  line-height: 17px;
  cursor: pointer;
  transition:
    background-color 0.15s ease,
    border-color 0.15s ease,
    transform 0.15s ease;

  ${({ $kind = "primary" }) => {
    switch ($kind) {
      case "ghost":
        return "background: var(--bank-card); border-color: var(--bank-line-strong); color: var(--bank-ink);";
      case "danger":
        return "background: var(--bank-card); border-color: #f0b8b3; color: var(--bank-red);";
      case "ink":
        return "background: var(--bank-ink); color: #fff;";
      default:
        return "background: var(--bank-accent); color: #fff;";
    }
  }}

  &:hover:not(:disabled) {
    ${({ $kind = "primary" }) =>
      $kind === "primary"
        ? "background: #d82a1e;"
        : $kind === "ink"
          ? "background: #2c2a52;"
          : $kind === "danger"
            ? "background: var(--bank-red-soft); border-color: var(--bank-red);"
            : "border-color: var(--bank-ink);"}
  }

  &:disabled {
    opacity: 0.5;
    cursor: not-allowed;
  }

  &[aria-busy="true"] {
    cursor: progress;
  }
`;
