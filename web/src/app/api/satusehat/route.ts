/**
 * Jembatan SATUSEHAT (FHIR R4). Pemilik: Anggota 4.
 * Mode simulator: tanpa SATUSEHAT_CLIENT_ID, balikan contoh resource Encounter.
 * TODO Anggota 4: susun Encounter, Observation (tekanan darah), Condition (ICD-10)
 * dari kunjungan; mode sandbox Kemenkes bila kredensial diisi.
 */
export async function GET() {
  const simulator = !process.env.SATUSEHAT_CLIENT_ID;
  return Response.json({
    mode: simulator ? "simulator" : "sandbox",
    contoh: {
      resourceType: "Encounter",
      status: "finished",
      class: { system: "http://terminology.hl7.org/CodeSystem/v3-ActCode", code: "AMB", display: "ambulatory" },
      subject: { reference: "Patient/CONTOH", display: "Pasien simulasi" },
    },
  });
}
