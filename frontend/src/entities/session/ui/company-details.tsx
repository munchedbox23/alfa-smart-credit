import { Chip } from "@shared/ui";

import { COMPANY_COPY } from "../constants";
import type { ISessionCompany } from "../model/types";
import { CompanyBox, CompanyName, Fact, FactLabel, FactValue, Facts } from "./styles";

interface IProps {
  company: ISessionCompany;
}

export function CompanyDetails(props: IProps) {
  const { company } = props;
  const { labels } = COMPANY_COPY;

  return (
    <CompanyBox>
      <div>
        <Chip tone="success">{COMPANY_COPY.profileBadge}</Chip>
      </div>
      <CompanyName>{company.name}</CompanyName>
      <Facts>
        <Fact>
          <FactLabel>{labels.status}</FactLabel>
          <FactValue>{COMPANY_COPY.registrationStatus}</FactValue>
        </Fact>
        <Fact>
          <FactLabel>{labels.activity}</FactLabel>
          <FactValue>{company.activity}</FactValue>
        </Fact>
        <Fact>
          <FactLabel>{labels.requisites}</FactLabel>
          <FactValue>{COMPANY_COPY.requisitesNote}</FactValue>
        </Fact>
      </Facts>
    </CompanyBox>
  );
}
