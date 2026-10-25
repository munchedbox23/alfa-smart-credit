import { useState } from "react";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  type IApplicationForm,
  type ICreditApplication,
  applicationsQueryKey,
  createApplication,
  mapCreditApplication,
  saveApplicationDraft,
  submitApplication,
} from "@entities/credit-application";
import type { ICreditProduct } from "@entities/credit-product";
import { ApiError } from "@shared/api";

import { WIZARD_COPY } from "../constants";
import { type FormErrors, mapServerErrors, validateForm } from "../lib";

interface IParams {
  product: ICreditProduct;
  initialForm: IApplicationForm;
  draft?: ICreditApplication;
}

function toPayload(form: IApplicationForm): IApplicationForm {
  return form.notUrgent ? { ...form, fundsNeededBy: "" } : form;
}

export function useApplicationWizard(params: IParams) {
  const { product, initialForm, draft } = params;
  const queryClient = useQueryClient();
  const [form, setForm] = useState<IApplicationForm>(initialForm);
  const [application, setApplication] = useState<ICreditApplication | undefined>(draft);
  const [errors, setErrors] = useState<FormErrors>({});
  const [failure, setFailure] = useState<string>();

  const remember = (next: ICreditApplication) => {
    setApplication(next);
    queryClient.setQueryData([...applicationsQueryKey, next.id], next);
    void queryClient.invalidateQueries({ queryKey: applicationsQueryKey, exact: true });

    return next;
  };

  const handleFailure = (error: unknown) => {
    if (error instanceof ApiError && error.fieldErrors.length > 0) {
      setErrors(mapServerErrors(error.fieldErrors));
      setFailure(error.message);
    } else {
      setFailure(error instanceof Error ? error.message : WIZARD_COPY.errors.save);
    }
  };

  const save = useMutation({
    mutationFn: async () => {
      const payload = toPayload(form);
      const dto = application
        ? await saveApplicationDraft(application.id, application.version, payload)
        : await createApplication(product.id, payload);

      return remember(mapCreditApplication(dto));
    },
    onError: handleFailure,
  });

  const submit = useMutation({
    mutationFn: async () => {
      const saved = await save.mutateAsync();
      const dto = await submitApplication(saved.id, saved.version);

      return remember(mapCreditApplication(dto));
    },
    onError: handleFailure,
  });

  const setField = <Key extends keyof IApplicationForm>(
    field: Key,
    value: IApplicationForm[Key],
  ) => {
    setForm((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: undefined }));
  };

  const validate = () => {
    const found = validateForm(form, product);
    setErrors(found);
    setFailure(undefined);

    return Object.keys(found).length === 0;
  };

  return {
    form,
    errors,
    failure,
    application,
    setField,
    validate,
    saveDraft: async () => {
      setFailure(undefined);

      try {
        return await save.mutateAsync();
      } catch {
        return undefined;
      }
    },
    submitApplication: async () => {
      setFailure(undefined);

      try {
        return await submit.mutateAsync();
      } catch {
        return undefined;
      }
    },
    isSaving: save.isPending,
    isSubmitting: submit.isPending,
  };
}
