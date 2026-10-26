package service

import (
	"context"
	"fmt"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/docgen"
)

const (
	FileTerms       = "terms"
	FileContract    = "contract"
	FileSchedule    = "schedule"
	FileScheduleCSV = "schedule-csv"
)

type FileView struct {
	Kind        string `json:"kind"`
	Title       string `json:"title"`
	FileName    string `json:"file_name"`
	ContentType string `json:"content_type"`
	Available   bool   `json:"available"`
	Reason      string `json:"reason,omitempty"`
}

type RenderedFile struct {
	Name        string
	ContentType string
	Data        []byte
	Inline      bool
}

type fileContext struct {
	doc      docgen.Document
	disb     domain.Disbursement
	accepted bool
	signed   bool
	annuity  bool
	start    time.Time
}

func (s *Service) fileContext(ctx context.Context, a Actor, appID string) (fileContext, error) {
	r := s.Store.Repos()
	app, err := s.loadApp(ctx, r, a, appID)
	if err != nil {
		return fileContext{}, err
	}
	dec, derr := r.Decisions.ByApplication(ctx, app.ID)
	disb, serr := r.Disbursements.Get(ctx, app.ID)
	if derr != nil || serr != nil || dec.Outcome != domain.OutcomeApproved {
		return fileContext{}, domain.Conflict("no_offer", "Документы появятся после одобрения заявки")
	}
	company, err := r.Companies.ByID(ctx, app.CompanyID)
	if err != nil {
		return fileContext{}, err
	}
	product, err := r.Products.ByID(ctx, app.ProductID)
	if err != nil {
		return fileContext{}, err
	}
	name := product.Name
	if disb.Terms.ProductName != "" {
		name = disb.Terms.ProductName
	}
	doc := docgen.Document{Number: app.Number, Company: company.Name, INN: company.INN, Product: name, Amount: disb.Terms.Amount,
		Months: disb.Terms.TermMonths, Rate: disb.Terms.AnnualRate, Payment: disb.Terms.MonthlyPayment, Created: disb.CreatedAt,
		Annuity: disb.Terms.MonthlyPayment != nil, AcceptedAt: disb.AcceptedAt, SignedAt: disb.SignedAt}
	if isCounter(app, &disb.Terms) {
		doc.Changed = dec.ClientExplanation
	}
	if disb.SignedBy != "" {
		if u, err := r.Users.ByID(ctx, disb.SignedBy); err == nil {
			doc.Signer, doc.Position = u.FullName, u.Position
		}
	}
	return fileContext{doc: doc, disb: disb, accepted: disb.AcceptedAt != nil, signed: disb.SignedAt != nil,
		annuity: disb.Terms.MonthlyPayment != nil, start: scheduleStart(disb)}, nil
}

func scheduleStart(d domain.Disbursement) time.Time {
	switch {
	case d.SignedAt != nil:
		return *d.SignedAt
	case d.AcceptedAt != nil:
		return *d.AcceptedAt
	}

	return d.CreatedAt
}

const schedulePreviewRows = 3

func schedulePreview(d domain.Disbursement) *SchedulePreview {
	if d.Terms.MonthlyPayment == nil || d.SignedAt == nil {
		return nil
	}
	sc, err := docgen.BuildSchedule(d.Terms.Amount, d.Terms.TermMonths, d.Terms.AnnualRate, scheduleStart(d))
	if err != nil || len(sc.Rows) == 0 {
		return nil
	}
	p := &SchedulePreview{NextPaymentDate: sc.Rows[0].Date, MonthlyPayment: *d.Terms.MonthlyPayment, TotalPayment: sc.Total,
		Overpayment: sc.TotalInterest, Months: len(sc.Rows)}
	for _, row := range sc.Rows[:min(schedulePreviewRows, len(sc.Rows))] {
		p.Rows = append(p.Rows, ScheduleRowView{Number: row.Number, Date: row.Date, Payment: row.Payment, Principal: row.Principal,
			Interest: row.Interest, Balance: row.Balance})
	}

	return p
}

func fileName(title string, number int64, ext string) string {
	return fmt.Sprintf("%s №%d.%s", title, number, ext)
}

func (s *Service) Files(ctx context.Context, a Actor, appID string) ([]FileView, error) {
	fc, err := s.fileContext(ctx, a, appID)
	if err != nil {
		return nil, err
	}
	n := fc.doc.Number
	scheduleReason := ""
	if !fc.annuity {
		scheduleReason = "Для лимитного продукта график платежей не формируется"
	}
	contractReason := ""
	if !fc.accepted {
		contractReason = "Договор появится после принятия условий"
	}

	return []FileView{
		{Kind: FileTerms, Title: "Индивидуальные условия", FileName: fileName("Индивидуальные условия", n, "pdf"), ContentType: "application/pdf", Available: true},
		{Kind: FileContract, Title: "Кредитный договор", FileName: fileName("Кредитный договор", n, "pdf"), ContentType: "application/pdf", Available: fc.accepted, Reason: contractReason},
		{Kind: FileSchedule, Title: "График платежей", FileName: fileName("График платежей", n, "pdf"), ContentType: "application/pdf", Available: fc.annuity, Reason: scheduleReason},
		{Kind: FileScheduleCSV, Title: "График платежей (таблица)", FileName: fileName("График платежей", n, "csv"), ContentType: "text/csv; charset=utf-8", Available: fc.annuity, Reason: scheduleReason},
	}, nil
}

func (s *Service) RenderFile(ctx context.Context, a Actor, appID, kind string) (RenderedFile, error) {
	fc, err := s.fileContext(ctx, a, appID)
	if err != nil {
		return RenderedFile{}, err
	}
	n := fc.doc.Number
	schedule := func() (docgen.Schedule, error) {
		if !fc.annuity {
			return docgen.Schedule{}, domain.Conflict("no_schedule", "Для лимитного продукта график платежей не формируется")
		}
		return docgen.BuildSchedule(fc.doc.Amount, fc.doc.Months, fc.doc.Rate, fc.start)
	}
	switch kind {
	case FileTerms:
		data, err := docgen.Offer(fc.doc)
		return RenderedFile{Name: fileName("Индивидуальные условия", n, "pdf"), ContentType: "application/pdf", Data: data, Inline: true}, err
	case FileContract:
		if !fc.accepted {
			return RenderedFile{}, domain.Conflict("contract_not_ready", "Договор появится после принятия условий")
		}
		data, err := docgen.Contract(fc.doc)
		return RenderedFile{Name: fileName("Кредитный договор", n, "pdf"), ContentType: "application/pdf", Data: data, Inline: true}, err
	case FileSchedule:
		sch, err := schedule()
		if err != nil {
			return RenderedFile{}, err
		}
		data, err := docgen.SchedulePDF(fc.doc, sch)
		return RenderedFile{Name: fileName("График платежей", n, "pdf"), ContentType: "application/pdf", Data: data, Inline: true}, err
	case FileScheduleCSV:
		sch, err := schedule()
		if err != nil {
			return RenderedFile{}, err
		}
		return RenderedFile{Name: fileName("График платежей", n, "csv"), ContentType: "text/csv; charset=utf-8", Data: docgen.ScheduleCSV(sch)}, nil
	}

	return RenderedFile{}, domain.ErrNotFound
}
