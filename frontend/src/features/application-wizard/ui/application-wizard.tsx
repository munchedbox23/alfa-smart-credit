import type { IApplicationForm, ICreditApplication } from "@entities/credit-application";
import type { ICreditProduct } from "@entities/credit-product";
import type { ISessionUser } from "@entities/session";

import { LAST_STEP, type WizardStep } from "../constants";
import { useApplicationWizard } from "../model";
import { DetailsStep } from "./details-step";
import { NeedStep } from "./need-step";
import { ReviewStep } from "./review-step";

interface IProps {
  user: ISessionUser;
  product: ICreditProduct;
  initialForm: IApplicationForm;
  draft?: ICreditApplication;
  taskTitle?: string;
  step: WizardStep;
  onStepChange: (step: WizardStep, application?: ICreditApplication) => void;
  onExit: () => void;
  onSubmitted: (application: ICreditApplication) => void;
}

export function ApplicationWizard(props: IProps) {
  const { user, product, initialForm, draft, taskTitle, step, onStepChange, onExit, onSubmitted } =
    props;
  const wizard = useApplicationWizard({ product, initialForm, draft });

  const saveAndExit = async () => {
    if (wizard.validate() && (await wizard.saveDraft())) {
      onExit();
    }
  };

  const goNext = async () => {
    if (!wizard.validate()) {
      return;
    }

    const saved = await wizard.saveDraft();

    if (saved) {
      onStepChange(1, saved);
    }
  };

  const submit = async () => {
    const submitted = await wizard.submitApplication();

    if (submitted) {
      onSubmitted(submitted);
    }
  };

  if (step === 1) {
    return (
      <DetailsStep
        user={user}
        onBack={() => onStepChange(0)}
        onNext={() => onStepChange(LAST_STEP)}
      />
    );
  }

  if (step === LAST_STEP) {
    return (
      <ReviewStep
        user={user}
        product={product}
        form={wizard.form}
        failure={wizard.failure}
        isSubmitting={wizard.isSubmitting}
        canSubmit={user.canSubmit}
        onBack={() => onStepChange(0)}
        onSubmit={() => void (user.canSubmit ? submit() : saveAndExit())}
      />
    );
  }

  return (
    <NeedStep
      user={user}
      product={product}
      form={wizard.form}
      errors={wizard.errors}
      failure={wizard.failure}
      taskTitle={taskTitle}
      isSaving={wizard.isSaving}
      setField={wizard.setField}
      onSave={() => void saveAndExit()}
      onNext={() => void goNext()}
    />
  );
}
