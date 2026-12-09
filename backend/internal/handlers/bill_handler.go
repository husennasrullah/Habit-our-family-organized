package handlers

import (
	"errors"
	"log"
	"strings"

	"keluarga-app/backend/internal/services"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

type BillHandler struct{ svc *services.BillService }

func NewBillHandler(svc *services.BillService) *BillHandler { return &BillHandler{svc: svc} }

func billError(c *fiber.Ctx, err error) error {
	switch {
	case errors.Is(err, services.ErrBillInvalid):
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": strings.TrimPrefix(err.Error(), services.ErrBillInvalid.Error()+": ")})
	case errors.Is(err, services.ErrBillNotFound):
		return c.Status(fiber.StatusNotFound).JSON(fiber.Map{"message": services.ErrBillNotFound.Error()})
	case errors.Is(err, services.ErrBillConflict):
		return c.Status(fiber.StatusConflict).JSON(fiber.Map{"message": strings.TrimPrefix(err.Error(), services.ErrBillConflict.Error()+": ")})
	}
	log.Printf("bills: %v", err)
	return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"message": "gagal memproses tagihan"})
}

// billScope membaca family dan (opsional) id tagihan dari route.
func billScope(c *fiber.Ctx, withID bool) (uuid.UUID, uuid.UUID, error) {
	familyID := getFamilyID(c)
	if familyID == uuid.Nil {
		return uuid.Nil, uuid.Nil, c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "belum bergabung ke keluarga"})
	}
	if !withID {
		return familyID, uuid.Nil, nil
	}
	id, err := uuid.Parse(c.Params("id"))
	if err != nil {
		return uuid.Nil, uuid.Nil, c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "ID tidak valid"})
	}
	return familyID, id, nil
}

// List godoc
// @Summary Daftar tagihan rutin keluarga
// @Tags bills
// @Security BearerAuth
// @Router /bills [get]
func (h *BillHandler) List(c *fiber.Ctx) error {
	familyID, _, err := billScope(c, false)
	if familyID == uuid.Nil {
		return err
	}
	bills, err := h.svc.List(familyID)
	if err != nil {
		return billError(c, err)
	}
	return c.JSON(fiber.Map{"data": bills, "message": "success"})
}

// Create godoc
// @Summary Tambah tagihan rutin
// @Tags bills
// @Security BearerAuth
// @Router /bills [post]
func (h *BillHandler) Create(c *fiber.Ctx) error {
	familyID, _, err := billScope(c, false)
	if familyID == uuid.Nil {
		return err
	}
	var req services.CreateBillRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "request tidak valid"})
	}
	bill, err := h.svc.Create(req, familyID, getUserID(c))
	if err != nil {
		return billError(c, err)
	}
	return c.Status(fiber.StatusCreated).JSON(fiber.Map{"data": bill, "message": "tagihan ditambahkan"})
}

// Update godoc
// @Summary Ubah tagihan rutin
// @Tags bills
// @Security BearerAuth
// @Router /bills/{id} [put]
func (h *BillHandler) Update(c *fiber.Ctx) error {
	familyID, id, err := billScope(c, true)
	if id == uuid.Nil {
		return err
	}
	var req services.UpdateBillRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "request tidak valid"})
	}
	bill, err := h.svc.Update(id, familyID, req)
	if err != nil {
		return billError(c, err)
	}
	return c.JSON(fiber.Map{"data": bill, "message": "tagihan diperbarui"})
}

// Delete godoc
// @Summary Hapus tagihan rutin (riwayat pengeluaran tetap tersimpan)
// @Tags bills
// @Security BearerAuth
// @Router /bills/{id} [delete]
func (h *BillHandler) Delete(c *fiber.Ctx) error {
	familyID, id, err := billScope(c, true)
	if id == uuid.Nil {
		return err
	}
	if err := h.svc.Delete(id, familyID); err != nil {
		return billError(c, err)
	}
	return c.JSON(fiber.Map{"message": "tagihan dihapus"})
}

// Pay godoc
// @Summary Tandai periode berjalan sudah dibayar dan catat sebagai pengeluaran
// @Tags bills
// @Security BearerAuth
// @Router /bills/{id}/pay [post]
func (h *BillHandler) Pay(c *fiber.Ctx) error {
	familyID, id, err := billScope(c, true)
	if id == uuid.Nil {
		return err
	}
	var req services.PayBillRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "request tidak valid"})
	}
	bill, err := h.svc.Pay(id, familyID, getUserID(c), req)
	if err != nil {
		return billError(c, err)
	}
	return c.JSON(fiber.Map{"data": bill, "message": "pembayaran dicatat"})
}

// Payments godoc
// @Summary Riwayat pembayaran tagihan
// @Tags bills
// @Security BearerAuth
// @Router /bills/{id}/payments [get]
func (h *BillHandler) Payments(c *fiber.Ctx) error {
	familyID, id, err := billScope(c, true)
	if id == uuid.Nil {
		return err
	}
	rows, err := h.svc.Payments(id, familyID)
	if err != nil {
		return billError(c, err)
	}
	return c.JSON(fiber.Map{"data": rows, "message": "success"})
}

// UndoPayment godoc
// @Summary Batalkan pembayaran terakhir (pengeluarannya ikut dihapus)
// @Tags bills
// @Security BearerAuth
// @Router /bills/{id}/payments/{payment_id} [delete]
func (h *BillHandler) UndoPayment(c *fiber.Ctx) error {
	familyID, id, err := billScope(c, true)
	if id == uuid.Nil {
		return err
	}
	paymentID, perr := uuid.Parse(c.Params("payment_id"))
	if perr != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "ID pembayaran tidak valid"})
	}
	bill, err := h.svc.UndoPayment(id, familyID, paymentID)
	if err != nil {
		return billError(c, err)
	}
	return c.JSON(fiber.Map{"data": bill, "message": "pembayaran dibatalkan"})
}
