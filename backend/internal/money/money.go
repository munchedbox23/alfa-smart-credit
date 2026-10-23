package money

import (
	"encoding/json"
	"errors"
	"fmt"
	"math"
	"strconv"
)

type Kopecks int64

func FromRubles(r float64) Kopecks {
	return Kopecks(math.Round(r * 100))
}

func (k Kopecks) Rubles() float64 { return float64(k) / 100 }

func (k Kopecks) String() string {
	sign := ""
	v := int64(k)
	if v < 0 {
		sign = "-"
		v = -v
	}
	return fmt.Sprintf("%s%d.%02d", sign, v/100, v%100)
}

func (k Kopecks) MarshalJSON() ([]byte, error) {
	return json.Marshal(strconv.FormatInt(int64(k), 10))
}

func (k *Kopecks) UnmarshalJSON(b []byte) error {
	var s string
	if err := json.Unmarshal(b, &s); err != nil {
		return errors.New("money must be a JSON string of kopecks")
	}
	v, err := strconv.ParseInt(s, 10, 64)
	if err != nil {
		return fmt.Errorf("invalid money value %q", s)
	}
	*k = Kopecks(v)
	return nil
}

type Annuity struct {
	Monthly     Kopecks `json:"monthly_payment"`
	Total       Kopecks `json:"total_payment"`
	Overpayment Kopecks `json:"overpayment"`
}

var ErrInvalidAnnuity = errors.New("invalid annuity parameters")

func CalcAnnuity(amount Kopecks, termMonths int, annualRatePercent float64) (Annuity, error) {
	if amount <= 0 || termMonths < 1 || math.IsNaN(annualRatePercent) ||
		math.IsInf(annualRatePercent, 0) || annualRatePercent < 0 {
		return Annuity{}, ErrInvalidAnnuity
	}
	s := float64(amount)
	n := float64(termMonths)
	i := annualRatePercent / 1200

	var payment float64
	if i == 0 {
		payment = s / n
	} else {
		payment = s * i / -math.Expm1(-n*math.Log1p(i))
	}
	if math.IsNaN(payment) || math.IsInf(payment, 0) {
		return Annuity{}, ErrInvalidAnnuity
	}
	monthly := Kopecks(math.Round(payment))
	total := monthly * Kopecks(termMonths)
	return Annuity{Monthly: monthly, Total: total, Overpayment: total - amount}, nil
}

func (k Kopecks) Rubles0() string {
	v := int64(k) / 100
	neg := v < 0
	if neg {
		v = -v
	}
	s := strconv.FormatInt(v, 10)
	var out []byte
	for i := range s {
		if i > 0 && (len(s)-i)%3 == 0 {
			out = append(out, ' ')
		}
		out = append(out, s[i])
	}
	if neg {
		return "-" + string(out)
	}
	return string(out)
}
