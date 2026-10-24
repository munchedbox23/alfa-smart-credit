import type { IFaqItem } from "../model";
import { FaqItem, FaqList, FaqSummary } from "./styles";

interface IProps {
  items: readonly IFaqItem[];
}

export function Faq(props: IProps) {
  const { items } = props;

  return (
    <FaqList>
      {items.map((item) => (
        <FaqItem key={item.question}>
          <FaqSummary>{item.question}</FaqSummary>
          <p>{item.answer}</p>
        </FaqItem>
      ))}
    </FaqList>
  );
}
