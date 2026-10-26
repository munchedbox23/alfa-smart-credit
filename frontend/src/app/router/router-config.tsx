import { type RouteObject, createBrowserRouter } from "react-router-dom";

import { BANK_PATHS, BANK_SEGMENTS, CABINET_PATHS, CABINET_SEGMENTS } from "@shared/routes";
import { PagesEnums } from "@shared/types";

import { BankLayout, CabinetLayout, PublicLayout } from "../layouts";
import { ROUTER_PATHS } from "./lib";
import { RoleRoute } from "./ui/role-route";
import { RootRouteErrorBoundary, RouteErrorBoundary } from "./ui/route-error-boundary";
import { RouteLoading } from "./ui/route-loading";

const homePath = ROUTER_PATHS[PagesEnums.MAIN];
const entrepreneurCabinetPath = ROUTER_PATHS[PagesEnums.ENTREPRENEUR_CABINET];
const bankCabinetPath = ROUTER_PATHS[PagesEnums.BANK_CABINET];
const loginPath = ROUTER_PATHS[PagesEnums.LOGIN];
const privacyPath = ROUTER_PATHS[PagesEnums.PRIVACY];
const invitationPath = ROUTER_PATHS[PagesEnums.INVITATION];
const CABINET_NAVIGATION_NOTE = "Все действия\nостаются в кабинете";
const CABINET_NAVIGATION = [
  { title: "Обзор", to: CABINET_PATHS.overview, end: true },
  { title: "Мои заявки", to: CABINET_PATHS.applications },
  { title: "Финансирование", to: CABINET_PATHS.offers },
  { title: "Документы", to: CABINET_PATHS.documents },
  { title: "Компания и доступ", to: CABINET_PATHS.company },
  { title: "Ассистент", to: CABINET_PATHS.assistant },
  { title: "Помощь", to: CABINET_PATHS.help, muted: true },
] as const;
const BANK_NAVIGATION = [
  { title: "Заявки", to: BANK_PATHS.queue, icon: "inbox", end: true },
  { title: "Аналитика", to: BANK_PATHS.analytics, icon: "chart" },
  { title: "Правила", to: BANK_PATHS.rules, icon: "scale" },
  { title: "Продукты", to: BANK_PATHS.products, icon: "box" },
] as const;
const rolePaths = { ENTREPRENEUR: entrepreneurCabinetPath, MANAGER: bankCabinetPath } as const;

