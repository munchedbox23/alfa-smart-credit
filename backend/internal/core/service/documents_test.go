package service_test

import (
	"bytes"
	"image"
	"image/png"
	"strings"
	"testing"

	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/domain"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/core/service"
	"github.com/munchedbox23/alfa-smart-credit/backend/internal/seed"
)

var pdfBytes = []byte("%PDF-1.4\n1 0 obj<</Type/Catalog>>endobj\ntrailer<</Root 1 0 R>>\n%%EOF")

func pngBytes(t *testing.T, w, h int) []byte {
	t.Helper()
	var buf bytes.Buffer
	if err := png.Encode(&buf, image.NewGray(image.Rect(0, 0, w, h))); err != nil {
		t.Fatal(err)
	}
	return buf.Bytes()
}

func TestDossierUploadRulesAndAccess(t *testing.T) {
	e := newEnv(t)
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	client, signer, outsider := e.client(seed.UserVertikal), e.client(seed.UserVertikalSigner), e.client(seed.UserMayak)
	staff := e.client(seed.UserManager1)

	doc, err := e.svc.UploadDocument(e.ctx, client, v.ID, "Налоговая декларация", service.Upload{FileName: `C:\fakepath\декларация 2025.pdf`, Data: pdfBytes})
	if err != nil || doc.ContentType != "application/pdf" || doc.FileName != "декларация 2025.pdf" || doc.Title != "Налоговая декларация" || !doc.Mine {
		t.Fatalf("doc = %+v %v", doc, err)
	}
	if _, err := e.svc.UploadDocument(e.ctx, outsider, v.ID, "x", service.Upload{FileName: "a.pdf", Data: pdfBytes}); err == nil || !isNotFound(err) {
		t.Fatalf("чужая компания не может приложить документ: %v", err)
	}
	if _, err := e.svc.UploadDocument(e.ctx, staff, v.ID, "x", service.Upload{FileName: "a.pdf", Data: pdfBytes}); err == nil {
		t.Fatal("сотрудник банка не прикладывает документы клиента")
	}

	cases := map[string]service.Upload{
		"пустой файл":          {FileName: "a.pdf", Data: nil},
		"не PDF и не картинка": {FileName: "a.pdf", Data: []byte("MZ\x90\x00 исполняемый файл")},
		"PDF с JavaScript":     {FileName: "a.pdf", Data: append(append([]byte{}, pdfBytes...), []byte("\n/JavaScript (app.alert(1))")...)},
		"слишком большой":      {FileName: "a.pdf", Data: append([]byte("%PDF-"), make([]byte, service.MaxDocumentBytes)...)},
		"битая картинка":       {FileName: "a.png", Data: []byte("\x89PNG\r\n\x1a\nнепонятно")},
		"расширение не решает": {FileName: "photo.pdf", Data: []byte("GIF89a")},
	}
	for name, up := range cases {
		if _, err := e.svc.UploadDocument(e.ctx, client, v.ID, "x", up); err == nil {
			t.Errorf("%s: файл должен быть отклонён", name)
		} else if de, ok := domain.AsError(err); !ok || de.Code != "validation_failed" {
			t.Errorf("%s: %v", name, err)
		}
	}
	img, err := e.svc.UploadDocument(e.ctx, signer, v.ID, "", service.Upload{FileName: "скан.png", Data: pngBytes(t, 20, 10)})
	if err != nil || img.ContentType != "image/png" || img.Title != "скан.png" {
		t.Fatalf("img = %+v %v", img, err)
	}

	list, err := e.svc.Documents(e.ctx, staff, v.ID)
	if err != nil || len(list) != 2 {
		t.Fatalf("сотрудник банка видит документы: %+v %v", list, err)
	}
	if _, err := e.svc.Documents(e.ctx, outsider, v.ID); err == nil || !isNotFound(err) {
		t.Fatalf("чужая компания не видит документы: %v", err)
	}
	content, err := e.svc.DocumentContent(e.ctx, staff, v.ID, doc.ID)
	if err != nil || !bytes.Equal(content.Data, pdfBytes) || content.ContentType != "application/pdf" {
		t.Fatalf("content = %+v %v", content, err)
	}
	if _, err := e.svc.DocumentContent(e.ctx, outsider, v.ID, doc.ID); err == nil || !isNotFound(err) {
		t.Fatalf("чужая компания не скачивает файл: %v", err)
	}
	if _, err := e.svc.DocumentContent(e.ctx, client, "00000000-0000-4000-8000-0000000000aa", doc.ID); err == nil {
		t.Fatal("документ нельзя получить через чужую заявку")
	}

	if err := e.svc.DeleteDocument(e.ctx, signer, v.ID, doc.ID); err == nil {
		t.Fatal("удалить может только тот, кто приложил")
	}
	if err := e.svc.DeleteDocument(e.ctx, client, v.ID, doc.ID); err != nil {
		t.Fatal(err)
	}
	if list, _ = e.svc.Documents(e.ctx, client, v.ID); len(list) != 1 {
		t.Fatalf("после удаления: %+v", list)
	}
	notes, _ := e.svc.ListNotifications(e.ctx, e.client(seed.UserManager2), 0, 10)
	found := false
	for _, n := range notes.Items {
		found = found || n.Kind == service.NotifDocument
	}
	if !found {
		t.Fatalf("сотрудники банка должны узнать о документе: %+v", notes.Items)
	}
}

