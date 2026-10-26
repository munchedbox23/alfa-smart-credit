import { CHECK_TITLES, type IStaffCase, type ITerms, useClaim } from "@entities/staff-application";
import { formatMonths, formatRubles } from "@shared/lib";
import { WorkButton, WorkCard, WorkHeading, WorkTag } from "@shared/ui";

import { ACTION_TITLES, ACTION_TONES, DECISION_COPY } from "../constants";
import {
  Actions,
  Foot,
  Hero,
  HeroLabel,
  HeroTop,
  Notes,
  Notice,
  Quote,
  Tile,
  TileLabel,
  TileValue,
  Tiles,
  Verdict,
} from "./styles";

export type DeskDialog = "approve" | "counter" | "reject" | "info";

interface IProps {
  item: IStaffCase;
  userId: string;
  canDecide: boolean;
  assigneeName?: string;
  onOpen: (dialog: DeskDialog) => void;
}

function TermTiles(props: { terms: ITerms }) {
  const { terms } = props;

  return (
    <Tiles>
      {terms.productName && (
        <Tile>
          <TileLabel>{DECISION_COPY.terms.product}</TileLabel>
          <TileValue>{terms.productName}</TileValue>
        </Tile>
      )}
      <Tile>
        <TileLabel>{DECISION_COPY.terms.amount}</TileLabel>
        <TileValue>{formatRubles(terms.amount)}</TileValue>
      </Tile>
      <Tile>
        <TileLabel>{DECISION_COPY.terms.term}</TileLabel>
        <TileValue>{formatMonths(terms.termMonths)}</TileValue>
      </Tile>
      <Tile>
        <TileLabel>{DECISION_COPY.terms.rate}</TileLabel>
        <TileValue>{terms.annualRate}%</TileValue>
      </Tile>
      <Tile>
        <TileLabel>{DECISION_COPY.terms.payment}</TileLabel>
        <TileValue>
          {terms.monthlyPayment === undefined
            ? "—"
            : formatRubles(Math.round(terms.monthlyPayment))}
        </TileValue>
      </Tile>
    </Tiles>
  );
}

function Decided(props: { item: IStaffCase }) {
  const { item } = props;
  const { decision } = item;

  if (!decision) {
    return null;
  }

  const copy = DECISION_COPY.decided;
  const approved = decision.outcome === "APPROVED";

  return (
    <Hero $tone={approved ? "green" : "red"}>
      <HeroTop>
        <HeroLabel>
          {approved ? copy.approved : copy.rejected} ·{" "}
          {decision.automatic ? copy.auto : copy.byStaff}
        </HeroLabel>
        <WorkTag $tone={decision.override ? "amber" : "neutral"}>
          {decision.override
            ? copy.override
            : decision.policyVersion
              ? copy.policy(decision.policyVersion)
              : "по правилам"}
        </WorkTag>
      </HeroTop>
      {decision.terms && <TermTiles terms={decision.terms} />}
      <Notes>
        <li>
          <strong>{copy.explanation}</strong>
        </li>
      </Notes>
      <Quote>{decision.clientExplanation}</Quote>
      {decision.internalComment && (
        <>
          <Notes>
            <li>
              <strong>{copy.comment}</strong>
            </li>
          </Notes>
          <Quote>{decision.internalComment}</Quote>
        </>
      )}
    </Hero>
  );
}

function ClaimNotice(props: { item: IStaffCase }) {
  const { item } = props;
  const claim = useClaim(item.id);

  return (
    <Notice $tone="violet">
      {DECISION_COPY.needClaim}
      <WorkButton
        $kind="ink"
        aria-busy={claim.isPending}
        disabled={claim.isPending}
        onClick={() => claim.mutate(item.version)}
      >
        {claim.isPending ? "Беру в работу…" : "Взять в работу"}
      </WorkButton>
    </Notice>
  );
}

export function DecisionDesk(props: IProps) {
  const { item, userId, canDecide, assigneeName, onOpen } = props;
  const { advice } = item;
  const mine = item.assignedManagerId === userId;
  const has = (action: string) => item.actions.includes(action);
  const terminal = item.status === "APPROVED" || item.status === "REJECTED";
  const waiting = item.infoRequests.some((request) => request.status === "OPEN");

  if (terminal) {
    return (
      <WorkCard>
        <WorkHeading title={DECISION_COPY.title} />
        <Decided item={item} />
      </WorkCard>
    );
  }

  return (
    <WorkCard>
      <WorkHeading title={DECISION_COPY.title} note={DECISION_COPY.advisory} />
      {advice ? (
        <Hero $tone={ACTION_TONES[advice.action]}>
          <HeroTop>
            <HeroLabel>{DECISION_COPY.recommendation}</HeroLabel>
            <WorkTag $tone={ACTION_TONES[advice.action]} $dot>
              {ACTION_TITLES[advice.action]}
            </WorkTag>
          </HeroTop>
          <Verdict>{advice.verdict}</Verdict>
          {advice.terms && <TermTiles terms={advice.terms} />}
          {advice.notes.length > 0 && (
            <Notes>
              {advice.notes.map((note) => (
                <li key={note}>{note}</li>
              ))}
            </Notes>
          )}
          <Foot>
            {DECISION_COPY.rules(advice.rulesFired, advice.rulesTotal, advice.policyVersion)}
          </Foot>
        </Hero>
      ) : (
        <Notice>Рекомендация появится после автоматических проверок.</Notice>
      )}
      {item.blockers.length > 0 && !terminal && (
        <Notice $tone="amber">
          <span>
            {DECISION_COPY.blocked}{" "}
            {item.blockers.map((code) => CHECK_TITLES[code] ?? code).join(", ")}
          </span>
        </Notice>
      )}
      {waiting && <Notice $tone="violet">{DECISION_COPY.waiting}</Notice>}
      {!waiting && !item.assignedManagerId && !has("claim") && (
        <Notice>{DECISION_COPY.needClaim}</Notice>
      )}
      {!waiting && !item.assignedManagerId && has("claim") && <ClaimNotice item={item} />}
      {item.assignedManagerId && !mine && (
        <Notice>{DECISION_COPY.notMine(assigneeName ?? "коллега")}</Notice>
      )}
      {mine && !canDecide && <Notice>{DECISION_COPY.noRight}</Notice>}
      {mine && !waiting && (
        <Actions>
          {canDecide && (
            <>
              <WorkButton disabled={!has("approve")} onClick={() => onOpen("approve")}>
                {DECISION_COPY.approve}
              </WorkButton>
              <WorkButton
                $kind="ink"
                disabled={!has("counter_offer")}
                onClick={() => onOpen("counter")}
              >
                {DECISION_COPY.counter}
              </WorkButton>
            </>
          )}
          <WorkButton
            $kind="ghost"
            disabled={!has("request_information")}
            onClick={() => onOpen("info")}
          >
            {DECISION_COPY.info}
          </WorkButton>
          {canDecide && (
            <WorkButton $kind="danger" disabled={!has("reject")} onClick={() => onOpen("reject")}>
              {DECISION_COPY.reject}
            </WorkButton>
          )}
        </Actions>
      )}
    </WorkCard>
  );
}
