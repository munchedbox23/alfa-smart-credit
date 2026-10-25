import { type RouteObject, createBrowserRouter } from "react-router-dom";

import { PagesEnums } from "@shared/types";

import { MainLayout, PublicLayout } from "../layouts";
import { ROUTER_PATHS } from "./lib";
import { RoleRoute } from "./ui/role-route";
import { RootRouteErrorBoundary, RouteErrorBoundary } from "./ui/route-error-boundary";
import { RouteLoading } from "./ui/route-loading";

const homePath = ROUTER_PATHS[PagesEnums.MAIN];
const entrepreneurCabinetPath = ROUTER_PATHS[PagesEnums.ENTREPRENEUR_CABINET];
const bankCabinetPath = ROUTER_PATHS[PagesEnums.BANK_CABINET];
const loginPath = ROUTER_PATHS[PagesEnums.LOGIN];
const privacyPath = ROUTER_PATHS[PagesEnums.PRIVACY];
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
        id: "entrepreneur-layout",
        path: entrepreneurCabinetPath,
        element: (
          <RoleRoute allowedRoles={["ENTREPRENEUR"]} redirectTo={loginPath}>
            <MainLayout
              title="Кабинет предпринимателя"
              homePath={homePath}
              navigation={[{ title: "Обзор", to: entrepreneurCabinetPath }]}
            />
          </RoleRoute>
        ),
        children: [
          {
            id: "entrepreneur-content",
            ErrorBoundary: RouteErrorBoundary,
            children: [
              {
                id: "entrepreneur-cabinet",
                index: true,
                lazy: async () => {
                  const { EntrepreneurCabinetPage } = await import(
                    /* webpackChunkName: "entrepreneur-cabinet-page" */ "@pages/entrepreneur-cabinet"
                  );
                  return { Component: EntrepreneurCabinetPage };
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
            <MainLayout
              title="Кабинет сотрудника банка"
              homePath={homePath}
              navigation={[{ title: "Обзор", to: bankCabinetPath }]}
            />
          </RoleRoute>
        ),
        children: [
          {
            id: "bank-content",
            ErrorBoundary: RouteErrorBoundary,
            children: [
              {
                id: "bank-cabinet",
                index: true,
                lazy: async () => {
                  const { BankCabinetPage } = await import(
                    /* webpackChunkName: "bank-cabinet-page" */ "@pages/bank-cabinet"
                  );
                  return { Component: BankCabinetPage };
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
