import type { ICreditApplication } from "@entities/credit-application";
import type { ISessionUser } from "@entities/session";
import { SigningAside, SigningPanel } from "@features/offer-confirmation";
import { PageHeading } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import { Columns, Page } from "./styles";

interface IProps {
  application: ICreditApplication;
  user: ISessionUser;
}

export function SigningView(props: IProps) {
  const { application, user } = props;
  const { signing } = DETAILS_COPY;
  const preparedBy = application.disbursement?.handOff?.by.fullName;

  return (
    <Page>
      <PageHeading
        eyebrow={`Заявка №${application.number} · ${signing.eyebrowSuffix}`}
        title={signing.title}
        description={
          preparedBy
            ? `${signing.descriptionPrefix} ${preparedBy}. ${signing.descriptionSuffix}`
            : signing.descriptionFallback
        }
      />
      <Columns>
        <SigningPanel application={application} companyName={user.companyName} />
        <SigningAside />
      </Columns>
    </Page>
  );
}
