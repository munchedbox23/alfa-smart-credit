import "@alfalab/core-components-vars/colors-decorative.css";
import styled from "styled-components";

export const Page = styled.section`
  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(0, 1fr);
  align-content: center;
  align-items: stretch;
  gap: var(--gap-24);
  min-height: 560px;
  padding: var(--gap-56);
  border-radius: var(--border-radius-32);
  background: var(--color-light-base-bg-secondary);

  @media (max-width: 1023px) {
    padding: var(--gap-32);
  }

  @media (max-width: 767px) {
    grid-template-columns: minmax(0, 1fr);
    gap: var(--gap-24);
    min-height: auto;
    padding: var(--gap-32) var(--gap-24);
    border-radius: var(--border-radius-24);
  }
`;

export const Content = styled.div`
  display: flex;
  flex-direction: column;
  align-items: flex-start;
  gap: var(--gap-24);
  min-width: 0;

  @media (max-width: 767px) {
    align-items: center;
    text-align: center;
  }
`;

export const ErrorCode = styled.div`
  display: inline-flex;
  align-items: center;
  padding: var(--gap-8) var(--gap-16);
  border-radius: var(--border-radius-24);
  background: var(--color-light-base-bg-primary);
  color: var(--color-light-text-secondary);
`;

export const TextContent = styled.div`
  display: grid;
  gap: var(--gap-16);
  max-width: 400px;
  text-wrap: pretty;
`;

export const Actions = styled.div`
  display: flex;
  margin-top: auto;
  flex-wrap: wrap;
  gap: var(--gap-12);

  @media (max-width: 767px) {
    margin-top: 0;
  }

  @media (max-width: 479px) {
    width: 100%;

    & > a {
      width: 100%;
    }
  }
`;

export const IllustrationFrame = styled.div`
  display: flex;
  align-items: center;
  min-width: 0;
  border-radius: var(--border-radius-32);
  background: linear-gradient(
    145deg,
    var(--color-light-decorative-muted-indigo),
    var(--color-light-base-bg-primary) 64%,
    var(--color-light-decorative-muted-orange)
  );

  & > svg {
    display: block;
    width: 100%;
    height: auto;
  }

  @media (max-width: 767px) {
    grid-row: 1;
    width: 100%;
    max-width: 400px;
    justify-self: center;
    border-radius: var(--border-radius-24);
  }
`;
