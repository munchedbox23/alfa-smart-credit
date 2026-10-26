package docgen

import (
	"bytes"
	_ "embed"
	"fmt"
	"strings"
	"time"

	"github.com/go-pdf/fpdf"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/money"
)

//go:embed fonts/DejaVuSans.ttf
var fontRegular []byte

//go:embed fonts/DejaVuSans-Bold.ttf
var fontBold []byte

const (
	family      = "dejavu"
	pageMargin  = 18.0
	disclaimer  = "Документ сформирован в учебном прототипе, не является офертой и не имеет юридической силы."
	brandRed    = 0xEF
	lineHeight  = 5.6
	contentFont = 10.0
)

type Document struct {
	Number     int64
	Company    string
	INN        string
	Product    string
	Amount     money.Kopecks
	Months     int
	Rate       float64
	Payment    *money.Kopecks
	Created    time.Time
	Changed    string
	Annuity    bool
	Signer     string
	SignedAt   *time.Time
	Position   string
	AcceptedAt *time.Time
}

func newPDF(title string) *fpdf.Fpdf {
	pdf := fpdf.New("P", "mm", "A4", "")
	pdf.SetMargins(pageMargin, pageMargin, pageMargin)
	pdf.SetAutoPageBreak(true, 20)
	pdf.AddUTF8FontFromBytes(family, "", fontRegular)
	pdf.AddUTF8FontFromBytes(family, "B", fontBold)
	pdf.SetTitle(title, true)
	pdf.SetCreator("Умный кредитный кабинет (прототип)", true)
	pdf.SetFooterFunc(func() {
		pdf.SetY(-14)
		pdf.SetFont(family, "", 7.5)
		pdf.SetTextColor(120, 122, 134)
		pdf.CellFormat(0, 4, disclaimer, "", 0, "L", false, 0, "")
		pdf.CellFormat(0, 4, fmt.Sprintf("стр. %d", pdf.PageNo()), "", 0, "R", false, 0, "")
	})
	pdf.AddPage()
	header(pdf)

	return pdf
}

func header(pdf *fpdf.Fpdf) {
	pdf.SetFont(family, "B", 26)
	pdf.SetTextColor(brandRed, 0x31, 0x24)
	pdf.CellFormat(11, 11, "А", "", 0, "L", false, 0, "")
	pdf.SetFont(family, "B", 12)
	pdf.SetTextColor(32, 32, 34)
	x, y := pdf.GetXY()
	pdf.SetXY(x, y+1)
	pdf.CellFormat(0, 5, "Альфа · Бизнес", "", 1, "L", false, 0, "")
	pdf.SetX(pageMargin + 11)
	pdf.SetFont(family, "", 8.5)
	pdf.SetTextColor(116, 118, 124)
	pdf.CellFormat(0, 4, "Кредитный кабинет · прототип", "", 1, "L", false, 0, "")
	pdf.SetDrawColor(brandRed, 0x31, 0x24)
	pdf.SetLineWidth(0.6)
	pdf.Line(pageMargin, pdf.GetY()+3, 210-pageMargin, pdf.GetY()+3)
	pdf.Ln(9)
	pdf.SetTextColor(32, 32, 34)
}

func title(pdf *fpdf.Fpdf, text, sub string) {
	pdf.SetFont(family, "B", 17)
	pdf.MultiCell(0, 8, text, "", "L", false)
	if sub != "" {
		pdf.SetFont(family, "", 10)
		pdf.SetTextColor(116, 118, 124)
		pdf.MultiCell(0, lineHeight, sub, "", "L", false)
		pdf.SetTextColor(32, 32, 34)
	}
	pdf.Ln(4)
}

func section(pdf *fpdf.Fpdf, text string) {
	pdf.Ln(2)
	pdf.SetFont(family, "B", 11.5)
	pdf.MultiCell(0, 6.4, text, "", "L", false)
	pdf.Ln(1)
}

func paragraph(pdf *fpdf.Fpdf, text string) {
	pdf.SetFont(family, "", contentFont)
	pdf.MultiCell(0, lineHeight, text, "", "L", false)
	pdf.Ln(1.5)
}

