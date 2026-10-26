import type {
  IAuditEntryDto,
  IEmployeeDto,
  IInvitationDto,
  IInvitePreviewDto,
  IInviteResultDto,
  IRightsDto,
  ITeamDto,
} from "../api";
import type {
  IAuditEntry,
  IEmployee,
  IInvitation,
  IInvitePreview,
  IInviteResult,
  IRights,
  ITeam,
} from "../model/types";

export function mapRights(dto: IRightsDto): IRights {
  return {
    canPrepare: dto.can_prepare,
    canSubmit: dto.can_submit,
    canAccept: dto.can_accept,
    canSign: dto.can_sign,
  };
}

export function toRightsDto(rights: IRights): IRightsDto {
  return {
    can_prepare: rights.canPrepare,
    can_submit: rights.canSubmit,
    can_accept: rights.canAccept,
    can_sign: rights.canSign,
  };
}

function mapEmployee(dto: IEmployeeDto): IEmployee {
  return {
    id: dto.id,
    fullName: dto.full_name,
    position: dto.position,
    phone: dto.phone,
    rights: mapRights(dto.permissions),
    isMe: dto.me,
  };
}

export function mapInvitation(dto: IInvitationDto): IInvitation {
  return {
    id: dto.id,
    fullName: dto.full_name,
    position: dto.position,
    phone: dto.phone,
    rights: mapRights(dto.permissions),
    status: dto.status,
    invitedBy: dto.invited_by,
    expiresAt: dto.expires_at,
    createdAt: dto.created_at,
  };
}

export function mapTeam(dto: ITeamDto): ITeam {
  return {
    employees: dto.employees.map(mapEmployee),
    invitations: dto.invitations.map(mapInvitation),
    canManage: dto.can_manage,
  };
}

export function mapInviteResult(dto: IInviteResultDto): IInviteResult {
  return { invitation: mapInvitation(dto.invitation), token: dto.invitation_token };
}

export function mapInvitePreview(dto: IInvitePreviewDto): IInvitePreview {
  return {
    companyName: dto.company_name,
    fullName: dto.full_name,
    position: dto.position,
    phone: dto.phone,
    rights: mapRights(dto.permissions),
    expiresAt: dto.expires_at,
  };
}

export function mapAuditEntry(dto: IAuditEntryDto): IAuditEntry {
  return { id: dto.id, at: dto.at, actor: dto.actor, action: dto.action, details: dto.details };
}

export function normalizeRights(rights: IRights): IRights {
  return {
    ...rights,
    canPrepare: rights.canPrepare || rights.canSubmit,
    canAccept: rights.canAccept || rights.canSign,
  };
}
