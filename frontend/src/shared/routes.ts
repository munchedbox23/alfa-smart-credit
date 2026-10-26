export const CABINET_BASE_PATH = "/cabinet";

const APPLICATIONS_PATH = `${CABINET_BASE_PATH}/applications`;

export const CABINET_SEGMENTS = {
  applications: "applications",
  draft: "applications/draft/:applicationId?",
  application: "applications/:applicationId",
  offers: "offers",
  company: "company",
  assistant: "assistant",
  help: "help",
  documents: "documents",
} as const;

export const PRIVACY_PATH = "/privacy";

export interface INewApplicationParams {
  productId: string;
  amount?: number;
  term?: number;
}

export const NEW_APPLICATION_QUERY = {
  product: "product",
  amount: "amount",
  term: "term",
} as const;

export const WIZARD_STEP_QUERY = "step";

export const CABINET_PATHS = {
  overview: CABINET_BASE_PATH,
  applications: APPLICATIONS_PATH,
  offers: `${CABINET_BASE_PATH}/offers`,
  company: `${CABINET_BASE_PATH}/company`,
  assistant: `${CABINET_BASE_PATH}/assistant`,
  help: `${CABINET_BASE_PATH}/help`,
  documents: `${CABINET_BASE_PATH}/documents`,
  application: (id: string) => `${APPLICATIONS_PATH}/${id}`,
  editApplication: (id: string, step?: number) =>
    `${APPLICATIONS_PATH}/draft/${id}${step === undefined ? "" : `?${WIZARD_STEP_QUERY}=${step}`}`,
  newApplication: ({ productId, amount, term }: INewApplicationParams) => {
    const params = new URLSearchParams({ [NEW_APPLICATION_QUERY.product]: productId });

    if (amount !== undefined) {
      params.set(NEW_APPLICATION_QUERY.amount, String(amount));
    }
    if (term !== undefined) {
      params.set(NEW_APPLICATION_QUERY.term, String(term));
    }

    return `${APPLICATIONS_PATH}/draft?${params.toString()}`;
  },
} as const;

export const BANK_BASE_PATH = "/bank";
export const BANK_SEARCH_PARAM = "q";

export const BANK_SEGMENTS = {
  application: "applications/:applicationId",
  analytics: "analytics",
  rules: "rules",
  products: "products",
} as const;

export const BANK_PATHS = {
  queue: BANK_BASE_PATH,
  analytics: `${BANK_BASE_PATH}/analytics`,
  rules: `${BANK_BASE_PATH}/rules`,
  products: `${BANK_BASE_PATH}/products`,
  application: (id: string) => `${BANK_BASE_PATH}/applications/${id}`,
} as const;
