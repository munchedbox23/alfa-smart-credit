export type PrivacyBlockDto =
  { type: "paragraph"; text: string } | { type: "list"; items: string[] };

export interface IPrivacyDocumentDto {
  type: string;
  version: string;
  title: string;
  effective_from: string;
  notice?: string;
  sections: { title: string; blocks: PrivacyBlockDto[] }[];
}
