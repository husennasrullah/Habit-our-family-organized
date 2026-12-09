package services

import (
	"errors"
	"fmt"
	"sort"
	"strconv"
	"strings"
	"time"
)

// Aturan pengulangan tugas (disimpan di tasks.recurrence_rule):
//
//	daily            setiap hari
//	weekly:1,3,5     hari tertentu (1 = Senin … 7 = Minggu)
//	monthly:15       setiap bulan pada tanggal itu (bulan pendek → tanggal terakhir)
//
// Tugas berikutnya dibuat saat tugas sekarang diselesaikan, jadi tugas yang
// terlewat tidak menumpuk.
var errRecurrence = errors.New("aturan pengulangan tidak valid")

type recurrence struct {
	kind     string
	weekdays map[int]bool
	monthDay int
}

func parseRecurrence(rule string) (recurrence, error) {
	kind, arg, _ := strings.Cut(strings.TrimSpace(rule), ":")
	switch kind {
	case "daily":
		if arg != "" {
			return recurrence{}, errRecurrence
		}
		return recurrence{kind: kind}, nil
	case "weekly":
		days := map[int]bool{}
		for _, part := range strings.Split(arg, ",") {
			d, err := strconv.Atoi(strings.TrimSpace(part))
			if err != nil || d < 1 || d > 7 {
				return recurrence{}, errRecurrence
			}
			days[d] = true
		}
		return recurrence{kind: kind, weekdays: days}, nil
	case "monthly":
		d, err := strconv.Atoi(arg)
		if err != nil || d < 1 || d > 31 {
			return recurrence{}, errRecurrence
		}
		return recurrence{kind: kind, monthDay: d}, nil
	}
	return recurrence{}, errRecurrence
}

// normalizeRecurrence mengembalikan bentuk baku (hari diurutkan, tanpa spasi).
func normalizeRecurrence(rule string) (string, error) {
	if strings.TrimSpace(rule) == "" {
		return "", nil
	}
	r, err := parseRecurrence(rule)
	if err != nil {
		return "", err
	}
	switch r.kind {
	case "weekly":
		days := make([]string, 0, len(r.weekdays))
		for d := range r.weekdays {
			days = append(days, strconv.Itoa(d))
		}
		sort.Strings(days)
		return "weekly:" + strings.Join(days, ","), nil
	case "monthly":
		return fmt.Sprintf("monthly:%d", r.monthDay), nil
	}
	return r.kind, nil
}

func isoWeekday(t time.Time) int {
	return (int(t.Weekday())+6)%7 + 1
}

// next mengembalikan tanggal pertama setelah `after` yang cocok dengan aturan.
func (r recurrence) next(after time.Time) time.Time {
	switch r.kind {
	case "weekly":
		for i := 1; i <= 7; i++ {
			d := after.AddDate(0, 0, i)
			if r.weekdays[isoWeekday(d)] {
				return d
			}
		}
	case "monthly":
		for i := 0; i <= 2; i++ {
			first := time.Date(after.Year(), after.Month()+time.Month(i), 1, 0, 0, 0, 0, time.UTC)
			day := r.monthDay
			if max := daysIn(first.Year(), first.Month()); day > max {
				day = max
			}
			d := first.AddDate(0, 0, day-1)
			if d.After(after) {
				return d
			}
		}
	}
	return after.AddDate(0, 0, 1)
}

// nextDueDate menghitung tenggat tugas berikutnya: setelah tenggat lama, dan
// tidak lebih awal dari hari ini (tugas terlewat tidak dibuat ulang satu per satu).
func nextDueDate(rule, due, today string) (string, error) {
	r, err := parseRecurrence(rule)
	if err != nil {
		return "", err
	}
	from, err := time.Parse("2006-01-02", due)
	if err != nil {
		return "", err
	}
	floor, err := time.Parse("2006-01-02", today)
	if err != nil {
		return "", err
	}
	d := r.next(from)
	for d.Before(floor) {
		d = r.next(d)
	}
	return d.Format("2006-01-02"), nil
}

// firstDueDate: tenggat awal tugas berulang yang dibuat tanpa tanggal = kejadian
// pertama mulai hari ini.
func firstDueDate(rule, today string) (string, error) {
	t, err := time.Parse("2006-01-02", today)
	if err != nil {
		return "", err
	}
	r, err := parseRecurrence(rule)
	if err != nil {
		return "", err
	}
	return r.next(t.AddDate(0, 0, -1)).Format("2006-01-02"), nil
}

func taskToday(now time.Time) string {
	return now.In(time.FixedZone("WIB", 7*3600)).Format("2006-01-02")
}
