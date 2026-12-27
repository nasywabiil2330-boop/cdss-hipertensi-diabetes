/**
 * Adegan 3D panduan: satu tablet yang bergerak mengikuti gulir (scroll).
 * Layar tablet berganti ke tampilan aplikasi sesuai langkah, dengan efek sapuan.
 * Tidak punya loop sendiri: komponen memanggil render(p, t) tiap frame, p = 0..6 (boleh pecahan).
 */
import * as THREE from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
import { RoomEnvironment } from "three/examples/jsm/environments/RoomEnvironment.js";

export type Pose = { x: number; y: number; rx: number; ry: number; rz: number; s: number };
const TAU = Math.PI * 2;

/** Posisi tablet tiap langkah di layar lebar (x positif = kanan). */
export const POSE_LEBAR: Pose[] = [
  { x: 3.2, y: 0.1, rx: -0.38, ry: -0.5, rz: 0.05, s: 1.4 },
  { x: 4.6, y: 0, rx: -0.06, ry: -0.36, rz: 0, s: 1.34 },
  { x: -4.6, y: 0, rx: -0.05, ry: 0.36, rz: 0, s: 1.34 },
  { x: 4.4, y: -0.2, rx: -0.42, ry: -0.2, rz: 0.06, s: 1.36 },
  { x: -4.5, y: 0.05, rx: -0.03, ry: 0.34 - TAU, rz: 0, s: 1.36 },
  { x: 4.6, y: 0, rx: -0.08, ry: -0.34 - TAU, rz: -0.02, s: 1.34 },
  { x: 4.3, y: 0.1, rx: -0.18, ry: -0.26 - TAU, rz: 0.02, s: 1.42 },
];
/** Layar sempit: tablet di atas, teks di bawah. */
export const POSE_SEMPIT: Pose[] = POSE_LEBAR.map((p) => ({ ...p, x: 0, y: 2.7, s: p.s * 0.5, ry: p.ry * 0.6 }));

const halus = (f: number) => (f < 0.5 ? 4 * f * f * f : 1 - Math.pow(-2 * f + 2, 3) / 2);

export function poseDi(p: number, lebar: boolean): Pose {
  const daftar = lebar ? POSE_LEBAR : POSE_SEMPIT;
  const i = Math.max(0, Math.min(daftar.length - 2, Math.floor(p)));
  const f = halus(Math.max(0, Math.min(1, p - i)));
  const a = daftar[i], b = daftar[i + 1];
  const l = (k: keyof Pose) => a[k] + (b[k] - a[k]) * f;
  return { x: l("x"), y: l("y"), rx: l("rx"), ry: l("ry"), rz: l("rz"), s: l("s") };
}

/* ---------- gambar layar aplikasi (kanvas 2D) ---------- */
const LW = 1280, LH = 880;
/** layar digambar 2x lebih rapat agar tetap tajam saat tablet diperbesar */
const RAPAT = 2;
const HURUF = '"Plus Jakarta Sans", system-ui, sans-serif';
const C = { kartu: "rgba(255,255,255,0.06)", garis: "rgba(255,255,255,0.10)", tinta: "#f6f3ff", redup: "#a99fcc", ungu: "#7c3aed", unguMuda: "#c4b5fd", jambu: "#e879f9" };

