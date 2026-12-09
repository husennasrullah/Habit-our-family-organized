package models

import "github.com/google/uuid"

// Income — satu entri pemasukan keluarga (gaji, bonus, usaha, dll.)
type Income struct {
	BaseModel
	FamilyID    uuid.UUID `gorm:"type:uuid;not null;index:idx_income_family_date" json:"family_id"`
	CreatedBy   uuid.UUID `gorm:"type:uuid;not null"                              json:"created_by"`
	Amount      float64   `gorm:"type:numeric(15,2);not null"                     json:"amount"`
	Category    string    `gorm:"not null"                                        json:"category"`
	Description string    `gorm:"not null;default:''"                             json:"description"`
	Date        string    `gorm:"type:date;not null;index:idx_income_family_date" json:"date"`
}
