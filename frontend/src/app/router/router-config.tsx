import { type RouteObject, createBrowserRouter } from "react-router-dom";

import { PagesEnums } from "@shared/types";

import { MainLayout, PublicLayout } from "../layouts";
import { ROUTER_PATHS } from "./lib";
import { RootRouteErrorBoundary, RouteErrorBoundary } from "./ui/route-error-boundary";
import { RouteLoading } from "./ui/route-loading";

const homePath = ROUTER_PATHS[PagesEnums.MAIN];
const entrepreneurCabinetPath = ROUTER_PATHS[PagesEnums.ENTREPRENEUR_CABINET];
const bankCabinetPath = ROUTER_PATHS[PagesEnums.BANK_CABINET];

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
        id: "entrepreneur-layout",
        path: entrepreneurCabinetPath,
        element: (
          <MainLayout
            title="Кабинет предпринимателя"
            homePath={homePath}
            navigation={[{ title: "Обзор", to: entrepreneurCabinetPath }]}
          />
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
          <MainLayout
            title="Кабинет сотрудника банка"
            homePath={homePath}
            navigation={[{ title: "Обзор", to: bankCabinetPath }]}
          />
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
