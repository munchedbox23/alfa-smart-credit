package service

import (
	"context"
	"errors"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
)

type OfferActionInput struct {
	ID           string
	OperationKey string
}

func (s *Service) AcceptOffer(ctx context.Context, a Actor, in OfferActionInput) (any, error) {
	return s.disbStep(ctx, a, in, "accept", domain.DisbOfferPending, domain.DisbOfferAccepted, "OFFER_ACCEPTED", "Подписант принял предложение")
}

func (s *Service) SignContract(ctx context.Context, a Actor, in OfferActionInput) (any, error) {
	return s.disbStep(ctx, a, in, "sign", domain.DisbOfferAccepted, domain.DisbSigned, "CONTRACT_SIGNED", "Договор подписан (демо)")
}

func (s *Service) disbStep(ctx context.Context, a Actor, in OfferActionInput, scope string,
	from, to domain.DisbursementStatus, code, msg string) (any, error) {
	if !a.isClient() || !a.CanSign || !a.CanAccept && to == domain.DisbOfferAccepted {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, in.OperationKey, scope+":"+in.ID, in, func(r port.Repos) (any, error) {
		app, err := s.loadApp(ctx, r, a, in.ID)
		if err != nil {
			return nil, err
		}
		d, err := r.Disbursements.Get(ctx, app.ID)
		if err != nil {
			if errors.Is(err, domain.ErrNotFound) {
				return nil, domain.Conflict("no_offer", "По заявке нет одобренного предложения")
			}
			return nil, err
		}
		now := s.Clock.Now()
		if to == domain.DisbSigned && d.Status == domain.DisbOfferPending {
			if !a.CanAccept {
				return nil, domain.Forbidden()
			}
			d.Status, d.AcceptedAt = domain.DisbOfferAccepted, &now
			if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "OFFER_ACCEPTED", AppVersion: app.Version,
				ActorType: "ENTREPRENEUR", ActorID: a.UserID, Message: "Подписант принял предложение"}); err != nil {
				return nil, err
			}
		}
		if d.Status != from {
			return nil, domain.Conflict("invalid_step", "Это действие сейчас недоступно")
		}
		d.Status = to
		switch to {
		case domain.DisbOfferAccepted:
			d.AcceptedAt = &now
		case domain.DisbSigned:
			d.SignedAt, d.SignedBy = &now, a.UserID
		}
		if err := r.Disbursements.Upsert(ctx, d); err != nil {
			return nil, err
		}
		if to == domain.DisbSigned {
			if _, err := r.Jobs.Enqueue(ctx, domain.Job{ApplicationID: app.ID, SnapshotID: app.SnapshotID, Kind: domain.JobSimulateDisburse,
				MaxAttempts: s.cfg.MaxAttempts, RunAfter: now, DedupKey: "disburse:" + app.ID, CreatedAt: now}); err != nil {
				return nil, err
			}
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: code, AppVersion: app.Version,
			ActorType: "ENTREPRENEUR", ActorID: a.UserID, Message: msg}); err != nil {
			return nil, err
		}
		if to == domain.DisbSigned {
			if err := s.notifyCompany(ctx, r, app.CompanyID, a.UserID, notice{Kind: NotifSigned, Title: "Договор подписан",
				Body: "Заявка " + appRef(app, "") + ": деньги будут зачислены на расчётный счёт.", Link: clientLink(app.ID), AppID: app.ID}, nil); err != nil {
				return nil, err
			}
		}
		return s.buildView(ctx, r, a, app)
	})
}

func (s *Service) HandOffOffer(ctx context.Context, a Actor, in OfferActionInput) (any, error) {
	if !a.isClient() {
		return nil, domain.Forbidden()
	}
	return s.run(ctx, a, in.OperationKey, "handoff:"+in.ID, in, func(r port.Repos) (any, error) {
		app, err := s.loadApp(ctx, r, a, in.ID)
		if err != nil {
			return nil, err
		}
		if a.CanSign && a.CanAccept {
			return nil, domain.Conflict("signer_can_sign", "У вас есть право принять и подписать: сделайте это сами")
		}
		d, err := r.Disbursements.Get(ctx, app.ID)
		if err != nil {
			if errors.Is(err, domain.ErrNotFound) {
				return nil, domain.Conflict("no_offer", "По заявке нет одобренного предложения")
			}
			return nil, err
		}
		if d.Status != domain.DisbOfferPending || d.HandedOffTo != "" {
			return nil, domain.Conflict("invalid_step", "Это действие сейчас недоступно")
		}
		signer, err := s.companySigner(ctx, r, app.CompanyID)
		if err != nil {
			return nil, err
		}
		now := s.Clock.Now()
		d.HandedOffTo, d.HandedOffBy, d.HandedOffAt = signer.ID, a.UserID, &now
		if err := r.Disbursements.Upsert(ctx, d); err != nil {
			return nil, err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "OFFER_HANDED_OFF", AppVersion: app.Version,
			ActorType: "ENTREPRENEUR", ActorID: a.UserID, Message: "Предложение передано подписанту: " + signer.FullName}); err != nil {
			return nil, err
		}
		if err := s.deliver(ctx, r, []domain.User{signer}, notice{Kind: NotifSignatureHandoff, Title: "Вам передали заявку на подпись",
			Body: "Заявка " + appRef(app, "") + " одобрена. Проверьте условия, примите предложение и подпишите договор.",
			Link: clientLink(app.ID), Important: true, AppID: app.ID}, a.UserID); err != nil {
			return nil, err
		}
		return s.buildView(ctx, r, a, app)
	})
}

func (s *Service) companySigner(ctx context.Context, r port.Repos, companyID string) (domain.User, error) {
	users, err := r.Users.ListByCompany(ctx, companyID)
	if err != nil {
		return domain.User{}, err
	}
	for _, u := range users {
		if u.CanSign && u.CanAccept && u.Active() {
			return u, nil
		}
	}
	return domain.User{}, domain.Conflict("no_signer", "В компании нет уполномоченного подписанта")
}

func (s *Service) disburse(ctx context.Context, job domain.Job) error {
	return s.Store.Tx(ctx, func(r port.Repos) error {
		d, err := r.Disbursements.Get(ctx, job.ApplicationID)
		if err != nil {
			return err
		}
		if d.Status != domain.DisbSigned {
			return nil
		}
		now := s.Clock.Now()
		d.Status, d.DisbursedAt = domain.DisbDisbursed, &now
		if err := r.Disbursements.Upsert(ctx, d); err != nil {
			return err
		}
		app, err := r.Applications.ByID(ctx, job.ApplicationID)
		if err != nil {
			return err
		}
		if err := s.addEvent(ctx, r, domain.Event{ApplicationID: app.ID, Code: "FUNDS_DISBURSED_SIMULATED", AppVersion: app.Version,
			ActorType: "SYSTEM", Message: "Выдача смоделирована: деньги «зачислены» на расчётный счёт (демо)"}); err != nil {
			return err
		}
		return s.notifyCompany(ctx, r, app.CompanyID, "", notice{Kind: NotifDisbursed, Title: "Деньги зачислены (демо)",
			Body: "Заявка " + appRef(app, "") + ": выдача смоделирована на расчётный счёт.", Link: clientLink(app.ID), Important: true, AppID: app.ID}, nil)
	})
}