export const appRoutes: RouteObject[] = [
  {
    id: "app",
    path: homePath,
    ErrorBoundary: RootRouteErrorBoundary,
    HydrateFallback: RouteLoading,
    children: [
      {
        id: "public-layout",
        element: (
          <PublicLayout
            homePath={homePath}
            cabinetPath={entrepreneurCabinetPath}
            bankPath={bankCabinetPath}
            privacyPath={privacyPath}
          />
        ),
        children: [
          {
            id: "public-content",
            ErrorBoundary: RouteErrorBoundary,
            children: [
              {
                id: "landing",
                index: true,
                lazy: async () => {
                  const { LandingPage } = await import(
                    /* webpackChunkName: "landing-page" */ "@pages/landing"
                  );
                  return { element: <LandingPage cabinetPath={entrepreneurCabinetPath} /> };
                },
              },
              {
                id: "privacy",
                path: privacyPath,
                lazy: async () => {
                  const { PrivacyPage } = await import(
                    /* webpackChunkName: "privacy-page" */ "@pages/privacy"
                  );
                  return { element: <PrivacyPage /> };
                },
              },
              {
                id: "not-found",
                path: ROUTER_PATHS[PagesEnums.NOT_FOUND],
                lazy: async () => {
                  const { NotFoundPage } = await import(
                    /* webpackChunkName: "not-found-page" */ "@pages/not-found"
                  );
                  return { element: <NotFoundPage homePath={homePath} /> };
                },
              },
            ],
          },
        ],
      },
      {
        id: "login",
        path: loginPath,
        ErrorBoundary: RouteErrorBoundary,
        lazy: async () => {
          const { LoginPage } = await import(/* webpackChunkName: "login-page" */ "@pages/login");
          return {
            element: (
              <LoginPage homePath={homePath} privacyPath={privacyPath} rolePaths={rolePaths} />
            ),
          };
        },
      },
      {
        id: "invitation",
        path: invitationPath,
        ErrorBoundary: RouteErrorBoundary,
        lazy: async () => {
          const { InvitationPage } = await import(
            /* webpackChunkName: "invitation-page" */ "@pages/invitation"
          );
          return {
            element: (
              <InvitationPage
                homePath={homePath}
                loginPath={loginPath}
                privacyPath={privacyPath}
                cabinetPath={entrepreneurCabinetPath}
              />
            ),
          };
        },
      },
      {
        id: "entrepreneur-layout",
        path: entrepreneurCabinetPath,
        element: (
          <RoleRoute allowedRoles={["ENTREPRENEUR"]} redirectTo={loginPath}>
            <CabinetLayout
              homePath={entrepreneurCabinetPath}
              assistantPath={CABINET_PATHS.assistant}
              navigation={CABINET_NAVIGATION}
              navigationNote={CABINET_NAVIGATION_NOTE}
            />
          </RoleRoute>
        ),
        children: [
          {
            id: "entrepreneur-content",
            ErrorBoundary: RouteErrorBoundary,
            children: [
              {
                id: "cabinet-overview",
                index: true,
                lazy: async () => {
                  const { CabinetOverviewPage } = await import(
                    /* webpackChunkName: "cabinet-overview-page" */ "@pages/cabinet-overview"
                  );
                  return { Component: CabinetOverviewPage };
                },
              },
              {
                id: "cabinet-applications",
                path: CABINET_SEGMENTS.applications,
                lazy: async () => {
                  const { CabinetApplicationsPage } = await import(
                    /* webpackChunkName: "cabinet-applications-page" */ "@pages/cabinet-applications"
                  );
                  return { Component: CabinetApplicationsPage };
                },
              },
              {
                id: "application-wizard",
                path: CABINET_SEGMENTS.draft,
                lazy: async () => {
                  const { ApplicationWizardPage } = await import(
                    /* webpackChunkName: "application-wizard-page" */ "@pages/application-wizard"
                  );
                  return { Component: ApplicationWizardPage };
                },
              },
              {
                id: "application-details",
                path: CABINET_SEGMENTS.application,
                lazy: async () => {
                  const { ApplicationDetailsPage } = await import(
                    /* webpackChunkName: "application-details-page" */ "@pages/application-details"
                  );
                  return { Component: ApplicationDetailsPage };
                },
              },
              {
                id: "cabinet-company",
                path: CABINET_SEGMENTS.company,
                lazy: async () => {
                  const { CabinetCompanyPage } = await import(
                    /* webpackChunkName: "cabinet-company-page" */ "@pages/cabinet-company"
                  );
                  return { Component: CabinetCompanyPage };
                },
              },
              {
                id: "cabinet-assistant",
                path: CABINET_SEGMENTS.assistant,
                lazy: async () => {
                  const { CabinetAssistantPage } = await import(
                    /* webpackChunkName: "cabinet-assistant-page" */ "@pages/cabinet-assistant"
                  );
                  return { Component: CabinetAssistantPage };
                },
              },
              {
                id: "cabinet-help",
                path: CABINET_SEGMENTS.help,
                lazy: async () => {
                  const { CabinetHelpPage } = await import(
                    /* webpackChunkName: "cabinet-help-page" */ "@pages/cabinet-help"
                  );
                  return { Component: CabinetHelpPage };
                },
              },
              {
                id: "cabinet-documents",
                path: CABINET_SEGMENTS.documents,
                lazy: async () => {
                  const { CabinetDocumentsPage } = await import(
                    /* webpackChunkName: "cabinet-documents-page" */ "@pages/cabinet-documents"
                  );
                  return { Component: CabinetDocumentsPage };
                },
              },
              {
                id: "cabinet-offers",
                path: CABINET_SEGMENTS.offers,
                lazy: async () => {
                  const { CabinetOffersPage } = await import(
                    /* webpackChunkName: "cabinet-offers-page" */ "@pages/cabinet-offers"
                  );
                  return { Component: CabinetOffersPage };
                },
              },
            ],
          },
        ],
      },
      {
        id: "bank-layout",
        path: bankCabinetPath,
        element: (
          <RoleRoute allowedRoles={["MANAGER"]} redirectTo={loginPath}>
            <BankLayout homePath={bankCabinetPath} navigation={BANK_NAVIGATION} />
          </RoleRoute>
        ),
        children: [
          {
            id: "bank-content",
            ErrorBoundary: RouteErrorBoundary,
            children: [
              {
                id: "bank-queue",
                index: true,
                lazy: async () => {
                  const { BankQueuePage } = await import(
                    /* webpackChunkName: "bank-queue-page" */ "@pages/bank-queue"
                  );
                  return { Component: BankQueuePage };
                },
              },
              {
                id: "bank-application",
                path: BANK_SEGMENTS.application,
                lazy: async () => {
                  const { BankApplicationPage } = await import(
                    /* webpackChunkName: "bank-application-page" */ "@pages/bank-application"
                  );
                  return { Component: BankApplicationPage };
                },
              },
              {
                id: "bank-analytics",
                path: BANK_SEGMENTS.analytics,
                lazy: async () => {
                  const { BankAnalyticsPage } = await import(
                    /* webpackChunkName: "bank-analytics-page" */ "@pages/bank-analytics"
                  );
                  return { Component: BankAnalyticsPage };
                },
              },
              {
                id: "bank-rules",
                path: BANK_SEGMENTS.rules,
                lazy: async () => {
                  const { BankRulesPage } = await import(
                    /* webpackChunkName: "bank-rules-page" */ "@pages/bank-rules"
                  );
                  return { Component: BankRulesPage };
                },
              },
              {
                id: "bank-products",
                path: BANK_SEGMENTS.products,
                lazy: async () => {
                  const { BankProductsPage } = await import(
                    /* webpackChunkName: "bank-products-page" */ "@pages/bank-products"
                  );
                  return { Component: BankProductsPage };
                },
              },
            ],
          },
        ],
      },
    ],
  },
];

export function createAppRouter(basename = "/") {
  return createBrowserRouter(appRoutes, { basename });
}
