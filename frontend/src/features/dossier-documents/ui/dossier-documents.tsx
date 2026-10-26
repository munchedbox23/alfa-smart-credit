import { type ChangeEvent, useRef, useState } from "react";

import {
  ACCEPTED_TYPES,
  MAX_FILE_BYTES,
  documentUrl,
  formatFileSize,
  useApplicationDocuments,
  useDeleteDocument,
  useUploadDocument,
} from "@entities/application-document";
import { ApiError } from "@shared/api";
import { UiIcon } from "@shared/assets";
import { formatDayMonth } from "@shared/lib";

import { DOSSIER_COPY } from "../constants";
import {
  Actions,
  Box,
  DangerAction,
  Error,
  Glyph,
  Lead,
  LinkAction,
  List,
  Meta,
  Muted,
  Name,
  PickButton,
  Row,
  Select,
  Text,
  Uploader,
} from "./styles";

interface IProps {
  applicationId: string;
  canUpload: boolean;
  showLead?: boolean;
}

const ICON_SIZE = 18;
const ALLOWED = new Set(["application/pdf", "image/png", "image/jpeg"]);

export function DossierDocuments(props: IProps) {
  const { applicationId, canUpload, showLead = true } = props;
  const documents = useApplicationDocuments(applicationId);
  const upload = useUploadDocument(applicationId);
  const remove = useDeleteDocument(applicationId);
  const input = useRef<HTMLInputElement>(null);
  const [title, setTitle] = useState<string>(DOSSIER_COPY.presets[0]);
  const [problem, setProblem] = useState<string | null>(null);

  const pick = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    event.target.value = "";
    if (!file) {
      return;
    }
    if (file.size > MAX_FILE_BYTES) {
      setProblem(DOSSIER_COPY.tooLarge);

      return;
    }
    if (file.type && !ALLOWED.has(file.type)) {
      setProblem(DOSSIER_COPY.wrongType);

      return;
    }
    setProblem(null);
    upload.mutate(
      { file, title },
      {
        onError: (error) =>
          setProblem(
            error instanceof ApiError
              ? (error.fieldErrors[0]?.message ?? error.message)
              : DOSSIER_COPY.failed,
          ),
      },
    );
  };

  const items = documents.data ?? [];

  return (
    <Box>
      {showLead && <Lead>{DOSSIER_COPY.lead}</Lead>}
      {canUpload ? (
        <Uploader>
          <Select
            aria-label={DOSSIER_COPY.titleLabel}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
          >
            {DOSSIER_COPY.presets.map((preset) => (
              <option key={preset} value={preset}>
                {preset}
              </option>
            ))}
          </Select>
          <PickButton $busy={upload.isPending}>
            <UiIcon name="attach" size={ICON_SIZE} />
            {upload.isPending ? DOSSIER_COPY.uploading : DOSSIER_COPY.pick}
            <input
              ref={input}
              type="file"
              accept={ACCEPTED_TYPES}
              disabled={upload.isPending}
              onChange={pick}
            />
          </PickButton>
        </Uploader>
      ) : (
        items.length > 0 && <Muted>{DOSSIER_COPY.closed}</Muted>
      )}
      {problem && <Error role="alert">{problem}</Error>}
      {items.length === 0 && !documents.isPending && <Muted>{DOSSIER_COPY.empty}</Muted>}
      {items.length > 0 && (
        <List aria-label={DOSSIER_COPY.title}>
          {items.map((item) => {
            const href = documentUrl(applicationId, item.id);

            return (
              <Row key={item.id}>
                <Glyph aria-hidden="true">
                  <UiIcon name="file" size={ICON_SIZE} />
                </Glyph>
                <Text>
                  <Name>{item.title}</Name>
                  <Meta>
                    {item.fileName} · {formatFileSize(item.size)} · {item.uploadedBy},{" "}
                    {formatDayMonth(item.createdAt)}
                  </Meta>
                </Text>
                <Actions>
                  <LinkAction href={href} download={item.fileName}>
                    {DOSSIER_COPY.download}
                  </LinkAction>
                  {canUpload && item.mine && (
                    <DangerAction
                      type="button"
                      disabled={remove.isPending}
                      onClick={() => remove.mutate(item.id)}
                    >
                      {DOSSIER_COPY.remove}
                    </DangerAction>
                  )}
                </Actions>
              </Row>
            );
          })}
        </List>
      )}
    </Box>
  );
}
