import styled from "styled-components";

export const Page = styled.div`
  display: grid;
  gap: 24px;
  min-width: 0;
`;

export const Head = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 16px 24px;
  align-items: flex-end;
  justify-content: space-between;
`;

export const HeadText = styled.div`
  display: grid;
  gap: 6px;
  max-width: 720px;
`;

export const Title = styled.h1`
  color: var(--bank-ink);
  font-size: 30px;
  font-weight: 700;
  line-height: 36px;

  @media (width <= 767px) {
    font-size: 26px;
  }
`;

export const Lead = styled.p`
  color: var(--bank-muted);
  font-size: 15px;
  line-height: 22px;
`;

export const Params = styled.dl`
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 14px;
  margin: 0;

  @media (width <= 1100px) {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  @media (width <= 520px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Param = styled.div`
  display: grid;
  gap: 6px;
  align-content: start;
  padding: 18px;
  border-radius: var(--bank-radius-md);
  background: #f6f6fb;
`;

export const ParamTitle = styled.dt`
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const ParamValue = styled.dd`
  margin: 0;
  color: var(--bank-ink);
  font-size: 26px;
  font-weight: 700;
  line-height: 31px;
  font-variant-numeric: tabular-nums;
`;

export const ParamHint = styled.dd`
  margin: 0;
  color: var(--bank-muted);
  font-size: 12px;
  line-height: 17px;
`;

export const Meta = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 16px;
  align-items: center;
  color: var(--bank-muted);
  font-size: 13px;
  line-height: 16px;
`;

export const Note = styled.p`
  padding: 12px 16px;
  border-left: 3px solid var(--bank-violet);
  background: #f6f6fb;
  color: var(--bank-text);
  font-size: 14px;
  line-height: 21px;
`;

export const History = styled.ol`
  display: grid;
  margin: 0;
  padding: 0;
  list-style: none;
`;

export const Version = styled.li`
  display: grid;
  gap: 8px;
  padding: 18px 0;
  border-top: 1px solid var(--bank-line);

  &:first-child {
    padding-top: 0;
    border-top: 0;
  }

  &:last-child {
    padding-bottom: 0;
  }
`;

export const VersionHead = styled.div`
  display: flex;
  flex-wrap: wrap;
  gap: 8px 12px;
  align-items: center;
`;

export const VersionName = styled.p`
  color: var(--bank-ink);
  font-size: 15px;
  font-weight: 700;
  line-height: 19px;
`;

export const Values = styled.p`
  color: var(--bank-text);
  font-size: 13px;
  line-height: 19px;
`;

export const Form = styled.form`
  display: grid;
  gap: 18px;
`;

export const Row = styled.div`
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 16px;

  @media (width <= 600px) {
    grid-template-columns: minmax(0, 1fr);
  }
`;

export const Diff = styled.ul`
  display: grid;
  gap: 6px;
  margin: 0;
  padding: 12px 16px;
  border-radius: var(--bank-radius-sm);
  background: var(--bank-violet-soft);
  color: var(--bank-ink);
  font-size: 13px;
  line-height: 18px;
  list-style: none;
`;

export const ErrorText = styled.p`
  padding: 12px 14px;
  border-radius: var(--bank-radius-sm);
  background: var(--bank-red-soft);
  color: var(--bank-red);
  font-size: 13px;
  line-height: 18px;
`;
