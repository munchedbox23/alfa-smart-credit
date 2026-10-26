import { useEffect, useState } from "react";

import { useSearchParams } from "react-router-dom";

import { QUEUE_GROUPS, type QueueGroup } from "@entities/staff-application";
import { UiIcon } from "@shared/assets";
import { useNow } from "@shared/hooks";
import { PageLoader, WorkButton, WorkCard, WorkEmpty, WorkPill, WorkTag } from "@shared/ui";

import { PAGE_SIZES, QUEUE_COPY, SEARCH_DEBOUNCE_MS, SORT_OPTIONS } from "../constants";
import { parseQueueParams, patchSearch } from "../lib";
import { useDeferredQueue } from "../model/use-deferred-queue";
import { QueueRows } from "./queue-rows";
import {
  Banner,
  BannerButton,
  ErrorBox,
  Footer,
  GroupCaption,
  GroupCount,
  GroupTab,
  GroupTitle,
  Groups,
  Heading,
  Lead,
  Page,
  Pager,
  SearchBox,
  SearchField,
  SearchGlyph,
  SelectField,
  Title,
  Toolbar,
  ToolbarRight,
} from "./styles";

const SEARCH_ICON_SIZE = 18;

function emptyCopy(group: QueueGroup, hasQuery: boolean, total: number) {
  const { empty } = QUEUE_COPY;

  if (hasQuery) {
    return { title: empty.search, text: empty.searchText };
  }
  if (group === "review" && total === 0) {
    return { title: empty.review, text: empty.reviewText };
  }

  return total === 0
    ? { title: empty.nothing, text: empty.nothingText }
    : { title: empty.group, text: empty.groupText };
}

export function BankQueuePage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const params = parseQueueParams(searchParams);
  const queue = useDeferredQueue(params);
  const now = useNow();
  const [text, setText] = useState(params.q);
  const urlQuery = params.q;

  useEffect(() => {
    if (text === urlQuery) {
      return;
    }

    const timer = window.setTimeout(() => {
      setSearchParams((current) => patchSearch(current, { q: text, page: "0" }), { replace: true });
    }, SEARCH_DEBOUNCE_MS);

    return () => window.clearTimeout(timer);
  }, [text, urlQuery, setSearchParams]);

  const update = (patch: Partial<Record<string, string>>) =>
    setSearchParams((current) => patchSearch(current, patch));

  const page = queue.page;
  const total = page?.totalElements ?? 0;
  const from = page && total > 0 ? page.page * page.size + 1 : 0;
  const to = page ? Math.min(total, (page.page + 1) * page.size) : 0;
  const counts = queue.counts;
  const totalAll = counts ? Object.values(counts).reduce((sum, value) => sum + value, 0) : 0;

  return (
    <Page>
      <Heading>
        <Title>{QUEUE_COPY.title}</Title>
        <Lead>{params.sort === "default" ? QUEUE_COPY.lead : QUEUE_COPY.leadSorted}</Lead>
      </Heading>
      <Groups role="group" aria-label="Группы заявок">
        {QUEUE_GROUPS.map(({ key, title, caption, tone }) => (
          <GroupTab
            key={key}
            type="button"
            $tone={tone}
            $active={params.group === key}
            aria-pressed={params.group === key}
            onClick={() => update({ group: key === "review" ? "" : key, page: "0" })}
          >
            <GroupTitle $tone={tone}>{title}</GroupTitle>
            <GroupCount>{counts ? counts[key] : "…"}</GroupCount>
            <GroupCaption>
              {caption}
              {key === "review" && queue.reviewOverdue > 0 && (
                <WorkTag $tone="red">{QUEUE_COPY.overdue(queue.reviewOverdue)}</WorkTag>
              )}
            </GroupCaption>
          </GroupTab>
        ))}
      </Groups>
      <Toolbar>
        <SearchBox>
          <SearchGlyph>
            <UiIcon name="search" size={SEARCH_ICON_SIZE} />
          </SearchGlyph>
          <SearchField
            type="search"
            value={text}
            placeholder={QUEUE_COPY.search}
            aria-label={QUEUE_COPY.search}
            onChange={(event) => setText(event.target.value)}
          />
        </SearchBox>
        <WorkPill
          type="button"
          $active={params.assignee === "mine"}
          aria-pressed={params.assignee === "mine"}
          onClick={() => update({ assignee: params.assignee === "mine" ? "" : "mine", page: "0" })}
        >
          {QUEUE_COPY.mine}
          {queue.mineCount > 0 && <span>{queue.mineCount}</span>}
        </WorkPill>
        <ToolbarRight>
          <SelectField
            aria-label={QUEUE_COPY.sort}
            value={params.sort}
            onChange={(event) => update({ sort: event.target.value, page: "0" })}
          >
            {SORT_OPTIONS.map((option) => (
              <option key={option.value} value={option.value}>
                {option.label}
              </option>
            ))}
          </SelectField>
        </ToolbarRight>
      </Toolbar>
      {queue.hasUpdates && (
        <Banner role="status">
          {QUEUE_COPY.updates}
          <BannerButton type="button" onClick={queue.showUpdates}>
            {QUEUE_COPY.showUpdates}
          </BannerButton>
        </Banner>
      )}
      <WorkCard $flush aria-busy={queue.isFetching} aria-label={QUEUE_COPY.title}>
        {queue.isPending && <PageLoader label="Загружаем очередь…" />}
        {queue.isError && !page && (
          <ErrorBox role="alert">
            {QUEUE_COPY.loadError}
            <WorkButton $kind="ghost" onClick={() => void queue.refetch()}>
              {QUEUE_COPY.retry}
            </WorkButton>
          </ErrorBox>
        )}
        {page && page.items.length === 0 && (
          <WorkEmpty {...emptyCopy(params.group, params.q.length > 0, totalAll)} />
        )}
        {page && page.items.length > 0 && <QueueRows rows={page.items} now={now} />}
        {page && total > 0 && (
          <Footer>
            <span>{QUEUE_COPY.shown(from, to, total)}</span>
            <Pager>
              <SelectField
                aria-label={QUEUE_COPY.size}
                value={params.size}
                onChange={(event) => update({ size: event.target.value, page: "0" })}
              >
                {PAGE_SIZES.map((size) => (
                  <option key={size} value={size}>
                    {size} на странице
                  </option>
                ))}
              </SelectField>
              <WorkPill
                type="button"
                disabled={page.page === 0}
                onClick={() => update({ page: String(page.page - 1) })}
              >
                {QUEUE_COPY.prev}
              </WorkPill>
              <WorkPill
                type="button"
                disabled={!page.hasNext}
                onClick={() => update({ page: String(page.page + 1) })}
              >
                {QUEUE_COPY.next}
              </WorkPill>
            </Pager>
          </Footer>
        )}
      </WorkCard>
    </Page>
  );
}
