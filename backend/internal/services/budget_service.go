package services

import (
	"errors"
	"fmt"
	"strings"
	"time"

	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/repositories"

	"github.com/google/uuid"
)

// ─── DTOs ────────────────────────────────────────────────────────────────────

type CreateExpenseRequest struct {
	Amount      float64 `json:"amount"      validate:"required,gt=0"`
	Currency    string  `json:"currency"`
	Category    string  `json:"category"    validate:"required"`
	Description string  `json:"description"`
	Date        string  `json:"date"        validate:"required"`
}

type UpdateExpenseRequest struct {
	Amount      *float64 `json:"amount"`
	Currency    *string  `json:"currency"`
	Category    *string  `json:"category"`
	Description *string  `json:"description"`
	Date        *string  `json:"date"`
}

type UpsertBudgetRequest struct {
	Category string  `json:"category" validate:"required"`
	Amount   float64 `json:"amount"   validate:"required,gt=0"`
	Period   string  `json:"period"`
	Month    int     `json:"month"    validate:"required"`
	Year     int     `json:"year"     validate:"required"`
}

type CreateShoppingItemRequest struct {
	Name     string `json:"name"     validate:"required"`
	Quantity string `json:"quantity"`
	Unit     string `json:"unit"`
	Category string `json:"category"`
}

// ErrExpenseFromBill: pengeluaran hasil pembayaran tagihan hanya diubah lewat menu Tagihan.
var ErrExpenseFromBill = errors.New("pengeluaran dari tagihan")

func (s *BudgetService) ensureNotFromBill(id, familyID uuid.UUID) error {
	name, linked, err := s.expenseRepo.BillName(id, familyID)
	if err != nil {
		return err
	}
	if linked {
		return fmt.Errorf("%w: pengeluaran ini dicatat dari tagihan \u201c%s\u201d; ubah atau batalkan lewat menu Tagihan", ErrExpenseFromBill, name)
	}
	return nil
}

// ─── Service ─────────────────────────────────────────────────────────────────

type BudgetService struct {
	expenseRepo  *repositories.ExpenseRepository
	budgetRepo   *repositories.BudgetRepository
	shoppingRepo *repositories.ShoppingRepository
}

func NewBudgetService(
	expenseRepo *repositories.ExpenseRepository,
	budgetRepo *repositories.BudgetRepository,
	shoppingRepo *repositories.ShoppingRepository,
) *BudgetService {
	return &BudgetService{expenseRepo, budgetRepo, shoppingRepo}
}

// ─── Expenses ─────────────────────────────────────────────────────────────────

func (s *BudgetService) CreateExpense(req CreateExpenseRequest, familyID, userID uuid.UUID) (*models.Expense, error) {
	if !validMoney(req.Amount, false) {
		return nil, errors.New("nominal harus lebih dari 0")
	}
	req.Category = strings.TrimSpace(req.Category)
	if req.Category == "" {
		return nil, errors.New("kategori wajib diisi")
	}
	if req.Date == "" {
		req.Date = time.Now().Format("2006-01-02")
	}

	if !validDate(req.Date) {
		return nil, errors.New("tanggal tidak valid")
	}
	currency := req.Currency
	if currency == "" {
		currency = "IDR"
	}

	if currency != "IDR" {
		return nil, errors.New("mata uang harus IDR")
	}
	e := &models.Expense{
		FamilyID:    familyID,
		CreatedBy:   userID,
		Amount:      req.Amount,
		Currency:    currency,
		Category:    req.Category,
		Description: req.Description,
		Date:        req.Date,
	}
	if err := s.expenseRepo.Create(e); err != nil {
		return nil, err
	}
	return e, nil
}

func (s *BudgetService) GetExpenses(familyID uuid.UUID, month, year int, category string) ([]models.Expense, error) {
	return s.expenseRepo.GetByFamily(familyID, repositories.ExpenseQueryOpts{
		Month: month, Year: year, Category: category,
	})
}

func (s *BudgetService) UpdateExpense(id uuid.UUID, req UpdateExpenseRequest, familyID uuid.UUID) (*models.Expense, error) {
	if req.Amount != nil && !validMoney(*req.Amount, false) {
		return nil, errors.New("nominal harus positif dengan maksimal dua desimal")
	}
	if req.Date != nil && !validDate(*req.Date) {
		return nil, errors.New("tanggal tidak valid")
	}
	if req.Category != nil && strings.TrimSpace(*req.Category) == "" {
		return nil, errors.New("kategori wajib diisi")
	}
	if req.Currency != nil && *req.Currency != "IDR" {
		return nil, errors.New("mata uang harus IDR")
	}
	e, err := s.expenseRepo.GetByID(id, familyID)
	if err != nil {
		return nil, errors.New("pengeluaran tidak ditemukan")
	}
	if err := s.ensureNotFromBill(id, familyID); err != nil {
		return nil, err
	}
	if req.Amount != nil {
		e.Amount = *req.Amount
	}
	if req.Currency != nil {
		e.Currency = *req.Currency
	}
	if req.Category != nil {
		e.Category = *req.Category
	}
	if req.Description != nil {
		e.Description = *req.Description
	}
	if req.Date != nil {
		e.Date = *req.Date
	}
	if err := s.expenseRepo.Update(e); err != nil {
		return nil, err
	}
	return e, nil
}

