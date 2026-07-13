import jsPDF from "jspdf";
import autoTable from "jspdf-autotable";

export type ReportPdfData = {
  reportCode: string;
  createdAt: string;
  student: {
    exam: string;
    score: number;
    scoreType: string;
    category: string;
    gender?: string | null;
    domicile?: string | null;
    homeUniversity?: string | null;
    preferredBranches?: string[] | null;
    preferredCities?: string[] | null;
    budgetMax?: number | null;
  };
  aiSummary?: string | null;
  items: Array<{
    rank: number;
    category: "DREAM" | "MODERATE" | "SAFE";
    college: string;
    city: string;
    branch: string;
    probability: number;
    cutoffRef: number | null;
    feesPerYear?: number | null;
    avgPackage?: number | null;
    website?: string | null;
    reasoning?: string | null;
  }>;
};

export function renderReportPdf(data: ReportPdfData, mode: "download" | "preview") {
  const doc = new jsPDF({ unit: "pt", format: "a4" });
  const w = doc.internal.pageSize.getWidth();

  // Header
  doc.setFillColor(20, 24, 40);
  doc.rect(0, 0, w, 72, "F");
  doc.setTextColor(255, 255, 255);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(20);
  doc.text("NextCollege", 40, 45);
  doc.setFontSize(10);
  doc.setFont("helvetica", "normal");
  doc.text("Personalised College Recommendation Report", 40, 62);
  doc.text(`Report ID: ${data.reportCode}`, w - 40, 45, { align: "right" });
  doc.text(`Generated: ${new Date(data.createdAt).toLocaleString()}`, w - 40, 62, {
    align: "right",
  });

  // Student profile
  doc.setTextColor(30, 30, 30);
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Student Profile", 40, 100);
  const profile = [
    ["Exam", data.student.exam],
    ["Score", `${data.student.score} (${data.student.scoreType})`],
    ["Category", data.student.category],
    ["Gender", data.student.gender ?? "—"],
    ["Domicile", data.student.domicile ?? "—"],
    ["Home University", data.student.homeUniversity ?? "—"],
    ["Preferred Branches", (data.student.preferredBranches ?? []).join(", ") || "Any"],
    ["Preferred Cities", (data.student.preferredCities ?? []).join(", ") || "Any"],
    ["Budget / year", data.student.budgetMax ? `Rs. ${data.student.budgetMax}` : "Flexible"],
  ];
  autoTable(doc, {
    startY: 108,
    head: [],
    body: profile,
    theme: "grid",
    styles: { fontSize: 9, cellPadding: 6 },
    columnStyles: { 0: { fontStyle: "bold", cellWidth: 130 } },
  });

  // AI Summary
  let y = (doc as unknown as { lastAutoTable: { finalY: number } }).lastAutoTable.finalY + 20;
  if (data.aiSummary) {
    doc.setFont("helvetica", "bold");
    doc.setFontSize(13);
    doc.text("AI Counselor Summary", 40, y);
    y += 10;
    doc.setFont("helvetica", "normal");
    doc.setFontSize(10);
    const lines = doc.splitTextToSize(data.aiSummary, w - 80);
    doc.text(lines, 40, y + 10);
    y += 10 + lines.length * 12 + 10;
  }

  // Recommendations table
  doc.setFont("helvetica", "bold");
  doc.setFontSize(13);
  doc.text("Recommendations", 40, y);
  autoTable(doc, {
    startY: y + 8,
    head: [["#", "Category", "College", "Branch", "City", "Cutoff", "Chance", "Fees/yr", "Avg Package"]],
    body: data.items.map((r) => [
      r.rank,
      r.category,
      r.college,
      r.branch,
      r.city,
      r.cutoffRef ?? "—",
      `${r.probability}%`,
      r.feesPerYear ? `Rs.${r.feesPerYear}` : "—",
      r.avgPackage ? `${r.avgPackage} LPA` : "—",
    ]),
    styles: { fontSize: 8, cellPadding: 5 },
    headStyles: { fillColor: [30, 40, 70], textColor: 255 },
    didParseCell(hookData) {
      if (hookData.section === "body" && hookData.column.index === 1) {
        const v = hookData.cell.raw as string;
        if (v === "DREAM") hookData.cell.styles.textColor = [200, 140, 0];
        if (v === "MODERATE") hookData.cell.styles.textColor = [30, 130, 200];
        if (v === "SAFE") hookData.cell.styles.textColor = [30, 150, 100];
        hookData.cell.styles.fontStyle = "bold";
      }
    },
  });

  // Footer with disclaimer
  const pages = doc.getNumberOfPages();
  for (let i = 1; i <= pages; i++) {
    doc.setPage(i);
    const h = doc.internal.pageSize.getHeight();
    doc.setDrawColor(220);
    doc.line(40, h - 50, w - 40, h - 50);
    doc.setFontSize(8);
    doc.setTextColor(120);
    doc.text(
      "Disclaimer: Recommendations are based on previous years' cutoffs and AI estimation; actual admissions may vary. Always verify on official counselling portals.",
      40,
      h - 34,
      { maxWidth: w - 80 },
    );
    doc.text(`NextCollege • Page ${i} of ${pages}`, w - 40, h - 16, { align: "right" });
  }

  const filename = `NextCollege_${data.reportCode}.pdf`;
  if (mode === "download") doc.save(filename);
  else window.open(doc.output("bloburl"), "_blank");
}

export function exportCsv(rows: ReportPdfData["items"], reportCode: string) {
  const header = ["rank", "category", "college", "city", "branch", "cutoff", "probability", "fees_per_year", "avg_package_lpa"];
  const csv = [header.join(",")]
    .concat(
      rows.map((r) =>
        [
          r.rank,
          r.category,
          `"${r.college.replaceAll('"', '""')}"`,
          `"${r.city}"`,
          `"${r.branch}"`,
          r.cutoffRef ?? "",
          r.probability,
          r.feesPerYear ?? "",
          r.avgPackage ?? "",
        ].join(","),
      ),
    )
    .join("\n");
  const blob = new Blob([csv], { type: "text/csv;charset=utf-8" });
  const url = URL.createObjectURL(blob);
  const a = document.createElement("a");
  a.href = url;
  a.download = `NextCollege_${reportCode}.csv`;
  a.click();
  URL.revokeObjectURL(url);
}
