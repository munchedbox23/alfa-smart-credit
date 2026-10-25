package legal

import (
	_ "embed"
	"encoding/json"
	"fmt"
	"sync"
)

const TypePrivacy = "privacy"

type Block struct {
	Type  string   `json:"type"`
	Text  string   `json:"text,omitempty"`
	Items []string `json:"items,omitempty"`
}

type Section struct {
	Title  string  `json:"title"`
	Blocks []Block `json:"blocks"`
}

type Document struct {
	Type          string    `json:"type"`
	Version       string    `json:"version"`
	Title         string    `json:"title"`
	EffectiveFrom string    `json:"effective_from"`
	Notice        string    `json:"notice,omitempty"`
	Sections      []Section `json:"sections"`
}

//go:embed privacy.json
var privacyJSON []byte

var (
	privacyOnce sync.Once
	privacyDoc  Document
	privacyErr  error
)

func Privacy() (Document, error) {
	privacyOnce.Do(func() {
		if err := json.Unmarshal(privacyJSON, &privacyDoc); err != nil {
			privacyErr = fmt.Errorf("legal: privacy.json: %w", err)
			return
		}
		if privacyDoc.Type != TypePrivacy || privacyDoc.Version == "" || len(privacyDoc.Sections) == 0 {
			privacyErr = fmt.Errorf("legal: privacy.json: нет типа, версии или разделов")
		}
	})
	return privacyDoc, privacyErr
}
