import type { ICreditApplication } from "@entities/credit-application";
import { SigningAside, SigningPanel, TermsComparison } from "@features/offer-confirmation";
import { PageHeading } from "@shared/ui";

import { DETAILS_COPY } from "../constants";
import { Columns, Page } from "./styles";

interface IProps {
  application: ICreditApplication;
}

export function SigningView(props: IProps) {
  const { application } = props;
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
      <TermsComparison application={application} />
      <Columns>
        <SigningPanel application={application} />
        <SigningAside />
      </Columns>
    </Page>
  );
}
