import { AccessCard, CompanyDetails, FinancialPicture, useSession } from "@entities/session";
import { AccountSecurity, SecurityJournal } from "@features/account-security";
import { TeamManagement } from "@features/team-management";
import { CABINET_PATHS } from "@shared/routes";
import { ActionLink, PageHeading } from "@shared/ui";

import { COMPANY_PAGE_COPY } from "../constants";
import { Columns, Halves, Page, Stack } from "./styles";

const FINANCE_QUESTION = "?ask=finance";

export function CabinetCompanyPage() {
  const { user } = useSession();
  const company = user?.company;

  if (!user || !company) {
    return null;
  }

  return (
    <Page>
      <PageHeading
        eyebrow={COMPANY_PAGE_COPY.eyebrow}
        title={COMPANY_PAGE_COPY.title}
        description={COMPANY_PAGE_COPY.description}
      />
      <Columns>
        <Stack>
          <CompanyDetails company={company} />
          {company.financials && (
            <FinancialPicture
              financials={company.financials}
              changeAction={
                <div>
                  <ActionLink variant="link" to={`${CABINET_PATHS.assistant}${FINANCE_QUESTION}`}>
                    {COMPANY_PAGE_COPY.changed}
                  </ActionLink>
                </div>
              }
            />
          )}
        </Stack>
        <AccessCard user={user} />
      </Columns>
      <TeamManagement />
      <Halves>
        <AccountSecurity />
        {user.canSign && <SecurityJournal />}
      </Halves>
    </Page>
  );
}
