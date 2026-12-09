package services

import (
	"testing"
	"time"

	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/repositories"

	"github.com/google/uuid"
)

func TestRecurrenceRules(t *testing.T) {
	for in, want := range map[string]string{
		"daily":          "daily",
		" weekly:5,1,3 ": "weekly:1,3,5",
		"weekly:3,3":     "weekly:3",
		"monthly:31":     "monthly:31",
		"":               "",
	} {
		got, err := normalizeRecurrence(in)
		if err != nil || got != want {
			t.Fatalf("normalize %q = %q, %v; want %q", in, got, err, want)
		}
	}
	for _, bad := range []string{"hourly", "daily:2", "weekly:", "weekly:0", "weekly:8", "monthly:0", "monthly:32", "monthly"} {
		if _, err := normalizeRecurrence(bad); err == nil {
			t.Fatalf("accepted %q", bad)
		}
	}
	cases := []struct{ rule, due, today, want string }{
		{"daily", "2026-12-09", "2026-12-09", "2026-12-10"},
		// terlambat: kejadian berikutnya tidak lebih awal dari hari ini
		{"daily", "2026-12-01", "2026-12-09", "2026-12-09"},
		// Rabu 9 Des → Senin/Rabu/Jumat → Jumat 11
		{"weekly:1,3,5", "2026-12-09", "2026-12-09", "2026-12-11"},
		// Jumat 11 → Senin 14
		{"weekly:1,3,5", "2026-12-11", "2026-12-09", "2026-12-14"},
		{"weekly:3", "2026-12-09", "2026-12-09", "2026-12-16"},
		{"monthly:31", "2027-01-31", "2027-01-31", "2027-02-28"},
		{"monthly:31", "2027-02-28", "2027-02-28", "2027-03-31"},
		{"monthly:15", "2026-12-15", "2027-02-20", "2027-03-15"},
	}
	for _, c := range cases {
		got, err := nextDueDate(c.rule, c.due, c.today)
		if err != nil || got != c.want {
			t.Fatalf("next(%s, %s, today %s) = %s, %v; want %s", c.rule, c.due, c.today, got, err, c.want)
		}
	}
	for rule, want := range map[string]string{"daily": "2026-12-09", "weekly:3": "2026-12-09", "weekly:5": "2026-12-11", "monthly:1": "2027-01-01"} {
		if got, _ := firstDueDate(rule, "2026-12-09"); got != want {
			t.Fatalf("first(%s) = %s want %s", rule, got, want)
		}
	}
}

