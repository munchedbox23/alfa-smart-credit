import styled from "styled-components";

export const Container = styled.div`
  min-width: 0;
`;

export const Text = styled.span`
  min-width: 0;
`;

export const VisuallyHidden = styled.span`
  position: absolute;
  width: 1px;
  height: 1px;
  overflow: hidden;
  clip-path: inset(50%);
  white-space: nowrap;
`;
