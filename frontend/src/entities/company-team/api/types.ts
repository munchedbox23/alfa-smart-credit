export interface IRightsDto {
  can_prepare: boolean;
  can_submit: boolean;
  can_accept: boolean;
  can_sign: boolean;
}

export interface IEmployeeDto {
  id: string;
  full_name: string;
  position: string;
  phone: string;
  permissions: IRightsDto;
  me: boolean;
}

export interface IInvitationDto {
  id: string;
  full_name: string;
  position: string;
  phone: string;
  permissions: IRightsDto;
  status: "PENDING" | "EXPIRED" | "CANCELLED" | "ACCEPTED";
  invited_by: string;
  expires_at: string;
  created_at: string;
}

export interface ITeamDto {
  employees: IEmployeeDto[];
  invitations: IInvitationDto[];
  can_manage: boolean;
}

export interface IInviteResultDto {
  invitation: IInvitationDto;
  invitation_token: string;
}

export interface IInvitePreviewDto {
  company_name: string;
  full_name: string;
  position: string;
  phone: string;
  permissions: IRightsDto;
  expires_at: string;
}

export interface IAuditEntryDto {
  id: number;
  at: string;
  actor: string;
  action: string;
  details?: Record<string, unknown>;
  target?: string;
}

export interface IInviteParams {
  fullName: string;
  position: string;
  phone: string;
  rights: IRightsDto;
}
