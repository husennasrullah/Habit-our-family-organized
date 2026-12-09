package repositories

import (
	"errors"
	"gorm.io/gorm/clause"
	"keluarga-app/backend/internal/models"
	"time"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type TaskRepository struct {
	db *gorm.DB
}

func NewTaskRepository(db *gorm.DB) *TaskRepository {
	return &TaskRepository{db: db}
}

func (r *TaskRepository) Create(t *models.Task) error {
	return r.db.Create(t).Error
}

func (r *TaskRepository) GetByID(id, familyID uuid.UUID) (*models.Task, error) {
	var t models.Task
	err := r.db.First(&t, "id = ? AND family_id = ?", id, familyID).Error
	if err != nil {
		return nil, err
	}
	return &t, nil
}

// GetByFamily — list tasks dengan filter opsional
func (r *TaskRepository) GetByFamily(familyID uuid.UUID, opts TaskQueryOpts) ([]models.Task, error) {
	var tasks []models.Task
	q := r.db.Where("family_id = ?", familyID)

	if opts.AssignedTo != nil {
		q = q.Where("assigned_to = ?", *opts.AssignedTo)
	}
	if opts.Status != "" {
		q = q.Where("status = ?", opts.Status)
	}
	if opts.DueDate != "" {
		q = q.Where("due_date = ?", opts.DueDate)
	}
	if opts.DoneSince != nil {
		q = q.Where("(status <> 'done' OR completed_at IS NULL OR completed_at >= ?)", *opts.DoneSince)
	}

	err := q.Order("due_date ASC NULLS LAST, created_at DESC").Find(&tasks).Error
	return tasks, err
}

func (r *TaskRepository) Update(t *models.Task) error {
	return r.db.Save(t).Error
}

func (r *TaskRepository) Delete(id, familyID uuid.UUID) error {
	return r.db.Where("id = ? AND family_id = ?", id, familyID).Delete(&models.Task{}).Error
}

// GetLeaderboard — total poin per assigned_to dalam family untuk minggu ini
func (r *TaskRepository) GetLeaderboard(familyID uuid.UUID, since, until time.Time) ([]LeaderboardEntry, error) {
	var rows []LeaderboardEntry
	err := r.db.Raw(`
		SELECT assigned_to AS member_id, SUM(points) AS total_points, COUNT(*) AS tasks_done
		FROM tasks
		WHERE family_id = ?
		  AND status = 'done'
		  AND assigned_to IS NOT NULL
		  AND needs_approval = FALSE
		  AND completed_at >= ? AND completed_at < ?
		  AND deleted_at IS NULL
		GROUP BY assigned_to
		ORDER BY total_points DESC, tasks_done DESC, assigned_to ASC
	`, familyID, since, until).Scan(&rows).Error
	return rows, err
}

// ─── Supporting types ─────────────────────────────────────────────────────────

type TaskQueryOpts struct {
	AssignedTo *uuid.UUID
	Status     models.TaskStatus
	DueDate    string
	DoneSince  *time.Time // tugas selesai sebelum waktu ini tidak ikut dimuat
}

type LeaderboardEntry struct {
	MemberID    uuid.UUID `json:"member_id"`
	TotalPoints int       `json:"total_points"`
	TasksDone   int       `json:"tasks_done"`
}

// Mutate serializes edits, completion and deletion of the same family task.
func (r *TaskRepository) Mutate(id, familyID uuid.UUID, fn func(*TaskRepository, *models.Task) error) (*models.Task, error) {
	var task models.Task
	err := r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&task, "id = ? AND family_id = ?", id, familyID).Error; err != nil {
			return err
		}
		return fn(NewTaskRepository(tx), &task)
	})
	return &task, err
}
func (r *TaskRepository) ValidateAssignee(familyID uuid.UUID, memberID *uuid.UUID) error {
	if familyID == uuid.Nil {
		return errors.New("kamu belum bergabung ke keluarga")
	}
	if memberID == nil {
		return nil
	}
	var count int64
	if err := r.db.Model(&models.FamilyMember{}).Where("id = ? AND family_id = ?", *memberID, familyID).Count(&count).Error; err != nil {
		return err
	}
	if count != 1 {
		return errors.New("penanggung jawab harus anggota keluarga yang sama")
	}
	return nil
}

// Transaction menjalankan fn dalam satu transaksi database.
func (r *TaskRepository) Transaction(fn func(*TaskRepository) error) error {
	return r.db.Transaction(func(tx *gorm.DB) error { return fn(NewTaskRepository(tx)) })
}

// ApprovalRequired: apakah tugas yang diselesaikan anak perlu dicek orang tua.
func (r *TaskRepository) ApprovalRequired(familyID uuid.UUID) (bool, error) {
	var family models.Family
	if err := r.db.Select("task_approval").First(&family, "id = ?", familyID).Error; err != nil {
		return false, err
	}
	return family.TaskApproval, nil
}

func (r *TaskRepository) SetApproval(familyID uuid.UUID, required bool) error {
	return r.db.Model(&models.Family{}).Where("id = ?", familyID).Update("task_approval", required).Error
}

// OpenDueBy: tugas yang belum selesai dengan tenggat hari ini atau lebih awal.
func (r *TaskRepository) OpenDueBy(familyID uuid.UUID, today string) ([]models.Task, error) {
	var tasks []models.Task
	err := r.db.Where("family_id = ? AND status <> 'done' AND due_date IS NOT NULL AND due_date <= ?", familyID, today).
		Order("due_date ASC, created_at ASC").Find(&tasks).Error
	return tasks, err
}

// CountAwaitingApproval: jumlah tugas anak yang menunggu dicek orang tua.
func (r *TaskRepository) CountAwaitingApproval(familyID uuid.UUID) (int64, error) {
	var n int64
	err := r.db.Model(&models.Task{}).Where("family_id = ? AND status = 'done' AND needs_approval = TRUE", familyID).Count(&n).Error
	return n, err
}