func TestTaskRecurrenceApprovalAndRoles(t *testing.T) {
	db := financeDB(t)
	if err := db.Exec("ALTER TABLE family_members ADD COLUMN deleted_at timestamptz").Error; err != nil {
		t.Fatal(err)
	}
	if err := db.AutoMigrate(&models.Task{}); err != nil {
		t.Fatal(err)
	}
	if err := db.Exec("CREATE TABLE families (id uuid PRIMARY KEY, task_approval boolean NOT NULL DEFAULT true, created_at timestamptz, updated_at timestamptz, deleted_at timestamptz)").Error; err != nil {
		t.Fatal(err)
	}
	family, parent, kid, sibling := uuid.New(), uuid.New(), uuid.New(), uuid.New()
	if err := db.Exec("INSERT INTO families(id) VALUES (?)", family).Error; err != nil {
		t.Fatal(err)
	}
	if err := db.Exec("INSERT INTO family_members(id,family_id,name) VALUES (?,?,?),(?,?,?),(?,?,?)", parent, family, "Ibu", kid, family, "Aruna", sibling, family, "Bima").Error; err != nil {
		t.Fatal(err)
	}
	svc := NewTaskService(repositories.NewTaskRepository(db))
	svc.now = func() time.Time { return time.Date(2026, 12, 9, 3, 0, 0, 0, time.UTC) } // Rabu 10:00 WIB
	adult := TaskActor{MemberID: parent, Role: "admin"}
	child := TaskActor{MemberID: kid, Role: "child"}

	// Tugas berulang tanpa tanggal mulai hari ini; aturan dinormalkan.
	daily, err := svc.Create(CreateTaskRequest{Title: "Cuci piring", Points: 10, AssignedTo: &kid, RecurrenceRule: "daily"}, family, parent)
	if err != nil || daily.DueDate == nil || *daily.DueDate != "2026-12-09" || !daily.IsRecurring {
		t.Fatalf("recurring create: %+v %v", daily, err)
	}
	if _, err := svc.Create(CreateTaskRequest{Title: "x", RecurrenceRule: "weekly:9"}, family, parent); err == nil {
		t.Fatal("invalid rule accepted")
	}

	// Anak tidak boleh menyelesaikan tugas saudaranya.
	other, _ := svc.Create(CreateTaskRequest{Title: "Rapikan kamar Bima", AssignedTo: &sibling, Points: 5}, family, parent)
	if _, err := svc.Complete(other.ID, family, child); err != ErrTaskForbidden {
		t.Fatalf("child completed sibling task: %v", err)
	}
	if _, err := svc.Complete(other.ID, family, TaskActor{MemberID: kid, Role: "view_only"}); err != ErrTaskForbidden {
		t.Fatalf("view_only completed task: %v", err)
	}

	// Anak menyelesaikan tugasnya: menunggu dicek, poin belum dihitung, kejadian besok dibuat.
	done, err := svc.Complete(daily.ID, family, child)
	if err != nil || !done.NeedsApproval || done.NextTaskID == nil {
		t.Fatalf("child complete: %+v %v", done, err)
	}
	rows, _ := svc.GetLeaderboard(family)
	if len(rows) != 0 {
		t.Fatalf("unapproved points counted: %+v", rows)
	}
	all, _ := svc.GetTasks(GetTasksRequest{}, family)
	var next *models.Task
	for i := range all {
		if all[i].ID == *done.NextTaskID {
			next = &all[i]
		}
	}
	if next == nil || dateOnly(*next.DueDate) != "2026-12-10" || next.Status != models.TaskStatusPending || *next.AssignedTo != kid || next.Points != 10 {
		t.Fatalf("next occurrence wrong: %+v", next)
	}

	// Membuka lalu menyelesaikan ulang tidak menggandakan kejadian berikutnya.
	if _, err := svc.Reopen(daily.ID, family, child); err != nil {
		t.Fatal(err)
	}
	again, err := svc.Complete(daily.ID, family, child)
	if err != nil || *again.NextTaskID != *done.NextTaskID {
		t.Fatalf("duplicate spawn: %+v %v", again, err)
	}
	var count int64
	db.Model(&models.Task{}).Where("family_id = ? AND title = ?", family, "Cuci piring").Count(&count)
	if count != 2 {
		t.Fatalf("expected 2 occurrences, got %d", count)
	}

	// Orang tua menyetujui → poin masuk.
	if _, err := svc.Approve(daily.ID, family); err != nil {
		t.Fatal(err)
	}
	rows, _ = svc.GetLeaderboard(family)
	if len(rows) != 1 || rows[0].TotalPoints != 10 {
		t.Fatalf("approved points missing: %+v", rows)
	}

	// Persetujuan dimatikan: tugas anak langsung dihitung. Tugas belum dibagikan diambil anak.
	if _, err := svc.UpdateSettings(family, TaskSettings{Approval: false}); err != nil {
		t.Fatal(err)
	}
	free, _ := svc.Create(CreateTaskRequest{Title: "Siram tanaman", Points: 5}, family, parent)
	free, err = svc.Complete(free.ID, family, child)
	if err != nil || free.NeedsApproval || free.AssignedTo == nil || *free.AssignedTo != kid {
		t.Fatalf("approval off / claim: %+v %v", free, err)
	}
	if s, _ := svc.Settings(family); s.Approval {
		t.Fatal("settings not saved")
	}

	// Orang tua menolak hasil anak = buka kembali; status menunggu hilang.
	if _, err := svc.UpdateSettings(family, TaskSettings{Approval: true}); err != nil {
		t.Fatal(err)
	}
	if _, err := svc.Reopen(next.ID, family, adult); err != nil {
		t.Fatal(err)
	}
	pending, _ := svc.Complete(next.ID, family, child)
	rejected, err := svc.Reopen(pending.ID, family, adult)
	if err != nil || rejected.NeedsApproval || rejected.Status != models.TaskStatusPending || rejected.CompletedAt != nil {
		t.Fatalf("reject: %+v %v", rejected, err)
	}

	// Mematikan pengulangan lewat update.
	off := false
	edited, err := svc.Update(rejected.ID, UpdateTaskRequest{IsRecurring: &off}, family)
	if err != nil || edited.IsRecurring || edited.RecurrenceRule != "" {
		t.Fatalf("disable recurrence: %+v %v", edited, err)
	}

	// Pengingat: tugas terlambat dan hari ini, belum selesai.
	late, tomorrow := "2026-12-07", "2026-12-10"
	lateTask, _ := svc.Create(CreateTaskRequest{Title: "Buang sampah", DueDate: &late}, family, parent)
	svc.Create(CreateTaskRequest{Title: "Besok", DueDate: &tomorrow}, family, parent)
	due, err := svc.DueForReminder(family, svc.now())
	if err != nil || len(due) != 1 || due[0].ID != lateTask.ID {
		t.Fatalf("reminder list: %+v %v", due, err)
	}
	if _, err := svc.Complete(uuid.New(), family, adult); err != ErrTaskNotFound {
		t.Fatalf("missing task: %v", err)
	}
}
