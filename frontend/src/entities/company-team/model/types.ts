export interface IRights {
  canPrepare: boolean;
  canSubmit: boolean;
  canAccept: boolean;
  canSign: boolean;
}

export interface IEmployee {
  id: string;
  fullName: string;
  position: string;
  phone: string;
  rights: IRights;
  isMe: boolean;
}

export type InvitationStatus = "PENDING" | "EXPIRED" | "CANCELLED" | "ACCEPTED";

export interface IInvitation {
  id: string;
  fullName: string;
  position: string;
  phone: string;
  rights: IRights;
  status: InvitationStatus;
  invitedBy: string;
  expiresAt: string;
  createdAt: string;
}

export interface ITeam {
  employees: IEmployee[];
  invitations: IInvitation[];
  canManage: boolean;
}

export interface IInviteResult {
  invitation: IInvitation;
  token: string;
}

export interface IInvitePreview {
  companyName: string;
  fullName: string;
  position: string;
  phone: string;
  rights: IRights;
  expiresAt: string;
}

export interface IAuditEntry {
  id: number;
  at: string;
  actor: string;
  action: string;
  details?: Record<string, unknown>;
}
