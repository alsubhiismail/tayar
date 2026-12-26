// ملف مولّد من seasons.js عن طريق i18n/make_en.py، لا تعدله بيدك
// ===================== المواسم والحظر =====================
// هذا الملف تحدّثه مرة في السنة أو كل ما يطلع قرار جديد.
// type: "ban" = حظر | "open" = موسم مفتوح (الصيد مسموح فقط داخله) | "peak" = موسم ذروة
// start / end بصيغة "شهر-يوم" وتتكرر كل سنة
// verified: false تعني المعلومة تحتاج تأكيد من الجهة المحلية
window.TAYAR_SEASONS = {
  updated: "2026-12-14",
  OM: [
    { fish: "Kingfish (kanaad)", type: "ban", start: "08-15", end: "10-15",
      rule: "Catching, keeping, transporting, selling or trading it is banned on all coasts of Oman",
      min: "Minimum legal length 65 cm — return smaller fish to the sea immediately",
      source: "Ministry of Agriculture, Fisheries and Water Resources — Ministerial Decision 70/2026", verified: true },
    { fish: "Lobster", type: "open", start: "10-01", end: "11-30",
      rule: "Fishing is allowed only during the season and under the official rules",
      source: "Ministry of Agriculture, Fisheries and Water Resources — 2026 season", verified: true }
  ],
  SA: [
    { fish: "Kingfish (kanaad) — Arabian Gulf coast", type: "ban", start: "08-15", end: "10-15",
      rule: "Fishing with gillnets (set and drift nets) is banned; line fishing is allowed",
      min: "The fish must be longer than 65 cm",
      source: "Ministry of Environment, Water and Agriculture — Eastern Province branch", verified: true }
  ],
  AE: [
    { fish: "Kingfish (kanaad), gillnets", type: "ban", start: "08-15", end: "10-15",
      rule: "The kingfish net ban applies across the GCC according to the Saudi environment ministry — check with your local authority",
      source: "GCC-wide measure — to be confirmed with the Ministry of Climate Change and Environment", verified: false }
  ],
  QA: [
    { fish: "Kingfish (kanaad), gillnets", type: "ban", start: "08-15", end: "10-15",
      rule: "The kingfish net ban applies across the GCC — check with your local authority",
      source: "GCC-wide measure — to be confirmed with the Ministry of Municipality", verified: false }
  ],
  BH: [
    { fish: "Kingfish (kanaad), gillnets", type: "ban", start: "08-15", end: "10-15",
      rule: "The kingfish net ban applies across the GCC — check with your local authority",
      source: "GCC-wide measure — to be confirmed with the competent authority", verified: false }
  ],
  KW: [
    { fish: "Kingfish (kanaad), gillnets", type: "ban", start: "08-15", end: "10-15",
      rule: "The kingfish net ban applies across the GCC — check with your local authority",
      source: "GCC-wide measure — to be confirmed with the Public Authority for Agriculture and Fish Resources", verified: false }
  ]
};
