import { type ICreditApplication } from "@entities/credit-application";
import { toDateInputValue } from "@shared/lib";
import {
  ActionButton,
  CheckField,
  Chip,
  DateInput,
  FormField,
  MoneyInput,
  SelectInput,
  TextInput,
} from "@shared/ui";

import { REQUESTABLE_FIELDS, RESPONSE_COPY } from "../constants";
import { useInformationResponse } from "../model";
import { Alert, Card, CoverageError, Fields, Message } from "./styles";

interface IProps {
  application: ICreditApplication;
  period?: string;
}

export function InformationResponseForm(props: IProps) {
  const { application, period } = props;
  const request = application.infoRequest;
  const requiresCoverage = (request?.requestedFields ?? []).some(
    (field) => REQUESTABLE_FIELDS[field]?.requiresCoverage,
  );
  const form = useInformationResponse({ application, requiresCoverage });
  const today = toDateInputValue(new Date());

  if (!request) {
    return null;
  }

  return (
    <Card>
      <div>
        <Chip tone="warning">{RESPONSE_COPY.badge}</Chip>
      </div>
      <Message>{request.message}</Message>
      <Fields>
        {form.fields.map((field) => {
          const meta = REQUESTABLE_FIELDS[field];
          const id = `response-${field}`;
          const value = form.values[field];
          const hint =
            meta?.kind === "money" && requiresCoverage && period
              ? `Период: ${period} · ${RESPONSE_COPY.periodHint}`
              : undefined;

          if (!meta) {
            return null;
          }

          return (
            <FormField
              key={field}
              id={id}
              label={meta.label}
              hint={hint}
              error={form.errors[field]}
            >
              {meta.kind === "money" && (
                <MoneyInput
                  id={id}
                  value={value ? Number(value) : undefined}
                  invalid={Boolean(form.errors[field])}
                  onChange={(next) => form.setValue(field, next === undefined ? "" : String(next))}
                />
              )}
              {meta.kind === "date" && (
                <DateInput
                  id={id}
                  min={today}
                  value={typeof value === "string" ? value : undefined}
                  invalid={Boolean(form.errors[field])}
                  onChange={(next) => form.setValue(field, next ?? "")}
                />
              )}
              {meta.kind === "boolean" && (
                <CheckField
                  label={meta.label}
                  checked={value === true}
                  onChange={(event) => form.setValue(field, event.target.checked)}
                />
              )}
              {meta.kind === "select" && (
                <SelectInput
                  id={id}
                  value={typeof value === "string" ? value : ""}
                  placeholder="Выберите"
                  invalid={Boolean(form.errors[field])}
                  options={(meta.options ?? []).map((option) => ({ value: option, label: option }))}
                  onChange={(event) => form.setValue(field, event.target.value)}
                />
              )}
              {(meta.kind === "text" || meta.kind === "list") && (
                <TextInput
                  id={id}
                  value={typeof value === "string" ? value : ""}
                  placeholder={meta.placeholder}
                  invalid={Boolean(form.errors[field])}
                  onChange={(event) => form.setValue(field, event.target.value)}
                />
              )}
            </FormField>
          );
        })}
      </Fields>
      {requiresCoverage && (
        <div>
          <CheckField
            label={RESPONSE_COPY.coverage}
            checked={form.isCoverageConfirmed}
            onChange={(event) => form.setCoverageConfirmed(event.target.checked)}
          />
          {form.errors.coverage && (
            <CoverageError role="alert">{form.errors.coverage}</CoverageError>
          )}
        </div>
      )}
      {form.failure && <Alert role="alert">{form.failure}</Alert>}
      <ActionButton block loading={form.isSending} onClick={form.submit}>
        {RESPONSE_COPY.submit}
      </ActionButton>
    </Card>
  );
}
