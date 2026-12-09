package services

import (
	"errors"
	"fmt"
	"math"
	"strings"
	"time"
	"unicode/utf8"

	"keluarga-app/backend/internal/models"
	"keluarga-app/backend/internal/prayer"
	"keluarga-app/backend/internal/repositories"

	"github.com/google/uuid"
)

var (
	ErrIbadahInvalid   = errors.New("data ibadah tidak valid")
	ErrIbadahForbidden = errors.New("tidak boleh mengubah catatan ibadah anggota ini")
)

func ibadahInvalid(msg string) error { return fmt.Errorf("%w: %s", ErrIbadahInvalid, msg) }

// Lokasi bawaan sebelum keluarga mengatur kota: Jakarta Pusat (Monas).
const (
	defaultIbadahCity = "Jakarta"
	defaultIbadahLat  = -6.1754
	defaultIbadahLng  = 106.8272
	ibadahLogBackDays = 30 // catatan boleh diisi/diperbaiki sampai 30 hari ke belakang
	maxScheduleDays   = 31
	maxLogRangeDays   = 62
)

// IbadahSettings adalah bentuk pengaturan yang dikirim ke klien.
type IbadahSettings struct {
	Configured        bool           `json:"configured"`
	City              string         `json:"city"`
	Latitude          float64        `json:"latitude"`
	Longitude         float64        `json:"longitude"`
	Timezone          string         `json:"timezone"`
	ZoneLabel         string         `json:"zone_label"`
	HijriOffset       int            `json:"hijri_offset"`
	Adjustments       map[string]int `json:"adjustments"`
	PrayerReminder    bool           `json:"prayer_reminder"`
	PrayerLeadMinutes int            `json:"prayer_lead_minutes"`
	DzikirReminder    bool           `json:"dzikir_reminder"`
	FastingReminder   bool           `json:"fasting_reminder"`
	FridayReminder    bool           `json:"friday_reminder"`
	Qibla             float64        `json:"qibla"`
	Today             string         `json:"today"`
}

type UpdateIbadahSettingsRequest struct {
	City              *string        `json:"city"`
	Latitude          *float64       `json:"latitude"`
	Longitude         *float64       `json:"longitude"`
	Timezone          *string        `json:"timezone"`
	HijriOffset       *int           `json:"hijri_offset"`
	Adjustments       map[string]int `json:"adjustments"`
	PrayerReminder    *bool          `json:"prayer_reminder"`
	PrayerLeadMinutes *int           `json:"prayer_lead_minutes"`
	DzikirReminder    *bool          `json:"dzikir_reminder"`
	FastingReminder   *bool          `json:"fasting_reminder"`
	FridayReminder    *bool          `json:"friday_reminder"`
}

type FastingInfo struct {
	Name  string `json:"name"`
	Wajib bool   `json:"wajib"`
}

type ScheduleDay struct {
	Date    string            `json:"date"`
	Hijri   prayer.Hijri      `json:"hijri"`
	Times   map[string]string `json:"times"`
	Fasting *FastingInfo      `json:"fasting"`
}

// UpdateIbadahLogRequest: hanya field yang dikirim yang diubah.
type UpdateIbadahLogRequest struct {
	Subuh        *bool `json:"subuh"`
	Dzuhur       *bool `json:"dzuhur"`
	Ashar        *bool `json:"ashar"`
	Maghrib      *bool `json:"maghrib"`
	Isya         *bool `json:"isya"`
	Tahajud      *bool `json:"tahajud"`
	Dhuha        *bool `json:"dhuha"`
	DzikirPagi   *bool `json:"dzikir_pagi"`
	DzikirPetang *bool `json:"dzikir_petang"`
	Puasa        *bool `json:"puasa"`
	Sedekah      *bool `json:"sedekah"`
	TilawahPages *int  `json:"tilawah_pages"`
}

type IbadahService struct {
	repo *repositories.IbadahRepository
	now  func() time.Time
}

func NewIbadahService(repo *repositories.IbadahRepository) *IbadahService {
	return &IbadahService{repo: repo, now: time.Now}
}

// defaultIbadahSetting dipakai sebelum keluarga menyimpan pengaturan.
func defaultIbadahSetting(familyID uuid.UUID) models.IbadahSetting {
	return models.IbadahSetting{
		FamilyID: familyID, City: defaultIbadahCity, Latitude: defaultIbadahLat, Longitude: defaultIbadahLng,
		Timezone: prayer.Zones[0].Name,
	}
}

func ibadahZone(s models.IbadahSetting) prayer.Zone {
	if z, ok := prayer.ZoneByName(s.Timezone); ok {
		return z
	}
	return prayer.Zones[0]
}

