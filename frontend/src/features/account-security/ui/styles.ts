import styled from "styled-components";

import { Surface } from "@shared/ui";

export const Box = styled(Surface)`
  display: grid;
  align-content: start;
  gap: 22px;
  padding: 24px;

  @media (width <= 767px) {
    padding: 20px 16px;
  }
`;

export const Title = styled.h2`
  color: var(--cabinet-text);
  font-size: 22px;
  font-weight: 700;
  line-height: 27px;
`;

export const Lead = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 21px;
`;

export const Form = styled.form`
  display: grid;
  gap: 18px;
  max-width: 440px;
`;

export const Rules = styled.ul`
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Rule = styled.li<{ $ok: boolean }>`
  display: flex;
  gap: 8px;
  align-items: center;
  color: ${({ $ok }) => ($ok ? "var(--cabinet-success)" : "var(--cabinet-muted)")};
  font-size: 13px;
  line-height: 16px;
`;

export const Message = styled.p<{ $tone: "error" | "success" }>`
  padding: 12px 14px;
  border-radius: var(--cabinet-radius-control);
  background: ${({ $tone }) =>
    $tone === "error" ? "var(--cabinet-tone-peach)" : "var(--cabinet-tone-mint)"};
  color: ${({ $tone }) => ($tone === "error" ? "var(--cabinet-accent)" : "var(--cabinet-success)")};
  font-size: 13px;
  line-height: 18px;
`;

export const Divider = styled.hr`
  width: 100%;
  margin: 0;
  border: 0;
  border-top: 1px solid var(--cabinet-border);
`;

export const Everywhere = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
  align-items: center;
  justify-content: space-between;
`;

export const EverywhereText = styled.div`
  display: grid;
  gap: 6px;
  max-width: 520px;
`;

export const EverywhereTitle = styled.h3`
  color: var(--cabinet-text);
  font-size: 16px;
  font-weight: 700;
  line-height: 20px;
`;

export const Journal = styled.ol`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Entry = styled.li`
  display: grid;
  grid-template-columns: 12px minmax(0, 1fr) auto;
  gap: 14px;
  align-items: start;
  padding: 14px 0;
  border-top: 1px solid var(--cabinet-border);

  &:first-child {
    border-top: 0;
    padding-top: 0;
  }

  @media (width <= 767px) {
    grid-template-columns: 12px minmax(0, 1fr);
  }
`;

export const EntryDot = styled.span<{ $warn: boolean }>`
  width: 10px;
  height: 10px;
  margin-top: 5px;
  border-radius: 50%;
  background: ${({ $warn }) => ($warn ? "var(--cabinet-accent)" : "var(--cabinet-violet)")};
`;

export const EntryText = styled.div`
  display: grid;
  gap: 4px;
  min-width: 0;
`;

export const EntryTitle = styled.p`
  color: var(--cabinet-text);
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
`;

export const EntryMeta = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const EntryTime = styled.time`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 16px;
  white-space: nowrap;

  @media (width <= 767px) {
    grid-column: 2;
  }
`;

export const Empty = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 20px;
`;
