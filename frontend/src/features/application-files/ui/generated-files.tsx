import { fileUrl, useGeneratedFiles } from "@entities/application-document";
import { UiIcon } from "@shared/assets";

import { FILES_COPY } from "../constants";
import { ActionAnchor, Actions, Badge, List, Muted, Row, RowText, RowTitle } from "./styles";

interface IProps {
  applicationId: string;
  showNote?: boolean;
}

const ICON_SIZE = 16;

export function GeneratedFiles(props: IProps) {
  const { applicationId, showNote = true } = props;
  const files = useGeneratedFiles(applicationId);

  if (files.isPending) {
    return <Muted>{FILES_COPY.loading}</Muted>;
  }
  if (files.isError || !files.data) {
    return <Muted>{FILES_COPY.error}</Muted>;
  }

  return (
    <>
      <List aria-label={FILES_COPY.title}>
        {files.data.map((file) => {
          const isCsv = file.contentType.startsWith("text/csv");
          const href = fileUrl(applicationId, file.kind);

          return (
            <Row key={file.kind} $muted={!file.available}>
              <Badge $csv={isCsv} aria-hidden="true">
                {isCsv ? "CSV" : "PDF"}
              </Badge>
              <RowText>
                <RowTitle>{file.title}</RowTitle>
                <Muted>{file.available ? file.fileName : file.reason}</Muted>
              </RowText>
              {file.available && (
                <Actions>
                  {!isCsv && (
                    <ActionAnchor href={href} target="_blank" rel="noopener noreferrer">
                      {FILES_COPY.open}
                    </ActionAnchor>
                  )}
                  <ActionAnchor href={href} download={file.fileName}>
                    <UiIcon name="download" size={ICON_SIZE} />
                    {FILES_COPY.download}
                  </ActionAnchor>
                </Actions>
              )}
            </Row>
          );
        })}
      </List>
      {showNote && <Muted>{FILES_COPY.prototype}</Muted>}
    </>
  );
}
