/* ============================================================================
   EKSPEDISI GELOMBANG — KONFIGURASI ASET, 5 POS & BANK SOAL (soal.js)
   Ide Cerita Ridwan Sukma - Retro Komputer

   Catatan untuk Bapak/Ibu Guru:
   - Semua gambar disimpan di dalam folder: aset/
   - Anda dapat menambah atau mengubah pertanyaan di bagian POS_DATA di bawah ini.
   ============================================================================ */

const ASSET_CONFIG = {
  folder: "aset",
  lobbyBgBase: "1",
  shirlySenyumBase: "shirly-senyum",
  shirlyMikirBase: "shirly-mikir",
  shirlySelebrasiBase: "shirly-selebrasi",
  lobbyGreetingVoice: "Halo Penjelajah! Aku Shirly, pemandu ekspedisimu. Selamat datang di Ekspedisi Gelombang! Ayo pilih Mode Petualangan untuk menjelajahi lima pos Fisika SMA!",
  mapIntroVoice: "Inilah peta lima pos petualangan gelombang! Ayo klik Pos yang sudah terbuka untuk mulai bereksperimen bersama Shirly!",
  posBgBase: {
    1: "bg-pos1",
    2: "bg-pos2",
    3: "bg-pos3",
    4: "bg-pos4",
    5: "bg-pos5"
  }
};

