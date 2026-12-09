// Package prayer menghitung jadwal sholat, tanggal Hijriah dan arah kiblat secara lokal
// (tanpa layanan eksternal) memakai parameter Kemenag RI.
package prayer

import (
	"math"
	"time"
)

// Parameter Kemenag RI: Subuh 20°, Isya 18°, Ashar Syafi'i (bayangan 1×),
// ihtiyath 2 menit, Imsak 10 menit sebelum Subuh.
const (
	fajrAngle   = 20.0
	ishaAngle   = 18.0
	dhuhaAngle  = 4.5
	ihtiyath    = 2 * time.Minute
	imsakBefore = 10 * time.Minute
)

// Zone adalah zona waktu Indonesia (tanpa DST, sehingga cukup offset tetap).
type Zone struct {
	Name   string // Asia/Jakarta | Asia/Makassar | Asia/Jayapura
	Label  string // WIB | WITA | WIT
	Offset int    // jam dari UTC
}

var Zones = []Zone{
	{"Asia/Jakarta", "WIB", 7},
	{"Asia/Makassar", "WITA", 8},
	{"Asia/Jayapura", "WIT", 9},
}

// ZoneByName mengembalikan zona; ok=false bila tidak dikenal.
func ZoneByName(name string) (Zone, bool) {
	for _, z := range Zones {
		if z.Name == name {
			return z, true
		}
	}
	return Zone{}, false
}

// Location mengembalikan time.Location tetap untuk zona ini.
func (z Zone) Location() *time.Location { return time.FixedZone(z.Label, z.Offset*3600) }

// Names adalah urutan waktu yang ditampilkan.
var Names = []string{"imsak", "subuh", "terbit", "dhuha", "dzuhur", "ashar", "maghrib", "isya"}

// Obligatory adalah lima waktu sholat wajib.
var Obligatory = []string{"subuh", "dzuhur", "ashar", "maghrib", "isya"}

// Times berisi waktu lokal untuk satu tanggal.
type Times map[string]time.Time

func deg2rad(d float64) float64 { return d * math.Pi / 180 }
func rad2deg(r float64) float64 { return r * 180 / math.Pi }

func fixAngle(a float64) float64 {
	a = math.Mod(a, 360)
	if a < 0 {
		a += 360
	}
	return a
}

func fixHour(h float64) float64 {
	h = math.Mod(h, 24)
	if h < 0 {
		h += 24
	}
	return h
}

// sunPosition mengembalikan deklinasi (derajat) dan equation of time (jam) untuk Julian Date.
func sunPosition(jd float64) (decl, eqt float64) {
	d := jd - 2451545.0
	g := fixAngle(357.529 + 0.98560028*d)
	q := fixAngle(280.459 + 0.98564736*d)
	l := fixAngle(q + 1.915*math.Sin(deg2rad(g)) + 0.020*math.Sin(deg2rad(2*g)))
	e := 23.439 - 0.00000036*d
	ra := rad2deg(math.Atan2(math.Cos(deg2rad(e))*math.Sin(deg2rad(l)), math.Cos(deg2rad(l)))) / 15
	decl = rad2deg(math.Asin(math.Sin(deg2rad(e)) * math.Sin(deg2rad(l))))
	eqt = q/15 - fixHour(ra)
	if eqt > 12 {
		eqt -= 24
	} else if eqt < -12 {
		eqt += 24
	}
	return decl, eqt
}

func julian(year int, month time.Month, day int) float64 {
	y, m := year, int(month)
	if m <= 2 {
		y--
		m += 12
	}
	a := math.Floor(float64(y) / 100)
	b := 2 - a + math.Floor(a/4)
	return math.Floor(365.25*float64(y+4716)) + math.Floor(30.6001*float64(m+1)) + float64(day) + b - 1524.5
}

type calc struct {
	lat, lng, tz float64
	jd           float64
}

// midDay dalam jam lokal matahari (UT) untuk fraksi hari t.
func (c calc) midDay(t float64) float64 {
	_, eqt := sunPosition(c.jd + t)
	return fixHour(12 - eqt)
}

