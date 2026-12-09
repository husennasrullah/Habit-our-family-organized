package handlers

import (
	"errors"
	"strings"

	"keluarga-app/backend/internal/services"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

type IncomeHandler struct{ service *services.IncomeService }

func NewIncomeHandler(service *services.IncomeService) *IncomeHandler {
	return &IncomeHandler{service: service}
}

func incomeError(c *fiber.Ctx, err error) error {
	switch {
	case errors.Is(err, services.ErrIncomeInvalid):
		msg := strings.TrimPrefix(err.Error(), services.ErrIncomeInvalid.Error()+": ")
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": msg})
	case errors.Is(err, services.ErrIncomeNotFound):
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"message": err.Error()})
	default:
		return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"message": "gagal memproses pemasukan"})
	}
}

// List godoc
// @Summary Daftar pemasukan per bulan
// @Tags budget
// @Security BearerAuth
// @Param month query int false "Bulan (1-12)"
// @Param year  query int false "Tahun"
// @Router /incomes [get]
func (h *IncomeHandler) List(c *fiber.Ctx) error {
	familyID := getFamilyID(c)
	if familyID == uuid.Nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "belum bergabung ke keluarga"})
	}
	month, year := parseMonthYear(c)
	list, err := h.service.List(familyID, month, year)
	if err != nil {
		return incomeError(c, err)
	}
	return c.JSON(fiber.Map{"data": list, "message": "success"})
}

// Create godoc
// @Summary Catat pemasukan
// @Tags budget
// @Security BearerAuth
// @Router /incomes [post]
func (h *IncomeHandler) Create(c *fiber.Ctx) error {
	familyID := getFamilyID(c)
	if familyID == uuid.Nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "belum bergabung ke keluarga"})
	}
	var req services.IncomeRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "request tidak valid"})
	}
	row, err := h.service.Create(familyID, getUserID(c), req)
	if err != nil {
		return incomeError(c, err)
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": row, "message": "pemasukan dicatat"})
}

// Update godoc
// @Summary Ubah pemasukan
// @Tags budget
// @Security BearerAuth
// @Router /incomes/{id} [put]
func (h *IncomeHandler) Update(c *fiber.Ctx) error {
	id, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "ID tidak valid"})
	}
	var req services.IncomeRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "request tidak valid"})
	}
	row, err := h.service.Update(id, getFamilyID(c), req)
	if err != nil {
		return incomeError(c, err)
	}
	return c.JSON(fiber.Map{"data": row, "message": "pemasukan diperbarui"})
}

// Delete godoc
// @Summary Hapus pemasukan
// @Tags budget
// @Security BearerAuth
// @Router /incomes/{id} [delete]
func (h *IncomeHandler) Delete(c *fiber.Ctx) error {
	id, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "ID tidak valid"})
	}
	if err := h.service.Delete(id, getFamilyID(c)); err != nil {
		return incomeError(c, err)
	}
	return c.JSON(fiber.Map{"message": "pemasukan dihapus"})
}