const POS_DATA = [
  {
    id: 1,
    title: "Pos 1: Gelombang Mekanik",
    subtitle: "Tali Bergetar: Amplitudo, Frekuensi & Cepat Rambat",
    shortDesc: "Atur amplitudo, frekuensi, dan cepat rambat pada tali bergetar untuk mencapai panjang gelombang target.",
    shirlyIntro: "Selamat datang di Pos 1! Coba geser Amplitudo (A) dan Frekuensi (f) pada penggetar tali agar panjang gelombang tepat λ = 2,0 m dan amplitudo A = 15 cm!",
    shirlySuccess: "Keren banget! Panjang gelombang 2,0 meter dan amplitudo 15 sentimeter sudah stabil! Sekarang ayo uji pemahamanmu di kuis Pos 1!",
    missionText: "🎯 Misi Pos 1: Atur λ = 2,0 m (toleransi ±0,15 m) dan A = 15 cm (±2 cm)",
    formulaText: "v = λ · f  |  T = 1 / f  |  y(x,t) = A sin(ωt − kx)",
    controls: [
      { key: "amp", label: "Amplitudo (A)", min: 5, max: 25, step: 1, val: 10, unit: "cm" },
      { key: "freq", label: "Frekuensi (f)", min: 1, max: 8, step: 0.5, val: 2, unit: "Hz" },
      { key: "speed", label: "Cepat Rambat (v)", min: 2, max: 12, step: 0.5, val: 6, unit: "m/s" }
    ],
    checkTarget: (p) => {
      const lambda = p.speed / p.freq;
      return Math.abs(lambda - 2.0) <= 0.16 && Math.abs(p.amp - 15) <= 2;
    },
    questions: [
      {
        q: "Sebuah tali digetarkan dengan frekuensi 4 Hz sehingga gelombang merambat dengan kecepatan 8 m/s. Berapakah panjang gelombang (λ) yang terbentuk?",
        opts: ["0,5 meter", "2,0 meter", "4,0 meter", "32,0 meter"],
        ans: 1,
        hint: "Ingat hubungan cepat rambat gelombang: v = λ × f, sehingga λ = v / f.",
        exp: "Dari rumus v = λ · f, maka λ = v / f = 8 m/s / 4 Hz = 2,0 meter."
      },
      {
        q: "Jika frekuensi sumber getar pada tali diperbesar menjadi 2 kali semula sementara tegangan dan jenis tali tetap, apa yang terjadi pada panjang gelombangnya?",
        opts: [
          "Menjadi 2 kali lebih panjang",
          "Tetap sama karena cepat rambat berubah",
          "Menjadi setengah (½) kali semula",
          "Menjadi 4 kali lebih panjang"
        ],
        ans: 2,
        hint: "Cepat rambat pada tali bergantung pada tegangan dan rapat massa tali (konstan), sehingga λ berbanding terbalik dengan f.",
        exp: "Karena cepat rambat v tetap, maka λ = v / f berbanding terbalik dengan f. Jika f menjadi 2×, λ menjadi ½× semula."
      },
      {
        q: "Persamaan gelombang berjalan dinyatakan dengan y = 0,15 sin(10πt − 2πx) meter. Berapakah amplitudo dan frekuensi gelombang tersebut?",
        opts: [
          "A = 15 cm dan f = 5 Hz",
          "A = 15 cm dan f = 10 Hz",
          "A = 1,5 cm dan f = 5 Hz",
          "A = 15 cm dan f = 2 Hz"
        ],
        ans: 0,
        hint: "Bandingkan dengan bentuk umum y = A sin(ωt − kx), dengan ω = 2πf.",
        exp: "A = 0,15 m = 15 cm, dan ω = 2πf = 10π → f = 5 Hz."
      }
    ]
  },
  {
    id: 2,
    title: "Pos 2: Gelombang Berdiri",
    subtitle: "Dawai & Resonansi: Simpul dan Perut",
    shortDesc: "Bentuk pola gelombang stasioner pada dawai terikat dan amati letak simpul (S) serta perut (P).",
    shirlyIntro: "Di Pos 2, kita menguji resonansi dawai! Naikkan harmonik hingga terbentuk tepat 3 perut (harmonik ke-3) yang stabil pada dawai.",
    shirlySuccess: "Mantap! Pola 3 perut dan 4 simpul sudah terbentuk sempurna! Yuk lanjut ke tantangan soal Pos 2!",
    missionText: "🎯 Misi Pos 2: Bentuk pola stasioner Harmonik ke-3 (n = 3 perut, 4 simpul)",
    formulaText: "fₙ = n · (v / 2L)  |  Simpul = n + 1  |  Perut = n",
    controls: [
      { key: "harmonic", label: "Orde Harmonik (n)", min: 1, max: 5, step: 1, val: 1, unit: "" },
      { key: "tension", label: "Tegangan Dawai (F)", min: 10, max: 90, step: 10, val: 40, unit: "N" },
      { key: "length", label: "Panjang Dawai (L)", min: 1, max: 3, step: 0.5, val: 2, unit: "m" }
    ],
    checkTarget: (p) => p.harmonic === 3,
    questions: [
      {
        q: "Pada percobaan gelombang berdiri di atas dawai sepanjang 1,5 m terbentuk 3 perut gelombang. Berapakah panjang gelombang (λ) yang terjadi pada dawai?",
        opts: ["0,5 meter", "1,0 meter", "1,5 meter", "3,0 meter"],
        ans: 1,
        hint: "Satu panjang gelombang (1 λ) terdiri atas 2 perut. Jadi 3 perut sama dengan 1,5 λ.",
        exp: "L = (3/2) λ → 1,5 m = 1,5 λ → λ = 1,0 meter."
      },
      {
        q: "Jika pada gelombang stasioner dawai ujung terikat terbentuk 4 perut gelombang, berapakah jumlah titik simpul (S) seluruhnya termasuk kedua ujung dawai?",
        opts: ["3 simpul", "4 simpul", "5 simpul", "6 simpul"],
        ans: 2,
        hint: "Pada dawai dengan kedua ujung terikat, jumlah simpul selalu lebih banyak 1 daripada jumlah perut.",
        exp: "Untuk harmonik ke-n pada dawai terikat kedua ujungnya: jumlah perut = n (4) dan jumlah simpul = n + 1 = 5 simpul."
      },
      {
        q: "Seutas dawai menghasilkan nada dasar berfrekuensi 120 Hz. Berapakah frekuensi nada atas kedua (harmonik ke-3) dawai tersebut?",
        opts: ["180 Hz", "240 Hz", "360 Hz", "480 Hz"],
        ans: 2,
        hint: "Perbandingan frekuensi harmonik dawai adalah f₁ : f₂ : f₃ = 1 : 2 : 3.",
        exp: "Nada atas kedua adalah harmonik ke-3 (f₃ = 3 × f₁ = 3 × 120 Hz = 360 Hz)."
      }
    ]
  },
  {
    id: 3,
    title: "Pos 3: Gelombang Bunyi",
    subtitle: "Gema, Pelayangan & Taraf Intensitas",
    shortDesc: "Selaraskan dua garpu tala untuk mengamati fenomena pelayangan bunyi dan pantulan gelombang akustik.",
    shirlyIntro: "Waktunya uji akustik di Pos 3! Atur frekuensi Sumber 1 dan Sumber 2 hingga selisihnya menghasilkan frekuensi pelayangan tepat 4 Hz!",
    shirlySuccess: "Tepat sekali! Pelayangan bunyi 4 Hertz sudah selaras! Ayo jawab kuis akustik Pos 3!",
    missionText: "🎯 Misi Pos 3: Hasilkan frekuensi pelayangan f_layang = |f₁ − f₂| = 4 Hz",
    formulaText: "f_layang = |f₁ − f₂|  |  TI = 10 log(I / I₀)",
    controls: [
      { key: "f1", label: "Frekuensi Garpu 1 (f₁)", min: 250, max: 270, step: 1, val: 256, unit: "Hz" },
      { key: "f2", label: "Frekuensi Garpu 2 (f₂)", min: 250, max: 270, step: 1, val: 264, unit: "Hz" },
      { key: "dist", label: "Jarak Mikrofon", min: 1, max: 5, step: 0.5, val: 3, unit: "m" }
    ],
    checkTarget: (p) => Math.abs(p.f1 - p.f2) === 4,
    questions: [
      {
        q: "Dua garpu tala masing-masing berfrekuensi 440 Hz dan 444 Hz dibunyikan bersamaan. Berapa kali pengerasan bunyi (pelayangan) terdengar dalam waktu 2 detik?",
        opts: ["4 kali", "8 kali", "2 kali", "16 kali"],
        ans: 1,
        hint: "Hitung dulu frekuensi pelayangan per detik: f_layang = |f₁ − f₂|, lalu kalikan 2 detik.",
        exp: "f_layang = |444 − 440| = 4 Hz (4 layangan per detik). Dalam 2 detik terdengar 4 × 2 = 8 kali."
      },
      {
        q: "Sebuah sumber bunyi memiliki taraf intensitas 60 dB. Jika 100 sumber bunyi identik dibunyikan serentak pada jarak yang sama, berapakah taraf intensitas totalnya?",
        opts: ["62 dB", "70 dB", "80 dB", "160 dB"],
        ans: 2,
        hint: "Gunakan rumus TIₙ = TI₁ + 10 log(n), dengan n = 100 dan log(100) = 2.",
        exp: "TI = 60 + 10 log(100) = 60 + 10(2) = 80 dB."
      },
      {
        q: "Gelombang bunyi termasuk gelombang longitudinal karena...",
        opts: [
          "Dapat merambat di ruang hampa udara",
          "Arah getar partikel medium sejajar dengan arah rambat gelombang",
          "Arah getarnya selalu tegak lurus arah rambat",
          "Kecepatannya sama dengan kecepatan cahaya"
        ],
        ans: 1,
        hint: "Bedakan ciri gelombang transversal (tegak lurus) dan longitudinal (sejajar berupa rapatan-regangan).",
        exp: "Gelombang bunyi merambat melalui rapatan dan regangan medium dengan arah getar sejajar arah rambatnya."
      }
    ]
  },
  {
    id: 4,
    title: "Pos 4: Gelombang Cahaya",
    subtitle: "Interferensi Celah Ganda & Difraksi",
    shortDesc: "Ubah panjang gelombang laser dan lebar celah untuk mengamati jarak pita terang-gelap pada layar optik.",
    shirlyIntro: "Masuk ke lab optik Pos 4! Pilih cahaya hijau (λ = 550 nm) dan atur jarak celah (d) agar jarak antar garis terang mencapai Δy = 2,2 mm!",
    shirlySuccess: "Cahaya hijau 550 nanometer dan pola interferensi 2,2 milimeter sudah akurat! Saatnya kuis optik Pos 4!",
    missionText: "🎯 Misi Pos 4: Atur λ = 550 nm (±20 nm) dan jarak terang Δy = 2,2 mm (±0,2 mm)",
    formulaText: "Δy = (λ · L) / d  |  Terang: d sin θ = n λ",
    controls: [
      { key: "lambda", label: "Panjang Gelombang (λ)", min: 400, max: 700, step: 10, val: 650, unit: "nm" },
      { key: "slit", label: "Jarak Antar Celah (d)", min: 0.1, max: 0.5, step: 0.05, val: 0.3, unit: "mm" },
      { key: "screenL", label: "Jarak Layar (L)", min: 0.5, max: 2.0, step: 0.1, val: 1.0, unit: "m" }
    ],
    checkTarget: (p) => {
      const dy = ((p.lambda * 1e-9) * p.screenL) / (p.slit * 1e-3) * 1000;
      return Math.abs(p.lambda - 550) <= 20 && Math.abs(dy - 2.2) <= 0.25;
    },
    questions: [
      {
        q: "Pada percobaan interferensi celah ganda Young, jika jarak layar (L) diperbesar menjadi 2 kali semula sementara jarak celah dan panjang gelombang tetap, jarak antar pita terang berdekatan (Δy) akan...",
        opts: [
          "Menjadi setengah kali semula",
          "Tetap tidak berubah",
          "Menjadi 2 kali lebih lebar",
          "Menjadi 4 kali lebih sempit"
        ],
        ans: 2,
        hint: "Perhatikan rumus Δy = (λ · L) / d; Δy berbanding lurus dengan L.",
        exp: "Karena Δy = (λ · L) / d berbanding lurus dengan jarak layar L, memperbesar L menjadi 2× membuat Δy menjadi 2× lebih lebar."
      },
      {
        q: "Cahaya monokromatik dengan panjang gelombang 500 nm melewati celah ganda berjarak 0,2 mm. Jika layar berada 1 m di belakang celah, berapa jarak terang pertama dari terang pusat?",
        opts: ["1,0 mm", "2,5 mm", "5,0 mm", "0,25 mm"],
        ans: 1,
        hint: "Konversi satuan ke meter: λ = 5×10⁻⁷ m, d = 2×10⁻⁴ m, L = 1 m.",
        exp: "y = (λ · L) / d = (5×10⁻⁷ × 1) / (2×10⁻⁴) = 2,5×10⁻³ m = 2,5 mm."
      },
      {
        q: "Fenomena interferensi dan difraksi cahaya membuktikan bahwa cahaya memiliki sifat sebagai...",
        opts: ["Partikel bermassa", "Gelombang", "Medan gravitasi", "Arus searah"],
        ans: 1,
        hint: "Superposisi konstruktif dan destruktif pola terang-gelap adalah ciri khas fenomena gelombang.",
        exp: "Interferensi dan difraksi merupakan sifat fundamental yang membuktikan perilaku cahaya sebagai gelombang."
      }
    ]
  },
  {
    id: 5,
    title: "Pos 5: Evaluasi Akhir",
    subtitle: "Badai Spektrum & Misi Puncak",
    shortDesc: "Padukan seluruh konsep gelombang untuk meredam badai interferensi pada menara kendali observatorium.",
    shirlyIntro: "Ini pos terakhir, Penjelajah! Badai Spektrum mengganggu menara utama. Sesuaikan Fase Penyeimbang ke 180° dan Amplitudo Penyeimbang ke 15 cm untuk meredam gangguan!",
    shirlySuccess: "Luar biasa! Interferensi destruktif 180 derajat berhasil meredam badai spektrum! Taklukkan kuis puncak sekarang!",
    missionText: "🎯 Misi Puncak Pos 5: Atur Fase Penyeimbang = 180° (±10°) & Amplitudo = 15 cm (±1 cm)",
    formulaText: "Interferensi Destruktif: Δφ = 180° (π rad)  |  A_total = |A₁ − A₂|",
    controls: [
      { key: "phase", label: "Fase Penyeimbang (Δφ)", min: 0, max: 360, step: 10, val: 60, unit: "°" },
      { key: "ampCancel", label: "Amplitudo Penyeimbang", min: 5, max: 25, step: 1, val: 8, unit: "cm" },
      { key: "freqSync", label: "Sinkronisasi Frekuensi", min: 1, max: 5, step: 0.5, val: 3, unit: "Hz" }
    ],
    checkTarget: (p) => Math.abs(p.phase - 180) <= 10 && Math.abs(p.ampCancel - 15) <= 1,
    questions: [
      {
        q: "Dua gelombang koheren memiliki amplitudo sama besar A = 12 cm bertemu di satu titik dengan beda fase 180° (π rad). Berapakah amplitudo resultan di titik tersebut?",
        opts: ["24 cm", "12 cm", "6 cm", "0 cm (saling meniadakan)"],
        ans: 3,
        hint: "Beda fase 180° berarti puncak gelombang pertama bertemu lembah gelombang kedua.",
        exp: "Pada beda fase 180° terjadi interferensi destruktif penuh sehingga A_total = |12 − 12| = 0 cm."
      },
      {
        q: "Urutan spektrum gelombang elektromagnetik dari frekuensi paling kecil ke frekuensi paling besar yang benar adalah...",
        opts: [
          "Sinar gamma – Sinar X – Cahaya tampak – Gelombang radio",
          "Gelombang radio – Inframerah – Cahaya tampak – Sinar X",
          "Cahaya tampak – Ultraviolet – Inframerah – Gelombang mikro",
          "Ultraviolet – Gelombang radio – Sinar gamma – Inframerah"
        ],
        ans: 1,
        hint: "Gelombang radio memiliki panjang gelombang terbesar sehingga frekuensinya paling kecil.",
        exp: "Urutan frekuensi rendah ke tinggi: Radio → Mikro → Inframerah → Cahaya Tampak → UV → Sinar-X → Sinar Gamma."
      },
      {
        q: "Sebuah stasiun pemancar observatorium memancarkan gelombang pada frekuensi 100 MHz (10⁸ Hz). Jika cepat rambat gelombang elektromagnetik c = 3 × 10⁸ m/s, berapakah panjang gelombangnya?",
        opts: ["0,3 meter", "3,0 meter", "30 meter", "300 meter"],
        ans: 1,
        hint: "Gunakan rumus λ = c / f.",
        exp: "λ = c / f = (3 × 10⁸ m/s) / (1 × 10⁸ Hz) = 3,0 meter."
      }
    ]
  }
];

const BADGES_META = [
  { id: "pos1", icon: "〰️", title: "Ahli Tali Bergetar", desc: "Menuntaskan Pos 1 Gelombang Mekanik" },
  { id: "pos2", icon: "🎸", title: "Master Resonansi", desc: "Menuntaskan Pos 2 Gelombang Berdiri" },
  { id: "pos3", icon: "🔊", title: "Penyelaras Akustik", desc: "Menuntaskan Pos 3 Gelombang Bunyi" },
  { id: "pos4", icon: "🌈", title: "Navigator Optik", desc: "Menuntaskan Pos 4 Gelombang Cahaya" },
  { id: "pos5", icon: "🏆", title: "Penjaga Spektrum", desc: "Menaklukkan Misi Puncak Pos 5" },
  { id: "perfect", icon: "⭐", title: "Bintang Fisika SMA", desc: "Mengumpulkan minimal 12 dari 15 bintang" }
];