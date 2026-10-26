import {
  type ChangeEvent,
  type FormEvent,
  Fragment,
  type KeyboardEvent,
  useEffect,
  useRef,
  useState,
} from "react";

import {
  ACCEPTED_TYPES,
  MAX_FILE_BYTES,
  documentUrl,
  formatFileSize,
} from "@entities/application-document";
import { useConversation, useMarkConversationRead, useSendMessage } from "@entities/conversation";
import { UiIcon } from "@shared/assets";
import { formatDayMonthTime } from "@shared/lib";
import { ActionButton, PageLoader } from "@shared/ui";

import { CHAT_COPY, MAX_ATTACHMENTS, MAX_MESSAGE_LENGTH } from "../constants";
import {
  AttachButton,
  Attachment,
  Attachments,
  Box,
  Bubble,
  Chip,
  Composer,
  ComposerBar,
  ComposerButtons,
  Divider,
  Empty,
  Head,
  Hint,
  Item,
  Lead,
  Meta,
  Notice,
  Textarea,
  Thread,
  Title,
} from "./styles";

interface IProps {
  applicationId: string;
  perspective: "client" | "staff";
}

export function ApplicationChat(props: IProps) {
  const { applicationId, perspective } = props;
  const copy = CHAT_COPY[perspective];
  const conversation = useConversation(applicationId);
  const send = useSendMessage(applicationId);
  const markRead = useMarkConversationRead(applicationId);
  const threadRef = useRef<HTMLOListElement>(null);
  const [draft, setDraft] = useState("");
  const [files, setFiles] = useState<File[]>([]);
  const [fileProblem, setFileProblem] = useState<string | null>(null);
  const data = conversation.data;
  const messageCount = data?.messages.length ?? 0;
  const unread = data?.unread ?? 0;
  const { mutate: markAsRead, isPending: isMarking } = markRead;

  useEffect(() => {
    const thread = threadRef.current;

    if (thread) {
      thread.scrollTop = thread.scrollHeight;
    }
  }, [messageCount]);

  useEffect(() => {
    if (unread > 0 && !isMarking && document.visibilityState === "visible") {
      markAsRead();
    }
  }, [unread, isMarking, markAsRead]);

  const unreadFrom = data ? data.messages.length - data.unread : 0;
  const trimmed = draft.trim();

  const canSend = (trimmed.length > 0 || files.length > 0) && trimmed.length <= MAX_MESSAGE_LENGTH;

  const submit = (event?: FormEvent) => {
    event?.preventDefault();
    if (!canSend || send.isPending) {
      return;
    }
    send.mutate(
      { text: trimmed, files },
      {
        onSuccess: () => {
          setDraft("");
          setFiles([]);
          setFileProblem(null);
        },
      },
    );
  };

  const pickFiles = (event: ChangeEvent<HTMLInputElement>) => {
    const picked = Array.from(event.target.files ?? []);

    event.target.value = "";
    if (files.length + picked.length > MAX_ATTACHMENTS) {
      setFileProblem(CHAT_COPY.tooMany);

      return;
    }
    if (picked.some((file) => file.size > MAX_FILE_BYTES)) {
      setFileProblem(CHAT_COPY.tooLarge);

      return;
    }
    setFileProblem(null);
    setFiles((current) => [...current, ...picked]);
  };

  const onKeyDown = (event: KeyboardEvent<HTMLTextAreaElement>) => {
    if (event.key === "Enter" && (event.ctrlKey || event.metaKey)) {
      submit();
    }
  };

  return (
    <Box aria-label={copy.title}>
      <Head>
        <Title>{copy.title}</Title>
        <Lead>{copy.lead}</Lead>
      </Head>
      {conversation.isPending && <PageLoader label="Загружаем переписку…" />}
      {conversation.isError && !data && (
        <Notice $tone="error" role="alert">
          {CHAT_COPY.error}{" "}
          <ActionButton variant="link" onClick={() => void conversation.refetch()}>
            {CHAT_COPY.retry}
          </ActionButton>
        </Notice>
      )}
      {data && data.messages.length === 0 && <Empty>{copy.empty}</Empty>}
      {data && data.messages.length > 0 && (
        <Thread ref={threadRef} aria-label={copy.title} aria-live="polite">
          {data.messages.map((message, index) => (
            <Fragment key={message.id}>
              {data.unread > 0 && index === unreadFrom && (
                <Divider>{CHAT_COPY.newMessages}</Divider>
              )}
              <Item $mine={message.mine}>
                {(message.text || message.attachments.length > 0) && (
                  <Bubble $mine={message.mine} $bank={message.fromBank}>
                    {message.text}
                    {message.attachments.length > 0 && (
                      <Attachments $withText={Boolean(message.text)}>
                        {message.attachments.map((file) => (
                          <li key={file.id}>
                            <Attachment
                              $mine={message.mine}
                              href={documentUrl(applicationId, file.id)}
                              download={file.fileName}
                            >
                              <UiIcon name="file" size={16} />
                              <span>
                                {file.fileName} · {formatFileSize(file.size)}
                              </span>
                            </Attachment>
                          </li>
                        ))}
                      </Attachments>
                    )}
                  </Bubble>
                )}
                <Meta>
                  {message.mine
                    ? "Вы"
                    : message.fromBank && perspective === "client"
                      ? `${message.author} · ${CHAT_COPY.bank}`
                      : message.author}
                  <time dateTime={message.createdAt}>{formatDayMonthTime(message.createdAt)}</time>
                </Meta>
              </Item>
            </Fragment>
          ))}
        </Thread>
      )}
      {data && !data.canWrite && data.readOnlyReason && <Notice>{data.readOnlyReason}</Notice>}
      {data?.canWrite && (
        <Composer onSubmit={submit}>
          <Textarea
            value={draft}
            maxLength={MAX_MESSAGE_LENGTH}
            placeholder={copy.placeholder}
            aria-label={copy.placeholder}
            onChange={(event) => setDraft(event.target.value)}
            onKeyDown={onKeyDown}
          />
          {files.length > 0 && (
            <Attachments $withText={false} aria-label={CHAT_COPY.attached}>
              {files.map((file, index) => (
                <li key={`${file.name}-${index}`}>
                  <Chip>
                    {file.name} · {formatFileSize(file.size)}
                    <button
                      type="button"
                      aria-label={`${CHAT_COPY.removeFile}: ${file.name}`}
                      onClick={() => setFiles((current) => current.filter((_, i) => i !== index))}
                    >
                      ×
                    </button>
                  </Chip>
                </li>
              ))}
            </Attachments>
          )}
          {fileProblem && (
            <Notice $tone="error" role="alert">
              {fileProblem}
            </Notice>
          )}
          {send.isError && (
            <Notice $tone="error" role="alert">
              {CHAT_COPY.sendError}
            </Notice>
          )}
          <ComposerBar>
            <Hint>
              {CHAT_COPY.shortcut} · {CHAT_COPY.counter(draft.length, MAX_MESSAGE_LENGTH)}
            </Hint>
            <ComposerButtons>
              <AttachButton aria-label={CHAT_COPY.attach} title={CHAT_COPY.attachHint}>
                <UiIcon name="attach" size={18} />
                <input
                  type="file"
                  multiple
                  accept={ACCEPTED_TYPES}
                  disabled={send.isPending || files.length >= MAX_ATTACHMENTS}
                  onChange={pickFiles}
                />
              </AttachButton>
              <ActionButton type="submit" disabled={!canSend} loading={send.isPending}>
                {CHAT_COPY.send}
              </ActionButton>
            </ComposerButtons>
          </ComposerBar>
        </Composer>
      )}
    </Box>
  );
}
