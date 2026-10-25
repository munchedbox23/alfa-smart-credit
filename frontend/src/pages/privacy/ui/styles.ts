import styled from "styled-components";

export const Page = styled.div`
  width: min(100%, var(--app-content-max-width));
  margin-inline: auto;
  padding-inline: var(--app-page-padding);
  color: var(--color-light-text-primary);
`;

export const Article = styled.article`
  max-width: 760px;
  padding-block: 40px 16px;

  @media (width <= 520px) {
    padding-top: 24px;
  }
`;

export const Title = styled.h1`
  margin: 0 0 8px;
  font-size: 40px;
  font-weight: 700;
  line-height: 48px;
  letter-spacing: -0.03em;

  @media (width <= 520px) {
    font-size: 30px;
    line-height: 38px;
  }
`;

export const Revision = styled.p`
  margin: 0 0 24px;
  color: var(--color-light-text-secondary);
  font-size: 14px;
  line-height: 20px;
`;

export const Notice = styled.div`
  margin-bottom: 32px;
  padding: 16px 20px;
  border-radius: 16px;
  background: var(--color-light-neutral-100);
  font-size: 15px;
  line-height: 22px;
`;

export const Section = styled.section`
  margin-top: 28px;
`;

export const SectionTitle = styled.h2`
  margin: 0 0 10px;
  font-size: 22px;
  font-weight: 700;
  line-height: 30px;
`;

export const Paragraph = styled.p`
  margin: 0 0 10px;
  font-size: 16px;
  line-height: 26px;
`;

export const List = styled.ul`
  margin: 0 0 10px;
  padding-left: 22px;
`;

export const ListItem = styled.li`
  font-size: 16px;
  line-height: 26px;

  & + & {
    margin-top: 6px;
  }
`;
