package scheduler

import (
	"encoding/json"
	"fmt"
	"log"
	"sync"
	"time"

	"keluarga-app/backend/internal/config"
	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/prayer"
	"keluarga-app/backend/internal/repositories"
	"keluarga-app/backend/internal/services"

	"github.com/robfig/cron/v3"
)

// Jam lokal (zona keluarga) untuk pengingat yang tidak terikat waktu sholat.
const (
	fastingEveningHour = 20 // malam sebelum puasa sunnah
	fridayHour         = 6
	fridayMinute       = 30
	sahurLead          = 60 * time.Minute // sebelum imsak, khusus Ramadhan
	dzikirAfter        = 20 * time.Minute // setelah Subuh / Ashar
)

var prayerLabels = map[string]string{"subuh": "Subuh", "dzuhur": "Dzuhur", "ashar": "Ashar", "maghrib": "Maghrib", "isya": "Isya"}

type ibadahReminder struct {
	Key   string
	Title string
	Body  string
}

// IbadahNotifier mengecek setiap menit pengingat sholat, dzikir, puasa dan Jumat
// untuk keluarga yang mengaktifkannya, sesuai zona waktu dan lokasi masing-masing.
type IbadahNotifier struct {
	svc     *services.IbadahService
	subRepo *repositories.PushSubscriptionRepository
	pushCfg *config.PushConfig

	mu   sync.Mutex
	sent map[string]string // key → tanggal lokal, mencegah kirim ganda bila tick terlambat/berulang
}

func NewIbadahNotifier(svc *services.IbadahService, subRepo *repositories.PushSubscriptionRepository, pushCfg *config.PushConfig) *IbadahNotifier {
	return &IbadahNotifier{svc: svc, subRepo: subRepo, pushCfg: pushCfg, sent: map[string]string{}}
}

func (n *IbadahNotifier) StartScheduler() {
	if n.pushCfg.VAPIDPublicKey == "" || n.pushCfg.VAPIDPrivateKey == "" {
		log.Println("[Scheduler] VAPID key belum dikonfigurasi — pengingat ibadah dinonaktifkan")
		return
	}
	c := cron.New()
	if _, err := c.AddFunc("* * * * *", func() { n.tick(time.Now()) }); err != nil {
		log.Printf("[Scheduler] Gagal mendaftarkan pengingat ibadah: %v", err)
		return
	}
	c.Start()
	log.Println("[Scheduler] Pengingat ibadah aktif — dicek setiap menit")
}

func (n *IbadahNotifier) tick(now time.Time) {
	settings, err := n.svc.ReminderSettings()
	if err != nil {
		log.Printf("[Scheduler] Gagal ambil pengaturan ibadah: %v", err)
		return
	}
	for _, s := range settings {
		for _, r := range ibadahReminders(s, now) {
			if !n.markSent(s, r.Key, now) {
				continue
			}
			subs, err := n.subRepo.GetByFamily(s.FamilyID)
			if err != nil || len(subs) == 0 {
				continue
			}
			payload, _ := json.Marshal(map[string]string{"title": r.Title, "body": r.Body, "url": "/ibadah"})
			for _, sub := range subs {
				sendPush(n.pushCfg, n.subRepo, sub, string(payload))
			}
		}
	}
}

// markSent mencatat pengingat terkirim; false bila sudah pernah dikirim hari ini.
func (n *IbadahNotifier) markSent(s models.IbadahSetting, key string, now time.Time) bool {
	day := services.LocalToday(s, now).Format("2006-01-02")
	full := s.FamilyID.String() + "|" + key
	n.mu.Lock()
	defer n.mu.Unlock()
	if n.sent[full] == day {
		return false
	}
	// Bersihkan entri hari-hari sebelumnya agar map tidak tumbuh tanpa batas.
	if len(n.sent) > 1000 {
		for k, d := range n.sent {
			if d != day {
				delete(n.sent, k)
			}
		}
	}
	n.sent[full] = day
	return true
}