func zoneMatches(longitude float64, z prayer.Zone) bool {
	return math.Abs(longitude/15-float64(z.Offset)) <= 0.9
}

func adjustments(s models.IbadahSetting) map[string]int {
	return map[string]int{"subuh": s.AdjSubuh, "dzuhur": s.AdjDzuhur, "ashar": s.AdjAshar, "maghrib": s.AdjMaghrib, "isya": s.AdjIsya}
}

// LocalToday mengembalikan tanggal hari ini di zona keluarga (jam 00:00 zona tersebut).
func LocalToday(s models.IbadahSetting, now time.Time) time.Time {
	n := now.In(ibadahZone(s).Location())
	return time.Date(n.Year(), n.Month(), n.Day(), 0, 0, 0, 0, n.Location())
}

// PrayerTimes menghitung jadwal satu tanggal lengkap dengan koreksi menit keluarga.
// Imsak mengikuti koreksi Subuh agar tetap 10 menit sebelumnya.
func PrayerTimes(s models.IbadahSetting, date time.Time) prayer.Times {
	t := prayer.Compute(date, s.Latitude, s.Longitude, ibadahZone(s))
	for name, min := range adjustments(s) {
		t[name] = t[name].Add(time.Duration(min) * time.Minute)
	}
	t["imsak"] = t["imsak"].Add(time.Duration(s.AdjSubuh) * time.Minute)
	return t
}

func fastingFor(date time.Time, offset int) *FastingInfo {
	if name, wajib := prayer.Fasting(date, offset); name != "" {
		return &FastingInfo{Name: name, Wajib: wajib}
	}
	return nil
}

func (s *IbadahService) setting(familyID uuid.UUID) (models.IbadahSetting, bool, error) {
	row, err := s.repo.Setting(familyID)
	if err != nil {
		return models.IbadahSetting{}, false, err
	}
	if row == nil {
		return defaultIbadahSetting(familyID), false, nil
	}
	return *row, true, nil
}

func (s *IbadahService) present(row models.IbadahSetting, configured bool) IbadahSettings {
	z := ibadahZone(row)
	return IbadahSettings{
		Configured: configured, City: row.City, Latitude: row.Latitude, Longitude: row.Longitude,
		Timezone: z.Name, ZoneLabel: z.Label, HijriOffset: row.HijriOffset, Adjustments: adjustments(row),
		PrayerReminder: row.PrayerReminder, PrayerLeadMinutes: row.PrayerLeadMinutes,
		DzikirReminder: row.DzikirReminder, FastingReminder: row.FastingReminder, FridayReminder: row.FridayReminder,
		Qibla: math.Round(prayer.Qibla(row.Latitude, row.Longitude)*10) / 10,
		Today: LocalToday(row, s.now()).Format("2006-01-02"),
	}
}

func (s *IbadahService) Settings(familyID uuid.UUID) (IbadahSettings, error) {
	row, configured, err := s.setting(familyID)
	if err != nil {
		return IbadahSettings{}, err
	}
	return s.present(row, configured), nil
}

