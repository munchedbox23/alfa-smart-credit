import { useState } from "react";

import { useMutation, useQueryClient } from "@tanstack/react-query";

import {
  type ICreditApplication,
  applicationsQueryKey,
  mapCreditApplication,
  respondToInformationRequest,
} from "@entities/credit-application";
import { ApiError } from "@shared/api";

import { REQUESTABLE_FIELDS, RESPONSE_COPY } from "../constants";
import { type ResponseValues, buildResponseBody, isFilled } from "../lib";

interface IParams {
  application: ICreditApplication;
  requiresCoverage: boolean;
}

export function useInformationResponse(params: IParams) {
  const { application, requiresCoverage } = params;
  const queryClient = useQueryClient();
  const request = application.infoRequest;
  const fields = request?.requestedFields ?? [];
  const [values, setValues] = useState<ResponseValues>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [isCoverageConfirmed, setCoverageConfirmed] = useState(false);

  const send = useMutation({
    mutationFn: async () => {
      if (!request) {
        throw new Error(RESPONSE_COPY.failure);
      }
      const dto = await respondToInformationRequest(
        application.id,
        request.id,
        application.version,
        buildResponseBody(fields, values),
      );
      const next = mapCreditApplication(dto);

      queryClient.setQueryData([...applicationsQueryKey, application.id], next);
      void queryClient.invalidateQueries({ queryKey: applicationsQueryKey, exact: true });

      return next;
    },
    onError: (error) => {
      if (error instanceof ApiError && error.fieldErrors.length > 0) {
        setErrors(
          Object.fromEntries(error.fieldErrors.map(({ field, message }) => [field, message])),
        );
      }
    },
  });

  const setValue = (field: string, value: string | boolean) => {
    setValues((current) => ({ ...current, [field]: value }));
    setErrors((current) => ({ ...current, [field]: "" }));
  };

  const submit = () => {
    const found: Record<string, string> = {};

    for (const field of fields) {
      const meta = REQUESTABLE_FIELDS[field];

      if (meta?.kind !== "boolean" && !isFilled(values[field])) {
        found[field] = RESPONSE_COPY.required;
      }
    }
    if (requiresCoverage && !isCoverageConfirmed) {
      found.coverage = RESPONSE_COPY.confirmRequired;
    }
    setErrors(found);

    if (Object.keys(found).length === 0) {
      send.mutate();
    }
  };

  return {
    fields,
    values,
    errors,
    isCoverageConfirmed,
    isSending: send.isPending,
    failure: send.error?.message,
    setValue,
    setCoverageConfirmed,
    submit,
  };
}