func sameMinute(a, b time.Time) bool { return a.Truncate(time.Minute).Equal(b.Truncate(time.Minute)) }

// ibadahReminders mengembalikan pengingat yang jatuh tepat pada menit `now` untuk satu keluarga.
func ibadahReminders(s models.IbadahSetting, now time.Time) []ibadahReminder {
	today := services.LocalToday(s, now)
	local := now.In(today.Location())
	zone := today.Location().String()
	times := services.PrayerTimes(s, today)
	var out []ibadahReminder

	if s.PrayerReminder {
		lead := time.Duration(s.PrayerLeadMinutes) * time.Minute
		for _, name := range prayer.Obligatory {
			at := times[name]
			if !sameMinute(local, at.Add(-lead)) {
				continue
			}
			label := prayerLabels[name]
			if name == "dzuhur" && today.Weekday() == time.Friday {
				label = "Jumat"
			}
			r := ibadahReminder{Key: "prayer:" + name}
			if lead > 0 {
				r.Title = fmt.Sprintf("%d menit lagi waktu %s", s.PrayerLeadMinutes, label)
				r.Body = fmt.Sprintf("%s pukul %s %s di %s. Yuk bersiap wudhu.", label, at.Format("15:04"), zone, s.City)
			} else {
				r.Title = fmt.Sprintf("Waktu sholat %s", label)
				r.Body = fmt.Sprintf("Sudah masuk waktu %s (%s %s) untuk %s.", label, at.Format("15:04"), zone, s.City)
			}
			out = append(out, r)
		}
	}

	if s.DzikirReminder {
		if sameMinute(local, times["subuh"].Add(dzikirAfter)) {
			out = append(out, ibadahReminder{Key: "dzikir:pagi", Title: "Dzikir pagi", Body: "Luangkan beberapa menit untuk dzikir pagi sebelum matahari terbit (" + times["terbit"].Format("15:04") + ")."})
		}
		if sameMinute(local, times["ashar"].Add(dzikirAfter)) {
			out = append(out, ibadahReminder{Key: "dzikir:petang", Title: "Dzikir petang", Body: "Waktunya dzikir petang sebelum Maghrib (" + times["maghrib"].Format("15:04") + ")."})
		}
	}

	if s.FastingReminder {
		tomorrow := today.AddDate(0, 0, 1)
		if local.Hour() == fastingEveningHour && local.Minute() == 0 {
			name, wajib := prayer.Fasting(tomorrow, s.HijriOffset)
			_, todayWajib := prayer.Fasting(today, s.HijriOffset)
			switch {
			case wajib && !todayWajib:
				out = append(out, ibadahReminder{Key: "fasting:eve", Title: "Besok perkiraan awal Ramadhan", Body: "Pantau hasil sidang isbat Kemenag malam ini dan siapkan sahur."})
			case name != "" && !wajib:
				out = append(out, ibadahReminder{Key: "fasting:eve", Title: "Besok " + name, Body: "Niatkan puasa sunnah dan siapkan sahur. Imsak " + services.PrayerTimes(s, tomorrow)["imsak"].Format("15:04") + "."})
			}
		}
		if _, wajib := prayer.Fasting(today, s.HijriOffset); wajib {
			if imsak := times["imsak"]; sameMinute(local, imsak.Add(-sahurLead)) {
				out = append(out, ibadahReminder{Key: "fasting:sahur", Title: "Waktunya sahur", Body: "Imsak pukul " + imsak.Format("15:04") + " " + zone + ". Selamat menunaikan ibadah puasa."})
			}
		}
	}

	if s.FridayReminder && today.Weekday() == time.Friday && local.Hour() == fridayHour && local.Minute() == fridayMinute {
		out = append(out, ibadahReminder{Key: "friday", Title: "Jumat Mubarak", Body: "Perbanyak shalawat, baca Al-Kahfi, dan bersiap sholat Jumat (" + times["dzuhur"].Format("15:04") + ")."})
	}
	return out
}
