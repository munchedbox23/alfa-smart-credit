package money

import (
	"encoding/json"
	"testing"
)

func TestCalcAnnuity(t *testing.T) {
	tests := []struct {
		name                 string
		amount               Kopecks
		term                 int
		rate                 float64
		monthly, total, over Kopecks
	}{
		{"TZ positive rate", 10000000, 12, 12, 888488, 10661856, 661856},
		{"TZ zero rate", 12000000, 12, 0, 1000000, 12000000, 0},
		{"landing example", 120000000, 24, 20, 6107496, 146579904, 26579904},
		{"Anna Smirnova", 200000000, 24, 20, 10179161, 244299864, 44299864},
	}
	for _, tc := range tests {
		t.Run(tc.name, func(t *testing.T) {
			got, err := CalcAnnuity(tc.amount, tc.term, tc.rate)
			if err != nil {
				t.Fatal(err)
			}
			if got.Monthly != tc.monthly || got.Total != tc.total || got.Overpayment != tc.over {
				t.Fatalf("got %+v, want monthly=%d total=%d over=%d", got, tc.monthly, tc.total, tc.over)
			}
		})
	}
}

func TestCalcAnnuityInvalid(t *testing.T) {
	for _, tc := range []struct {
		amount Kopecks
		term   int
		rate   float64
	}{{0, 12, 10}, {100, 0, 10}, {100, 12, -1}} {
		if _, err := CalcAnnuity(tc.amount, tc.term, tc.rate); err == nil {
			t.Errorf("expected error for %+v", tc)
		}
	}
}

func TestCalcAnnuityTinyRate(t *testing.T) {
	got, err := CalcAnnuity(10000000, 12, 1e-12)
	if err != nil {
		t.Fatal(err)
	}
	if got.Monthly != 833333 {
		t.Fatalf("monthly = %d", got.Monthly)
	}
}

func TestJSON(t *testing.T) {
	b, err := json.Marshal(struct {
		A Kopecks `json:"a"`
	}{120000000})
	if err != nil || string(b) != `{"a":"120000000"}` {
		t.Fatalf("marshal: %s %v", b, err)
	}
	var v struct {
		A Kopecks `json:"a"`
	}
	if err := json.Unmarshal([]byte(`{"a":"6107496"}`), &v); err != nil || v.A != 6107496 {
		t.Fatalf("unmarshal: %v %v", v, err)
	}
	if err := json.Unmarshal([]byte(`{"a":6107496}`), &v); err == nil {
		t.Fatal("number must be rejected")
	}
	if s := Kopecks(6107496).String(); s != "61074.96" {
		t.Fatalf("string = %s", s)
	}
}
