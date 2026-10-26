import type { IAdviceItem, ITerms } from "@entities/staff-application";
import { formatMonths, formatRubles } from "@shared/lib";
import { WorkButton, WorkCard, WorkHeading, WorkTag } from "@shared/ui";

import { ADVICE_KIND_TITLES } from "../constants";
import { Details, Inline, Item, ItemHead, ItemText, ItemTitle, List, Muted } from "./styles";

interface IProps {
  items: readonly IAdviceItem[];
  engine: string;
  canApply: boolean;
  onApply: (terms: ITerms) => void;
}

const KIND_ORDER = ["STOP", "RISK", "ASK", "CHECK", "OPTION", "INFO"] as const;

export function AdvicePanel(props: IProps) {
  const { items, engine, canApply, onApply } = props;
  const sorted = [...items].sort((a, b) => KIND_ORDER.indexOf(a.kind) - KIND_ORDER.indexOf(b.kind));

  return (
    <WorkCard>
      <WorkHeading title="Почему такая рекомендация" note={engine} />
      {sorted.length === 0 ? (
        <Muted>Правила не выявили замечаний.</Muted>
      ) : (
        <List>
          {sorted.map((item) => {
            const kind = ADVICE_KIND_TITLES[item.kind];

            return (
              <Item key={item.code}>
                <ItemHead>
                  <WorkTag $tone={kind.tone}>{kind.title}</WorkTag>
                  <ItemTitle>{item.title}</ItemTitle>
                </ItemHead>
                <ItemText>{item.text}</ItemText>
                {item.kind === "OPTION" && item.terms && canApply && (
                  <Inline>
                    <WorkButton $kind="ghost" onClick={() => onApply(item.terms as ITerms)}>
                      Подставить: {formatRubles(item.terms.amount)} ·{" "}
                      {formatMonths(item.terms.termMonths)}
                    </WorkButton>
                  </Inline>
                )}
                {item.because.length > 0 && (
                  <Details>
                    <summary>Почему</summary>
                    <ol>
                      {item.because.map((step) => (
                        <li key={step}>{step}</li>
                      ))}
                    </ol>
                  </Details>
                )}
              </Item>
            );
          })}
        </List>
      )}
    </WorkCard>
  );
}
