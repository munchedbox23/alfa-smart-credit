import type { IApplicationForm } from "@entities/credit-application";
import { type ICreditProduct, getProductTitle } from "@entities/credit-product";
import type { ISessionUser } from "@entities/session";
import { ActionButton, PageHeading, Stepper } from "@shared/ui";

import { STEPPER_LABELS, WIZARD_COPY } from "../constants";
import { type FormErrors, isSimpleProduct } from "../lib";
import { CalculationSummary, KnownCompany, ProductSummary } from "./aside-cards";
import { ExtraFields } from "./extra-fields";
import { NeedFields } from "./need-fields";
import { ActionSlot, Actions, Alert, Aside, Columns, FormCard, Main, Page } from "./styles";

type SetField = <Key extends keyof IApplicationForm>(
  field: Key,
  value: IApplicationForm[Key],
) => void;

interface IProps {
  user: ISessionUser;
  product: ICreditProduct;
  form: IApplicationForm;
  errors: FormErrors;
  failure?: string;
  taskTitle?: string;
  isSaving: boolean;
  setField: SetField;
  onSave: () => void;
  onNext: () => void;
}

const SIMPLE_CARD_HEIGHT = 496;
const PARAMS_CARD_HEIGHT = 608;
const SAVE_WIDTH_SIMPLE = 280;
const NEXT_WIDTH = 284;
const SAVE_WIDTH_PARAMS = 280;

export function NeedStep(props: IProps) {
  const { user, product, form, errors, failure, taskTitle, isSaving, setField, onSave, onNext } =
    props;
  const simple = isSimpleProduct(product);
  const { simple: simpleCopy, params, eyebrowPrefix } = WIZARD_COPY;
  const copy = simple ? simpleCopy : params;

  return (
    <Page>
      <PageHeading
        eyebrow={`${eyebrowPrefix} · ${getProductTitle(product, "form")}`}
        title={copy.title}
        description={copy.description}
      />
      {simple && <Stepper steps={STEPPER_LABELS} current={0} label="Шаги заявки" />}
      <Columns>
        <Main>
          <FormCard $minHeight={simple ? SIMPLE_CARD_HEIGHT : PARAMS_CARD_HEIGHT}>
            <NeedFields
              form={form}
              errors={errors}
              product={product}
              simple={simple}
              taskTitle={taskTitle}
              purposeLabel={simple ? simpleCopy.purposeLabel : params.purposeLabel}
              setField={setField}
            />
            {!simple && (
              <ExtraFields form={form} errors={errors} product={product} setField={setField} />
            )}
            {failure && <Alert role="alert">{failure}</Alert>}
          </FormCard>
          <Actions>
            <ActionSlot $width={simple ? SAVE_WIDTH_SIMPLE : SAVE_WIDTH_PARAMS}>
              <ActionButton variant="secondary" block loading={isSaving} onClick={onSave}>
                {simple ? simpleCopy.saveAndExit : params.saveDraft}
              </ActionButton>
            </ActionSlot>
            <ActionSlot $width={NEXT_WIDTH}>
              <ActionButton block loading={isSaving} onClick={onNext}>
                {WIZARD_COPY.next}
              </ActionButton>
            </ActionSlot>
          </Actions>
        </Main>
        <Aside>
          {simple ? (
            <CalculationSummary
              amount={form.requestedAmount ?? 0}
              termMonths={form.requestedTermMonths ?? product.terms[0]}
              rate={product.rate}
            />
          ) : (
            <ProductSummary product={product} />
          )}
          <KnownCompany company={user.company} />
        </Aside>
      </Columns>
    </Page>
  );
}
