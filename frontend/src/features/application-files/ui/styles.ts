import styled from "styled-components";

export const List = styled.ul`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Row = styled.li<{ $muted?: boolean }>`
  display: grid;
  grid-template-columns: 44px minmax(0, 1fr) auto;
  gap: 14px;
  align-items: center;
  padding: 14px 0;
  border-top: 1px solid var(--cabinet-border);
  opacity: ${({ $muted }) => ($muted ? 0.65 : 1)};

  &:first-child {
    padding-top: 0;
    border-top: 0;
  }

  @media (width <= 560px) {
    grid-template-columns: 44px minmax(0, 1fr);

    & > :last-child {
      grid-column: 1 / -1;
    }
  }
`;

export const Badge = styled.span<{ $csv: boolean }>`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: ${({ $csv }) => ($csv ? "var(--cabinet-tone-mint)" : "var(--cabinet-tone-peach)")};
  color: ${({ $csv }) => ($csv ? "var(--cabinet-success)" : "var(--cabinet-accent)")};
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.03em;
`;

export const RowText = styled.div`
  display: grid;
  gap: 4px;
  min-width: 0;
`;

export const RowTitle = styled.p`
  color: var(--cabinet-text);
  font-size: 15px;
  font-weight: 700;
  line-height: 18px;
`;

export const Muted = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 18px;
  overflow-wrap: anywhere;
`;

export const Actions = styled.div`
  display: flex;
  gap: 8px;
  align-items: center;
`;

export const ActionAnchor = styled.a`
  display: inline-flex;
  gap: 6px;
  align-items: center;
  min-height: 38px;
  padding: 0 14px;
  border: 1px solid var(--cabinet-border);
  border-radius: 10px;
  background: var(--cabinet-surface);
  color: var(--cabinet-text);
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  text-decoration: none;
  transition: border-color 0.15s ease;

  &:hover {
    border-color: var(--cabinet-muted);
  }
`;
