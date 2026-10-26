import { Navigate, useSearchParams } from "react-router-dom";

import { useApplications } from "@entities/credit-application";
import { usePersonalOffers } from "@entities/credit-product";
import { useSession } from "@entities/session";
import { CABINET_PATHS, NEW_APPLICATION_QUERY } from "@shared/routes";
import { ActionButton, PageLoader } from "@shared/ui";

import { OVERVIEW_COPY } from "../constants";
import { FirstEntry } from "./first-entry";
import { NextStep } from "./next-step";
import { Muted, Stack } from "./styles";

export function CabinetOverviewPage() {
  const { user } = useSession();
  const [searchParams] = useSearchParams();
  const applications = useApplications();
  const offers = usePersonalOffers();

  const requestedProduct = searchParams.get(NEW_APPLICATION_QUERY.product);

  if (requestedProduct) {
    const amount = Number(searchParams.get(NEW_APPLICATION_QUERY.amount));
    const term = Number(searchParams.get(NEW_APPLICATION_QUERY.term));

    return (
      <Navigate
        replace
        to={CABINET_PATHS.newApplication({
          productId: requestedProduct,
          amount: amount > 0 ? amount : undefined,
          term: term > 0 ? term : undefined,
        })}
      />
    );
  }

  if (!user) {
    return null;
  }

  if (applications.isPending || offers.isPending) {
    return <PageLoader label="Загружаем кабинет…" />;
  }

  if (applications.isError || offers.isError) {
    return (
      <Stack>
        <Muted>{OVERVIEW_COPY.error}</Muted>
        <div>
          <ActionButton
            variant="secondary"
            onClick={() => {
              void applications.refetch();
              void offers.refetch();
            }}
          >
            {OVERVIEW_COPY.retry}
          </ActionButton>
        </div>
      </Stack>
    );
  }

  return applications.data.length > 0 ? (
    <NextStep user={user} applications={applications.data} />
  ) : (
    <FirstEntry user={user} offers={offers.data} />
  );
}
