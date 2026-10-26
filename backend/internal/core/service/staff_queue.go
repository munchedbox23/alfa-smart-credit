package service

import (
	"context"
	"sort"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/port"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

const (
	GroupReview = "review"
	GroupClient = "client"
	GroupSystem = "system"
	GroupDone   = "done"

	ReviewSLA = 8 * time.Hour
)

var queueGroups = []string{GroupReview, GroupClient, GroupSystem, GroupDone}

type StaffRow struct {
	ID                string         `json:"id"`
	Number            int64          `json:"number"`
	Group             string         `json:"group"`
	Status            domain.Status  `json:"status"`
	StatusLabel       string         `json:"status_label"`
	Stage             string         `json:"stage"`
	Product           ProductRef     `json:"product"`
	CompanyName       string         `json:"company_name"`
	CompanyINN        string         `json:"company_inn"`
	RequestedAmount   *money.Kopecks `json:"requested_amount,omitempty"`
	RequestedTerm     *int           `json:"requested_term_months,omitempty"`
	StatusChangedAt   time.Time      `json:"status_changed_at"`
	SubmittedAt       *time.Time     `json:"submitted_at,omitempty"`
	AssignedManagerID string         `json:"assigned_manager_id,omitempty"`
	AssignedTo        string         `json:"assigned_to,omitempty"`
	Mine              bool           `json:"mine"`
	SLABreached       bool           `json:"sla_breached"`
	TechnicalError    bool           `json:"technical_error"`
	ManualRouteReason string         `json:"manual_route_reason,omitempty"`
	UnreadChat        int            `json:"unread_chat_count"`
	PrimaryAction     string         `json:"primary_action"`
	MLScore           *float64       `json:"ml_score"`
	MLRecommendation  string         `json:"ml_recommendation,omitempty"`
}

type QueuePage struct {
	Items         []StaffRow     `json:"items"`
	Page          int            `json:"page"`
	Size          int            `json:"size"`
	TotalElements int            `json:"total_elements"`
	TotalPages    int            `json:"total_pages"`
	HasNext       bool           `json:"has_next"`
	Counts        map[string]int `json:"counts_by_group"`
	Mine          int            `json:"mine_count"`
	ReviewOverdue int            `json:"review_overdue_count"`
}

type QueuePageQuery struct {
	Group    string
	Query    string
	Sort     string
	Page     int
	Size     int
	Assignee string
}

func staffGroup(app domain.Application, disb *domain.Disbursement) (string, string) {
	switch app.Status {
	case domain.StatusManualReview:
		return GroupReview, "Рассмотрение"
	case domain.StatusWaitingForClient:
		return GroupClient, "Ответ клиента"
	case domain.StatusSubmitted, domain.StatusAutoReview:
		return GroupSystem, "Автопроверка"
	case domain.StatusRejected:
		return GroupDone, "Отказ"
	case domain.StatusApproved:
		if disb == nil {
			return GroupClient, "Принятие условий"
		}
		switch disb.Status {
		case domain.DisbOfferPending:
			return GroupClient, "Принятие условий"
		case domain.DisbOfferAccepted:
			return GroupClient, "Подписание"
		case domain.DisbSigned:
			return GroupSystem, "Выдача"
		case domain.DisbDisbursed:
			return GroupDone, "Выдано"
		}
	}
	return GroupSystem, ""
}

func (s *Service) staffRows(ctx context.Context, r port.Repos, a Actor) ([]StaffRow, error) {
	apps, err := r.Applications.ListQueue(ctx, port.QueueFilter{})
	if err != nil {
		return nil, err
	}
	staff, err := r.Users.ListStaff(ctx)
	if err != nil {
		return nil, err
	}
	names := map[string]string{}
	for _, u := range staff {
		names[u.ID] = u.FullName
	}
	products := map[string]domain.Product{}
	companies := map[string]domain.Company{}
	now := s.Clock.Now()
	rows := make([]StaffRow, 0, len(apps))
	for _, app := range apps {
		p, ok := products[app.ProductID]
		if !ok {
			if p, err = r.Products.ByID(ctx, app.ProductID); err != nil {
				return nil, err
			}
			products[app.ProductID] = p
		}
		c, ok := companies[app.CompanyID]
		if !ok {
			c, _ = r.Companies.ByID(ctx, app.CompanyID)
			companies[app.CompanyID] = c
		}
		var disb *domain.Disbursement
		if app.Status == domain.StatusApproved {
			if d, err := r.Disbursements.Get(ctx, app.ID); err == nil {
				disb = &d
			}
		}
		group, stage := staffGroup(app, disb)
		unread, _ := r.Messages.Unread(ctx, app.ID, a.UserID)
		row := StaffRow{ID: app.ID, Number: app.Number, Group: group, Status: app.Status, StatusLabel: statusLabel(app.Status), Stage: stage,
			Product: ProductRef{ID: p.ID, Name: p.Name, Family: p.Family}, CompanyName: c.Name, CompanyINN: c.INN,
			RequestedAmount: app.Form.RequestedAmount, RequestedTerm: app.Form.RequestedTermMonths,
			StatusChangedAt: app.StatusChangedAt, SubmittedAt: app.SubmittedAt, AssignedManagerID: app.AssignedManagerID,
			AssignedTo: names[app.AssignedManagerID], Mine: app.AssignedManagerID == a.UserID,
			TechnicalError: app.ProcessingStatus == domain.ProcFailed, ManualRouteReason: app.ManualRouteReason,
			UnreadChat: unread, PrimaryAction: managerPrimaryAction(app)}
		if group == GroupReview || group == GroupClient {
			row.MLScore, row.MLRecommendation = s.currentModelScore(ctx, r, app)
		}
		row.SLABreached = app.Status == domain.StatusManualReview && now.Sub(app.StatusChangedAt) > ReviewSLA
		rows = append(rows, row)
	}
	return rows, nil
}

func (s *Service) currentModelScore(ctx context.Context, r port.Repos, app domain.Application) (*float64, string) {
	list, err := r.Assessments.ListByApplication(ctx, app.ID)
	if err != nil {
		return nil, ""
	}
	for i := len(list) - 1; i >= 0; i-- {
		if list[i].SnapshotID == app.SnapshotID && list[i].Outcome == "OK" {
			return list[i].Score, list[i].Recommendation
		}
	}
	return nil, ""
}

func matchRow(row StaffRow, q string) bool {
	if q == "" {
		return true
	}
	hay := strings.ToLower(itoa(row.Number) + " " + row.CompanyName + " " + row.CompanyINN)
	return strings.Contains(hay, q)
}

func (s *Service) QueuePage(ctx context.Context, a Actor, q QueuePageQuery) (QueuePage, error) {
	if !a.isManager() {
		return QueuePage{}, domain.Forbidden()
	}
	if q.Group == "" {
		q.Group = GroupReview
	}
	valid := false
	for _, g := range queueGroups {
		valid = valid || g == q.Group
	}
	if !valid {
		return QueuePage{}, domain.BadRequest("Неизвестная группа заявок")
	}
	switch q.Sort {
	case "", "default", "oldest", "newest", "number_asc", "number_desc", "amount_desc":
	default:
		return QueuePage{}, domain.BadRequest("Неизвестная сортировка")
	}
	if q.Page < 0 {
		return QueuePage{}, domain.BadRequest("page: неотрицательное целое")
	}
	switch q.Size {
	case 0:
		q.Size = 20
	case 20, 50, 100:
	default:
		return QueuePage{}, domain.BadRequest("size: 20, 50 или 100")
	}
	text := strings.ToLower(strings.TrimSpace(q.Query))
	if len([]rune(text)) > 100 {
		return QueuePage{}, domain.BadRequest("Поисковый запрос слишком длинный")
	}
	rows, err := s.staffRows(ctx, s.Store.Repos(), a)
	if err != nil {
		return QueuePage{}, err
	}
	out := QueuePage{Counts: map[string]int{GroupReview: 0, GroupClient: 0, GroupSystem: 0, GroupDone: 0}, Size: q.Size, Items: []StaffRow{}}
	var inGroup []StaffRow
	for _, row := range rows {
		if q.Assignee == "mine" && !row.Mine || q.Assignee == "none" && row.AssignedManagerID != "" {
			continue
		}
		if !matchRow(row, text) {
			continue
		}
		out.Counts[row.Group]++
		if row.Group == q.Group {
			inGroup = append(inGroup, row)
		}
	}
	for _, row := range rows {
		if row.Mine && row.Group != GroupDone {
			out.Mine++
		}
		if row.SLABreached {
			out.ReviewOverdue++
		}
	}
	sortRows(inGroup, q.Sort, q.Group)
	out.TotalElements = len(inGroup)
	out.TotalPages = (len(inGroup) + q.Size - 1) / q.Size
	page := q.Page
	if out.TotalPages > 0 && page >= out.TotalPages {
		page = out.TotalPages - 1
	}
	if out.TotalPages == 0 {
		page = 0
	}
	out.Page = page
	start := min(page*q.Size, len(inGroup))
	end := min(start+q.Size, len(inGroup))
	out.Items = append(out.Items, inGroup[start:end]...)
	out.HasNext = end < len(inGroup)
	return out, nil
}

func sortRows(rows []StaffRow, mode, group string) {
	less := func(i, j int) bool {
		a, b := rows[i], rows[j]
		switch mode {
		case "oldest":
			return tie(a.StatusChangedAt.Before(b.StatusChangedAt), a.StatusChangedAt.Equal(b.StatusChangedAt), a.Number < b.Number)
		case "newest":
			return tie(a.StatusChangedAt.After(b.StatusChangedAt), a.StatusChangedAt.Equal(b.StatusChangedAt), a.Number > b.Number)
		case "number_asc":
			return a.Number < b.Number
		case "number_desc":
			return a.Number > b.Number
		case "amount_desc":
			var x, y money.Kopecks
			if a.RequestedAmount != nil {
				x = *a.RequestedAmount
			}
			if b.RequestedAmount != nil {
				y = *b.RequestedAmount
			}
			return tie(x > y, x == y, a.Number < b.Number)
		}
		if group == GroupDone {
			return tie(a.StatusChangedAt.After(b.StatusChangedAt), a.StatusChangedAt.Equal(b.StatusChangedAt), a.Number > b.Number)
		}
		return tie(a.StatusChangedAt.Before(b.StatusChangedAt), a.StatusChangedAt.Equal(b.StatusChangedAt), a.Number < b.Number)
	}
	sort.SliceStable(rows, less)
}

func tie(primary, equal, secondary bool) bool {
	if equal {
		return secondary
	}
	return primary
}
