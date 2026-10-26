import styled from "styled-components";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Columns = styled.div`
  display: grid;
  grid-template-columns: minmax(0, 1fr) var(--cabinet-side-column);
  gap: var(--cabinet-column-gap);
  align-items: start;

  @media (width <= 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Stack = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Halves = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: var(--cabinet-column-gap);
  align-items: start;

  @media (width <= 1100px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;
