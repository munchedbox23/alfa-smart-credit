import type { ICreditApplication } from "@entities/credit-application";
import { type ISessionUser } from "@entities/session";
import {
  InformationResponseForm,
  REQUESTABLE_FIELDS,
  RESPONSE_COPY,
} from "@features/information-response";
import { PageHeading } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import { Columns, NoRight, Page, SideCard, SideList, SideNote, SideTitle } from "./styles";

interface IProps {
  application: ICreditApplication;
  user: ISessionUser;
}

export function InformationView(props: IProps) {
  const { application, user } = props;
  const { information } = DETAILS_COPY;
  const fields = application.infoRequest?.requestedFields ?? [];
  const heading = fields.length === 1 ? REQUESTABLE_FIELDS[fields[0]]?.heading : undefined;

  return (
    <Page>
      <PageHeading
        eyebrow={`Заявка №${application.number} · ${information.eyebrowSuffix}`}
        title={heading ?? RESPONSE_COPY.fallbackHeading}
        description={information.description}
      />
      <Columns>
        {user.canSubmit ? (
          <InformationResponseForm
            application={application}
            period={user.company?.financials?.period}
          />
        ) : (
          <NoRight>{information.noRight}</NoRight>
        )}
        <SideCard $tone="mint">
          <SideTitle>{information.sideTitle}</SideTitle>
          <SideList>
            {information.sideItems.map((item) => (
              <li key={item}>✓ {item}</li>
            ))}
          </SideList>
          <SideNote>
            {information.sideNote[0]}
            <br />
            {information.sideNote[1]}
          </SideNote>
        </SideCard>
      </Columns>
    </Page>
  );
}
