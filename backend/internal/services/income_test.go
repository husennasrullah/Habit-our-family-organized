package services

import (
	"errors"
	"strings"
	"testing"

	"keluarga-app/backend/internal/models"
)

func ptr[T any](v T) *T { return &v }

func TestApplyIncomeCreateRequiresFields(t *testing.T) {
	row := &models.Income{}
	err := applyIncome(row, IncomeRequest{Amount: ptr(100.0), Category: ptr("Gaji")}, true)
	if !errors.Is(err, ErrIncomeInvalid) {
		t.Fatalf("missing date must be rejected, got %v", err)
	}
	err = applyIncome(row, IncomeRequest{Amount: ptr(7500000.0), Category: ptr("  Gaji "), Description: ptr(" Desember "), Date: ptr("2026-12-01")}, true)
	if err != nil {
		t.Fatal(err)
	}
	if row.Category != "Gaji" || row.Description != "Desember" || row.Amount != 7500000 || row.Date != "2026-12-01" {
		t.Fatalf("unexpected row %+v", row)
	}
}

func TestApplyIncomeRejectsInvalid(t *testing.T) {
	cases := []IncomeRequest{
		{},
		{Amount: ptr(0.0)},
		{Amount: ptr(-5.0)},
		{Amount: ptr(1.001)},
		{Category: ptr("   ")},
		{Category: ptr(strings.Repeat("a", 51))},
		{Description: ptr(strings.Repeat("a", 201))},
		{Date: ptr("2026-02-30")},
	}
	for i, req := range cases {
		row := &models.Income{Amount: 1, Category: "Gaji", Date: "2026-12-01"}
		if err := applyIncome(row, req, false); !errors.Is(err, ErrIncomeInvalid) {
			t.Errorf("case %d accepted: %v", i, err)
		}
	}
}

func TestApplyIncomePartialUpdateKeepsOtherFields(t *testing.T) {
	row := &models.Income{Amount: 100, Category: "Gaji", Description: "x", Date: "2026-12-01"}
	if err := applyIncome(row, IncomeRequest{Description: ptr("")}, false); err != nil {
		t.Fatal(err)
	}
	if row.Amount != 100 || row.Category != "Gaji" || row.Description != "" || row.Date != "2026-12-01" {
		t.Fatalf("unexpected row %+v", row)
	}
}

func TestMonthRange(t *testing.T) {
	if from, to := monthRange(12, 2026); from != "2026-12-01" || to != "2027-01-01" {
		t.Fatalf("got %s %s", from, to)
	}
	if from, to := monthRange(2, 2028); from != "2028-02-01" || to != "2028-03-01" {
		t.Fatalf("got %s %s", from, to)
	}
}
