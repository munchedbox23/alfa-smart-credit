import { Typography } from "@alfalab/core-components-typography";
import styled from "styled-components";

export const LandingContainer = styled.div`
  width: min(100%, var(--app-content-max-width));
  margin-inline: auto;
  padding-inline: var(--app-page-padding);
  color: var(--color-light-text-primary);
`;

export const Caption = styled.p`
  margin: 16px 0 0;
  color: var(--color-light-text-secondary);
  font-size: 12px;
  line-height: 1.5;
`;

export const Section = styled.section`
  padding-top: 56px;
  scroll-margin-top: 100px;

  @media (width <= 520px) {
    padding-top: 44px;
  }
`;

export const SectionHeader = styled.div`
  margin-bottom: 24px;
`;

export const SectionTitle = styled(Typography.Title)`
  margin: 0;
  font-size: 40px;
  line-height: 1.18;
  letter-spacing: -0.035em;

  @media (width <= 520px) {
    font-size: 32px;
  }
`;

export const SectionSubtitle = styled.p`
  margin: 10px 0 0;
  color: var(--color-light-text-secondary);
  font-size: 18px;
  line-height: 1.5;

  @media (width <= 520px) {
    font-size: 16px;
  }
`;

export const Filters = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 12px;
  margin-bottom: 22px;

  @media (width <= 520px) {
    flex-wrap: nowrap;
    padding-bottom: 5px;
    overflow-x: auto;
  }
`;

export const FilterButton = styled.button<{ $active: boolean }>`
  width: max-content;
  min-height: 45px;
  padding: 11px 17px;
  border: 1px solid
    ${({ $active }) =>
      $active ? "var(--color-light-neutral-1300)" : "var(--color-light-neutral-translucent-200)"};
  border-radius: 11px;
  background: ${({ $active }) =>
    $active ? "var(--color-light-neutral-1300)" : "var(--color-light-base-bg-primary)"};
  color: ${({ $active }) =>
    $active ? "var(--color-light-text-primary-inverted)" : "var(--color-light-text-primary)"};
  cursor: pointer;
  font-size: 16px;
  line-height: 21px;
  white-space: nowrap;

  &:focus-visible {
    outline: 3px solid var(--color-light-status-negative);
    outline-offset: 3px;
  }
`;

export const CatalogState = styled.div`
  display: flex;
  min-height: 180px;
  flex-direction: column;
  gap: 16px;
  align-items: center;
  justify-content: center;
  padding: 32px;
  border: 1px solid var(--color-light-neutral-translucent-200);
  border-radius: 24px;
  background: var(--color-light-neutral-100);
  color: var(--color-light-text-secondary);
  font-size: 16px;
  text-align: center;
`;