function kotak(c: CanvasRenderingContext2D, x: number, y: number, w: number, h: number, r: number, isi: string | CanvasGradient) {
  c.beginPath(); c.roundRect(x, y, w, h, r); c.fillStyle = isi; c.fill();
}
function teks(c: CanvasRenderingContext2D, s: string, x: number, y: number, ukuran: number, warna: string, tebal = 500, rata: CanvasTextAlign = "left") {
  c.font = `${tebal} ${ukuran}px ${HURUF}`; c.fillStyle = warna; c.textAlign = rata; c.textBaseline = "alphabetic"; c.fillText(s, x, y);
}
function gradasi(c: CanvasRenderingContext2D, x0: number, x1: number) {
  const g = c.createLinearGradient(x0, 0, x1, 0); g.addColorStop(0, C.ungu); g.addColorStop(1, "#c026d3"); return g;
}
function garisData(c: CanvasRenderingContext2D, xs: number[], ys: number[]) {
  c.beginPath();
  xs.forEach((x, i) => { if (i) c.lineTo(x, ys[i]); else c.moveTo(x, ys[i]); });
}
function bingkai(c: CanvasRenderingContext2D, judul: string) {
  const g = c.createLinearGradient(0, 0, LW, LH);
  g.addColorStop(0, "#160f33"); g.addColorStop(1, "#0d0920");
  c.fillStyle = g; c.fillRect(0, 0, LW, LH);
  const sinar = c.createRadialGradient(LW * 0.85, 0, 0, LW * 0.85, 0, 700);
  sinar.addColorStop(0, "rgba(168,85,247,0.22)"); sinar.addColorStop(1, "rgba(168,85,247,0)");
  c.fillStyle = sinar; c.fillRect(0, 0, LW, LH);
  kotak(c, 44, 30, 44, 44, 12, gradasi(c, 44, 88));
  teks(c, "CDSS", 104, 62, 26, C.tinta, 800);
  teks(c, "PTM", 104 + c.measureText("CDSS").width + 8, 62, 26, C.jambu, 800);
  c.fillStyle = C.garis; c.fillRect(264, 34, 2, 36);
  teks(c, judul, 290, 61, 22, C.redup, 600);
  kotak(c, LW - 210, 30, 166, 44, 22, C.kartu);
  kotak(c, LW - 202, 36, 32, 32, 16, gradasi(c, LW - 202, LW - 170));
  teks(c, "dr. Demo", LW - 158, 59, 19, C.tinta, 600);
}

