package scheduler

import (
	"encoding/json"
	"fmt"
	"log"
	"strings"
	"time"

	"keluarga-app/backend/internal/config"
	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/repositories"
	"keluarga-app/backend/internal/services"

	"github.com/google/uuid"
	"github.com/robfig/cron/v3"
)

// TaskNotifier mengirim pengingat tugas setiap pagi: tiap anggota menerima
// daftar tugasnya sendiri (hari ini + terlambat); orang tua juga menerima
// tugas yang belum dibagikan dan tugas anak yang menunggu dicek.
type TaskNotifier struct {
	taskSvc *services.TaskService
	subRepo *repositories.PushSubscriptionRepository
	pushCfg *config.PushConfig
}

func NewTaskNotifier(taskSvc *services.TaskService, subRepo *repositories.PushSubscriptionRepository, pushCfg *config.PushConfig) *TaskNotifier {
	return &TaskNotifier{taskSvc: taskSvc, subRepo: subRepo, pushCfg: pushCfg}
}

func (n *TaskNotifier) StartScheduler() {
	if n.pushCfg.VAPIDPublicKey == "" || n.pushCfg.VAPIDPrivateKey == "" {
		log.Println("[Scheduler] VAPID key belum dikonfigurasi — pengingat tugas dinonaktifkan")
		return
	}
	schedule := "30 6 * * *" // 06:30 WIB: sebelum berangkat sekolah/kerja
	c := cron.New(cron.WithLocation(wib))
	if _, err := c.AddFunc(schedule, n.sendDaily); err != nil {
		log.Printf("[Scheduler] Gagal mendaftarkan pengingat tugas: %v", err)
		return
	}
	c.Start()
	log.Printf("[Scheduler] Pengingat tugas aktif — jadwal: %s", schedule)
}

func (n *TaskNotifier) sendDaily() {
	familyIDs, err := n.subRepo.GetAllFamilyIDs()
	if err != nil {
		log.Printf("[Scheduler] Gagal ambil family IDs: %v", err)
		return
	}
	now := time.Now()
	for _, familyID := range familyIDs {
		tasks, err := n.taskSvc.DueForReminder(familyID, now)
		if err != nil {
			log.Printf("[Scheduler] Gagal ambil tugas keluarga %s: %v", familyID, err)
			continue
		}
		awaiting, err := n.taskSvc.AwaitingApproval(familyID)
		if err != nil {
			awaiting = 0
		}
		subs, err := n.subRepo.GetByFamily(familyID)
		if err != nil {
			continue
		}
		adults, err := n.subRepo.GetAdultsByFamily(familyID)
		if err != nil {
			continue
		}
		isAdult := map[uuid.UUID]bool{}
		for _, s := range adults {
			isAdult[s.MemberID] = true
		}
		for _, sub := range subs {
			if payload, ok := buildTaskReminder(tasks, sub.MemberID, isAdult[sub.MemberID], awaiting, now); ok {
				sendPush(n.pushCfg, n.subRepo, sub, payload)
			}
		}
	}
}

// buildTaskReminder menyusun pengingat untuk satu anggota; ok=false bila tidak ada isinya.
func buildTaskReminder(tasks []models.Task, member uuid.UUID, adult bool, awaiting int64, now time.Time) (string, bool) {
	today := now.In(wib).Format("2006-01-02")
	var lines []string
	overdue, unassigned := 0, 0
	for _, t := range tasks {
		if t.AssignedTo == nil {
			unassigned++
			continue
		}
		if *t.AssignedTo != member {
			continue
		}
		due := ""
		if t.DueDate != nil {
			due = strings.Split(*t.DueDate, "T")[0]
		}
		label := t.Title
		if due != "" && due < today {
			overdue++
			label += " (terlambat)"
		}
		lines = append(lines, "• "+label)
	}
	if adult && unassigned > 0 {
		lines = append(lines, fmt.Sprintf("• %d tugas belum dibagikan", unassigned))
	}
	if adult && awaiting > 0 {
		lines = append(lines, fmt.Sprintf("• %d tugas anak menunggu dicek", awaiting))
	}
	if len(lines) == 0 {
		return "", false
	}
	extra := ""
	if len(lines) > 5 {
		extra = fmt.Sprintf("\n…dan %d lainnya", len(lines)-5)
		lines = lines[:5]
	}
	title := "Tugasmu hari ini"
	if overdue > 0 {
		title = fmt.Sprintf("Tugasmu hari ini · %d terlambat", overdue)
	}
	payload, _ := json.Marshal(map[string]string{"title": title, "body": strings.Join(lines, "\n") + extra, "url": "/tasks"})
	return string(payload), true
}
