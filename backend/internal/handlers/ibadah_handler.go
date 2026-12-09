package handlers

import (
	"errors"
	"log"
	"strings"

	"keluarga-app/backend/internal/services"

	"github.com/gofiber/fiber/v2"
	"github.com/google/uuid"
)

type IbadahHandler struct{ svc *services.IbadahService }

func NewIbadahHandler(svc *services.IbadahService) *IbadahHandler { return &IbadahHandler{svc: svc} }

func ibadahError(c *fiber.Ctx, err error) error {
	switch {
	case errors.Is(err, services.ErrIbadahInvalid):
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": strings.TrimPrefix(err.Error(), services.ErrIbadahInvalid.Error()+": ")})
	case errors.Is(err, services.ErrIbadahForbidden):
		return c.Status(fiber.StatusForbidden).JSON(fiber.Map{"message": err.Error()})
	}
	log.Printf("ibadah: %v", err)
	return c.Status(fiber.StatusInternalServerError).JSON(fiber.Map{"message": "gagal memproses data ibadah"})
}

func ibadahFamily(c *fiber.Ctx) (uuid.UUID, error) {
	familyID := getFamilyID(c)
	if familyID == uuid.Nil {
		return uuid.Nil, c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "belum bergabung ke keluarga"})
	}
	return familyID, nil
}

// Settings godoc
// @Summary Lokasi, zona waktu, koreksi dan pengingat ibadah keluarga
// @Tags ibadah
// @Security BearerAuth
// @Router /ibadah/settings [get]
func (h *IbadahHandler) Settings(c *fiber.Ctx) error {
	familyID, err := ibadahFamily(c)
	if familyID == uuid.Nil {
		return err
	}
	out, err := h.svc.Settings(familyID)
	if err != nil {
		return ibadahError(c, err)
	}
	return c.JSON(fiber.Map{"data": out, "message": "success"})
}

// UpdateSettings godoc
// @Summary Ubah pengaturan ibadah keluarga (admin/anggota dewasa)
// @Tags ibadah
// @Security BearerAuth
// @Router /ibadah/settings [put]
func (h *IbadahHandler) UpdateSettings(c *fiber.Ctx) error {
	familyID, err := ibadahFamily(c)
	if familyID == uuid.Nil {
		return err
	}
	var req services.UpdateIbadahSettingsRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "request tidak valid"})
	}
	out, err := h.svc.UpdateSettings(familyID, getUserID(c), req)
	if err != nil {
		return ibadahError(c, err)
	}
	return c.JSON(fiber.Map{"data": out, "message": "pengaturan ibadah disimpan"})
}

// Schedule godoc
// @Summary Jadwal sholat (metode Kemenag), tanggal Hijriah dan anjuran puasa
// @Tags ibadah
// @Security BearerAuth
// @Param from query string false "YYYY-MM-DD, default hari ini"
// @Param days query int false "1–31, default 1"
// @Router /ibadah/schedule [get]
func (h *IbadahHandler) Schedule(c *fiber.Ctx) error {
	familyID, err := ibadahFamily(c)
	if familyID == uuid.Nil {
		return err
	}
	out, err := h.svc.Schedule(familyID, c.Query("from"), c.QueryInt("days", 1))
	if err != nil {
		return ibadahError(c, err)
	}
	return c.JSON(fiber.Map{"data": out, "message": "success"})
}

// IslamicDays godoc
// @Summary Hari besar Islam terdekat (perkiraan kalender Hijriah)
// @Tags ibadah
// @Security BearerAuth
// @Router /ibadah/islamic-days [get]
func (h *IbadahHandler) IslamicDays(c *fiber.Ctx) error {
	familyID, err := ibadahFamily(c)
	if familyID == uuid.Nil {
		return err
	}
	out, err := h.svc.IslamicDays(familyID)
	if err != nil {
		return ibadahError(c, err)
	}
	return c.JSON(fiber.Map{"data": out, "message": "success"})
}

// Logs godoc
// @Summary Catatan ibadah seluruh anggota keluarga dalam rentang tanggal
// @Tags ibadah
// @Security BearerAuth
// @Router /ibadah/logs [get]
func (h *IbadahHandler) Logs(c *fiber.Ctx) error {
	familyID, err := ibadahFamily(c)
	if familyID == uuid.Nil {
		return err
	}
	out, err := h.svc.Logs(familyID, c.Query("from"), c.Query("to"))
	if err != nil {
		return ibadahError(c, err)
	}
	return c.JSON(fiber.Map{"data": out, "message": "success"})
}

// UpdateLog godoc
// @Summary Centang ibadah harian (milik sendiri, atau milik anak untuk orang tua)
// @Tags ibadah
// @Security BearerAuth
// @Param member_id query string false "default: diri sendiri"
// @Router /ibadah/logs/{date} [put]
func (h *IbadahHandler) UpdateLog(c *fiber.Ctx) error {
	familyID, err := ibadahFamily(c)
	if familyID == uuid.Nil {
		return err
	}
	var memberID uuid.UUID
	if raw := c.Query("member_id"); raw != "" {
		id, perr := uuid.Parse(raw)
		if perr != nil {
			return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "ID anggota tidak valid"})
		}
		memberID = id
	}
	var req services.UpdateIbadahLogRequest
	if err := c.BodyParser(&req); err != nil {
		return c.Status(fiber.StatusBadRequest).JSON(fiber.Map{"message": "request tidak valid"})
	}
	role, _ := c.Locals("role").(string)
	out, err := h.svc.UpdateLog(familyID, getUserID(c), role, memberID, c.Params("date"), req)
	if err != nil {
		return ibadahError(c, err)
	}
	return c.JSON(fiber.Map{"data": out, "message": "catatan ibadah disimpan"})
}