const LAYAR: ((c: CanvasRenderingContext2D) => void)[] = [
  // 0 pembuka
  (c) => {
    bingkai(c, "Rawat jalan");
    kotak(c, LW / 2 - 70, 270, 140, 140, 36, gradasi(c, LW / 2 - 70, LW / 2 + 70));
    c.strokeStyle = "#fff"; c.lineWidth = 9; c.lineJoin = "round"; c.lineCap = "round";
    garisData(c, [-44, -16, -2, 14, 26, 44].map((d) => LW / 2 + d), [342, 342, 306, 378, 342, 342]); c.stroke();
    teks(c, "CDSS PTM", LW / 2, 500, 64, C.tinta, 800, "center");
    teks(c, "Peringatan dini hipertensi dan diabetes", LW / 2, 556, 26, C.redup, 500, "center");
    kotak(c, LW / 2 - 130, 620, 260, 64, 32, gradasi(c, LW / 2 - 130, LW / 2 + 130));
    teks(c, "Masuk", LW / 2, 662, 26, "#fff", 700, "center");
  },
  // 1 antrean
  (c) => {
    bingkai(c, "Antrean");
    teks(c, "Antrean hari ini", 56, 170, 40, C.tinta, 800);
    teks(c, "Minggu, 27 Desember", 56, 212, 22, C.redup);
    kotak(c, LW - 420, 140, 364, 60, 30, C.kartu);
    teks(c, "Cari nama atau No. RM", LW - 388, 178, 20, C.redup);
    const baris: [string, string, string, string][] = [
      ["A-012", "Budi Santoso", "56 th · L", "Menunggu"],
      ["A-013", "Rina Kusuma", "49 th · P", "Menunggu"],
      ["A-014", "Agus Pratama", "61 th · L", "Menunggu"],
      ["A-011", "Siti Rahma", "44 th · P", "Selesai"],
    ];
    baris.forEach(([no, nama, info, st], i) => {
      const y = 262 + i * 140;
      kotak(c, 56, y, LW - 112, 118, 26, i === 0 ? "rgba(124,58,237,0.22)" : C.kartu);
      teks(c, no, 96, y + 72, 30, C.unguMuda, 800);
      teks(c, nama, 262, y + 62, 28, C.tinta, 700);
      teks(c, info, 262, y + 94, 20, C.redup);
      if (i === 0) { kotak(c, LW - 250, y + 32, 154, 54, 27, gradasi(c, LW - 250, LW - 96)); teks(c, "Periksa", LW - 173, y + 68, 22, "#fff", 700, "center"); }
      else teks(c, st, LW - 100, y + 68, 21, st === "Selesai" ? "#86efac" : C.redup, 600, "right");
    });
  },
  // 2 riwayat
  (c) => {
    bingkai(c, "Profil pasien");
    teks(c, "Budi Santoso", 56, 166, 38, C.tinta, 800);
    teks(c, "56 th · No. RM 000123 · 8 kunjungan", 56, 206, 21, C.redup);
    kotak(c, 56, 240, LW - 112, 410, 28, C.kartu);
    teks(c, "Tekanan sistolik (mmHg)", 92, 296, 23, C.tinta, 700);
    kotak(c, LW - 470, 262, 380, 48, 24, "rgba(251,191,36,0.16)");
    teks(c, "Naik 3 kunjungan berturut-turut", LW - 280, 294, 19, "#fcd34d", 700, "center");
    const x0 = 110, x1 = LW - 130, yA = 600, yB = 340;
    const ke = (v: number) => yA - ((v - 110) / 40) * (yA - yB);
    c.strokeStyle = C.garis; c.lineWidth = 2;
    for (let i = 0; i < 4; i++) { const y = yB + (i * (yA - yB)) / 3; c.beginPath(); c.moveTo(x0, y); c.lineTo(x1, y); c.stroke(); }
    c.setLineDash([12, 10]); c.strokeStyle = "#fb7185"; c.lineWidth = 3;
    c.beginPath(); c.moveTo(x0, ke(140)); c.lineTo(x1, ke(140)); c.stroke(); c.setLineDash([]);
    teks(c, "140", x1 + 10, ke(140) + 7, 18, "#fb7185", 700);
    const nilai = [122, 125, 124, 129, 131, 134, 137, 141];
    const xs = nilai.map((_, i) => x0 + (i * (x1 - x0)) / 7);
    const ys = nilai.map(ke);
    const isi = c.createLinearGradient(0, yB, 0, yA); isi.addColorStop(0, "rgba(192,132,252,0.35)"); isi.addColorStop(1, "rgba(192,132,252,0)");
    garisData(c, xs, ys); c.lineTo(x1, yA); c.lineTo(x0, yA); c.closePath(); c.fillStyle = isi; c.fill();
    c.strokeStyle = gradasi(c, x0, x1); c.lineWidth = 7; c.lineJoin = "round";
    garisData(c, xs, ys); c.stroke();
    xs.forEach((x, i) => { c.beginPath(); c.arc(x, ys[i], 9, 0, TAU); c.fillStyle = "#fff"; c.fill(); });
    [["TD terakhir", "141/92"], ["Gula darah", "118"], ["IMT", "27,1"]].forEach(([a, b], i) => {
      const x = 56 + i * ((LW - 112 + 24) / 3);
      kotak(c, x, 676, (LW - 112 - 48) / 3, 140, 24, C.kartu);
      teks(c, a, x + 30, 726, 20, C.redup, 600);
      teks(c, b, x + 30, 788, 44, C.tinta, 800);
    });
  },
  // 3 SOAP
  (c) => {
    bingkai(c, "Pemeriksaan");
    ["S", "O", "A", "P"].forEach((h, i) => {
      kotak(c, 56 + i * 92, 130, 76, 60, 18, i === 1 ? gradasi(c, 56 + i * 92, 132 + i * 92) : C.kartu);
      teks(c, h, 94 + i * 92, 171, 26, i === 1 ? "#fff" : C.redup, 800, "center");
    });
    teks(c, "Objektif", 56, 258, 36, C.tinta, 800);
    const isian: [string, string][] = [["TD ukur 1", "150/95"], ["TD ukur 2", "148/94"], ["Nadi", "84 ×/mnt"], ["Gula sewaktu", "132 mg/dL"], ["Berat badan", "72 kg"], ["Tinggi badan", "163 cm"]];
    isian.forEach(([a, b], i) => {
      const x = 56 + (i % 3) * 396, y = 292 + Math.floor(i / 3) * 176;
      kotak(c, x, y, 372, 152, 24, C.kartu);
      c.strokeStyle = i < 2 ? "rgba(196,181,253,0.55)" : C.garis; c.lineWidth = 2; c.beginPath(); c.roundRect(x, y, 372, 152, 24); c.stroke();
      teks(c, a, x + 28, y + 50, 21, C.redup, 600);
      teks(c, b, x + 28, y + 114, 42, C.tinta, 800);
    });
    kotak(c, 56, 664, LW - 112, 76, 22, "rgba(124,58,237,0.16)");
    teks(c, "Selisih dua ukuran 2 mmHg, tidak perlu ukur ulang.", 90, 712, 22, C.unguMuda, 600);
    kotak(c, LW - 286, 770, 230, 60, 30, gradasi(c, LW - 286, LW - 56));
    teks(c, "Simpan", LW - 171, 809, 22, "#fff", 700, "center");
  },
  // 4 CDSS
  (c) => {
    bingkai(c, "Panel CDSS");
    const kartu = (x: number, judul: string, persen: string, label: string, warna: string, isi: number) => {
      kotak(c, x, 130, 566, 300, 30, C.kartu);
      teks(c, judul, x + 36, 186, 24, C.redup, 600);
      teks(c, persen, x + 32, 300, 104, C.tinta, 800);
      kotak(c, x + 330, 158, 200, 46, 23, warna);
      teks(c, label, x + 430, 189, 19, "#fff", 700, "center");
      kotak(c, x + 36, 360, 494, 14, 7, "rgba(255,255,255,0.08)");
      kotak(c, x + 36, 360, 494 * isi, 14, 7, gradasi(c, x + 36, x + 530));
      teks(c, "perkiraan ±6 tahun", x + 36, 406, 18, C.redup);
    };
    kartu(56, "Hipertensi baru", "24%", "Prioritas skrining", "rgba(219,39,119,0.85)", 0.55);
    kartu(658, "Diabetes baru", "3%", "Pantau", "rgba(124,58,237,0.85)", 0.12);
    kotak(c, 56, 456, LW - 112, 250, 30, C.kartu);
    teks(c, "Faktor paling berpengaruh", 92, 510, 24, C.tinta, 700);
    const faktor: [string, number][] = [["Tekanan sistolik", 0.86], ["Usia", 0.62], ["IMT", 0.38]];
    faktor.forEach(([a, w], i) => {
      const y = 552 + i * 50;
      teks(c, a, 92, y + 20, 20, C.redup, 600);
      kotak(c, 340, y + 4, 760, 18, 9, "rgba(255,255,255,0.07)");
      kotak(c, 340, y + 4, 760 * w, 18, 9, gradasi(c, 340, 1100));
    });
    kotak(c, 56, 736, 560, 70, 35, gradasi(c, 56, 616));
    teks(c, "Terima saran", 336, 781, 24, "#fff", 700, "center");
    kotak(c, 640, 736, 584, 70, 35, C.kartu);
    teks(c, "Abaikan", 932, 781, 24, C.tinta, 700, "center");
  },
  // 5 diagnosis & resep
  (c) => {
    bingkai(c, "Asesmen & rencana");
    teks(c, "Diagnosis (ICD-10)", 56, 164, 24, C.redup, 600);
    kotak(c, 56, 186, LW - 112, 92, 26, C.kartu);
    kotak(c, 80, 208, 110, 48, 24, "rgba(124,58,237,0.45)");
    teks(c, "I10", 135, 242, 26, "#fff", 800, "center");
    teks(c, "Hipertensi esensial (primer)", 214, 243, 27, C.tinta, 700);
    teks(c, "Saran obat sesuai pedoman", 56, 340, 24, C.redup, 600);
    const obat: [string, string, boolean][] = [["Amlodipin", "5 mg · 1×1", true], ["Kandesartan", "8 mg · 1×1", false], ["Losartan", "50 mg · 1×1", false]];
    obat.forEach(([a, b, pakai], i) => {
      const y = 364 + i * 104;
      kotak(c, 56, y, LW - 112, 88, 24, pakai ? "rgba(124,58,237,0.2)" : C.kartu);
      teks(c, a, 92, y + 56, 28, C.tinta, 700);
      teks(c, b, 400, y + 56, 22, C.redup, 500);
      if (pakai) { kotak(c, LW - 280, y + 18, 190, 52, 26, gradasi(c, LW - 280, LW - 90)); teks(c, "Di resep", LW - 185, y + 52, 21, "#fff", 700, "center"); }
      else teks(c, "Pakai", LW - 110, y + 54, 21, C.unguMuda, 700, "right");
    });
    kotak(c, 56, 692, LW - 112, 92, 24, "rgba(244,63,94,0.16)");
    c.strokeStyle = "rgba(251,113,133,0.6)"; c.lineWidth = 2; c.beginPath(); c.roundRect(56, 692, LW - 112, 92, 24); c.stroke();
    teks(c, "⚠", 96, 750, 30, "#fda4af", 700);
    teks(c, "Hidroklorotiazid (HCT)", 146, 748, 26, "#fecdd3", 700);
    teks(c, "pasien alergi sulfa", 460, 748, 22, "#fda4af", 500);
  },
  // 6 tanda tangan
  (c) => {
    bingkai(c, "Rekam medis");
    kotak(c, 56, 130, LW - 112, 600, 30, C.kartu);
    teks(c, "Kunjungan 27 Desember 2026", 96, 196, 30, C.tinta, 800);
    teks(c, "Budi Santoso · No. RM 000123", 96, 236, 21, C.redup);
    const soap: [string, number][] = [["S", 0.7], ["O", 0.9], ["A", 0.5], ["P", 0.8]];
    soap.forEach(([h, w], i) => {
      const y = 292 + i * 74;
      kotak(c, 96, y, 46, 46, 14, "rgba(124,58,237,0.35)");
      teks(c, h, 119, y + 32, 22, "#fff", 800, "center");
      kotak(c, 166, y + 8, 640 * w, 12, 6, "rgba(255,255,255,0.12)");
      kotak(c, 166, y + 28, 420 * w, 12, 6, "rgba(255,255,255,0.07)");
    });
    c.strokeStyle = C.unguMuda; c.lineWidth = 5; c.lineCap = "round";
    c.beginPath(); c.moveTo(860, 560); c.bezierCurveTo(900, 480, 940, 620, 990, 540); c.bezierCurveTo(1020, 500, 1060, 590, 1130, 530); c.stroke();
    teks(c, "dr. Demo · 14.20", 860, 620, 20, C.redup);
    kotak(c, 56, 756, LW - 112, 84, 26, "rgba(124,58,237,0.22)");
    kotak(c, 84, 772, 52, 52, 26, gradasi(c, 84, 136));
    c.strokeStyle = "#fff"; c.lineWidth = 4; c.beginPath(); c.roundRect(99, 796, 22, 18, 4); c.stroke();
    c.beginPath(); c.arc(110, 796, 7, Math.PI, 0); c.stroke();
    teks(c, "Ditandatangani · hanya bisa dibaca", 158, 807, 24, C.tinta, 700);
    teks(c, "koreksi ≤ 2×24 jam", LW - 96, 807, 21, C.unguMuda, 600, "right");
  },
];
export const JUMLAH_LAYAR = LAYAR.length;

