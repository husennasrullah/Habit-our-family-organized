package services

import (
	"bytes"
	"encoding/json"
	"errors"
	"strings"
	"time"

	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/repositories"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

// ─── DTOs ────────────────────────────────────────────────────────────────────

type CreateTaskRequest struct {
	Title          string            `json:"title"           validate:"required"`
	Description    string            `json:"description"`
	AssignedTo     *uuid.UUID        `json:"assigned_to"`
	Points         int               `json:"points"`
	Status         models.TaskStatus `json:"status"`
	DueDate        *string           `json:"due_date"`
	IsRecurring    bool              `json:"is_recurring"`
	RecurrenceRule string            `json:"recurrence_rule"`
}

type UpdateTaskRequest struct {
	Title          *string              `json:"title"`
	Description    *string              `json:"description"`
	AssignedTo     TaskField[uuid.UUID] `json:"assigned_to"`
	Points         *int                 `json:"points"`
	Status         *models.TaskStatus   `json:"status"`
	DueDate        TaskField[string]    `json:"due_date"`
	IsRecurring    *bool                `json:"is_recurring"`
	RecurrenceRule *string              `json:"recurrence_rule"`
}

// TaskActor adalah anggota yang melakukan aksi; perannya membatasi apa yang boleh.
type TaskActor struct {
	MemberID uuid.UUID
	Role     string
}

func (a TaskActor) adult() bool { return a.Role == "admin" || a.Role == "member" }

var (
	// ErrTaskForbidden: aksi tidak diizinkan untuk peran ini.
	ErrTaskForbidden = errors.New("kamu hanya bisa menandai tugas milikmu sendiri")
	// ErrTaskNotFound: tugas tidak ada di keluarga ini.
	ErrTaskNotFound = errors.New("tugas tidak ditemukan")
)

type GetTasksRequest struct {
	AssignedTo string `query:"assigned_to"`
	Status     string `query:"status"`
	DueDate    string `query:"due_date"`
}

// ─── Service ─────────────────────────────────────────────────────────────────

type TaskService struct {
	taskRepo *repositories.TaskRepository
	now      func() time.Time
}

func NewTaskService(taskRepo *repositories.TaskRepository) *TaskService {
	return &TaskService{taskRepo: taskRepo, now: time.Now}
}

// TaskField distinguishes omitted update fields from explicit null (clear).
type TaskField[T any] struct {
	Present bool
	Value   *T
}

func (f *TaskField[T]) UnmarshalJSON(data []byte) error {
	f.Present = true
	if bytes.Equal(bytes.TrimSpace(data), []byte("null")) {
		f.Value = nil
		return nil
	}
	return json.Unmarshal(data, &f.Value)
}
func validTask(task *models.Task) error {
	task.Title = strings.TrimSpace(task.Title)
	if task.Title == "" {
		return errors.New("judul tugas wajib diisi")
	}
	if task.Points < 0 || task.Points > 1000 {
		return errors.New("poin harus berupa bilangan bulat antara 0 dan 1000")
	}
	switch task.Status {
	case models.TaskStatusPending, models.TaskStatusInProgress, models.TaskStatusDone:
	default:
		return errors.New("status tugas tidak valid")
	}
	if task.DueDate != nil && !validDate(*task.DueDate) {
		return errors.New("tanggal tenggat tidak valid")
	}
	rule, err := normalizeRecurrence(task.RecurrenceRule)
	if err != nil {
		return err
	}
	task.RecurrenceRule = rule
	task.IsRecurring = rule != ""
	if task.IsRecurring && task.DueDate == nil {
		return errors.New("tugas berulang perlu tanggal mulai")
	}
	return nil
}

// recurringStart mengisi tenggat awal tugas berulang yang dibuat tanpa tanggal.
func recurringStart(task *models.Task, now time.Time) {
	if task.DueDate != nil || strings.TrimSpace(task.RecurrenceRule) == "" {
		return
	}
	if due, err := firstDueDate(task.RecurrenceRule, taskToday(now)); err == nil {
		task.DueDate = &due
	}
}
func taskCompletion(task *models.Task, previous models.TaskStatus, now time.Time) {
	if task.Status != models.TaskStatusDone {
		task.CompletedAt = nil
		task.NeedsApproval = false
		return
	}
	if previous != models.TaskStatusDone {
		task.CompletedAt = &now
	}
}
func (s *TaskService) Create(req CreateTaskRequest, familyID, createdBy uuid.UUID) (*models.Task, error) {
	if req.Status == "" {
		req.Status = models.TaskStatusPending
	}
	task := &models.Task{FamilyID: familyID, CreatedBy: createdBy, AssignedTo: req.AssignedTo, Title: req.Title, Description: req.Description, Points: req.Points, Status: req.Status, DueDate: req.DueDate, IsRecurring: req.IsRecurring, RecurrenceRule: req.RecurrenceRule}
	now := s.now()
	recurringStart(task, now)
	if err := validTask(task); err != nil {
		return nil, err
	}
	if err := s.taskRepo.ValidateAssignee(familyID, task.AssignedTo); err != nil {
		return nil, err
	}
	taskCompletion(task, "", now)
	err := s.taskRepo.Transaction(func(repo *repositories.TaskRepository) error {
		if err := repo.Create(task); err != nil {
			return err
		}
		if task.Status == models.TaskStatusDone {
			return s.spawnNext(repo, task, now)
		}
		return nil
	})
	if err != nil {
		return nil, err
	}
	return task, nil
}

// spawnNext membuat kejadian berikutnya dari tugas berulang yang baru selesai.
// Hanya sekali per tugas: membuka lalu menyelesaikan ulang tidak menggandakannya.
func (s *TaskService) spawnNext(repo *repositories.TaskRepository, task *models.Task, now time.Time) error {
	if !task.IsRecurring || task.NextTaskID != nil || task.DueDate == nil {
		return nil
	}
	due, err := nextDueDate(task.RecurrenceRule, dateOnly(*task.DueDate), taskToday(now))
	if err != nil {
		return nil // aturan lama yang rusak: jangan gagalkan penyelesaian
	}
	next := &models.Task{
		FamilyID:       task.FamilyID,
		CreatedBy:      task.CreatedBy,
		AssignedTo:     task.AssignedTo,
		Title:          task.Title,
		Description:    task.Description,
		Points:         task.Points,
		Status:         models.TaskStatusPending,
		DueDate:        &due,
		IsRecurring:    true,
		RecurrenceRule: task.RecurrenceRule,
	}
	if err := repo.Create(next); err != nil {
		return err
	}
	task.NextTaskID = &next.ID
	return repo.Update(task)
}

func dateOnly(s string) string {
	return strings.Split(s, "T")[0]
}

func (s *TaskService) GetTasks(req GetTasksRequest, familyID uuid.UUID) ([]models.Task, error) {
	opts := repositories.TaskQueryOpts{Status: models.TaskStatus(req.Status), DueDate: req.DueDate}
	if req.Status != "" && req.Status != "pending" && req.Status != "in_progress" && req.Status != "done" {
		return nil, errors.New("status tugas tidak valid")
	}
	if req.DueDate != "" && !validDate(req.DueDate) {
		return nil, errors.New("tanggal tenggat tidak valid")
	}
	if req.AssignedTo != "" {
		id, err := uuid.Parse(req.AssignedTo)
		if err != nil {
			return nil, errors.New("ID anggota tidak valid")
		}
		opts.AssignedTo = &id
	}
	// Tugas selesai lama tidak ikut dimuat agar daftar tidak menumpuk.
	since := s.now().AddDate(0, 0, -30)
	opts.DoneSince = &since
	return s.taskRepo.GetByFamily(familyID, opts)
}

func (s *TaskService) mutate(id, familyID uuid.UUID, fn func(*repositories.TaskRepository, *models.Task) error) (*models.Task, error) {
	task, err := s.taskRepo.Mutate(id, familyID, fn)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrTaskNotFound
	}
	return task, err
}

