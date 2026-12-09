package models

import "github.com/google/uuid"

// IbadahSetting — lokasi dan preferensi pengingat ibadah, satu baris per keluarga.
// Jadwal sholat dihitung dari koordinat ini (metode Kemenag), tidak disimpan.
type IbadahSetting struct {
	BaseModel
	FamilyID          uuid.UUID `gorm:"type:uuid;not null;uniqueIndex" json:"family_id"`
	City              string    `gorm:"not null" json:"city"`
	Latitude          float64   `gorm:"not null" json:"latitude"`
	Longitude         float64   `gorm:"not null" json:"longitude"`
	Timezone          string    `gorm:"not null;default:'Asia/Jakarta'" json:"timezone"`
	HijriOffset       int       `gorm:"not null;default:0" json:"hijri_offset"`
	AdjSubuh          int       `gorm:"not null;default:0" json:"-"`
	AdjDzuhur         int       `gorm:"not null;default:0" json:"-"`
	AdjAshar          int       `gorm:"not null;default:0" json:"-"`
	AdjMaghrib        int       `gorm:"not null;default:0" json:"-"`
	AdjIsya           int       `gorm:"not null;default:0" json:"-"`
	PrayerReminder    bool      `gorm:"not null;default:false" json:"prayer_reminder"`
	PrayerLeadMinutes int       `gorm:"not null;default:0" json:"prayer_lead_minutes"`
	DzikirReminder    bool      `gorm:"not null;default:false" json:"dzikir_reminder"`
	FastingReminder   bool      `gorm:"not null;default:false" json:"fasting_reminder"`
	FridayReminder    bool      `gorm:"not null;default:false" json:"friday_reminder"`
	UpdatedBy         uuid.UUID `gorm:"type:uuid" json:"updated_by"`
}

// IbadahLog — catatan ibadah harian satu anggota. Satu baris per anggota per tanggal.
type IbadahLog struct {
	BaseModel
	FamilyID     uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:idx_ibadah_log_member_date" json:"family_id"`
	MemberID     uuid.UUID `gorm:"type:uuid;not null;uniqueIndex:idx_ibadah_log_member_date" json:"member_id"`
	Date         string    `gorm:"type:date;not null;uniqueIndex:idx_ibadah_log_member_date;index" json:"date"`
	Subuh        bool      `gorm:"not null;default:false" json:"subuh"`
	Dzuhur       bool      `gorm:"not null;default:false" json:"dzuhur"`
	Ashar        bool      `gorm:"not null;default:false" json:"ashar"`
	Maghrib      bool      `gorm:"not null;default:false" json:"maghrib"`
	Isya         bool      `gorm:"not null;default:false" json:"isya"`
	Tahajud      bool      `gorm:"not null;default:false" json:"tahajud"`
	Dhuha        bool      `gorm:"not null;default:false" json:"dhuha"`
	DzikirPagi   bool      `gorm:"not null;default:false" json:"dzikir_pagi"`
	DzikirPetang bool      `gorm:"not null;default:false" json:"dzikir_petang"`
	Puasa        bool      `gorm:"not null;default:false" json:"puasa"`
	Sedekah      bool      `gorm:"not null;default:false" json:"sedekah"`
	TilawahPages int       `gorm:"not null;default:0" json:"tilawah_pages"`
}