const SHADER_VERTEX = `varying vec2 vUv; void main(){ vUv = uv; gl_Position = projectionMatrix * modelViewMatrix * vec4(position,1.0); }`;
const SHADER_FRAGMENT = `
  uniform sampler2D tA; uniform sampler2D tB; uniform float m; varying vec2 vUv;
  void main(){
    float y = 1.0 - vUv.y;
    float w = mix(-0.2, 1.2, m);
    float k = 1.0 - smoothstep(w - 0.12, w + 0.12, y);
    vec3 a = texture2D(tA, vUv).rgb;
    vec3 b = texture2D(tB, vUv).rgb;
    vec3 col = mix(a, b, k);
    float tepi = exp(-pow((y - w) / 0.05, 2.0)) * step(0.001, m) * step(m, 0.999);
    col += vec3(0.55, 0.35, 0.95) * tepi * 0.35;
    gl_FragColor = vec4(col, 1.0);
    #include <colorspace_fragment>
  }`;

export class Perangkat {
  private renderer: THREE.WebGLRenderer;
  private scene = new THREE.Scene();
  private kamera = new THREE.PerspectiveCamera(30, 1, 0.1, 100);
  private tablet = new THREE.Group();
  private layar: THREE.CanvasTexture[] = [];
  private bahanLayar: THREE.ShaderMaterial;
  private kapsul: { o: THREE.Object3D; dasar: THREE.Vector3; laju: number; fase: number }[] = [];

