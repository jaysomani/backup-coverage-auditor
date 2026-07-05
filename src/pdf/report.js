import { jsPDF } from 'jspdf'
import autoTable from 'jspdf-autotable'

const BRAND = 'Backup Coverage Auditor'
const ACCENT = [240, 65, 54] // Appwrite-ish red

const STATUS_FILL = {
  no_coverage: [253, 226, 224],
  stale: [255, 244, 214],
  policy_no_archives: [255, 244, 214],
  covered: [221, 245, 227],
}
const STATUS_LABEL = {
  no_coverage: 'No coverage',
  stale: 'Stale',
  policy_no_archives: 'Policy, no archives yet',
  covered: 'Covered',
}

export function generateReport({ results, summary, projectsScanned, user }) {
  const doc = new jsPDF({ unit: 'pt', format: 'a4' })
  const pageWidth = doc.internal.pageSize.getWidth()
  const generatedAt = new Date().toLocaleString()

  // ---- Title block ----
  doc.setFillColor(...ACCENT)
  doc.rect(0, 0, pageWidth, 70, 'F')
  doc.setTextColor(255, 255, 255)
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(18)
  doc.text(BRAND, 40, 34)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(11)
  doc.text('Appwrite backup coverage report', 40, 52)

  // ---- Summary block ----
  doc.setTextColor(20, 20, 20)
  let y = 100
  doc.setFontSize(10)
  doc.text(`Generated: ${generatedAt}`, 40, y)
  if (user?.email) doc.text(`Account: ${user.email}`, 40, y + 15)

  y += 40
  doc.setFont('helvetica', 'bold')
  doc.setFontSize(12)
  doc.text('Summary', 40, y)
  doc.setFont('helvetica', 'normal')
  doc.setFontSize(10)
  const summaryLines = [
    `Projects scanned: ${projectsScanned}`,
    `No coverage: ${summary.no_coverage}    Stale: ${summary.stale}    Policy, no archives: ${summary.policy_no_archives}    Covered: ${summary.covered}`,
  ]
  summaryLines.forEach((line, i) => doc.text(line, 40, y + 18 + i * 15))

  // ---- Results table ----
  autoTable(doc, {
    startY: y + 65,
    head: [['Project', 'Status', 'Last backup age', 'Restore points', 'Message']],
    body: results.map((r) => [
      r.projectName,
      STATUS_LABEL[r.status],
      r.lastBackupAgeHours == null ? '—' : `${Math.round(r.lastBackupAgeHours)}h`,
      r.restorationCount == null ? '—' : String(r.restorationCount),
      r.message,
    ]),
    styles: { fontSize: 8, cellPadding: 5, valign: 'top' },
    headStyles: { fillColor: ACCENT, textColor: 255 },
    columnStyles: {
      0: { cellWidth: 80 },
      1: { cellWidth: 90 },
      2: { cellWidth: 60 },
      3: { cellWidth: 55 },
      4: { cellWidth: 'auto' },
    },
    didParseCell: (data) => {
      if (data.section === 'body' && data.column.index === 1) {
        const status = results[data.row.index]?.status
        const fill = STATUS_FILL[status]
        if (fill) data.cell.styles.fillColor = fill
      }
    },
    didDrawPage: () => {
      const page = doc.internal.getNumberOfPages()
      const pageHeight = doc.internal.pageSize.getHeight()
      doc.setFontSize(8)
      doc.setTextColor(130, 130, 130)
      doc.text(BRAND, 40, pageHeight - 20)
      doc.text(`Page ${page}`, pageWidth - 60, pageHeight - 20)
    },
    margin: { top: 40, bottom: 40 },
  })

  doc.save(`backup-coverage-${Date.now()}.pdf`)
}
