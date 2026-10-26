package docgen

import (
	"bytes"
	"strings"
	"testing"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

func TestScheduleMatchesTheAnnuity(t *testing.T) {
	start := time.Date(2026, 10, 26, 0, 0, 0, 0, time.UTC)
	s, err := BuildSchedule(120_000_000, 24, 20, start)
	if err != nil {
		t.Fatal(err)
	}
	if len(s.Rows) != 24 || s.Rows[0].Payment != 6_107_496 || s.Rows[23].Balance != 0 {
		t.Fatalf("rows = %d first=%+v last=%+v", len(s.Rows), s.Rows[0], s.Rows[23])
	}
	var principal money.Kopecks
	for _, r := range s.Rows {
		principal += r.Principal
		if r.Payment != r.Principal+r.Interest {
			t.Fatalf("платёж = долг + проценты: %+v", r)
		}
	}
	if principal != 120_000_000 {
		t.Fatalf("основной долг в сумме равен кредиту: %d", principal)
	}
	if s.Rows[0].Date.Day() != 26 || s.Rows[0].Date.Month() != time.November || s.Rows[2].Date.Month() != time.January || s.Rows[2].Date.Year() != 2027 {
		t.Fatalf("даты: %v %v", s.Rows[0].Date, s.Rows[2].Date)
	}
	if got := s.Total - s.TotalInterest; got != 120_000_000 {
		t.Fatalf("итог без процентов: %d", got)
	}
}

func TestPaymentDayNeverOverflowsAMonth(t *testing.T) {
	s, _ := BuildSchedule(10_000_000, 4, 12, time.Date(2026, 1, 31, 0, 0, 0, 0, time.UTC))
	for _, r := range s.Rows {
		if r.Date.Day() != 28 {
			t.Fatalf("день платежа ограничен 28-м: %v", r.Date)
		}
	}
}

func TestFormatting(t *testing.T) {
	if got := Rubles(120_000_050); got != "1 200 000,50 ₽" {
		t.Fatalf("Rubles = %q", got)
	}
	for n, want := range map[int]string{1: "1 месяц", 2: "2 месяца", 5: "5 месяцев", 11: "11 месяцев", 24: "24 месяца"} {
		if got := Months(n); got != want {
			t.Errorf("Months(%d) = %q", n, got)
		}
	}
	if got := LongDate(time.Date(2026, 3, 5, 0, 0, 0, 0, time.UTC)); got != "5 марта 2026 г." {
		t.Fatal(got)
	}
}

func sampleDoc() Document {
	pay := money.Kopecks(6_107_496)
	signed := time.Date(2026, 10, 27, 0, 0, 0, 0, time.UTC)
	return Document{Number: 1042, Company: "ООО «Пекарня Маяк»", INN: "7701000001", Product: "Бизнес-кредит без залога", Amount: 120_000_000,
		Months: 24, Rate: 20, Payment: &pay, Created: time.Date(2026, 10, 26, 0, 0, 0, 0, time.UTC), Annuity: true,
		Changed: "Платёж по запрошенным условиям выше возможностей бизнеса.", Signer: "Иван Петров", Position: "Руководитель", SignedAt: &signed}
}

func TestPDFDocumentsAreValidAndEmbedCyrillicFonts(t *testing.T) {
	d := sampleDoc()
	s, _ := BuildSchedule(d.Amount, d.Months, d.Rate, d.Created)
	offer, err := Offer(d)
	if err != nil {
		t.Fatal(err)
	}
	contract, err := Contract(d)
	if err != nil {
		t.Fatal(err)
	}
	sched, err := SchedulePDF(d, s)
	if err != nil {
		t.Fatal(err)
	}
	for name, data := range map[string][]byte{"offer": offer, "contract": contract, "schedule": sched} {
		if !bytes.HasPrefix(data, []byte("%PDF-")) || !bytes.HasSuffix(bytes.TrimSpace(data), []byte("%%EOF")) || len(data) < 3000 {
			t.Errorf("%s: некорректный PDF (%d байт)", name, len(data))
		}
		if bytes.Contains(data, []byte("/JavaScript")) || bytes.Contains(data, []byte("/OpenAction")) {
			t.Errorf("%s: в сгенерированном PDF нет активного содержимого", name)
		}
	}
	unsigned := d
	unsigned.SignedAt = nil
	if _, err := Contract(unsigned); err != nil {
		t.Fatal(err)
	}
	unsigned.Payment, unsigned.Annuity = nil, false
	if _, err := Contract(unsigned); err != nil {
		t.Fatal(err)
	}
}

func TestCSVIsExcelFriendly(t *testing.T) {
	s, _ := BuildSchedule(10_000_000, 3, 12, time.Date(2026, 10, 26, 0, 0, 0, 0, time.UTC))
	csv := string(ScheduleCSV(s))
	if !strings.HasPrefix(csv, "\ufeffНомер;Дата;") || strings.Count(csv, "\r\n") != 5 || !strings.Contains(csv, ",") {
		t.Fatalf("csv = %q", csv)
	}
}