  constructor(private wadah: HTMLElement) {
    this.renderer = new THREE.WebGLRenderer({ antialias: true, alpha: true, powerPreference: "high-performance" });
    this.renderer.setPixelRatio(Math.min(Math.max(window.devicePixelRatio, 1.5), 2));
    this.renderer.toneMapping = THREE.ACESFilmicToneMapping;
    wadah.appendChild(this.renderer.domElement);
    this.renderer.domElement.style.cssText = "width:100%;height:100%;display:block";

    const pmrem = new THREE.PMREMGenerator(this.renderer);
    const env = new RoomEnvironment();
    this.scene.environment = pmrem.fromScene(env, 0.04).texture;
    env.dispose(); pmrem.dispose();

    const kunci = new THREE.DirectionalLight("#ffffff", 1.6); kunci.position.set(-6, 8, 10); this.scene.add(kunci);
    const pinggir = new THREE.DirectionalLight("#f0abfc", 2.2); pinggir.position.set(8, -2, -6); this.scene.add(pinggir);
    this.kamera.position.set(0, 0, 24);

    const tajam = this.renderer.capabilities.getMaxAnisotropy();
    const gambarRapat = (k: HTMLCanvasElement, gambar: (c: CanvasRenderingContext2D) => void) => {
      const c = k.getContext("2d")!;
      c.setTransform(RAPAT, 0, 0, RAPAT, 0, 0);
      gambar(c);
    };
    for (const gambar of LAYAR) {
      const k = document.createElement("canvas"); k.width = LW * RAPAT; k.height = LH * RAPAT;
      gambarRapat(k, gambar);
      const t = new THREE.CanvasTexture(k);
      t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = tajam;
      this.layar.push(t);
    }
    // gambar ulang setelah huruf web selesai dimuat
    document.fonts?.ready.then(() => {
      this.layar.forEach((t, i) => { gambarRapat(t.image as HTMLCanvasElement, LAYAR[i]); t.needsUpdate = true; });
    });

    this.bahanLayar = new THREE.ShaderMaterial({
      uniforms: { tA: { value: this.layar[0] }, tB: { value: this.layar[1] }, m: { value: 0 } },
      vertexShader: SHADER_VERTEX, fragmentShader: SHADER_FRAGMENT, toneMapped: false,
    });

    this.bangunTablet();
    this.bangunKapsul();
    this.scene.add(this.tablet);
    this.ukur();
  }

