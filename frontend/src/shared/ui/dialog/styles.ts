import styled from "styled-components";

export const Modal = styled.dialog<{ $size: "md" | "lg" }>`
  width: min(${({ $size }) => ($size === "lg" ? "780px" : "640px")}, calc(100vw - 32px));
  max-height: calc(100dvh - 64px);
  padding: 0;
  border: 0;
  border-radius: var(--cabinet-radius-card);
  background: var(--cabinet-surface);
  color: var(--cabinet-text);

  &::backdrop {
    background: rgb(36 35 63 / 55%);
  }
`;

export const Panel = styled.div`
  display: grid;
  gap: 20px;
  max-height: calc(100dvh - 64px);
  padding: 24px;
  overflow-y: auto;
`;

export const Heading = styled.div`
  display: grid;
  gap: 8px;
`;

export const Description = styled.p`
  color: var(--cabinet-muted);
  font-size: 14px;
  line-height: 21px;
`;

export const Title = styled.h2`
  color: var(--cabinet-text);
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const Footer = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  justify-content: flex-end;
`;
