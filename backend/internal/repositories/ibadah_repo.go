package repositories

import (
	"errors"
	"time"

	"keluarga-app/backend/internal/models"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

type IbadahRepository struct{ db *gorm.DB }

func NewIbadahRepository(db *gorm.DB) *IbadahRepository { return &IbadahRepository{db: db} }

// Setting mengembalikan pengaturan keluarga; (nil, nil) bila belum pernah diatur.
func (r *IbadahRepository) Setting(familyID uuid.UUID) (*models.IbadahSetting, error) {
	var s models.IbadahSetting
	err := r.db.Where("family_id = ?", familyID).First(&s).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, nil
	}
	if err != nil {
		return nil, err
	}
	return &s, nil
}

// SaveSetting menyimpan pengaturan secara upsert per keluarga.
func (r *IbadahRepository) SaveSetting(s *models.IbadahSetting) error {
	return r.db.Clauses(clause.OnConflict{
		Columns: []clause.Column{{Name: "family_id"}},
		DoUpdates: clause.AssignmentColumns([]string{
			"city", "latitude", "longitude", "timezone", "hijri_offset",
			"adj_subuh", "adj_dzuhur", "adj_ashar", "adj_maghrib", "adj_isya",
			"prayer_reminder", "prayer_lead_minutes", "dzikir_reminder", "fasting_reminder", "friday_reminder",
			"updated_by", "updated_at", "deleted_at",
		}),
	}).Create(s).Error
}

// ReminderSettings mengembalikan keluarga yang mengaktifkan setidaknya satu pengingat.
func (r *IbadahRepository) ReminderSettings() ([]models.IbadahSetting, error) {
	var rows []models.IbadahSetting
	err := r.db.Where("prayer_reminder OR dzikir_reminder OR fasting_reminder OR friday_reminder").Find(&rows).Error
	return rows, err
}

// MemberRole mengembalikan peran anggota bila ia tergabung di keluarga ini ("" bila tidak).
func (r *IbadahRepository) MemberRole(memberID, familyID uuid.UUID) (string, error) {
	var m models.FamilyMember
	err := r.db.Select("role").Where("id = ? AND family_id = ?", memberID, familyID).First(&m).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return "", nil
	}
	return m.Role, err
}

// Logs mengembalikan catatan anggota yang masih tergabung di keluarga dalam rentang tanggal.
func (r *IbadahRepository) Logs(familyID uuid.UUID, from, to string) ([]models.IbadahLog, error) {
	var rows []models.IbadahLog
	err := r.db.Model(&models.IbadahLog{}).
		Joins("JOIN family_members ON family_members.id = ibadah_logs.member_id AND family_members.family_id = ibadah_logs.family_id AND family_members.deleted_at IS NULL").
		Where("ibadah_logs.family_id = ? AND ibadah_logs.date BETWEEN ? AND ?", familyID, from, to).
		Order("ibadah_logs.date ASC").Find(&rows).Error
	return rows, err
}

// UpsertLog menulis hanya kolom yang dikirim, secara atomik, sehingga dua centang
// yang dikirim hampir bersamaan tidak saling menimpa.
func (r *IbadahRepository) UpsertLog(row *models.IbadahLog, columns []string) (*models.IbadahLog, error) {
	if len(columns) > 0 {
		cols := append(append([]string{}, columns...), "updated_at")
		row.UpdatedAt = time.Now()
		if err := r.db.Clauses(clause.OnConflict{
			Columns:   []clause.Column{{Name: "family_id"}, {Name: "member_id"}, {Name: "date"}},
			DoUpdates: clause.AssignmentColumns(cols),
		}).Create(row).Error; err != nil {
			return nil, err
		}
	}
	var out models.IbadahLog
	err := r.db.Where("family_id = ? AND member_id = ? AND date = ?", row.FamilyID, row.MemberID, row.Date).First(&out).Error
	if errors.Is(err, gorm.ErrRecordNotFound) {
		// Belum ada catatan dan tidak ada perubahan: kembalikan baris kosong.
		return row, nil
	}
	return &out, err
}