  private bangunTablet() {
    const W = 6.6, H = 4.62, D = 0.3;
    const badan = new THREE.Mesh(new RoundedBoxGeometry(W, H, D, 6, 0.36),
      new THREE.MeshPhysicalMaterial({ color: "#cfc3ec", metalness: 0.85, roughness: 0.28, clearcoat: 0.6, clearcoatRoughness: 0.2 }));
    this.tablet.add(badan);
    const kaca = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.16, H - 0.16),
      new THREE.MeshPhysicalMaterial({ color: "#07050f", metalness: 0.1, roughness: 0.08, clearcoat: 1 }));
    kaca.position.z = D / 2 + 0.002;
    this.tablet.add(kaca);
    const sw = W - 0.62, sh = sw * (LH / LW);
    const layar = new THREE.Mesh(new THREE.PlaneGeometry(sw, sh), this.bahanLayar);
    layar.position.z = D / 2 + 0.004;
    this.tablet.add(layar);
    // kilau kaca
    const kk = document.createElement("canvas"); kk.width = 256; kk.height = 256;
    const c = kk.getContext("2d")!;
    const g = c.createLinearGradient(0, 0, 256, 256);
    g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(0.42, "rgba(255,255,255,0)");
    g.addColorStop(0.5, "rgba(255,255,255,0.5)"); g.addColorStop(0.58, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,255,255,0)");
    c.fillStyle = g; c.fillRect(0, 0, 256, 256);
    const kilau = new THREE.Mesh(new THREE.PlaneGeometry(W - 0.16, H - 0.16),
      new THREE.MeshBasicMaterial({ map: new THREE.CanvasTexture(kk), transparent: true, opacity: 0.1, depthWrite: false }));
    kilau.position.z = D / 2 + 0.006;
    this.tablet.add(kilau);
    const lensa = new THREE.Mesh(new THREE.CylinderGeometry(0.16, 0.16, 0.05, 32), new THREE.MeshPhysicalMaterial({ color: "#1b1530", metalness: 0.6, roughness: 0.2 }));
    lensa.rotation.x = Math.PI / 2; lensa.position.set(-W / 2 + 0.55, H / 2 - 0.55, -D / 2 - 0.02);
    this.tablet.add(lensa);
  }

  /** Kapsul obat kecil yang melayang dan bergerak paralaks saat digulir. */
  private bangunKapsul() {
    const geo = new THREE.CapsuleGeometry(0.22, 0.42, 8, 24);
    const geoCincin = new THREE.CylinderGeometry(0.225, 0.225, 0.36, 24, 1, true);
    const posisi: [number, number, number, number][] = [
      [-7.5, 3.6, -4, 0.6], [8.6, -3.8, -3, 1.0], [-5.2, -4.4, -6, 0.8], [6.8, 4.4, -7, 0.5], [-9.5, -0.6, -9, 0.7], [10.5, 1.2, -10, 0.9],
    ];
    posisi.forEach(([x, y, z, laju], i) => {
      const g = new THREE.Group();
      g.add(new THREE.Mesh(geo, new THREE.MeshPhysicalMaterial({ color: i % 2 ? "#a78bfa" : "#f0abfc", roughness: 0.25, clearcoat: 1, metalness: 0.05 })));
      const cincin = new THREE.Mesh(geoCincin, new THREE.MeshPhysicalMaterial({ color: "#ffffff", roughness: 0.3, clearcoat: 1, side: THREE.DoubleSide }));
      cincin.position.y = -0.17; g.add(cincin);
      g.position.set(x, y, z);
      this.scene.add(g);
      this.kapsul.push({ o: g, dasar: new THREE.Vector3(x, y, z), laju, fase: i * 1.3 });
    });
  }

  ukur() {
    const w = this.wadah.clientWidth || 1, h = this.wadah.clientHeight || 1;
    this.renderer.setSize(w, h, false);
    this.kamera.aspect = w / h;
    this.kamera.position.z = w / h < 1.3 ? 24 * Math.min(1.6, 1.3 / (w / h)) : 24;
    this.kamera.updateProjectionMatrix();
  }

  render(p: number, t: number, lebar: boolean, tenang = false) {
    const pose = poseDi(p, lebar);
    const ayun = tenang ? 0 : 1;
    this.tablet.position.set(pose.x, pose.y + Math.sin(t * 0.9) * 0.08 * ayun, 0);
    this.tablet.rotation.set(pose.rx + Math.sin(t * 0.7) * 0.015 * ayun, pose.ry + Math.sin(t * 0.5) * 0.03 * ayun, pose.rz);
    this.tablet.scale.setScalar(pose.s);

    const i = Math.max(0, Math.min(LAYAR.length - 2, Math.floor(p)));
    const f = Math.max(0, Math.min(1, p - i));
    const u = this.bahanLayar.uniforms;
    u.tA.value = this.layar[i]; u.tB.value = this.layar[i + 1];
    u.m.value = THREE.MathUtils.smoothstep(f, 0.25, 0.75);

    for (const k of this.kapsul) {
      k.o.position.set(k.dasar.x, k.dasar.y + (p - 3) * 0.9 * k.laju + Math.sin(t * 0.8 + k.fase) * 0.2 * ayun, k.dasar.z);
      k.o.rotation.set(k.fase + p * 0.6 * k.laju + t * 0.15 * ayun, k.fase * 1.7, k.fase * 0.5 + t * 0.1 * ayun);
    }
    this.renderer.render(this.scene, this.kamera);
  }

  hapus() {
    this.scene.traverse((o) => {
      const m = o as THREE.Mesh;
      m.geometry?.dispose();
      const daftar = Array.isArray(m.material) ? m.material : m.material ? [m.material] : [];
      daftar.forEach((b) => { (b as THREE.MeshBasicMaterial).map?.dispose(); b.dispose(); });
    });
    this.layar.forEach((t) => t.dispose());
    this.scene.environment?.dispose();
    this.renderer.dispose();
    this.renderer.domElement.remove();
  }
}