func (s *IbadahService) UpdateSettings(familyID, userID uuid.UUID, req UpdateIbadahSettingsRequest) (IbadahSettings, error) {
	row, _, err := s.setting(familyID)
	if err != nil {
		return IbadahSettings{}, err
	}
	if req.City != nil {
		city := strings.TrimSpace(*req.City)
		if city == "" || utf8.RuneCountInString(city) > 80 {
			return IbadahSettings{}, ibadahInvalid("nama kota wajib diisi (maksimal 80 karakter)")
		}
		row.City = city
	}
	if req.Latitude != nil {
		row.Latitude = *req.Latitude
	}
	if req.Longitude != nil {
		row.Longitude = *req.Longitude
	}
	// Di atas ±65° matahari bisa tidak terbenam/terbit sehingga sudut Subuh/Isya tak terdefinisi.
	if math.IsNaN(row.Latitude) || row.Latitude < -65 || row.Latitude > 65 {
		return IbadahSettings{}, ibadahInvalid("lintang harus di antara -65 dan 65")
	}
	if math.IsNaN(row.Longitude) || row.Longitude < -180 || row.Longitude > 180 {
		return IbadahSettings{}, ibadahInvalid("bujur harus di antara -180 dan 180")
	}
	if req.Timezone != nil {
		if _, ok := prayer.ZoneByName(*req.Timezone); !ok {
			return IbadahSettings{}, ibadahInvalid("zona waktu harus WIB, WITA, atau WIT")
		}
		row.Timezone = *req.Timezone
	}
	// Koordinat yang tidak cocok dengan zonanya (mis. Makassar dengan WIB) menggeser semua jadwal
	// hampir satu jam. Batas 0,9 jam waktu matahari masih menerima semua wilayah sah di Indonesia
	// (Sabang/WIB -0,65; Bali/WITA -0,32; Merauke/WIT +0,36) tetapi menolak Makassar/WIB (+0,96).
	if !zoneMatches(row.Longitude, ibadahZone(row)) {
		return IbadahSettings{}, ibadahInvalid("koordinat tidak cocok dengan zona waktu " + ibadahZone(row).Label)
	}
	if req.HijriOffset != nil {
		if *req.HijriOffset < -2 || *req.HijriOffset > 2 {
			return IbadahSettings{}, ibadahInvalid("koreksi Hijriah antara -2 dan 2 hari")
		}
		row.HijriOffset = *req.HijriOffset
	}
	for name, min := range req.Adjustments {
		if min < -10 || min > 10 {
			return IbadahSettings{}, ibadahInvalid("koreksi waktu sholat antara -10 dan 10 menit")
		}
		switch name {
		case "subuh":
			row.AdjSubuh = min
		case "dzuhur":
			row.AdjDzuhur = min
		case "ashar":
			row.AdjAshar = min
		case "maghrib":
			row.AdjMaghrib = min
		case "isya":
			row.AdjIsya = min
		default:
			return IbadahSettings{}, ibadahInvalid("koreksi hanya untuk lima waktu sholat")
		}
	}
	if req.PrayerLeadMinutes != nil {
		if *req.PrayerLeadMinutes < 0 || *req.PrayerLeadMinutes > 30 {
			return IbadahSettings{}, ibadahInvalid("pengingat sebelum adzan antara 0 dan 30 menit")
		}
		row.PrayerLeadMinutes = *req.PrayerLeadMinutes
	}
	setBool := func(dst *bool, v *bool) {
		if v != nil {
			*dst = *v
		}
	}
	setBool(&row.PrayerReminder, req.PrayerReminder)
	setBool(&row.DzikirReminder, req.DzikirReminder)
	setBool(&row.FastingReminder, req.FastingReminder)
	setBool(&row.FridayReminder, req.FridayReminder)
	row.FamilyID = familyID
	row.UpdatedBy = userID
	row.UpdatedAt = s.now()
	row.DeletedAt.Valid = false
	if err := s.repo.SaveSetting(&row); err != nil {
		return IbadahSettings{}, err
	}
	return s.present(row, true), nil
}

// Schedule mengembalikan jadwal `days` hari mulai `from` (default: hari ini di zona keluarga).
func (s *IbadahService) Schedule(familyID uuid.UUID, from string, days int) ([]ScheduleDay, error) {
	row, _, err := s.setting(familyID)
	if err != nil {
		return nil, err
	}
	loc := ibadahZone(row).Location()
	start := LocalToday(row, s.now())
	if from != "" {
		d, err := time.ParseInLocation("2006-01-02", from, loc)
		if err != nil || d.Year() < 2000 || d.Year() > 2100 {
			return nil, ibadahInvalid("tanggal tidak valid")
		}
		start = d
	}
	if days <= 0 {
		days = 1
	}
	if days > maxScheduleDays {
		return nil, ibadahInvalid(fmt.Sprintf("maksimal %d hari", maxScheduleDays))
	}
	out := make([]ScheduleDay, 0, days)
	for i := 0; i < days; i++ {
		d := start.AddDate(0, 0, i)
		t := PrayerTimes(row, d)
		times := make(map[string]string, len(prayer.Names))
		for _, name := range prayer.Names {
			times[name] = t[name].Format("15:04")
		}
		out = append(out, ScheduleDay{Date: d.Format("2006-01-02"), Hijri: prayer.ToHijri(d, row.HijriOffset), Times: times, Fasting: fastingFor(d, row.HijriOffset)})
	}
	return out, nil
}

// IslamicDays mengembalikan hari besar Islam terdekat (perkiraan, setahun ke depan).
func (s *IbadahService) IslamicDays(familyID uuid.UUID) ([]prayer.IslamicDay, error) {
	row, _, err := s.setting(familyID)
	if err != nil {
		return nil, err
	}
	return prayer.UpcomingIslamicDays(LocalToday(row, s.now()), row.HijriOffset, 400, 8), nil
}

