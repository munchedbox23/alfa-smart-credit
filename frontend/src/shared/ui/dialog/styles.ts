import styled from "styled-components";

export const Modal = styled.dialog`
  width: min(640px, calc(100vw - 32px));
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

export const Title = styled.h2`
  color: var(--cabinet-text);
  font-size: 20px;
  font-weight: 700;
  line-height: 24px;
`;

export const Footer = styled.div`
  display: flex;
  justify-content: flex-end;
`;
