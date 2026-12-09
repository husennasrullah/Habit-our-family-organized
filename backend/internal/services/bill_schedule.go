package services

import "time"

// Semua tanggal tagihan dihitung sebagai tanggal kalender WIB, sama seperti modul lain.
var billLocation = time.FixedZone("WIB", 7*60*60)

const (
	BillCycleMonthly = "monthly"
	BillCycleYearly  = "yearly"
)

func validBillCycle(cycle string) bool {
	return cycle == BillCycleMonthly || cycle == BillCycleYearly
}

func daysIn(year int, month time.Month) int {
	return time.Date(year, month+1, 0, 0, 0, 0, 0, billLocation).Day()
}

// clampDay membuat tanggal dengan hari acuan, dipotong ke akhir bulan bila perlu.
func clampDay(year int, month time.Month, anchor int) time.Time {
	if last := daysIn(year, month); anchor > last {
		anchor = last
	}
	return time.Date(year, month, anchor, 0, 0, 0, 0, billLocation)
}

// nextBillDue menggeser jatuh tempo satu siklus. Hari acuan dipakai ulang tiap periode
// sehingga 31 Jan → 28 Feb → 31 Mar, bukan menyusut menjadi 28 selamanya.
func nextBillDue(due time.Time, cycle string, anchor int) time.Time {
	if cycle == BillCycleYearly {
		return clampDay(due.Year()+1, due.Month(), anchor)
	}
	first := time.Date(due.Year(), due.Month(), 1, 0, 0, 0, 0, billLocation).AddDate(0, 1, 0)
	return clampDay(first.Year(), first.Month(), anchor)
}

// previousBillDue adalah kebalikan nextBillDue, dipakai saat membatalkan pembayaran.
func previousBillDue(due time.Time, cycle string, anchor int) time.Time {
	if cycle == BillCycleYearly {
		return clampDay(due.Year()-1, due.Month(), anchor)
	}
	first := time.Date(due.Year(), due.Month(), 1, 0, 0, 0, 0, billLocation).AddDate(0, -1, 0)
	return clampDay(first.Year(), first.Month(), anchor)
}

func parseBillDate(raw string) (time.Time, bool) {
	if len(raw) > 10 {
		raw = raw[:10]
	}
	d, err := time.ParseInLocation("2006-01-02", raw, billLocation)
	return d, err == nil && d.Year() >= 2000 && d.Year() <= 2100
}

func billToday(now time.Time) time.Time {
	n := now.In(billLocation)
	return time.Date(n.Year(), n.Month(), n.Day(), 0, 0, 0, 0, billLocation)
}

// billDaysLeft: negatif berarti terlambat.
func billDaysLeft(due, today time.Time) int {
	return int(due.Sub(today).Hours() / 24)
}

// BillOccurrences mengembalikan jatuh tempo dari `next` yang jatuh di [from, to],
// dipakai kalender untuk menampilkan tagihan bulan-bulan berikutnya.
func BillOccurrences(next time.Time, cycle string, anchor int, from, to time.Time) []time.Time {
	var out []time.Time
	for d := next; !d.After(to) && len(out) < 400; d = nextBillDue(d, cycle, anchor) {
		if !d.Before(from) {
			out = append(out, d)
		}
	}
	return out
}

var indoMonths = [...]string{"Jan", "Feb", "Mar", "Apr", "Mei", "Jun", "Jul", "Agu", "Sep", "Okt", "Nov", "Des"}

func billPeriodLabel(due time.Time, cycle string) string {
	if cycle == BillCycleYearly {
		return due.Format("2006")
	}
	return indoMonths[due.Month()-1] + " " + due.Format("2006")
}
