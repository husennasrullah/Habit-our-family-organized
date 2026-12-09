package services

import (
	"errors"
	"testing"
	"time"

	"github.com/google/uuid"
	"keluarga-app/backend/internal/repositories"
)

func d(s string) time.Time { t, _ := parseBillDate(s); return t }

func TestNextBillDueKeepsAnchorDay(t *testing.T) {
	due := d("2026-01-31")
	want := []string{"2026-02-28", "2026-03-31", "2026-04-30", "2026-05-31"}
	for _, w := range want {
		due = nextBillDue(due, BillCycleMonthly, 31)
		if got := due.Format("2006-01-02"); got != w {
			t.Fatalf("got %s want %s", got, w)
		}
	}
	if got := nextBillDue(d("2026-12-15"), BillCycleMonthly, 15).Format("2006-01-02"); got != "2027-01-15" {
		t.Fatalf("year rollover: %s", got)
	}
	leap := nextBillDue(d("2028-02-29"), BillCycleYearly, 29)
	if leap.Format("2006-01-02") != "2029-02-28" {
		t.Fatalf("yearly leap: %s", leap.Format("2006-01-02"))
	}
	if got := nextBillDue(d("2031-02-28"), BillCycleYearly, 29).Format("2006-01-02"); got != "2032-02-29" {
		t.Fatalf("anchor restores leap day: %s", got)
	}
}

func TestPreviousBillDueUndoesNext(t *testing.T) {
	for _, c := range []struct {
		date, cycle string
		anchor      int
	}{{"2026-01-31", BillCycleMonthly, 31}, {"2026-03-10", BillCycleMonthly, 10}, {"2028-02-29", BillCycleYearly, 29}, {"2026-12-05", BillCycleMonthly, 5}} {
		start := d(c.date)
		if got := previousBillDue(nextBillDue(start, c.cycle, c.anchor), c.cycle, c.anchor); !got.Equal(start) {
			t.Fatalf("%v: got %s", c, got.Format("2006-01-02"))
		}
	}
}

func TestBillOccurrencesWithinRange(t *testing.T) {
	got := BillOccurrences(d("2026-11-20"), BillCycleMonthly, 20, d("2026-12-01"), d("2027-02-28"))
	var s []string
	for _, x := range got {
		s = append(s, x.Format("2006-01-02"))
	}
	if len(s) != 3 || s[0] != "2026-12-20" || s[2] != "2027-02-20" {
		t.Fatalf("got %v", s)
	}
	if n := len(BillOccurrences(d("2027-03-01"), BillCycleMonthly, 1, d("2026-12-01"), d("2026-12-31"))); n != 0 {
		t.Fatalf("future bill should not show: %d", n)
	}
	yearly := BillOccurrences(d("2027-06-01"), BillCycleYearly, 1, d("2027-01-01"), d("2029-12-31"))
	if len(yearly) != 3 {
		t.Fatalf("yearly: %d", len(yearly))
	}
}

func TestBillValidationRejectsBadInputWithoutTouchingStorage(t *testing.T) {
	svc := NewBillService(nil) // repo nil: validasi harus gagal sebelum menyentuh database
	family, user := uuid.New(), uuid.New()
	seven := 30
	cases := map[string]CreateBillRequest{
		"empty name":    {Name: " ", Amount: 1000, NextDueDate: "2026-12-20"},
		"zero amount":   {Name: "PLN", Amount: 0, NextDueDate: "2026-12-20"},
		"cents":         {Name: "PLN", Amount: 10.001, NextDueDate: "2026-12-20"},
		"bad cycle":     {Name: "PLN", Amount: 1000, Cycle: "weekly", NextDueDate: "2026-12-20"},
		"bad date":      {Name: "PLN", Amount: 1000, NextDueDate: "2026-02-30"},
		"far date":      {Name: "PLN", Amount: 1000, NextDueDate: "2300-01-01"},
		"long reminder": {Name: "PLN", Amount: 1000, NextDueDate: "2026-12-20", ReminderDays: &seven},
	}
	for name, req := range cases {
		if _, err := svc.Create(req, family, user); !errors.Is(err, ErrBillInvalid) {
			t.Errorf("%s: got %v", name, err)
		}
	}
	svc.now = func() time.Time { return time.Date(2026, 12, 9, 10, 0, 0, 0, billLocation) }
	for name, req := range map[string]PayBillRequest{
		"future":    {DueDate: "2026-12-20", Amount: 1000, PaidDate: "2026-12-10"},
		"zero":      {DueDate: "2026-12-20", Amount: 0, PaidDate: "2026-12-09"},
		"bad":       {DueDate: "2026-12-20", Amount: 1000, PaidDate: "kemarin"},
		"no period": {Amount: 1000, PaidDate: "2026-12-09"},
	} {
		if _, err := svc.Pay(uuid.New(), family, user, req); !errors.Is(err, ErrBillInvalid) {
			t.Errorf("pay %s: got %v", name, err)
		}
	}
}

func TestMapBillErrTranslatesRepositoryErrors(t *testing.T) {
	if !errors.Is(mapBillErr(repositories.ErrBillInactive), ErrBillConflict) {
		t.Fatal("inactive should be conflict")
	}
	if !errors.Is(mapBillErr(repositories.ErrBillPaymentNotLatest), ErrBillConflict) {
		t.Fatal("not latest should be conflict")
	}
	if !errors.Is(mapBillErr(errors.New(`duplicate key value violates unique constraint "idx_bill_payment_period"`)), ErrBillConflict) {
		t.Fatal("duplicate period should be conflict")
	}
}

func TestCalendarShowsBillRecurrencesAndOverdue(t *testing.T) {
	family := uuid.New()
	from, to := d("2000-01-01"), d("2000-03-31").Add(24*time.Hour-time.Second)
	row := repositories.CalendarRow{ID: uuid.NewString(), Source: "bill", Title: "PLN", Date: "2000-01-31", Cycle: BillCycleMonthly, AnchorDay: 31}
	events := calendarRowEvents(row, family, from, to)
	if len(events) != 3 {
		t.Fatalf("got %d events", len(events))
	}
	if events[0].Title != "Tagihan · PLN" || events[0].SourceStatus != "overdue" || events[1].SourceStatus != "unpaid" {
		t.Fatalf("unexpected %+v / %+v", events[0], events[1])
	}
	if events[1].StartAt[:10] != "2000-02-29" || events[0].ID == events[1].ID {
		t.Fatalf("occurrence dates/ids wrong: %s", events[1].StartAt)
	}
}
