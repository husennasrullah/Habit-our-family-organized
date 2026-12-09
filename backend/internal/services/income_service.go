package services

import (
	"errors"
	"fmt"
	"strings"
	"unicode/utf8"

	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/repositories"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

var (
	ErrIncomeInvalid  = errors.New("pemasukan tidak valid")
	ErrIncomeNotFound = errors.New("pemasukan tidak ditemukan")
)

type IncomeRequest struct {
	Amount      *float64 `json:"amount"`
	Category    *string  `json:"category"`
	Description *string  `json:"description"`
	Date        *string  `json:"date"`
}

type IncomeService struct {
	repo *repositories.IncomeRepository
}

func NewIncomeService(repo *repositories.IncomeRepository) *IncomeService {
	return &IncomeService{repo: repo}
}

func invalidIncome(msg string) error { return fmt.Errorf("%w: %s", ErrIncomeInvalid, msg) }

// applyIncome memvalidasi field yang dikirim lalu menerapkannya ke row.
// Saat membuat (create=true) nominal, kategori, dan tanggal wajib ada.
func applyIncome(row *models.Income, req IncomeRequest, create bool) error {
	if create && (req.Amount == nil || req.Category == nil || req.Date == nil) {
		return invalidIncome("nominal, kategori, dan tanggal wajib diisi")
	}
	if req.Amount == nil && req.Category == nil && req.Description == nil && req.Date == nil {
		return invalidIncome("tidak ada perubahan")
	}
	if req.Amount != nil {
		if !validMoney(*req.Amount, false) {
			return invalidIncome("nominal harus lebih dari 0 dengan maksimal dua desimal")
		}
		row.Amount = *req.Amount
	}
	if req.Category != nil {
		c := strings.TrimSpace(*req.Category)
		if c == "" || utf8.RuneCountInString(c) > 50 {
			return invalidIncome("kategori wajib diisi (maksimal 50 karakter)")
		}
		row.Category = c
	}
	if req.Description != nil {
		d := strings.TrimSpace(*req.Description)
		if utf8.RuneCountInString(d) > 200 {
			return invalidIncome("keterangan maksimal 200 karakter")
		}
		row.Description = d
	}
	if req.Date != nil {
		if !validDate(*req.Date) {
			return invalidIncome("tanggal tidak valid")
		}
		row.Date = *req.Date
	}
	return nil
}

// monthRange mengembalikan [awal bulan, awal bulan berikutnya) dalam format tanggal.
func monthRange(month, year int) (string, string) {
	nm, ny := month+1, year
	if nm > 12 {
		nm, ny = 1, year+1
	}
	return fmt.Sprintf("%04d-%02d-01", year, month), fmt.Sprintf("%04d-%02d-01", ny, nm)
}

func (s *IncomeService) List(familyID uuid.UUID, month, year int) ([]models.Income, error) {
	from, to := monthRange(month, year)
	return s.repo.GetByMonth(familyID, from, to)
}

func (s *IncomeService) Create(familyID, userID uuid.UUID, req IncomeRequest) (*models.Income, error) {
	row := &models.Income{FamilyID: familyID, CreatedBy: userID}
	if err := applyIncome(row, req, true); err != nil {
		return nil, err
	}
	if err := s.repo.Create(row); err != nil {
		return nil, err
	}
	return row, nil
}

func (s *IncomeService) Update(id, familyID uuid.UUID, req IncomeRequest) (*models.Income, error) {
	row, err := s.repo.GetByID(id, familyID)
	if errors.Is(err, gorm.ErrRecordNotFound) {
		return nil, ErrIncomeNotFound
	}
	if err != nil {
		return nil, err
	}
	if err := applyIncome(row, req, false); err != nil {
		return nil, err
	}
	if err := s.repo.Update(row); err != nil {
		return nil, err
	}
	return row, nil
}

func (s *IncomeService) Delete(id, familyID uuid.UUID) error {
	if _, err := s.repo.GetByID(id, familyID); errors.Is(err, gorm.ErrRecordNotFound) {
		return ErrIncomeNotFound
	} else if err != nil {
		return err
	}
	return s.repo.Delete(id, familyID)
}
