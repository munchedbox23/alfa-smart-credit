package docgen

import (
	"fmt"
	"strings"
	"time"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

const nbsp = " "

func groupDigits(v int64) string {
	s := fmt.Sprintf("%d", v)
	var b strings.Builder
	for i, c := range s {
		if i > 0 && (len(s)-i)%3 == 0 {
			b.WriteString(nbsp)
		}
		b.WriteRune(c)
	}

	return b.String()
}

// Rubles форматирует сумму в копейках: «1 200 000,00 ₽».
func Rubles(k money.Kopecks) string {
	v := int64(k)
	sign := ""
	if v < 0 {
		sign, v = "−", -v
	}

	return fmt.Sprintf("%s%s,%02d%s₽", sign, groupDigits(v/100), v%100, nbsp)
}

func Rate(r float64) string {
	return strings.ReplaceAll(fmt.Sprintf("%g", r), ".", ",") + "%"
}

var monthNames = []string{"января", "февраля", "марта", "апреля", "мая", "июня", "июля", "августа", "сентября", "октября", "ноября", "декабря"}

func LongDate(t time.Time) string {
	return fmt.Sprintf("%d %s %d г.", t.Day(), monthNames[t.Month()-1], t.Year())
}

func ShortDate(t time.Time) string { return t.Format("02.01.2006") }

func Months(n int) string {
	last, lastTwo := n%10, n%100
	switch {
	case lastTwo >= 11 && lastTwo <= 14:
		return fmt.Sprintf("%d месяцев", n)
	case last == 1:
		return fmt.Sprintf("%d месяц", n)
	case last >= 2 && last <= 4:
		return fmt.Sprintf("%d месяца", n)
	}

	return fmt.Sprintf("%d месяцев", n)
}
