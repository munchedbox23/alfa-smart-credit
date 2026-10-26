import styled from "styled-components";

export const Container = styled.div<{ $fullPage: boolean }>`
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: center;
  gap: var(--gap-12);
  min-height: ${({ $fullPage }) => ($fullPage ? "100dvh" : "60dvh")};
  padding: var(--gap-24);
  text-align: center;
`;

export const SpinnerBox = styled.span`
  display: inline-flex;
`;
