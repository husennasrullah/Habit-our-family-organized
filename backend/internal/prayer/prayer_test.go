package prayer

import (
	"math"
	"testing"
	"time"
)

func date(y int, m time.Month, d int) time.Time { return time.Date(y, m, d, 0, 0, 0, 0, time.UTC) }

func minutesOf(t time.Time) int { return t.Hour()*60 + t.Minute() }

func hm(s string) int {
	t, _ := time.Parse("15:04", s)
	return t.Hour()*60 + t.Minute()
}

// Jadwal resmi Kemenag DKI Jakarta; hasil hitung lokal harus dalam ±1 menit
// (selisih koordinat titik kota yang dipakai Kemenag).
func TestComputeMatchesKemenagJakarta(t *testing.T) {
	jakarta, _ := ZoneByName("Asia/Jakarta")
	cases := []struct {
		day  time.Time
		want map[string]string
	}{
		{date(2025, time.March, 1), map[string]string{"imsak": "04:33", "subuh": "04:43", "dzuhur": "12:08", "ashar": "15:12", "maghrib": "18:15", "isya": "19:24"}},
		{date(2026, time.February, 19), map[string]string{"imsak": "04:31", "subuh": "04:41", "terbit": "05:55", "dhuha": "06:22", "dzuhur": "12:10", "ashar": "15:20", "maghrib": "18:18", "isya": "19:28"}},
	}
	for _, tc := range cases {
		got := Compute(tc.day, -6.1754, 106.8272, jakarta)
		for name, want := range tc.want {
			if diff := minutesOf(got[name]) - hm(want); diff < -1 || diff > 1 {
				t.Errorf("%s %s = %s, Kemenag %s", tc.day.Format("2006-01-02"), name, got[name].Format("15:04"), want)
			}
		}
		if got["subuh"].Sub(got["imsak"]) != 10*time.Minute {
			t.Errorf("imsak harus 10 menit sebelum subuh")
		}
	}
}

func TestComputeOrderAndZone(t *testing.T) {
	jayapura, _ := ZoneByName("Asia/Jayapura")
	got := Compute(date(2026, time.December, 9), -2.5337, 140.7181, jayapura)
	prev := time.Time{}
	for _, name := range Names {
		if !got[name].After(prev) {
			t.Fatalf("%s (%s) tidak berurutan", name, got[name].Format("15:04"))
		}
		prev = got[name]
	}
	if _, off := got["dzuhur"].Zone(); off != 9*3600 {
		t.Fatalf("zona WIT harus +9, dapat %d", off)
	}
	if h := got["dzuhur"].Hour(); h != 11 && h != 12 {
		t.Fatalf("dzuhur Jayapura tidak wajar: %s", got["dzuhur"].Format("15:04"))
	}
}

func TestToHijriKnownDates(t *testing.T) {
	cases := []struct {
		day     time.Time
		y, m, d int
	}{
		{date(2025, time.March, 1), 1446, 9, 1},   // 1 Ramadhan 1446 (isbat Kemenag)
		{date(2024, time.June, 17), 1445, 12, 10}, // Idul Adha 1445 di Indonesia
		{date(2026, time.December, 9), 1448, 6, 28},
	}
	for _, tc := range cases {
		h := ToHijri(tc.day, 0)
		if h.Year != tc.y || h.Month != tc.m || h.Day != tc.d {
			t.Errorf("%s → %+v, ingin %d-%d-%d", tc.day.Format("2006-01-02"), h, tc.y, tc.m, tc.d)
		}
	}
	if h := ToHijri(date(2025, time.March, 1), -1); h.Month != 8 || h.Day != 29 && h.Day != 30 {
		t.Errorf("koreksi -1 harus mundur ke Sya'ban: %+v", h)
	}
	if got := ToHijri(date(2025, time.March, 1), 0).Label; got != "1 Ramadhan 1446 H" {
		t.Errorf("label %q", got)
	}
}

func TestQiblaJakarta(t *testing.T) {
	if q := Qibla(-6.1754, 106.8272); math.Abs(q-295.1) > 0.5 {
		t.Fatalf("kiblat Jakarta ≈295°, dapat %.2f", q)
	}
}

func TestFasting(t *testing.T) {
	cases := []struct {
		day   time.Time
		want  string
		wajib bool
	}{
		{date(2025, time.March, 3), "Puasa Ramadhan hari ke-3", true},
		{date(2025, time.March, 31), "", false},              // 1 Syawal: haram berpuasa (Senin)
		{date(2024, time.June, 16), "Puasa Arafah", false},   // 9 Dzulhijjah
		{date(2024, time.June, 18), "", false},               // 11 Dzulhijjah tasyrik
		{date(2026, time.December, 7), "Puasa Senin", false}, // 26 Jumadil Akhir
		{date(2026, time.December, 10), "Puasa Kamis", false},
		{date(2026, time.December, 8), "", false},
	}
	for _, tc := range cases {
		name, wajib := Fasting(tc.day, 0)
		if name != tc.want || wajib != tc.wajib {
			t.Errorf("%s → %q/%v, ingin %q/%v", tc.day.Format("2006-01-02"), name, wajib, tc.want, tc.wajib)
		}
	}
	// Ayyamul bidh: 13–15 bulan Hijriah.
	for i := 0; i < 40; i++ {
		d := date(2026, time.November, 1).AddDate(0, 0, i)
		h := ToHijri(d, 0)
		name, _ := Fasting(d, 0)
		if h.Day >= 13 && h.Day <= 15 && h.Month != 9 && h.Month != 12 && name != "Puasa Ayyamul Bidh" {
			t.Errorf("%s (%s) harus Ayyamul Bidh, dapat %q", d.Format("2006-01-02"), h.Label, name)
		}
	}
}

func TestUpcomingIslamicDays(t *testing.T) {
	days := UpcomingIslamicDays(date(2026, time.December, 9), 0, 400, 8)
	if len(days) != 8 {
		t.Fatalf("ingin 8 hari besar, dapat %d", len(days))
	}
	if days[0].Name != "Isra Mi'raj" || days[0].Date != "2027-01-06" {
		t.Fatalf("hari besar pertama %+v", days[0])
	}
	for i := 1; i < len(days); i++ {
		if days[i].Date < days[i-1].Date {
			t.Fatalf("tidak berurutan")
		}
	}
}
