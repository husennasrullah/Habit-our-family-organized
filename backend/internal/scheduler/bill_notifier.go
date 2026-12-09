package scheduler

import (
	"encoding/json"
	"fmt"
	"log"
	"math"
	"strings"
	"time"

	"keluarga-app/backend/internal/config"
	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/repositories"
	"keluarga-app/backend/internal/services"

	"github.com/robfig/cron/v3"
)

var wib = time.FixedZone("WIB", 7*60*60)

// BillNotifier mengirim satu ringkasan pengingat tagihan per keluarga setiap pagi.
type BillNotifier struct {
	billSvc *services.BillService
	subRepo *repositories.PushSubscriptionRepository
	pushCfg *config.PushConfig
}

func NewBillNotifier(billSvc *services.BillService, subRepo *repositories.PushSubscriptionRepository, pushCfg *config.PushConfig) *BillNotifier {
	return &BillNotifier{billSvc: billSvc, subRepo: subRepo, pushCfg: pushCfg}
}

func (n *BillNotifier) StartScheduler() {
	if n.pushCfg.VAPIDPublicKey == "" || n.pushCfg.VAPIDPrivateKey == "" {
		log.Println("[Scheduler] VAPID key belum dikonfigurasi — pengingat tagihan dinonaktifkan")
		return
	}
	schedule := n.pushCfg.BillNotificationTime
	if schedule == "" {
		schedule = "0 7 * * *" // 07:00 WIB: setelah notifikasi menu, sebelum jam kerja
	}
	c := cron.New(cron.WithLocation(wib))
	if _, err := c.AddFunc(schedule, n.sendDaily); err != nil {
		log.Printf("[Scheduler] Gagal mendaftarkan pengingat tagihan: %v", err)
		return
	}
	c.Start()
	log.Printf("[Scheduler] Pengingat tagihan aktif — jadwal: %s", schedule)
}

func (n *BillNotifier) sendDaily() {
	familyIDs, err := n.subRepo.GetAllFamilyIDs()
	if err != nil {
		log.Printf("[Scheduler] Gagal ambil family IDs: %v", err)
		return
	}
	now := time.Now()
	for _, familyID := range familyIDs {
		bills, err := n.billSvc.DueForReminder(familyID, now)
		if err != nil {
			log.Printf("[Scheduler] Gagal ambil tagihan keluarga %s: %v", familyID, err)
			continue
		}
		payload, ok := buildBillReminder(bills, now)
		if !ok {
			continue
		}
		subs, err := n.subRepo.GetAdultsByFamily(familyID)
		if err != nil {
			continue
		}
		for _, sub := range subs {
			sendPush(n.pushCfg, n.subRepo, sub, payload)
		}
	}
}

// shouldRemind: hari pengingat (H-N), H-1, hari H, H+1, lalu seminggu sekali selama masih terlambat.
// Tidak mengirim setiap hari supaya pengingat tidak diabaikan.
func shouldRemind(daysLeft, reminderDays int) bool {
	switch {
	case daysLeft == reminderDays, daysLeft == 1, daysLeft == 0, daysLeft == -1:
		return true
	case daysLeft < -1:
		return -daysLeft%7 == 0
	}
	return false
}

func rupiah(amount float64) string {
	n := int64(math.Round(amount))
	s := fmt.Sprintf("%d", n)
	var b strings.Builder
	for i, ch := range s {
		if i > 0 && (len(s)-i)%3 == 0 {
			b.WriteByte('.')
		}
		b.WriteRune(ch)
	}
	return "Rp " + b.String()
}

func dueLabel(daysLeft int) string {
	switch {
	case daysLeft < 0:
		return fmt.Sprintf("terlambat %d hari", -daysLeft)
	case daysLeft == 0:
		return "jatuh tempo hari ini"
	case daysLeft == 1:
		return "jatuh tempo besok"
	}
	return fmt.Sprintf("jatuh tempo %d hari lagi", daysLeft)
}

// buildBillReminder menyusun satu notifikasi ringkas; ok=false bila tidak ada yang perlu diingatkan hari ini.
func buildBillReminder(bills []models.Bill, now time.Time) (string, bool) {
	n := now.In(wib)
	today := time.Date(n.Year(), n.Month(), n.Day(), 0, 0, 0, 0, wib)
	var lines []string
	overdue := 0
	for _, b := range bills {
		if !b.IsActive {
			continue
		}
		raw := b.NextDueDate
		if len(raw) > 10 {
			raw = raw[:10]
		}
		due, err := time.ParseInLocation("2006-01-02", raw, wib)
		if err != nil {
			continue
		}
		days := int(due.Sub(today).Hours() / 24)
		if !shouldRemind(days, b.ReminderDays) {
			continue
		}
		if days < 0 {
			overdue++
		}
		lines = append(lines, fmt.Sprintf("• %s %s (%s)", b.Name, dueLabel(days), rupiah(b.Amount)))
	}
	if len(lines) == 0 {
		return "", false
	}
	extra := ""
	if len(lines) > 4 {
		extra = fmt.Sprintf("\n…dan %d tagihan lain", len(lines)-4)
		lines = lines[:4]
	}
	title := "Pengingat tagihan keluarga"
	if overdue > 0 {
		title = fmt.Sprintf("%d tagihan lewat jatuh tempo", overdue)
	}
	payload, _ := json.Marshal(map[string]string{"title": title, "body": strings.Join(lines, "\n") + extra, "url": "/bills"})
	return string(payload), true
}