func (s *BudgetService) DeleteExpense(id, familyID uuid.UUID) error {
	_, err := s.expenseRepo.GetByID(id, familyID)
	if err != nil {
		return errors.New("pengeluaran tidak ditemukan")
	}
	if err := s.ensureNotFromBill(id, familyID); err != nil {
		return err
	}
	return s.expenseRepo.Delete(id, familyID)
}

func (s *BudgetService) GetSummary(familyID uuid.UUID, month, year int) (map[string]interface{}, error) {
	byCategory, err := s.expenseRepo.SummaryByCategory(familyID, month, year)
	if err != nil {
		return nil, err
	}
	byMonth, err := s.expenseRepo.SummaryByMonth(familyID, year)
	if err != nil {
		return nil, err
	}

	total := 0.0
	for _, c := range byCategory {
		total += c.Total
	}

	return map[string]interface{}{
		"by_category": byCategory,
		"by_month":    byMonth,
		"total":       total,
	}, nil
}

// ─── Budgets ─────────────────────────────────────────────────────────────────

func (s *BudgetService) UpsertBudget(req UpsertBudgetRequest, familyID uuid.UUID) (*models.Budget, error) {
	req.Category = strings.TrimSpace(req.Category)
	if !validMoney(req.Amount, false) {
		return nil, errors.New("anggaran harus lebih dari nol")
	}
	if req.Month < 1 || req.Month > 12 || req.Year < 2000 || req.Year > 9999 {
		return nil, errors.New("periode tidak valid")
	}
	if req.Period != "" && req.Period != "monthly" {
		return nil, errors.New("periode harus bulanan")
	}
	if req.Category == "" {
		return nil, errors.New("kategori wajib diisi")
	}
	period := req.Period
	if period == "" {
		period = "monthly"
	}

	b := &models.Budget{
		FamilyID: familyID,
		Category: req.Category,
		Amount:   req.Amount,
		Period:   period,
		Month:    req.Month,
		Year:     req.Year,
	}
	if err := s.budgetRepo.Upsert(b); err != nil {
		return nil, err
	}
	return b, nil
}

func (s *BudgetService) GetBudgets(familyID uuid.UUID, month, year int) ([]models.Budget, error) {
	return s.budgetRepo.GetByFamily(familyID, month, year)
}

func (s *BudgetService) DeleteBudget(id, familyID uuid.UUID) error {
	return s.budgetRepo.Delete(id, familyID)
}

// ─── Shopping Items ───────────────────────────────────────────────────────────

func (s *BudgetService) CreateShoppingItem(req CreateShoppingItemRequest, familyID, userID uuid.UUID) (*models.ShoppingItem, error) {
	if req.Name == "" {
		return nil, errors.New("nama item wajib diisi")
	}
	qty := req.Quantity
	if qty == "" {
		qty = "1"
	}

	item := &models.ShoppingItem{
		FamilyID: familyID,
		AddedBy:  userID,
		Name:     req.Name,
		Quantity: qty,
		Unit:     req.Unit,
		Category: req.Category,
	}
	if err := s.shoppingRepo.Create(item); err != nil {
		return nil, err
	}
	return item, nil
}

func (s *BudgetService) GetShoppingItems(familyID uuid.UUID) ([]models.ShoppingItem, error) {
	return s.shoppingRepo.GetByFamily(familyID)
}

func (s *BudgetService) ToggleShoppingItem(id, familyID, userID uuid.UUID) (*models.ShoppingItem, error) {
	return s.shoppingRepo.Toggle(id, familyID, userID)
}

func (s *BudgetService) DeleteShoppingItem(id, familyID uuid.UUID) error {
	_, err := s.shoppingRepo.GetByID(id, familyID)
	if err != nil {
		return errors.New("item tidak ditemukan")
	}
	return s.shoppingRepo.Delete(id, familyID)
}

func (s *BudgetService) ClearCheckedItems(familyID uuid.UUID) error {
	return s.shoppingRepo.DeleteChecked(familyID)
}

type CheckoutShoppingRequest struct {
	ItemIDs     []uuid.UUID `json:"item_ids"`
	Amount      float64     `json:"amount"`
	Category    string      `json:"category"`
	Date        string      `json:"date"`
	Description string      `json:"description"`
}

func (s *BudgetService) CheckoutShopping(req CheckoutShoppingRequest, familyID, userID uuid.UUID) (*models.Expense, error) {
	if len(req.ItemIDs) == 0 || len(req.ItemIDs) > 200 {
		return nil, errors.New("pilih 1 sampai 200 item belanja")
	}
	seen := map[uuid.UUID]bool{}
	for _, id := range req.ItemIDs {
		if id == uuid.Nil || seen[id] {
			return nil, errors.New("item belanja tidak valid")
		}
		seen[id] = true
	}
	if !validMoney(req.Amount, false) {
		return nil, errors.New("nominal belanja tidak valid")
	}
	if !validDate(req.Date) {
		return nil, errors.New("tanggal tidak valid")
	}
	req.Category = strings.TrimSpace(req.Category)
	if req.Category == "" {
		return nil, errors.New("kategori wajib diisi")
	}
	return s.shoppingRepo.Checkout(req.ItemIDs, &models.Expense{FamilyID: familyID, CreatedBy: userID, Amount: req.Amount, Category: req.Category, Date: req.Date, Description: strings.TrimSpace(req.Description), Currency: "IDR"})
}
