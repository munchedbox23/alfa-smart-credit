import styled from "styled-components";

export const Box = styled.div`
  display: grid;
  gap: 18px;
  min-width: 0;
`;

export const Lead = styled.p`
  color: var(--cabinet-muted);
  font-size: 13px;
  line-height: 19px;
`;

export const Uploader = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  align-items: center;
`;

export const Select = styled.select`
  min-height: 44px;
  padding: 0 36px 0 14px;
  border: 1px solid var(--cabinet-border);
  border-radius: 12px;
  background:
    url("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' width='12' height='8' fill='none' stroke='%2374767c' stroke-width='1.6' stroke-linecap='round' stroke-linejoin='round'%3E%3Cpath d='m1 1.5 5 5 5-5'/%3E%3C/svg%3E")
      no-repeat right 14px center,
    var(--cabinet-surface);
  color: var(--cabinet-text);
  font-size: 14px;
  appearance: none;
  cursor: pointer;
`;

export const PickButton = styled.label<{ $busy: boolean }>`
  display: inline-flex;
  gap: 8px;
  align-items: center;
  min-height: 44px;
  padding: 0 18px;
  border: 1px solid var(--cabinet-accent);
  border-radius: 12px;
  background: var(--cabinet-accent);
  color: #fff;
  font-size: 14px;
  font-weight: 700;
  opacity: ${({ $busy }) => ($busy ? 0.65 : 1)};
  cursor: ${({ $busy }) => ($busy ? "progress" : "pointer")};

  input {
    position: absolute;
    width: 1px;
    height: 1px;
    opacity: 0;
    pointer-events: none;
  }

  &:focus-within {
    outline: 3px solid var(--cabinet-tone-lilac);
    outline-offset: 2px;
  }
`;

export const Error = styled.p`
  padding: 10px 14px;
  border-radius: 12px;
  background: var(--cabinet-tone-peach);
  color: var(--cabinet-accent);
  font-size: 13px;
  line-height: 18px;
`;

export const Muted = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 20px;
`;

export const List = styled.ul`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Row = styled.li`
  display: grid;
  grid-template-columns: 40px minmax(0, 1fr) auto;
  gap: 12px;
  align-items: center;
  padding: 12px 0;
  border-top: 1px solid var(--cabinet-border);

  &:first-child {
    padding-top: 0;
    border-top: 0;
  }

  @media (width <= 560px) {
    grid-template-columns: 40px minmax(0, 1fr);

    & > :last-child {
      grid-column: 1 / -1;
    }
  }
`;

export const Glyph = styled.span`
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 12px;
  background: var(--cabinet-tone-lilac);
  color: var(--cabinet-ink);
`;

export const Text = styled.div`
  display: grid;
  gap: 3px;
  min-width: 0;
`;

export const Name = styled.p`
  color: var(--cabinet-text);
  font-size: 14px;
  font-weight: 700;
  line-height: 18px;
  overflow-wrap: anywhere;
`;

export const Meta = styled.p`
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 16px;
  overflow-wrap: anywhere;
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px;
`;

const small = `
  display: inline-flex;
  align-items: center;
  min-height: 34px;
  padding: 0 12px;
  border: 1px solid var(--cabinet-border);
  border-radius: 10px;
  background: var(--cabinet-surface);
  font-size: 13px;
  font-weight: 700;
  line-height: 16px;
  text-decoration: none;
  cursor: pointer;
`;

export const LinkAction = styled.a`
  ${small}
  color: var(--cabinet-text);

  &:hover {
    border-color: var(--cabinet-muted);
  }
`;

export const DangerAction = styled.button`
  ${small}
  color: var(--cabinet-accent);

  &:disabled {
    opacity: 0.6;
    cursor: progress;
  }

  &:hover:not(:disabled) {
    border-color: var(--cabinet-accent);
  }
`;
