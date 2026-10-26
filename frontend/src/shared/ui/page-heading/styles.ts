import styled from "styled-components";

export const Heading = styled.header`
  display: grid;
  gap: 10px;
  min-width: 0;
  padding-bottom: 5px;
`;

export const Eyebrow = styled.p`
  margin-bottom: 13px;
  color: var(--cabinet-muted);
  font-size: 12px;
  line-height: 15px;
  text-transform: uppercase;
`;

export const Title = styled.h1`
  color: var(--cabinet-text);
  font-size: 32px;
  font-weight: 700;
  line-height: 39px;

  @media (width <= 767px) {
    font-size: 26px;
    line-height: 32px;
  }
`;

export const Description = styled.p`
  max-width: 880px;
  color: var(--cabinet-muted);
  font-size: 15px;
  line-height: 18px;
`;
