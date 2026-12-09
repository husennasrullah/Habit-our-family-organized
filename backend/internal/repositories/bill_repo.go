package repositories

import (
	"errors"

	"keluarga-app/backend/internal/models"

	"github.com/google/uuid"
	"gorm.io/gorm"
	"gorm.io/gorm/clause"
)

var (
	ErrBillPaymentNotLatest = errors.New("hanya pembayaran terakhir yang dapat dibatalkan")
	ErrBillInactive         = errors.New("tagihan sedang dijeda; aktifkan dulu sebelum mencatat pembayaran")
)

type BillRepository struct{ db *gorm.DB }

func NewBillRepository(db *gorm.DB) *BillRepository { return &BillRepository{db: db} }

func (r *BillRepository) Create(b *models.Bill) error { return r.db.Create(b).Error }

// List mengembalikan tagihan keluarga beserta pembayaran terakhirnya dan
// total pembayaran dengan tanggal bayar di rentang [monthFrom, monthTo).
func (r *BillRepository) List(familyID uuid.UUID, monthFrom, monthTo string) ([]models.Bill, error) {
	var bills []models.Bill
	if err := r.db.Where("family_id = ?", familyID).
		Order("is_active DESC, next_due_date ASC, name ASC").Find(&bills).Error; err != nil {
		return nil, err
	}
	if len(bills) == 0 {
		return bills, nil
	}
	var latest []models.BillPayment
	if err := r.db.Raw(`SELECT DISTINCT ON (bill_id) * FROM bill_payments
		WHERE family_id = ? AND deleted_at IS NULL
		ORDER BY bill_id, due_date DESC`, familyID).Scan(&latest).Error; err != nil {
		return nil, err
	}
	byBill := make(map[uuid.UUID]*models.BillPayment, len(latest))
	for i := range latest {
		byBill[latest[i].BillID] = &latest[i]
	}
	var paid []struct {
		BillID uuid.UUID
		Total  float64
		Count  int
	}
	if err := r.db.Raw(`SELECT bill_id, SUM(amount) AS total, COUNT(*) AS count FROM bill_payments
		WHERE family_id = ? AND deleted_at IS NULL AND paid_date >= ?::date AND paid_date < ?::date
		GROUP BY bill_id`, familyID, monthFrom, monthTo).Scan(&paid).Error; err != nil {
		return nil, err
	}
	for i := range bills {
		bills[i].LastPayment = byBill[bills[i].ID]
		for _, p := range paid {
			if p.BillID == bills[i].ID {
				bills[i].PaidThisMonth = p.Total
				bills[i].PaidThisMonthCount = p.Count
			}
		}
	}
	return bills, nil
}

func (r *BillRepository) Get(id, familyID uuid.UUID) (*models.Bill, error) {
	var b models.Bill
	err := r.db.First(&b, "id = ? AND family_id = ?", id, familyID).Error
	return &b, err
}

// MemberInFamily memastikan penanggung jawab tagihan memang anggota keluarga ini.
func (r *BillRepository) MemberInFamily(memberID, familyID uuid.UUID) (bool, error) {
	var count int64
	err := r.db.Model(&models.FamilyMember{}).Where("id = ? AND family_id = ?", memberID, familyID).Count(&count).Error
	return count > 0, err
}

// Mutate mengunci tagihan agar edit dan pembayaran bersamaan tidak saling menimpa.
func (r *BillRepository) Mutate(id, familyID uuid.UUID, change func(tx *gorm.DB, b *models.Bill) error) (*models.Bill, error) {
	var b models.Bill
	err := r.db.Transaction(func(tx *gorm.DB) error {
		if err := tx.Clauses(clause.Locking{Strength: "UPDATE"}).First(&b, "id = ? AND family_id = ?", id, familyID).Error; err != nil {
			return err
		}
		if err := change(tx, &b); err != nil {
			return err
		}
		return tx.Save(&b).Error
	})
	return &b, err
}

func (r *BillRepository) Delete(id, familyID uuid.UUID) error {
	res := r.db.Where("id = ? AND family_id = ?", id, familyID).Delete(&models.Bill{})
	if res.Error == nil && res.RowsAffected == 0 {
		return gorm.ErrRecordNotFound
	}
	return res.Error
}

// Pay mencatat pengeluaran + pembayaran periode `bill.NextDueDate` dalam satu transaksi,
// lalu memajukan jatuh tempo lewat `advance`.
func (r *BillRepository) Pay(id, familyID uuid.UUID, expense *models.Expense, payment *models.BillPayment, prepare func(b *models.Bill) error) (*models.Bill, error) {
	return r.Mutate(id, familyID, func(tx *gorm.DB, b *models.Bill) error {
		if !b.IsActive {
			return ErrBillInactive
		}
		if err := prepare(b); err != nil {
			return err
		}
		if err := tx.Create(expense).Error; err != nil {
			return err
		}
		payment.ExpenseID = &expense.ID
		return tx.Create(payment).Error
	})
}

// UndoPayment menghapus pembayaran terakhir dan pengeluarannya, lalu mengembalikan jatuh tempo.
func (r *BillRepository) UndoPayment(id, familyID, paymentID uuid.UUID, restore func(b *models.Bill, p *models.BillPayment)) (*models.Bill, error) {
	return r.Mutate(id, familyID, func(tx *gorm.DB, b *models.Bill) error {
		var latest models.BillPayment
		if err := tx.Where("bill_id = ? AND family_id = ?", id, familyID).Order("due_date DESC").First(&latest).Error; err != nil {
			return err
		}
		if latest.ID != paymentID {
			return ErrBillPaymentNotLatest
		}
		if latest.ExpenseID != nil {
			if err := tx.Where("id = ? AND family_id = ?", *latest.ExpenseID, familyID).Delete(&models.Expense{}).Error; err != nil {
				return err
			}
		}
		// Hapus permanen agar periode yang sama dapat dibayar ulang (indeks unik per periode).
		if err := tx.Unscoped().Delete(&latest).Error; err != nil {
			return err
		}
		restore(b, &latest)
		return nil
	})
}

func (r *BillRepository) Payments(id, familyID uuid.UUID) ([]models.BillPayment, error) {
	if _, err := r.Get(id, familyID); err != nil {
		return nil, err
	}
	var rows []models.BillPayment
	err := r.db.Model(&models.BillPayment{}).
		Select("bill_payments.*, COALESCE(family_members.name, '') AS payer_name").
		Joins("LEFT JOIN family_members ON family_members.id = bill_payments.paid_by AND family_members.family_id = bill_payments.family_id").
		Where("bill_payments.bill_id = ? AND bill_payments.family_id = ?", id, familyID).
		Order("bill_payments.due_date DESC").Limit(60).Find(&rows).Error
	return rows, err
}

// DueForReminder: tagihan aktif yang jatuh tempo paling lambat `until` (termasuk yang terlambat).
func (r *BillRepository) DueForReminder(familyID uuid.UUID, until string) ([]models.Bill, error) {
	var bills []models.Bill
	err := r.db.Where("family_id = ? AND is_active = true AND next_due_date <= ?::date", familyID, until).
		Order("next_due_date ASC").Find(&bills).Error
	return bills, err
}
