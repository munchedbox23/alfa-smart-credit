import { useEffect, useId, useRef, useState } from "react";

import { useNavigate } from "react-router-dom";

import {
  type INotification,
  isInternalLink,
  useNotificationPage,
  useNotificationSettings,
  useReadAllNotifications,
  useReadNotification,
  useUnreadCount,
  useUpdateNotificationSettings,
} from "@entities/notification";
import { UiIcon } from "@shared/assets";
import { formatRelativeTime } from "@shared/lib";
import { VisuallyHidden } from "@shared/styles";

import { DEFAULT_PRESENTATION, KIND_PRESENTATION, NOTIFICATION_COPY } from "../constants";
import { MailSettingsDialog } from "./mail-settings-dialog";
import {
  Badge,
  Empty,
  Footer,
  Glyph,
  ItemBody,
  ItemButton,
  ItemMeta,
  ItemText,
  ItemTitle,
  List,
  Notice,
  Pager,
  PagerInfo,
  Panel,
  PanelHead,
  PanelTitle,
  SwitchInput,
  SwitchLabel,
  TextButton,
  Trigger,
  UnreadDot,
  Wrapper,
} from "./styles";

const BADGE_LIMIT = 99;
const ICON_SIZE = 18;
const GLYPH_ICON_SIZE = 18;

interface IProps {
  audience: "client" | "staff";
}

export function NotificationCenter(props: IProps) {
  const { audience } = props;
  const navigate = useNavigate();
  const panelId = useId();
  const wrapperRef = useRef<HTMLDivElement>(null);
  const [open, setOpen] = useState(false);
  const [pageNumber, setPageNumber] = useState(0);
  const [mailOpen, setMailOpen] = useState(false);
  const unread = useUnreadCount();
  const page = useNotificationPage(pageNumber, open);
  const settings = useNotificationSettings();
  const readOne = useReadNotification();
  const readAll = useReadAllNotifications();
  const updateSettings = useUpdateNotificationSettings();

  useEffect(() => {
    if (!open) {
      return;
    }

    const onPointerDown = (event: PointerEvent) => {
      if (!wrapperRef.current?.contains(event.target as Node)) {
        setOpen(false);
      }
    };
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === "Escape") {
        setOpen(false);
      }
    };

    document.addEventListener("pointerdown", onPointerDown);
    document.addEventListener("keydown", onKeyDown);

    return () => {
      document.removeEventListener("pointerdown", onPointerDown);
      document.removeEventListener("keydown", onKeyDown);
    };
  }, [open]);

  const unreadCount = unread.data ?? 0;
  const data = page.data;
  const totalPages = data ? Math.max(1, Math.ceil(data.total / data.size)) : 1;

  const openItem = (item: INotification) => {
    setOpen(false);
    if (!item.read) {
      readOne.mutate(item.id);
    }
    if (isInternalLink(item.link)) {
      void navigate(item.link);
    }
  };

  const toggle = () => {
    setOpen((value) => !value);
    setPageNumber(0);
  };

  return (
    <Wrapper ref={wrapperRef}>
      <Trigger
        type="button"
        onClick={toggle}
        aria-haspopup="dialog"
        aria-expanded={open}
        aria-controls={open ? panelId : undefined}
        aria-label={
          unreadCount > 0 ? NOTIFICATION_COPY.unread(unreadCount) : NOTIFICATION_COPY.noUnread
        }
      >
        <UiIcon name="bell" size={ICON_SIZE} />
        {unreadCount > 0 && (
          <Badge aria-hidden="true">
            {unreadCount > BADGE_LIMIT ? `${BADGE_LIMIT}+` : unreadCount}
          </Badge>
        )}
      </Trigger>
      {open && (
        <Panel id={panelId} role="dialog" aria-label={NOTIFICATION_COPY.title}>
          <PanelHead>
            <PanelTitle>{NOTIFICATION_COPY.title}</PanelTitle>
            <TextButton
              type="button"
              disabled={unreadCount === 0 || readAll.isPending}
              onClick={() => readAll.mutate()}
            >
              {NOTIFICATION_COPY.readAll}
            </TextButton>
          </PanelHead>
          {page.isError && !data && (
            <Notice role="alert">
              {NOTIFICATION_COPY.error}
              <TextButton type="button" onClick={() => void page.refetch()}>
                {NOTIFICATION_COPY.retry}
              </TextButton>
            </Notice>
          )}
          {data && data.items.length === 0 && (
            <Empty>
              {audience === "staff" ? NOTIFICATION_COPY.emptyStaff : NOTIFICATION_COPY.empty}
            </Empty>
          )}
          {data && data.items.length > 0 && (
            <List aria-label={NOTIFICATION_COPY.title} aria-busy={page.isFetching}>
              {data.items.map((item) => {
                const { icon, tone } = KIND_PRESENTATION[item.kind] ?? DEFAULT_PRESENTATION;

                return (
                  <li key={item.id}>
                    <ItemButton type="button" $unread={!item.read} onClick={() => openItem(item)}>
                      <Glyph $tone={tone}>
                        <UiIcon name={icon} size={GLYPH_ICON_SIZE} />
                      </Glyph>
                      <ItemText>
                        <ItemTitle $unread={!item.read}>
                          {!item.read && (
                            <VisuallyHidden>{NOTIFICATION_COPY.unreadMark}</VisuallyHidden>
                          )}
                          {item.title}
                        </ItemTitle>
                        <ItemBody>{item.body}</ItemBody>
                        <ItemMeta>
                          <time dateTime={item.createdAt}>
                            {formatRelativeTime(item.createdAt)}
                          </time>
                          {!item.read && <UnreadDot aria-hidden="true" />}
                        </ItemMeta>
                      </ItemText>
                    </ItemButton>
                  </li>
                );
              })}
            </List>
          )}
          <Footer>
            <SwitchLabel title={NOTIFICATION_COPY.importantHint}>
              <SwitchInput
                type="checkbox"
                checked={settings.data?.importantOnly ?? false}
                disabled={!settings.data || updateSettings.isPending}
                onChange={(event) => {
                  if (!settings.data) {
                    return;
                  }
                  setPageNumber(0);
                  updateSettings.mutate({
                    importantOnly: event.target.checked,
                    emailEnabled: settings.data.emailEnabled,
                    email: settings.data.email,
                  });
                }}
              />
              {NOTIFICATION_COPY.importantOnly}
            </SwitchLabel>
            <TextButton type="button" onClick={() => setMailOpen(true)}>
              {NOTIFICATION_COPY.mail}
            </TextButton>
            {totalPages > 1 && (
              <Pager>
                <TextButton
                  type="button"
                  disabled={pageNumber === 0 || page.isFetching}
                  onClick={() => setPageNumber((value) => value - 1)}
                  aria-label={NOTIFICATION_COPY.newer}
                >
                  ‹
                </TextButton>
                <PagerInfo>
                  {pageNumber + 1} / {totalPages}
                </PagerInfo>
                <TextButton
                  type="button"
                  disabled={pageNumber + 1 >= totalPages || page.isFetching}
                  onClick={() => setPageNumber((value) => value + 1)}
                  aria-label={NOTIFICATION_COPY.older}
                >
                  ›
                </TextButton>
              </Pager>
            )}
          </Footer>
        </Panel>
      )}
      {mailOpen && settings.data && (
        <MailSettingsDialog settings={settings.data} onClose={() => setMailOpen(false)} />
      )}
    </Wrapper>
  );
}
