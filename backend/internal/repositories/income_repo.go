package repositories

import (
	"keluarga-app/backend/internal/models"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

type IncomeRepository struct{ db *gorm.DB }

func NewIncomeRepository(db *gorm.DB) *IncomeRepository { return &IncomeRepository{db: db} }

func (r *IncomeRepository) Create(i *models.Income) error { return r.db.Create(i).Error }

func (r *IncomeRepository) GetByID(id, familyID uuid.UUID) (*models.Income, error) {
	var i models.Income
	err := r.db.First(&i, "id = ? AND family_id = ?", id, familyID).Error
	return &i, err
}

// GetByMonth memakai rentang tanggal (bukan EXTRACT) agar indeks family+date terpakai.
func (r *IncomeRepository) GetByMonth(familyID uuid.UUID, from, to string) ([]models.Income, error) {
	var list []models.Income
	err := r.db.Where("family_id = ? AND date >= ? AND date < ?", familyID, from, to).
		Order("date DESC, created_at DESC").Find(&list).Error
	return list, err
}

func (r *IncomeRepository) Update(i *models.Income) error { return r.db.Save(i).Error }

func (r *IncomeRepository) Delete(id, familyID uuid.UUID) error {
	return r.db.Where("id = ? AND family_id = ?", id, familyID).Delete(&models.Income{}).Error
}
