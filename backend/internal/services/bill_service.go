package services

import (
	"errors"
	"fmt"
	"strings"
	"time"
	"unicode/utf8"

	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/repositories"

	"github.com/google/uuid"
	"gorm.io/gorm"
)

var (
	ErrBillInvalid  = errors.New("data tagihan tidak valid")
	ErrBillNotFound = errors.New("tagihan tidak ditemukan")
	ErrBillConflict = errors.New("tagihan berubah; muat ulang lalu coba lagi")
)

const defaultBillCategory = "Tagihan & Utilitas"

type CreateBillRequest struct {
	Name         string     `json:"name"`
	Category     string     `json:"category"`
	Amount       float64    `json:"amount"`
	Cycle        string     `json:"cycle"`
	NextDueDate  string     `json:"next_due_date"`
	ReminderDays *int       `json:"reminder_days"`
	PayerID      *uuid.UUID `json:"payer_id"`
	Notes        string     `json:"notes"`
}

type UpdateBillRequest struct {
	Name         *string           `json:"name"`
	Category     *string           `json:"category"`
	Amount       *float64          `json:"amount"`
	Cycle        *string           `json:"cycle"`
	NextDueDate  *string           `json:"next_due_date"`
	ReminderDays *int              `json:"reminder_days"`
	PayerID      TaskField[string] `json:"payer_id"`
	Notes        *string           `json:"notes"`
	IsActive     *bool             `json:"is_active"`
}

type PayBillRequest struct {
	// DueDate adalah periode yang dilihat pengguna saat menekan bayar. Wajib, supaya
	// klik ganda atau dua anggota yang membayar bersamaan tidak ikut melunasi periode berikutnya.
	DueDate  string  `json:"due_date"`
	Amount   float64 `json:"amount"`
	PaidDate string  `json:"paid_date"`
	Note     string  `json:"note"`
}

type BillService struct {
	repo *repositories.BillRepository
	now  func() time.Time
}

func NewBillService(repo *repositories.BillRepository) *BillService {
	return &BillService{repo: repo, now: time.Now}
}

func billInvalid(msg string) error { return fmt.Errorf("%w: %s", ErrBillInvalid, msg) }

func cleanText(s string, max int, field string, required bool) (string, error) {
	s = strings.TrimSpace(s)
	if required && s == "" {
		return "", billInvalid(field + " wajib diisi")
	}
	if utf8.RuneCountInString(s) > max {
		return "", billInvalid(fmt.Sprintf("%s maksimal %d karakter", field, max))
	}
	return s, nil
}

func validReminder(days int) bool { return days >= 0 && days <= 14 }

func (s *BillService) checkPayer(payer *uuid.UUID, familyID uuid.UUID) error {
	if payer == nil {
		return nil
	}
	ok, err := s.repo.MemberInFamily(*payer, familyID)
	if err != nil {
		return err
	}
	if !ok {
		return billInvalid("penanggung jawab bukan anggota keluarga")
	}
	return nil
}

func mapBillErr(err error) error {
	switch {
	case err == nil:
		return nil
	case errors.Is(err, gorm.ErrRecordNotFound):
		return ErrBillNotFound
	case errors.Is(err, repositories.ErrBillInactive), errors.Is(err, repositories.ErrBillPaymentNotLatest):
		return fmt.Errorf("%w: %s", ErrBillConflict, err.Error())
	case strings.Contains(err.Error(), "idx_bill_payment_period"):
		return fmt.Errorf("%w: periode ini sudah dibayar", ErrBillConflict)
	}
	return err
}

func (s *BillService) List(familyID uuid.UUID) ([]models.Bill, error) {
	today := billToday(s.now())
	from, to := monthRange(int(today.Month()), today.Year())
	return s.repo.List(familyID, from, to)
}

func (s *BillService) Create(req CreateBillRequest, familyID, userID uuid.UUID) (*models.Bill, error) {
	name, err := cleanText(req.Name, 80, "nama tagihan", true)
	if err != nil {
		return nil, err
	}
	category, err := cleanText(req.Category, 50, "kategori", false)
	if err != nil {
		return nil, err
	}
	if category == "" {
		category = defaultBillCategory
	}
	notes, err := cleanText(req.Notes, 500, "catatan", false)
	if err != nil {
		return nil, err
	}
	if !validMoney(req.Amount, false) {
		return nil, billInvalid("nominal harus lebih dari 0")
	}
	if req.Cycle == "" {
		req.Cycle = BillCycleMonthly
	}
	if !validBillCycle(req.Cycle) {
		return nil, billInvalid("siklus harus bulanan atau tahunan")
	}
	due, ok := parseBillDate(req.NextDueDate)
	if !ok {
		return nil, billInvalid("tanggal jatuh tempo tidak valid")
	}
	reminder := 3
	if req.ReminderDays != nil {
		reminder = *req.ReminderDays
	}
	if !validReminder(reminder) {
		return nil, billInvalid("pengingat harus 0–14 hari sebelumnya")
	}
	if err := s.checkPayer(req.PayerID, familyID); err != nil {
		return nil, err
	}
	bill := &models.Bill{
		FamilyID: familyID, CreatedBy: userID, Name: name, Category: category,
		Amount: roundMoney(req.Amount), Cycle: req.Cycle, DueDay: due.Day(),
		NextDueDate: due.Format("2006-01-02"), ReminderDays: reminder,
		PayerID: req.PayerID, Notes: notes, IsActive: true,
	}
	return bill, s.repo.Create(bill)
}