func rows(pdf *fpdf.Fpdf, pairs [][2]string) {
	pdf.SetDrawColor(225, 226, 233)
	pdf.SetLineWidth(0.2)
	for _, p := range pairs {
		pdf.SetFont(family, "", contentFont)
		pdf.SetTextColor(116, 118, 124)
		pdf.CellFormat(62, 7, p[0], "B", 0, "L", false, 0, "")
		pdf.SetTextColor(32, 32, 34)
		pdf.SetFont(family, "B", contentFont)
		pdf.CellFormat(0, 7, p[1], "B", 1, "L", false, 0, "")
	}
	pdf.Ln(2)
}

func output(pdf *fpdf.Fpdf) ([]byte, error) {
	var buf bytes.Buffer
	if err := pdf.Output(&buf); err != nil {
		return nil, err
	}

	return buf.Bytes(), nil
}

func (d Document) termRows() [][2]string {
	pairs := [][2]string{
		{"Заявка", fmt.Sprintf("№ %d", d.Number)},
		{"Заёмщик", d.Company + ", ИНН " + d.INN},
		{"Продукт", d.Product},
		{"Сумма", Rubles(d.Amount)},
		{"Срок", Months(d.Months)},
		{"Процентная ставка", Rate(d.Rate) + " годовых"},
	}
	if d.Payment != nil {
		pairs = append(pairs, [2]string{"Ежемесячный платёж", Rubles(*d.Payment)})
	}

	return pairs
}

// Offer — индивидуальные условия, как их видит клиент перед принятием.
func Offer(d Document) ([]byte, error) {
	pdf := newPDF("Индивидуальные условия")
	title(pdf, "Индивидуальные условия", "Предложение банка по заявке № "+fmt.Sprint(d.Number)+" от "+LongDate(d.Created))
	rows(pdf, d.termRows())
	if d.Annuity && d.Payment != nil {
		if s, err := BuildSchedule(d.Amount, d.Months, d.Rate, d.Created); err == nil {
			rows(pdf, [][2]string{
				{"Общая сумма платежей", Rubles(s.Total)},
				{"Переплата", Rubles(s.Total - d.Amount)},
			})
		}
	}
	if d.Changed != "" {
		section(pdf, "Почему условия отличаются от запроса")
		paragraph(pdf, d.Changed)
	}
	section(pdf, "Что дальше")
	paragraph(pdf, "Проверьте условия и примите предложение в кабинете. После принятия подписант компании подписывает договор, а выдача моделируется на расчётный счёт.")
	section(pdf, "Важно")
	paragraph(pdf, "Все данные в прототипе синтетические. Одобрение заявки не означает заключение договора или выдачу денег.")

	return output(pdf)
}

// Contract — проект кредитного договора с блоком подписи.
func Contract(d Document) ([]byte, error) {
	pdf := newPDF("Кредитный договор")
	title(pdf, fmt.Sprintf("Кредитный договор № %d", d.Number), "Проект · "+LongDate(d.Created))
	paragraph(pdf, fmt.Sprintf("АО «Альфа-Банк» (учебный прототип), далее — Банк, и %s (ИНН %s), далее — Заёмщик, заключили настоящий договор о нижеследующем.", d.Company, d.INN))
	section(pdf, "1. Предмет договора")
	paragraph(pdf, fmt.Sprintf("Банк предоставляет Заёмщику по продукту «%s» сумму %s сроком на %s, а Заёмщик обязуется вернуть её и уплатить проценты по ставке %s годовых.",
		d.Product, Rubles(d.Amount), Months(d.Months), Rate(d.Rate)))
	section(pdf, "2. Порядок расчётов")
	if d.Annuity && d.Payment != nil {
		paragraph(pdf, fmt.Sprintf("Заёмщик погашает задолженность равными ежемесячными платежами по %s. Даты и разбивка платежей указаны в приложении «График платежей». Последний платёж корректируется до полного погашения.", Rubles(*d.Payment)))
	} else {
		paragraph(pdf, "Проценты начисляются на фактически использованную часть лимита. Универсальный график платежей для такого продукта не формируется.")
	}
	section(pdf, "3. Права и обязанности сторон")
	paragraph(pdf, "Заёмщик использует средства в целях, указанных в заявке, и сообщает Банку об ухудшении финансового положения. Банк вправе запросить подтверждающие сведения. Досрочное погашение допускается без штрафов.")
	section(pdf, "4. Ответственность")
	paragraph(pdf, "За просрочку платежа Заёмщик уплачивает неустойку, размер которой в прототипе не рассчитывается.")
	section(pdf, "5. Заключительные положения")
	paragraph(pdf, "Договор подписывается уполномоченным лицом Заёмщика в кабинете. Действия в кабинете моделируют электронную подпись и не имеют юридической силы.")

	pdf.Ln(6)
	pdf.SetFont(family, "B", 11)
	pdf.CellFormat(0, 7, "Подписи сторон", "", 1, "L", false, 0, "")
	pdf.SetFont(family, "", contentFont)
	pdf.CellFormat(88, 7, "Банк: АО «Альфа-Банк» (прототип)", "", 0, "L", false, 0, "")
	switch {
	case d.SignedAt != nil:
		pdf.MultiCell(0, 7, fmt.Sprintf("Заёмщик: %s, %s\nПодписано в кабинете %s", d.Signer, strings.ToLower(d.Position), LongDate(*d.SignedAt)), "", "L", false)
	case d.AcceptedAt != nil:
		pdf.MultiCell(0, 7, "Заёмщик: условия приняты "+LongDate(*d.AcceptedAt)+"\nОжидает подписи уполномоченного лица", "", "L", false)
	default:
		pdf.MultiCell(0, 7, "Заёмщик: договор ещё не подписан", "", "L", false)
	}

	return output(pdf)
}

