package legal

import "testing"

func TestPrivacyDocumentIsValid(t *testing.T) {
	doc, err := Privacy()
	if err != nil {
		t.Fatal(err)
	}
	if doc.Type != TypePrivacy || doc.Version == "" || doc.EffectiveFrom == "" {
		t.Fatalf("неполный документ: %+v", doc)
	}
	for _, s := range doc.Sections {
		if s.Title == "" || len(s.Blocks) == 0 {
			t.Fatalf("пустой раздел: %+v", s)
		}
		for _, b := range s.Blocks {
			switch b.Type {
			case "paragraph":
				if b.Text == "" {
					t.Fatalf("пустой абзац в разделе %q", s.Title)
				}
			case "list":
				if len(b.Items) == 0 {
					t.Fatalf("пустой список в разделе %q", s.Title)
				}
			default:
				t.Fatalf("неизвестный тип блока %q", b.Type)
			}
		}
	}
}
