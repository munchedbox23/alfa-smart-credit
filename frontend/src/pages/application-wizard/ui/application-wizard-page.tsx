import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import { Navigate } from "react-router-dom";

import { type IApplicationForm, useApplication } from "@entities/credit-application";
import { usePersonalOffers } from "@entities/credit-product";
import { useSession } from "@entities/session";
import {
  ApplicationWizard,
  LAST_STEP,
  type WizardStep,
  buildInitialForm,
} from "@features/application-wizard";
import { CABINET_PATHS, NEW_APPLICATION_QUERY, WIZARD_STEP_QUERY } from "@shared/routes";
import { ActionButton, ActionLink, PageLoader } from "@shared/ui";

import { WIZARD_PAGE_COPY } from "../constants";
import { Fallback } from "./styles";

function parseStep(value: string | null, hasDraft: boolean): WizardStep {
  const step = Number(value);

  if (!hasDraft || !Number.isInteger(step) || step < 0 || step > LAST_STEP) {
    return 0;
  }

  return step as WizardStep;
}

function parsePositive(value: string | null) {
  const number = Number(value);

  return number > 0 ? number : undefined;
}

function mergeDefined(base: IApplicationForm, patch: IApplicationForm): IApplicationForm {
  const defined = Object.entries(patch).filter(([, value]) => value !== undefined);

  return { ...base, ...Object.fromEntries(defined) };
}

export function ApplicationWizardPage() {
  const { applicationId } = useParams();
  const [searchParams] = useSearchParams();
  const navigate = useNavigate();
  const { user } = useSession();
  const offers = usePersonalOffers();
  const draft = useApplication(applicationId);

  if (!user) {
    return null;
  }

  if (!user.canPrepare) {
    return (
      <Fallback>
        <p>{WIZARD_PAGE_COPY.noPrepareRight}</p>
        <ActionLink to={CABINET_PATHS.applications} variant="secondary">
          {WIZARD_PAGE_COPY.toApplications}
        </ActionLink>
      </Fallback>
    );
  }

  if (offers.isPending || (applicationId && draft.isPending)) {
    return <PageLoader label={WIZARD_PAGE_COPY.loading} />;
  }

  if (offers.isError || (applicationId && draft.isError)) {
    return (
      <Fallback>
        <p>{WIZARD_PAGE_COPY.loadError}</p>
        <ActionButton
          variant="secondary"
          onClick={() => {
            void offers.refetch();
            void draft.refetch();
          }}
        >
          {WIZARD_PAGE_COPY.retry}
        </ActionButton>
      </Fallback>
    );
  }

  const application = applicationId ? draft.data : undefined;

  if (application && application.status !== "DRAFT") {
    return <Navigate replace to={CABINET_PATHS.application(application.id)} />;
  }

  const productId = application?.product.id ?? searchParams.get(NEW_APPLICATION_QUERY.product);
  const product = offers.data.products.find((item) => item.id === productId);

  if (!product) {
    return (
      <Fallback>
        <p>{WIZARD_PAGE_COPY.unknownProduct}</p>
        <ActionLink to={CABINET_PATHS.offers} variant="secondary">
          {WIZARD_PAGE_COPY.backToOffers}
        </ActionLink>
      </Fallback>
    );
  }

  const taskTitle = offers.data.task?.title;
  const initialForm = mergeDefined(
    buildInitialForm({
      product,
      taskTitle,
      amount: parsePositive(searchParams.get(NEW_APPLICATION_QUERY.amount)),
      term: parsePositive(searchParams.get(NEW_APPLICATION_QUERY.term)),
    }),
    application?.form ?? {},
  );

  return (
    <ApplicationWizard
      user={user}
      product={product}
      initialForm={initialForm}
      draft={application}
      taskTitle={taskTitle}
      step={parseStep(searchParams.get(WIZARD_STEP_QUERY), Boolean(applicationId))}
      onStepChange={(step, saved) => {
        const id = saved?.id ?? applicationId;

        if (id) {
          navigate(CABINET_PATHS.editApplication(id, step), { replace: true });
        }
      }}
      onExit={() => navigate(CABINET_PATHS.applications)}
      onSubmitted={(submitted) =>
        navigate(CABINET_PATHS.application(submitted.id), { replace: true })
      }
    />
  );
}