func TestDossierLimitsAndClosedApplications(t *testing.T) {
	e := newEnv(t)
	a := e.client(seed.UserMayakAccountant)
	draft := e.draft(a, seed.ProdCreditUnsecured, baseForm(1_200_000, 24))
	for i := 0; i < 10; i++ {
		if _, err := e.svc.UploadDocument(e.ctx, a, draft.ID, "Документ", service.Upload{FileName: "a.pdf", Data: pdfBytes}); err != nil {
			t.Fatalf("документ %d: %v", i, err)
		}
	}
	if _, err := e.svc.UploadDocument(e.ctx, a, draft.ID, "Ещё", service.Upload{FileName: "a.pdf", Data: pdfBytes}); err == nil {
		t.Fatal("больше десяти документов недопустимо")
	} else {
		assertCode(t, err, "too_many_documents")
	}
	long := strings.Repeat("я", 81)
	if _, err := e.svc.UploadDocument(e.ctx, a, draft.ID, long, service.Upload{FileName: "a.pdf", Data: pdfBytes}); err == nil {
		t.Fatal("слишком длинное название")
	}

	rep := e.client(seed.UserMayak)
	done := e.submit(rep, e.draft(rep, seed.ProdCreditUnsecured, baseForm(1_200_000, 24)), "k")
	e.work()
	if _, err := e.svc.UploadDocument(e.ctx, rep, done.ID, "Позже", service.Upload{FileName: "a.pdf", Data: pdfBytes}); err == nil {
		t.Fatal("в одобренную заявку документы не принимаются")
	} else {
		assertCode(t, err, "documents_closed")
	}
}

func TestChatAttachments(t *testing.T) {
	e := newEnv(t)
	v := e.manualApp(seed.UserVertikal, seed.ProdCreditUnsecured, baseForm(10_000_000, 36))
	client, manager := e.client(seed.UserVertikal), e.client(seed.UserManager1)
	e.claim(manager, v.ID)

	if _, err := e.svc.PostMessage(e.ctx, client, v.ID, "", nil); err == nil {
		t.Fatal("пустое сообщение без файла")
	}
	files := []service.Upload{{FileName: "выписка.pdf", Data: pdfBytes}, {FileName: "договор.png", Data: pngBytes(t, 8, 8)}}
	msg, err := e.svc.PostMessage(e.ctx, client, v.ID, "Выписки во вложении", files)
	if err != nil || len(msg.Attachments) != 2 || msg.Attachments[0].FileName != "выписка.pdf" {
		t.Fatalf("msg = %+v %v", msg, err)
	}
	if _, err := e.svc.PostMessage(e.ctx, client, v.ID, "", append(files, files...)); err == nil {
		t.Fatal("не больше трёх файлов в сообщении")
	}
	if _, err := e.svc.PostMessage(e.ctx, client, v.ID, "plain", []service.Upload{{FileName: "x.exe", Data: []byte("MZ")}}); err == nil {
		t.Fatal("недопустимый тип во вложении")
	}
	if conv, _ := e.svc.Conversation(e.ctx, manager, v.ID); len(conv.Items) != 1 {
		t.Fatalf("неудачная отправка не должна оставлять сообщение: %+v", conv.Items)
	}

	only, err := e.svc.PostMessage(e.ctx, manager, v.ID, "", []service.Upload{{FileName: "образец.pdf", Data: pdfBytes}})
	if err != nil || only.Text != "" || len(only.Attachments) != 1 || only.Attachments[0].Side != domain.AuthorStaff {
		t.Fatalf("сотрудник присылает файл без текста: %+v %v", only, err)
	}
	conv, _ := e.svc.Conversation(e.ctx, client, v.ID)
	if len(conv.Items) != 2 || len(conv.Items[0].Attachments) != 2 || len(conv.Items[1].Attachments) != 1 {
		t.Fatalf("вложения в переписке: %+v", conv.Items)
	}
	docs, _ := e.svc.Documents(e.ctx, client, v.ID)
	if len(docs) != 0 {
		t.Fatalf("вложения переписки не смешиваются с документами заявки: %+v", docs)
	}
	if _, err := e.svc.DocumentContent(e.ctx, manager, v.ID, msg.Attachments[0].ID); err != nil {
		t.Fatalf("вложение доступно банку: %v", err)
	}
	if err := e.svc.DeleteDocument(e.ctx, client, v.ID, msg.Attachments[0].ID); err == nil {
		t.Fatal("вложение сообщения удалить нельзя")
	}
	n, _ := e.svc.ListNotifications(e.ctx, client, 0, 10)
	if n.Items[0].Kind != service.NotifBankMessage || !strings.Contains(n.Items[0].Body, "файлов: 1") {
		t.Fatalf("уведомление: %+v", n.Items[0])
	}
}
