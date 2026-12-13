/** Grafik garis sederhana dengan garis batas. Pemilik: Anggota 2 (modul CDSS). */
export default function GrafikTren({ judul, titik, batas, satuan, desimal = 0 }: {
  judul: string; titik: { tanggal: string; nilai: number }[]; batas?: number; satuan: string; desimal?: number;
}) {
  if (titik.length < 2) return <p className="text-sm text-redup">{judul}: data belum cukup untuk grafik.</p>;
  const L = 320, T = 120, kiri = 34, bawah = 20;
  const nilai = titik.map((t) => t.nilai).concat(batas !== undefined ? [batas] : []);
  const lo = Math.min(...nilai), hi = Math.max(...nilai), jarak = Math.max((hi - lo) * 0.15, 1);
  const y = (v: number) => 8 + (T - bawah - 8) * (1 - (v - (lo - jarak)) / (hi - lo + 2 * jarak));
  const x = (i: number) => kiri + ((L - kiri - 10) * i) / (titik.length - 1);
  const akhir = titik[titik.length - 1];
  const fmt = (v: number) => v.toFixed(desimal).replace(".", ",");
  return (
    <figure className="m-0">
      <figcaption className="mb-1 text-xs tracking-[.08em] text-redup">{judul.toUpperCase()} · {titik.length} KUNJUNGAN</figcaption>
      <svg viewBox={`0 0 ${L} ${T}`} className="h-auto w-full" role="img"
        aria-label={`${judul}: dari ${fmt(titik[0].nilai)} ke ${fmt(akhir.nilai)} ${satuan}${batas !== undefined ? `, batas ${batas}` : ""}`}>
        {batas !== undefined && (
          <>
            <line x1={kiri} x2={L - 4} y1={y(batas)} y2={y(batas)} stroke="#FB7185" strokeDasharray="5 4" strokeWidth="1" />
            <text x={kiri} y={y(batas) - 4} fontSize="10" fill="#FDA4AF">batas {batas}</text>
          </>
        )}
        <text x={kiri - 6} y={y(hi) + 3} fontSize="10" fill="#BDB5DC" textAnchor="end">{fmt(hi)}</text>
        <text x={kiri - 6} y={y(lo) + 3} fontSize="10" fill="#BDB5DC" textAnchor="end">{fmt(lo)}</text>
        <polyline fill="none" stroke="#C4B5FD" strokeWidth="2" strokeLinejoin="round"
          points={titik.map((t, i) => `${x(i)},${y(t.nilai)}`).join(" ")} />
        {titik.map((t, i) => <circle key={i} cx={x(i)} cy={y(t.nilai)} r={i === titik.length - 1 ? 4 : 2.5} fill="#C4B5FD" />)}
        <text x={x(titik.length - 1)} y={y(akhir.nilai) - 8} fontSize="10" fontWeight="600" textAnchor="end" fill="#F6F3FF">{fmt(akhir.nilai)}</text>
        <text x={kiri} y={T - 4} fontSize="10" fill="#BDB5DC">{titik[0].tanggal.slice(5).split("-").reverse().join("/")}</text>
        <text x={L - 4} y={T - 4} fontSize="10" fill="#BDB5DC" textAnchor="end">{akhir.tanggal.slice(5).split("-").reverse().join("/")}</text>
      </svg>
    </figure>
  );
}