func (s *TaskService) Update(id uuid.UUID, req UpdateTaskRequest, familyID uuid.UUID) (*models.Task, error) {
	return s.mutate(id, familyID, func(repo *repositories.TaskRepository, task *models.Task) error {
		previous := task.Status
		if req.Title != nil {
			task.Title = *req.Title
		}
		if req.Description != nil {
			task.Description = *req.Description
		}
		if req.AssignedTo.Present {
			task.AssignedTo = req.AssignedTo.Value
		}
		if req.Points != nil {
			task.Points = *req.Points
		}
		if req.Status != nil {
			task.Status = *req.Status
		}
		if req.DueDate.Present {
			task.DueDate = req.DueDate.Value
		} else if task.DueDate != nil {
			date := dateOnly(*task.DueDate)
			task.DueDate = &date
		}
		if req.IsRecurring != nil && !*req.IsRecurring {
			task.RecurrenceRule = ""
		}
		if req.RecurrenceRule != nil {
			task.RecurrenceRule = *req.RecurrenceRule
		}
		now := s.now()
		recurringStart(task, now)
		if err := validTask(task); err != nil {
			return err
		}
		if err := repo.ValidateAssignee(familyID, task.AssignedTo); err != nil {
			return err
		}
		taskCompletion(task, previous, now)
		if err := repo.Update(task); err != nil {
			return err
		}
		if task.Status == models.TaskStatusDone && previous != models.TaskStatusDone {
			return s.spawnNext(repo, task, now)
		}
		return nil
	})
}

