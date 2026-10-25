import { createContext, useContext } from "react";

import type { ISessionUser, SessionStatus } from "./types";

export interface ISessionContext {
  user: ISessionUser | null;
  status: SessionStatus;
  signIn: (user: ISessionUser) => void;
  signOut: () => void;
}

export const SessionContext = createContext<ISessionContext | null>(null);

export function useSession() {
  const context = useContext(SessionContext);

  if (!context) {
    throw new Error("useSession нужно вызывать внутри SessionProvider");
  }

  return context;
}
