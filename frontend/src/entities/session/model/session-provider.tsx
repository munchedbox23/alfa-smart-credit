import { type PropsWithChildren, useCallback, useEffect, useMemo, useState } from "react";

import { useQueryClient } from "@tanstack/react-query";

import { setUnauthorizedHandler } from "@shared/api";

import { getCurrentUser, logout } from "../api";
import { mapUser } from "../lib";
import { type ISessionContext, SessionContext } from "./session-context";
import { setSignedOutByUser } from "./sign-out-flag";
import type { ISessionUser, SessionStatus } from "./types";

export function SessionProvider({ children }: PropsWithChildren) {
  const queryClient = useQueryClient();
  const [user, setUser] = useState<ISessionUser | null>(null);
  const [status, setStatus] = useState<SessionStatus>("loading");

  useEffect(() => {
    const controller = new AbortController();

    getCurrentUser(controller.signal)
      .then((dto) => {
        setUser(mapUser(dto));
        setStatus("authenticated");
      })
      .catch(() => {
        if (!controller.signal.aborted) {
          setStatus("anonymous");
        }
      });

    return () => controller.abort();
  }, []);

  const clearLocalSession = useCallback(() => {
    queryClient.clear();
    setUser(null);
    setStatus("anonymous");
  }, [queryClient]);

  const signIn = useCallback(
    (nextUser: ISessionUser) => {
      setSignedOutByUser(false);
      queryClient.clear();
      setUser(nextUser);
      setStatus("authenticated");
    },
    [queryClient],
  );

  const signOut = useCallback(() => {
    setSignedOutByUser(true);
    void logout().finally(clearLocalSession);
  }, [clearLocalSession]);

  useEffect(() => {
    setUnauthorizedHandler(clearLocalSession);

    return () => setUnauthorizedHandler(null);
  }, [clearLocalSession]);

  const value = useMemo<ISessionContext>(
    () => ({ user, status, signIn, signOut }),
    [user, status, signIn, signOut],
  );

  return <SessionContext.Provider value={value}>{children}</SessionContext.Provider>;
}