func (s *BillService) Update(id, familyID uuid.UUID, req UpdateBillRequest) (*models.Bill, error) {
	var payer *uuid.UUID
	if req.PayerID.Present && req.PayerID.Value != nil && *req.PayerID.Value != "" {
		parsed, err := uuid.Parse(*req.PayerID.Value)
		if err != nil {
			return nil, billInvalid("penanggung jawab tidak valid")
		}
		payer = &parsed
		if err := s.checkPayer(payer, familyID); err != nil {
			return nil, err
		}
	}
	bill, err := s.repo.Mutate(id, familyID, func(_ *gorm.DB, b *models.Bill) error {
		if req.Name != nil {
			v, err := cleanText(*req.Name, 80, "nama tagihan", true)
			if err != nil {
				return err
			}
			b.Name = v
		}
		if req.Category != nil {
			v, err := cleanText(*req.Category, 50, "kategori", false)
			if err != nil {
				return err
			}
			if v == "" {
				v = defaultBillCategory
			}
			b.Category = v
		}
		if req.Notes != nil {
			v, err := cleanText(*req.Notes, 500, "catatan", false)
			if err != nil {
				return err
			}
			b.Notes = v
		}
		if req.Amount != nil {
			if !validMoney(*req.Amount, false) {
				return billInvalid("nominal harus lebih dari 0")
			}
			b.Amount = roundMoney(*req.Amount)
		}
		if req.Cycle != nil {
			if !validBillCycle(*req.Cycle) {
				return billInvalid("siklus harus bulanan atau tahunan")
			}
			b.Cycle = *req.Cycle
		}
		if req.NextDueDate != nil {
			due, ok := parseBillDate(*req.NextDueDate)
			if !ok {
				return billInvalid("tanggal jatuh tempo tidak valid")
			}
			b.NextDueDate = due.Format("2006-01-02")
			b.DueDay = due.Day()
		}
		if req.ReminderDays != nil {
			if !validReminder(*req.ReminderDays) {
				return billInvalid("pengingat harus 0–14 hari sebelumnya")
			}
			b.ReminderDays = *req.ReminderDays
		}
		if req.PayerID.Present {
			b.PayerID = payer
		}
		if req.IsActive != nil {
			b.IsActive = *req.IsActive
		}
		return nil
	})
	return bill, mapBillErr(err)
}

func (s *BillService) Delete(id, familyID uuid.UUID) error {
	return mapBillErr(s.repo.Delete(id, familyID))
}

// Pay mencatat pembayaran periode berjalan sebagai pengeluaran, lalu memajukan jatuh tempo.
func (s *BillService) Pay(id, familyID, userID uuid.UUID, req PayBillRequest) (*models.Bill, error) {
	expected, ok := parseBillDate(req.DueDate)
	if !ok {
		return nil, billInvalid("periode yang dibayar tidak valid")
	}
	if !validMoney(req.Amount, false) {
		return nil, billInvalid("nominal pembayaran harus lebih dari 0")
	}
	paid, ok := parseBillDate(req.PaidDate)
	if !ok {
		return nil, billInvalid("tanggal bayar tidak valid")
	}
	if paid.After(billToday(s.now())) {
		return nil, billInvalid("tanggal bayar tidak boleh di masa depan")
	}
	note, err := cleanText(req.Note, 200, "catatan", false)
	if err != nil {
		return nil, err
	}
	expense := &models.Expense{FamilyID: familyID, CreatedBy: userID, Amount: roundMoney(req.Amount), Currency: "IDR", Date: paid.Format("2006-01-02")}
	payment := &models.BillPayment{FamilyID: familyID, BillID: id, PaidDate: expense.Date, Amount: expense.Amount, PaidBy: userID, Note: note}
	bill, err := s.repo.Pay(id, familyID, expense, payment, func(b *models.Bill) error {
		due, ok := parseBillDate(b.NextDueDate)
		if !ok {
			return billInvalid("jatuh tempo tagihan rusak; ubah tanggalnya dulu")
		}
		if !due.Equal(expected) {
			return fmt.Errorf("%w: periode ini sudah dibayar atau jatuh tempo sudah berubah", ErrBillConflict)
		}
		payment.DueDate = due.Format("2006-01-02")
		expense.Category = b.Category
		expense.Description = "Tagihan: " + b.Name + " · " + billPeriodLabel(due, b.Cycle)
		if note != "" {
			expense.Description += " — " + note
		}
		b.NextDueDate = nextBillDue(due, b.Cycle, b.DueDay).Format("2006-01-02")
		return nil
	})
	if err != nil {
		return nil, mapBillErr(err)
	}
	bill.LastPayment = payment
	return bill, nil
}

// UndoPayment membatalkan pembayaran terakhir: pengeluarannya dihapus dan jatuh tempo kembali.
func (s *BillService) UndoPayment(id, familyID, paymentID uuid.UUID) (*models.Bill, error) {
	bill, err := s.repo.UndoPayment(id, familyID, paymentID, func(b *models.Bill, p *models.BillPayment) {
		if due, ok := parseBillDate(p.DueDate); ok {
			b.NextDueDate = due.Format("2006-01-02")
		}
	})
	return bill, mapBillErr(err)
}

func (s *BillService) Payments(id, familyID uuid.UUID) ([]models.BillPayment, error) {
	rows, err := s.repo.Payments(id, familyID)
	return rows, mapBillErr(err)
}

// DueForReminder dipakai scheduler: tagihan aktif yang perlu diingatkan per hari ini.
func (s *BillService) DueForReminder(familyID uuid.UUID, now time.Time) ([]models.Bill, error) {
	return s.repo.DueForReminder(familyID, billToday(now).AddDate(0, 0, 14).Format("2006-01-02"))
}
