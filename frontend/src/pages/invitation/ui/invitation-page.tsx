import { type FormEvent, useEffect, useState } from "react";

import "@fontsource/inter/cyrillic-400.css";
import "@fontsource/inter/cyrillic-700.css";
import "@fontsource/inter/latin-400.css";
import "@fontsource/inter/latin-700.css";
import { useMutation, useQuery } from "@tanstack/react-query";
import { useNavigate } from "react-router-dom";

import { acceptInvitation, inspectInvitation, mapInvitePreview } from "@entities/company-team";
import { usePrivacyDocument } from "@entities/legal-document";
import { mapUser, useSession } from "@entities/session";
import { ApiError } from "@shared/api";
import { formatLongDate } from "@shared/lib";
import { ActionButton, BrandLogo, Chip, FormField, PageLoader, TextInput } from "@shared/ui";

import { INVITATION_COPY } from "../constants";
import { describeInvitedRights } from "../lib";
import {
  Card,
  Chips,
  Consent,
  ErrorBox,
  Eyebrow,
  Form,
  Hint,
  LegalLink,
  Main,
  Muted,
  Page,
  Summary,
  SummaryLabel,
  SummaryRow,
  SummaryValue,
  Title,
  Top,
} from "./styles";

interface IProps {
  homePath: string;
  loginPath: string;
  privacyPath: string;
  cabinetPath: string;
}

function readToken() {
  return window.location.hash.replace(/^#/, "");
}

export function InvitationPage(props: IProps) {
  const { homePath, loginPath, privacyPath, cabinetPath } = props;
  const navigate = useNavigate();
  const { signIn } = useSession();
  const [token] = useState(readToken);
  const { data: privacy } = usePrivacyDocument();
  const [password, setPassword] = useState("");
  const [repeat, setRepeat] = useState("");
  const [consent, setConsent] = useState(false);
  const [showConsentError, setShowConsentError] = useState(false);

  useEffect(() => {
    if (window.location.hash) {
      window.history.replaceState(null, "", window.location.pathname);
    }
  }, []);

  const preview = useQuery({
    queryKey: ["invitation", token],
    queryFn: async () => mapInvitePreview(await inspectInvitation(token)),
    enabled: token.length > 0,
    retry: false,
  });

  const accept = useMutation({
    mutationFn: async () => {
      if (!privacy) {
        throw new Error(INVITATION_COPY.failed);
      }
      const result = (await acceptInvitation(token, password, {
        documentType: privacy.type,
        documentVersion: privacy.version,
      })) as { user: Parameters<typeof mapUser>[0] };

      return mapUser(result.user);
    },
    onSuccess: (user) => {
      signIn(user);
      void navigate(cabinetPath, { replace: true });
    },
  });

  const mismatch = repeat.length > 0 && repeat !== password;
  const passwordError =
    accept.error instanceof ApiError
      ? accept.error.fieldErrors.find((item) => item.field === "new_password")?.message
      : undefined;
  const generalError =
    accept.isError && !passwordError
      ? accept.error instanceof ApiError
        ? accept.error.message
        : INVITATION_COPY.failed
      : undefined;

  const submit = (event: FormEvent) => {
    event.preventDefault();
    if (!consent) {
      setShowConsentError(true);

      return;
    }
    if (password.length > 0 && password === repeat) {
      accept.mutate();
    }
  };

  const invalid = token.length === 0 || preview.isError;

  return (
    <Page>
      <Top>
        <a href={homePath} aria-label="На главную">
          <BrandLogo />
        </a>
      </Top>
      <Main>
        {preview.isPending && !invalid && <PageLoader label={INVITATION_COPY.loading} />}
        {invalid && (
          <Card>
            <Title>{INVITATION_COPY.invalidTitle}</Title>
            <Muted>{INVITATION_COPY.invalidText}</Muted>
            <div>
              <ActionButton variant="secondary" onClick={() => void navigate(loginPath)}>
                {INVITATION_COPY.toLogin}
              </ActionButton>
            </div>
          </Card>
        )}
        {preview.data && (
          <Card aria-labelledby="invitation-title">
            <div>
              <Eyebrow>{INVITATION_COPY.eyebrow}</Eyebrow>
              <Title id="invitation-title">{INVITATION_COPY.title}</Title>
            </div>
            <Summary>
              <SummaryRow>
                <SummaryLabel>{INVITATION_COPY.company}</SummaryLabel>
                <SummaryValue>{preview.data.companyName}</SummaryValue>
              </SummaryRow>
              <SummaryRow>
                <SummaryLabel>{INVITATION_COPY.position}</SummaryLabel>
                <SummaryValue>
                  {preview.data.fullName}
                  {preview.data.position ? ` · ${preview.data.position}` : ""}
                </SummaryValue>
              </SummaryRow>
              <SummaryRow>
                <SummaryLabel>{INVITATION_COPY.rights}</SummaryLabel>
                <Chips>
                  {describeInvitedRights(preview.data.rights).map((title) => (
                    <li key={title}>
                      <Chip tone="white">{title}</Chip>
                    </li>
                  ))}
                </Chips>
              </SummaryRow>
              <Hint>{INVITATION_COPY.expires(formatLongDate(preview.data.expiresAt))}</Hint>
            </Summary>
            <Form onSubmit={submit} noValidate>
              <FormField
                id="invitation-password"
                label={INVITATION_COPY.password}
                hint={INVITATION_COPY.rules}
                error={passwordError}
              >
                <TextInput
                  id="invitation-password"
                  type="password"
                  autoComplete="new-password"
                  value={password}
                  invalid={Boolean(passwordError)}
                  onChange={(event) => setPassword(event.target.value)}
                />
              </FormField>
              <FormField
                id="invitation-repeat"
                label={INVITATION_COPY.repeat}
                error={mismatch ? INVITATION_COPY.mismatch : undefined}
              >
                <TextInput
                  id="invitation-repeat"
                  type="password"
                  autoComplete="new-password"
                  value={repeat}
                  invalid={mismatch}
                  onChange={(event) => setRepeat(event.target.value)}
                />
              </FormField>
              <Consent>
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(event) => {
                    setConsent(event.target.checked);
                    setShowConsentError(false);
                  }}
                />
                <span>
                  {INVITATION_COPY.consent}.{" "}
                  <LegalLink to={privacyPath} target="_blank" rel="noopener noreferrer">
                    {INVITATION_COPY.consentLink}
                  </LegalLink>
                </span>
              </Consent>
              {showConsentError && (
                <ErrorBox role="alert">{INVITATION_COPY.consentRequired}</ErrorBox>
              )}
              {generalError && <ErrorBox role="alert">{generalError}</ErrorBox>}
              <div>
                <ActionButton
                  type="submit"
                  loading={accept.isPending}
                  disabled={!password || password !== repeat}
                >
                  {INVITATION_COPY.submit}
                </ActionButton>
              </div>
            </Form>
          </Card>
        )}
      </Main>
    </Page>
  );
}
