package models

import "github.com/google/uuid"

// Bill — tagihan rutin keluarga (listrik, BPJS, SPP, internet, langganan).
// NextDueDate adalah periode yang belum dibayar; membayar menggeser ke periode berikutnya.
type Bill struct {
	BaseModel
	FamilyID     uuid.UUID    `gorm:"type:uuid;not null;index" json:"family_id"`
	CreatedBy    uuid.UUID    `gorm:"type:uuid;not null" json:"created_by"`
	Name         string       `gorm:"not null" json:"name"`
	Category     string       `gorm:"not null;default:'Tagihan & Utilitas'" json:"category"`
	Amount       float64      `gorm:"type:numeric(15,2);not null" json:"amount"`
	Cycle        string       `gorm:"not null;default:'monthly'" json:"cycle"` // monthly | yearly
	DueDay       int          `gorm:"not null" json:"due_day"`                 // tanggal acuan 1–31, menjaga 31 Jan → 28 Feb → 31 Mar
	NextDueDate  string       `gorm:"type:date;not null;index" json:"next_due_date"`
	ReminderDays int          `gorm:"not null;default:3" json:"reminder_days"`
	PayerID      *uuid.UUID   `gorm:"type:uuid" json:"payer_id"`
	Notes        string       `gorm:"type:text;not null;default:''" json:"notes"`
	IsActive     bool         `gorm:"not null;default:true" json:"is_active"`
	LastPayment  *BillPayment `gorm:"-" json:"last_payment"`
	// Total dan jumlah pembayaran dengan tanggal bayar di bulan berjalan (WIB).
	PaidThisMonth      float64 `gorm:"-" json:"paid_this_month"`
	PaidThisMonthCount int     `gorm:"-" json:"paid_this_month_count"`
}

// BillPayment — satu pembayaran untuk satu periode jatuh tempo, terhubung ke pengeluaran.
type BillPayment struct {
	BaseModel
	FamilyID  uuid.UUID  `gorm:"type:uuid;not null;index" json:"family_id"`
	BillID    uuid.UUID  `gorm:"type:uuid;not null;uniqueIndex:idx_bill_payment_period,where:deleted_at IS NULL" json:"bill_id"`
	DueDate   string     `gorm:"type:date;not null;uniqueIndex:idx_bill_payment_period,where:deleted_at IS NULL" json:"due_date"`
	PaidDate  string     `gorm:"type:date;not null" json:"paid_date"`
	Amount    float64    `gorm:"type:numeric(15,2);not null" json:"amount"`
	ExpenseID *uuid.UUID `gorm:"type:uuid;index" json:"expense_id"`
	PaidBy    uuid.UUID  `gorm:"type:uuid;not null" json:"paid_by"`
	Note      string     `gorm:"not null;default:''" json:"note"`
	PayerName string     `gorm:"->;-:migration" json:"payer_name"`
}
