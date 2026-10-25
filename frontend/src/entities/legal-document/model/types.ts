export type DocumentBlock =
  { type: "paragraph"; text: string } | { type: "list"; items: readonly string[] };

export interface IDocumentSection {
  title: string;
  blocks: readonly DocumentBlock[];
}

export interface IPrivacyDocument {
  type: string;
  version: string;
  title: string;
  effectiveFrom: string;
  notice?: string;
  sections: readonly IDocumentSection[];
}
