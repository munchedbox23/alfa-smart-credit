import { useEffect } from "react";

import { useLocation, useNavigate } from "react-router-dom";

import { scrollToSection } from "../lib";

interface ISectionLocationState {
  sectionId?: string;
}

export function useSectionNavigation(homePath: string) {
  const { pathname } = useLocation();
  const navigate = useNavigate();

  return (sectionId: string) => {
    if (pathname === homePath) {
      scrollToSection(sectionId);
      return;
    }

    navigate(homePath, { state: { sectionId } satisfies ISectionLocationState });
  };
}

export function useScrollToRequestedSection() {
  const { state } = useLocation();
  const navigate = useNavigate();
  const sectionId = (state as ISectionLocationState | null)?.sectionId;

  useEffect(() => {
    if (!sectionId) {
      return;
    }

    scrollToSection(sectionId);
    navigate(".", { replace: true, state: null });
  }, [sectionId, navigate]);
}
