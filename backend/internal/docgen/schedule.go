package docgen

import (
	"math"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

type ScheduleRow struct {
	Number    int
	Date      time.Time
	Payment   money.Kopecks
	Principal money.Kopecks
	Interest  money.Kopecks
	Balance   money.Kopecks
}

type Schedule struct {
	Rows          []ScheduleRow
	Total         money.Kopecks
	TotalInterest money.Kopecks
}

const (
	monthsInYear = 12
	percent      = 100
	maxPayDay    = 28
)

func addMonths(from time.Time, n int) time.Time {
	day := min(from.Day(), maxPayDay)
	first := time.Date(from.Year(), from.Month(), 1, 0, 0, 0, 0, time.UTC).AddDate(0, n, 0)

	return time.Date(first.Year(), first.Month(), day, 0, 0, 0, 0, time.UTC)
}

// BuildSchedule строит аннуитетный график: ежемесячный платёж совпадает с money.CalcAnnuity,
// проценты считаются на остаток, последний платёж гасит остаток целиком.
func BuildSchedule(amount money.Kopecks, months int, annualRate float64, start time.Time) (Schedule, error) {
	ann, err := money.CalcAnnuity(amount, months, annualRate)
	if err != nil {
		return Schedule{}, err
	}
	monthlyRate := annualRate / percent / monthsInYear
	balance := amount
	out := Schedule{Rows: make([]ScheduleRow, 0, months)}
	for n := 1; n <= months; n++ {
		interest := money.Kopecks(math.Round(float64(balance) * monthlyRate))
		payment := ann.Monthly
		principal := payment - interest
		if n == months || principal > balance {
			principal = balance
			payment = principal + interest
		}
		balance -= principal
		out.Rows = append(out.Rows, ScheduleRow{Number: n, Date: addMonths(start, n), Payment: payment, Principal: principal, Interest: interest, Balance: balance})
		out.Total += payment
		out.TotalInterest += interest
	}

	return out, nil
}
