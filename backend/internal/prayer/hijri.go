package prayer

import (
	"fmt"
	"math"
	"time"
)

// Kalender Hijriah tabular (aritmetika, siklus 30 tahun). Hasilnya bisa berbeda ±1 hari
// dengan penetapan Kemenag (rukyat/isbat), karena itu keluarga bisa mengatur koreksi hari.

var HijriMonths = []string{
	"Muharram", "Safar", "Rabiul Awal", "Rabiul Akhir", "Jumadil Awal", "Jumadil Akhir",
	"Rajab", "Sya'ban", "Ramadhan", "Syawal", "Dzulqa'dah", "Dzulhijjah",
}

type Hijri struct {
	Year  int    `json:"year"`
	Month int    `json:"month"`
	Day   int    `json:"day"`
	Label string `json:"label"`
}

const islamicEpochJDN = 1948440

func gregorianToJDN(y int, m time.Month, d int) int {
	a := (14 - int(m)) / 12
	yy := y + 4800 - a
	mm := int(m) + 12*a - 3
	return d + (153*mm+2)/5 + 365*yy + yy/4 - yy/100 + yy/400 - 32045
}

func islamicToJDN(y, m, d int) int {
	return d + int(math.Ceil(29.5*float64(m-1))) + (y-1)*354 + (3+11*y)/30 + islamicEpochJDN - 1
}

// ToHijri mengubah tanggal kalender (Y-M-D date) ke Hijriah dengan koreksi `offset` hari.
func ToHijri(date time.Time, offset int) Hijri {
	jdn := gregorianToJDN(date.Year(), date.Month(), date.Day()) + offset
	year := (30*(jdn-islamicEpochJDN) + 10646) / 10631
	month := int(math.Ceil(float64(jdn-(29+islamicToJDN(year, 1, 1)))/29.5)) + 1
	if month > 12 {
		month = 12
	}
	if month < 1 {
		month = 1
	}
	day := jdn - islamicToJDN(year, month, 1) + 1
	return Hijri{Year: year, Month: month, Day: day, Label: fmt.Sprintf("%d %s %d H", day, HijriMonths[month-1], year)}
}

// Hari besar Islam (perkiraan).
type IslamicDay struct {
	Date  string `json:"date"`
	Name  string `json:"name"`
	Hijri string `json:"hijri"`
	Note  string `json:"note,omitempty"`
}

type dayRule struct {
	month, day int
	name, note string
}

var islamicDays = []dayRule{
	{1, 1, "Tahun Baru Islam", ""},
	{1, 10, "Hari Asyura", "Sunnah puasa Tasu'a & Asyura (9–10 Muharram)"},
	{3, 12, "Maulid Nabi Muhammad ﷺ", ""},
	{7, 27, "Isra Mi'raj", ""},
	{8, 15, "Nisfu Sya'ban", ""},
	{9, 1, "Awal Ramadhan", "Menunggu sidang isbat Kemenag"},
	{9, 17, "Nuzulul Qur'an", ""},
	{10, 1, "Idul Fitri", "Menunggu sidang isbat Kemenag"},
	{12, 9, "Hari Arafah", "Sunnah puasa Arafah"},
	{12, 10, "Idul Adha", ""},
}

// UpcomingIslamicDays mencari hari besar dalam `days` hari mulai `from`.
func UpcomingIslamicDays(from time.Time, offset, days, limit int) []IslamicDay {
	out := []IslamicDay{}
	start := time.Date(from.Year(), from.Month(), from.Day(), 0, 0, 0, 0, time.UTC)
	for i := 0; i < days && len(out) < limit; i++ {
		d := start.AddDate(0, 0, i)
		h := ToHijri(d, offset)
		for _, r := range islamicDays {
			if r.month == h.Month && r.day == h.Day {
				out = append(out, IslamicDay{Date: d.Format("2006-01-02"), Name: r.name, Hijri: h.Label, Note: r.note})
			}
		}
	}
	return out
}

// Fasting mengembalikan anjuran puasa untuk tanggal tersebut: "" bila tidak ada,
// atau nama puasanya. wajib=true untuk Ramadhan. Hari yang diharamkan berpuasa
// (Idul Fitri, Idul Adha, tasyrik) tidak pernah mengembalikan anjuran.
func Fasting(date time.Time, offset int) (name string, wajib bool) {
	h := ToHijri(date, offset)
	switch {
	case h.Month == 9:
		return fmt.Sprintf("Puasa Ramadhan hari ke-%d", h.Day), true
	case h.Month == 10 && h.Day == 1, h.Month == 12 && h.Day >= 10 && h.Day <= 13:
		return "", false
	case h.Month == 12 && h.Day == 9:
		return "Puasa Arafah", false
	case h.Month == 1 && h.Day == 9:
		return "Puasa Tasu'a", false
	case h.Month == 1 && h.Day == 10:
		return "Puasa Asyura", false
	case h.Day >= 13 && h.Day <= 15:
		return "Puasa Ayyamul Bidh", false
	}
	switch date.Weekday() {
	case time.Monday:
		return "Puasa Senin", false
	case time.Thursday:
		return "Puasa Kamis", false
	}
	return "", false
}