func (s *IbadahService) parseRange(row models.IbadahSetting, from, to string) (string, string, error) {
	loc := ibadahZone(row).Location()
	f, err1 := time.ParseInLocation("2006-01-02", from, loc)
	t, err2 := time.ParseInLocation("2006-01-02", to, loc)
	if err1 != nil || err2 != nil || f.Year() < 2000 || t.Year() > 2100 {
		return "", "", ibadahInvalid("rentang tanggal tidak valid")
	}
	if t.Before(f) || t.Sub(f) > maxLogRangeDays*24*time.Hour {
		return "", "", ibadahInvalid(fmt.Sprintf("rentang maksimal %d hari", maxLogRangeDays))
	}
	return from, to, nil
}

func normalizeLogs(rows []models.IbadahLog) []models.IbadahLog {
	for i := range rows {
		if len(rows[i].Date) > 10 {
			rows[i].Date = rows[i].Date[:10]
		}
	}
	return rows
}

func (s *IbadahService) Logs(familyID uuid.UUID, from, to string) ([]models.IbadahLog, error) {
	row, _, err := s.setting(familyID)
	if err != nil {
		return nil, err
	}
	if from, to, err = s.parseRange(row, from, to); err != nil {
		return nil, err
	}
	rows, err := s.repo.Logs(familyID, from, to)
	return normalizeLogs(rows), err
}

// canLogFor: setiap anggota (kecuali view_only) mencatat ibadahnya sendiri; orang tua
// (admin/member) juga boleh mengisi catatan anak yang masih kecil.
func canLogFor(actorRole string, self bool, targetRole string) bool {
	if actorRole == "view_only" || targetRole == "" {
		return false
	}
	if self {
		return true
	}
	return (actorRole == "admin" || actorRole == "member") && targetRole == "child"
}

func (s *IbadahService) UpdateLog(familyID, actorID uuid.UUID, actorRole string, memberID uuid.UUID, date string, req UpdateIbadahLogRequest) (*models.IbadahLog, error) {
	if memberID == uuid.Nil {
		memberID = actorID
	}
	targetRole, err := s.repo.MemberRole(memberID, familyID)
	if err != nil {
		return nil, err
	}
	if !canLogFor(actorRole, memberID == actorID, targetRole) {
		return nil, ErrIbadahForbidden
	}
	row, _, err := s.setting(familyID)
	if err != nil {
		return nil, err
	}
	loc := ibadahZone(row).Location()
	d, perr := time.ParseInLocation("2006-01-02", date, loc)
	today := LocalToday(row, s.now())
	if perr != nil {
		return nil, ibadahInvalid("tanggal tidak valid")
	}
	if d.After(today) {
		return nil, ibadahInvalid("tidak bisa mencatat untuk tanggal yang akan datang")
	}
	if today.Sub(d) > ibadahLogBackDays*24*time.Hour {
		return nil, ibadahInvalid(fmt.Sprintf("catatan hanya bisa diubah sampai %d hari ke belakang", ibadahLogBackDays))
	}

	log := &models.IbadahLog{FamilyID: familyID, MemberID: memberID, Date: d.Format("2006-01-02")}
	var cols []string
	set := func(col string, dst *bool, v *bool) {
		if v != nil {
			*dst = *v
			cols = append(cols, col)
		}
	}
	set("subuh", &log.Subuh, req.Subuh)
	set("dzuhur", &log.Dzuhur, req.Dzuhur)
	set("ashar", &log.Ashar, req.Ashar)
	set("maghrib", &log.Maghrib, req.Maghrib)
	set("isya", &log.Isya, req.Isya)
	set("tahajud", &log.Tahajud, req.Tahajud)
	set("dhuha", &log.Dhuha, req.Dhuha)
	set("dzikir_pagi", &log.DzikirPagi, req.DzikirPagi)
	set("dzikir_petang", &log.DzikirPetang, req.DzikirPetang)
	set("puasa", &log.Puasa, req.Puasa)
	set("sedekah", &log.Sedekah, req.Sedekah)
	if req.TilawahPages != nil {
		if *req.TilawahPages < 0 || *req.TilawahPages > 604 {
			return nil, ibadahInvalid("tilawah antara 0 dan 604 halaman")
		}
		log.TilawahPages = *req.TilawahPages
		cols = append(cols, "tilawah_pages")
	}
	if len(cols) == 0 {
		return nil, ibadahInvalid("tidak ada perubahan")
	}
	saved, err := s.repo.UpsertLog(log, cols)
	if err != nil {
		return nil, err
	}
	if len(saved.Date) > 10 {
		saved.Date = saved.Date[:10]
	}
	return saved, nil
}

// ReminderSettings dipakai scheduler.
func (s *IbadahService) ReminderSettings() ([]models.IbadahSetting, error) {
	return s.repo.ReminderSettings()
}
