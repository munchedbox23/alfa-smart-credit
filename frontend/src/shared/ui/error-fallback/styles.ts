import styled from "styled-components";

export const Surface = styled.section<{ $fullPage: boolean }>`
  display: grid;
  align-content: center;
  justify-items: center;
  min-height: ${({ $fullPage }) => ($fullPage ? "100dvh" : "440px")};
  padding: var(--gap-24);
  background: var(--color-light-base-bg-secondary);
  border-radius: ${({ $fullPage }) => ($fullPage ? "0" : "var(--border-radius-24)")};

  @media (max-width: 600px) {
    min-height: ${({ $fullPage }) => ($fullPage ? "100dvh" : "360px")};
    padding: var(--gap-16);
  }
`;

export const Card = styled.div`
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: var(--gap-24);
  width: 100%;
  max-width: 640px;
  padding: var(--gap-32);
  border: 1px solid var(--color-light-neutral-translucent-200);
  border-radius: var(--border-radius-24);
  background: var(--color-light-base-bg-primary);
  box-shadow: var(--shadow-xs);
  text-align: center;

  @media (max-width: 600px) {
    padding: var(--gap-24) var(--gap-16);
  }
`;

export const Illustration = styled.svg`
  width: 216px;
  max-width: 100%;
  height: auto;
  color: var(--color-light-text-primary);
`;

export const TextContent = styled.div`
  display: grid;
  gap: var(--gap-16);
  max-width: 440px;
  overflow-wrap: anywhere;
`;

export const Actions = styled.div`
  display: flex;
  flex-wrap: wrap;
  justify-content: center;
  gap: var(--gap-12);

  @media (max-width: 600px) {
    flex-direction: column;
    width: 100%;
  }
`;
