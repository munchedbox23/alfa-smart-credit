export interface IApplicationDocument {
  id: string;
  title: string;
  fileName: string;
  contentType: string;
  size: number;
  uploadedBy: string;
  fromBank: boolean;
  mine: boolean;
  createdAt: string;
}

export interface IGeneratedFile {
  kind: string;
  title: string;
  fileName: string;
  contentType: string;
  available: boolean;
  reason?: string;
}