// ownTask: anak hanya boleh menyentuh tugas untuknya atau yang belum dibagikan.
func ownTask(task *models.Task, actor TaskActor) bool {
	return task.AssignedTo == nil || *task.AssignedTo == actor.MemberID
}

// Complete is idempotent and shares the same lock as ordinary status edits.
// Anak menyelesaikan tugasnya sendiri; bila keluarga memakai persetujuan,
// tugas menunggu dicek orang tua dan poinnya belum dihitung.
func (s *TaskService) Complete(id, familyID uuid.UUID, actor TaskActor) (*models.Task, error) {
	return s.mutate(id, familyID, func(repo *repositories.TaskRepository, task *models.Task) error {
		if !actor.adult() {
			if actor.Role != "child" || !ownTask(task, actor) {
				return ErrTaskForbidden
			}
		}
		if task.Status == models.TaskStatusDone {
			return nil
		}
		now := s.now()
		previous := task.Status
		task.Status = models.TaskStatusDone
		if task.AssignedTo == nil && !actor.adult() {
			task.AssignedTo = &actor.MemberID
		}
		taskCompletion(task, previous, now)
		if !actor.adult() {
			required, err := repo.ApprovalRequired(familyID)
			if err != nil {
				return err
			}
			task.NeedsApproval = required
		}
		if err := repo.Update(task); err != nil {
			return err
		}
		return s.spawnNext(repo, task, now)
	})
}

// Reopen membatalkan penyelesaian (atau menolak hasil anak). Anak hanya untuk tugasnya sendiri.
func (s *TaskService) Reopen(id, familyID uuid.UUID, actor TaskActor) (*models.Task, error) {
	return s.mutate(id, familyID, func(repo *repositories.TaskRepository, task *models.Task) error {
		if !actor.adult() && (actor.Role != "child" || !ownTask(task, actor)) {
			return ErrTaskForbidden
		}
		if task.Status != models.TaskStatusDone {
			return nil
		}
		task.Status = models.TaskStatusPending
		taskCompletion(task, models.TaskStatusDone, s.now())
		return repo.Update(task)
	})
}

// Approve mengesahkan tugas yang diselesaikan anak sehingga poinnya dihitung.
func (s *TaskService) Approve(id, familyID uuid.UUID) (*models.Task, error) {
	return s.mutate(id, familyID, func(repo *repositories.TaskRepository, task *models.Task) error {
		if !task.NeedsApproval {
			return nil
		}
		task.NeedsApproval = false
		return repo.Update(task)
	})
}

func (s *TaskService) Delete(id, familyID uuid.UUID) error {
	_, err := s.mutate(id, familyID, func(repo *repositories.TaskRepository, task *models.Task) error {
		return repo.Delete(task.ID, familyID)
	})
	return err
}

// Settings: pengaturan tugas keluarga.
type TaskSettings struct {
	Approval bool `json:"approval"`
}

func (s *TaskService) Settings(familyID uuid.UUID) (TaskSettings, error) {
	required, err := s.taskRepo.ApprovalRequired(familyID)
	return TaskSettings{Approval: required}, err
}

func (s *TaskService) UpdateSettings(familyID uuid.UUID, settings TaskSettings) (TaskSettings, error) {
	if err := s.taskRepo.SetApproval(familyID, settings.Approval); err != nil {
		return TaskSettings{}, err
	}
	return settings, nil
}

// DueForReminder: tugas yang belum selesai dengan tenggat hari ini atau terlambat, untuk pengingat pagi.
func (s *TaskService) DueForReminder(familyID uuid.UUID, now time.Time) ([]models.Task, error) {
	return s.taskRepo.OpenDueBy(familyID, taskToday(now))
}
func taskWeek(now time.Time) (time.Time, time.Time) {
	local := now.In(time.FixedZone("WIB", 7*3600))
	offset := (int(local.Weekday()) + 6) % 7
	monday := time.Date(local.Year(), local.Month(), local.Day(), 0, 0, 0, 0, local.Location()).AddDate(0, 0, -offset)
	return monday, monday.AddDate(0, 0, 7)
}
func (s *TaskService) GetLeaderboard(familyID uuid.UUID) ([]repositories.LeaderboardEntry, error) {
	start, end := taskWeek(time.Now())
	return s.taskRepo.GetLeaderboard(familyID, start, end)
}

// AwaitingApproval: jumlah tugas anak yang menunggu dicek orang tua.
func (s *TaskService) AwaitingApproval(familyID uuid.UUID) (int64, error) {
	return s.taskRepo.CountAwaitingApproval(familyID)
}