// sunAngleTime: waktu (jam UT relatif bujur) ketika matahari berada `angle` derajat di bawah ufuk.
func (c calc) sunAngleTime(angle, t float64, ccw bool) float64 {
	decl, _ := sunPosition(c.jd + t)
	noon := c.midDay(t)
	cosv := (-math.Sin(deg2rad(angle)) - math.Sin(deg2rad(decl))*math.Sin(deg2rad(c.lat))) /
		(math.Cos(deg2rad(decl)) * math.Cos(deg2rad(c.lat)))
	cosv = math.Max(-1, math.Min(1, cosv))
	v := rad2deg(math.Acos(cosv)) / 15
	if ccw {
		return noon - v
	}
	return noon + v
}

func (c calc) asrTime(factor, t float64) float64 {
	decl, _ := sunPosition(c.jd + t)
	angle := -rad2deg(math.Atan(1 / (factor + math.Tan(deg2rad(math.Abs(c.lat-decl))))))
	return c.sunAngleTime(angle, t, false)
}

// Compute menghitung jadwal untuk tanggal kalender lokal `date` (hanya Y-M-D yang dipakai).
func Compute(date time.Time, lat, lng float64, zone Zone) Times {
	c := calc{lat: lat, lng: lng, tz: float64(zone.Offset)}
	c.jd = julian(date.Year(), date.Month(), date.Day()) - lng/(15*24)

	// Iterasi dua kali dengan perkiraan awal seperti algoritma PrayTimes.
	est := map[string]float64{"subuh": 5, "terbit": 6, "dhuha": 6.5, "dzuhur": 12, "ashar": 13, "maghrib": 18, "isya": 18}
	raw := map[string]float64{}
	for i := 0; i < 2; i++ {
		raw["subuh"] = c.sunAngleTime(fajrAngle, est["subuh"]/24, true)
		raw["terbit"] = c.sunAngleTime(0.833, est["terbit"]/24, true)
		raw["dhuha"] = c.sunAngleTime(-dhuhaAngle, est["dhuha"]/24, true)
		raw["dzuhur"] = c.midDay(est["dzuhur"] / 24)
		raw["ashar"] = c.asrTime(1, est["ashar"]/24)
		raw["maghrib"] = c.sunAngleTime(0.833, est["maghrib"]/24, false)
		raw["isya"] = c.sunAngleTime(ishaAngle, est["isya"]/24, false)
		for k, v := range raw {
			est[k] = v
		}
	}

	loc := zone.Location()
	base := time.Date(date.Year(), date.Month(), date.Day(), 0, 0, 0, 0, loc)
	toTime := func(h float64) time.Time {
		h = fixHour(h + c.tz - lng/15)
		return base.Add(time.Duration(h * float64(time.Hour)))
	}
	// Ihtiyath: waktu sholat dibulatkan ke atas lalu +2 menit; terbit dibulatkan ke bawah lalu -2 menit
	// (lebih hati-hati untuk batas akhir Subuh), mengikuti praktik jadwal Kemenag.
	up := func(t time.Time) time.Time {
		r := t.Truncate(time.Minute)
		if r.Before(t) {
			r = r.Add(time.Minute)
		}
		return r.Add(ihtiyath)
	}
	out := Times{}
	for _, k := range []string{"subuh", "dhuha", "dzuhur", "ashar", "maghrib", "isya"} {
		out[k] = up(toTime(raw[k]))
	}
	out["terbit"] = toTime(raw["terbit"]).Truncate(time.Minute).Add(-ihtiyath)
	out["imsak"] = out["subuh"].Add(-imsakBefore)
	return out
}

// Qibla mengembalikan arah kiblat (derajat dari utara searah jarum jam).
func Qibla(lat, lng float64) float64 {
	const kaabaLat, kaabaLng = 21.4225, 39.8262
	phi1, phi2 := deg2rad(lat), deg2rad(kaabaLat)
	dl := deg2rad(kaabaLng - lng)
	y := math.Sin(dl)
	x := math.Cos(phi1)*math.Tan(phi2) - math.Sin(phi1)*math.Cos(dl)
	return fixAngle(rad2deg(math.Atan2(y, x)))
}