// SchedulePDF — приложение «График платежей».
func SchedulePDF(d Document, s Schedule) ([]byte, error) {
	pdf := newPDF("График платежей")
	title(pdf, "График платежей", fmt.Sprintf("К договору № %d · %s · %s на %s под %s", d.Number, d.Company, Rubles(d.Amount), Months(d.Months), Rate(d.Rate)))
	widths := []float64{12, 26, 34, 34, 34, 34}
	heads := []string{"№", "Дата", "Платёж", "Основной долг", "Проценты", "Остаток"}
	pdf.SetFont(family, "B", 9)
	pdf.SetFillColor(240, 241, 247)
	for i, h := range heads {
		align := "R"
		if i < 2 {
			align = "C"
		}
		pdf.CellFormat(widths[i], 7.5, h, "B", 0, align, true, 0, "")
	}
	pdf.Ln(-1)
	pdf.SetFont(family, "", 8.8)
	for _, r := range s.Rows {
		if pdf.GetY() > 270 {
			pdf.AddPage()
			header(pdf)
			pdf.SetFont(family, "B", 9)
			for i, h := range heads {
				align := "R"
				if i < 2 {
					align = "C"
				}
				pdf.CellFormat(widths[i], 7.5, h, "B", 0, align, true, 0, "")
			}
			pdf.Ln(-1)
			pdf.SetFont(family, "", 8.8)
		}
		cells := []string{fmt.Sprint(r.Number), ShortDate(r.Date), Rubles(r.Payment), Rubles(r.Principal), Rubles(r.Interest), Rubles(r.Balance)}
		for i, c := range cells {
			align := "R"
			if i < 2 {
				align = "C"
			}
			pdf.CellFormat(widths[i], 6.6, c, "", 0, align, false, 0, "")
		}
		pdf.Ln(-1)
	}
	pdf.Ln(3)
	pdf.SetFont(family, "B", 10)
	pdf.CellFormat(0, 6.5, "Итого платежей: "+Rubles(s.Total)+" · проценты: "+Rubles(s.TotalInterest), "T", 1, "L", false, 0, "")

	return output(pdf)
}

// ScheduleCSV — график для Excel: разделитель «;», запятая в дробной части, BOM для кириллицы.
func ScheduleCSV(s Schedule) []byte {
	money2 := func(k money.Kopecks) string {
		return strings.ReplaceAll(fmt.Sprintf("%d.%02d", int64(k)/100, int64(k)%100), ".", ",")
	}
	var b strings.Builder
	b.WriteString("\ufeffНомер;Дата;Платёж;Основной долг;Проценты;Остаток\r\n")
	for _, r := range s.Rows {
		fmt.Fprintf(&b, "%d;%s;%s;%s;%s;%s\r\n", r.Number, ShortDate(r.Date), money2(r.Payment), money2(r.Principal), money2(r.Interest), money2(r.Balance))
	}
	fmt.Fprintf(&b, ";Итого;%s;;%s;\r\n", money2(s.Total), money2(s.TotalInterest))

	return []byte(b.String())
}
