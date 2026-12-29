import { jsPDF } from 'jspdf';
import {
  ACTIVITY_LABELS,
  BODY_SIGNAL_OPTIONS,
  FEELING_OPTIONS,
  MORNING_MOOD_OPTIONS,
  PANIC_TOOL_LABELS,
} from '../data/defaults';
import { EveningLog, RitualStep } from '../types';
import {
  formatDurationDutch,
  formatDutchDate,
  formatDutchTime,
  getAverageStress,
  getSortedLogs,
} from './storage';

export type PdfPeriodId = '7d' | '30d' | 'month' | 'all' | 'selected';

export function filterLogsForPeriod(
  logs: EveningLog[],
  period: PdfPeriodId,
  activeDateISO: string,
  selectedDates: string[]
): { filtered: EveningLog[]; label: string } {
  const sorted = getSortedLogs(logs);
  if (period === 'all') {
    return { filtered: sorted, label: 'Alle geregistreerde avonden' };
  }
  if (period === 'selected') {
    const set = new Set(selectedDates);
    return {
      filtered: sorted.filter((l) => set.has(l.date)),
      label:
        selectedDates.length === 1
          ? `Geselecteerde dag (${formatDutchDate(selectedDates[0])})`
          : `${selectedDates.length} geselecteerde dagen`,
    };
  }
  if (period === 'month') {
    const prefix = activeDateISO.slice(0, 7);
    const [y, m] = prefix.split('-').map(Number);
    const monthName = new Date(y, (m || 1) - 1, 1).toLocaleDateString('nl-NL', {
      month: 'long',
      year: 'numeric',
    });
    return {
      filtered: sorted.filter((l) => l.date.startsWith(prefix)),
      label: `Deze maand (${monthName})`,
    };
  }

  const days = period === '7d' ? 7 : 30;
  const [y, m, d] = activeDateISO.split('-').map(Number);
  const cutoff = new Date(y, (m || 1) - 1, d || 1);
  cutoff.setDate(cutoff.getDate() - (days - 1));
  const cy = cutoff.getFullYear();
  const cm = String(cutoff.getMonth() + 1).padStart(2, '0');
  const cd = String(cutoff.getDate()).padStart(2, '0');
  const cutoffISO = `${cy}-${cm}-${cd}`;

  return {
    filtered: sorted.filter((l) => l.date >= cutoffISO && l.date <= activeDateISO),
    label: `Laatste ${days} dagen (${formatDutchDate(cutoffISO)} t/m ${formatDutchDate(activeDateISO)})`,
  };
}

// Each evening contributes once, including evenings with several check-ins.
export function eveningGroups(logs: EveningLog[]) {
  return (['mama', 'papa'] as const).map(parent => {
    const nights = logs.filter(l => l.shiftMode === parent);
    const scores = nights.map(getAverageStress).filter((n): n is number => n !== null);
    const average = scores.length
      ? (scores.reduce((sum,n) => sum + n, 0) / scores.length).toFixed(1).replace('.', ',')
      : '—';
    return {
      parent: parent === 'mama' ? 'Mama' : 'Papa',
      count: nights.length,
      withHelp: nights.filter(l => l.panicCount > 0).length,
      measured: scores.length,
      average,
    };
  });
}

export function generateTherapistPdfReport(
  logs: EveningLog[],
  ritualSteps: RitualStep[],
  periodLabel: string,
  fileDateISO: string
): void {
  const doc = new jsPDF({ unit: 'mm', format: 'a4', orientation: 'portrait' });
  const pageWidth = doc.internal.pageSize.getWidth();
  const pageHeight = doc.internal.pageSize.getHeight();
  const margin = 15;
  const contentWidth = pageWidth - margin * 2;
  let y = margin;

  const feelingMap = new Map(FEELING_OPTIONS.map((o) => [o.id, o.label]));
  const bodyMap = new Map(BODY_SIGNAL_OPTIONS.map((o) => [o.id, o.label]));
  const morningMap = new Map(MORNING_MOOD_OPTIONS.map((o) => [o.id, o.label]));
  const stepMap = new Map(ritualSteps.map((s) => [s.id, s.label]));

  const ensureSpace = (needed: number) => {
    if (y + needed > pageHeight - margin) {
      doc.addPage();
      y = margin;
    }
  };

  // Header band (clean light-paper plum accent for printing & emailing)
  doc.setFillColor(45, 36, 68);
  doc.roundedRect(margin, y, contentWidth, 24, 3, 3, 'F');
  doc.setTextColor(239, 230, 223);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(16);
  doc.text("Amy's Droomwolkje — Therapeutrapport", margin + 6, y + 10);
  doc.setFont('helvetica', 'normal');
  doc.setFontSize(10);
  doc.setTextColor(222, 206, 232);
  doc.text(`Periode: ${periodLabel}`, margin + 6, y + 17.5);
  doc.text(`Gemaakt op ${formatDutchDate(fileDateISO)}`, pageWidth - margin - 6, y + 17.5, {
    align: 'right',
  });
  y += 30;

  // Summary metrics box
  const sorted = getSortedLogs(logs);
  const scores = sorted
    .map((l) => getAverageStress(l))
    .filter((s): s is number => s !== null);
  const avgStress =
    scores.length > 0
      ? (scores.reduce((a, b) => a + b, 0) / scores.length).toFixed(1).replace('.', ',')
      : '—';
  const totalPanic = sorted.reduce((acc, l) => acc + l.panicCount, 0);
  const totalWorries = sorted.reduce((acc, l) => acc + l.worryCount, 0);
  const wakeLogs = sorted.filter((l) => typeof l.wakeCount === 'number');
  const totalWakes = wakeLogs.reduce((acc, l) => acc + (l.wakeCount ?? 0), 0);

  doc.setFillColor(246, 242, 250);
  doc.setDrawColor(210, 198, 224);
  doc.roundedRect(margin, y, contentWidth, 22, 2.5, 2.5, 'FD');

  const cols = [
    { label: 'Geregistreerde avonden', value: String(sorted.length) },
    { label: 'Gem. stressscore', value: `${avgStress} / 5` },
    { label: 'Hulpknop gebruikt', value: `${totalPanic}x` },
    { label: 'Piekers op slot', value: `${totalWorries}x` },
    { label: 'Wakker / geroepen', value: wakeLogs.length > 0 ? `${totalWakes}x` : '—' },
  ];
  const colW = contentWidth / cols.length;
  cols.forEach((c, idx) => {
    const cx = margin + idx * colW + 4;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(7.5);
    doc.setTextColor(95, 82, 112);
    doc.text(c.label, cx, y + 7.5);
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(12);
    doc.setTextColor(40, 32, 60);
    doc.text(c.value, cx, y + 16);
  });
  y += 29;

  if (sorted.length) {
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(11);
    doc.text('Avonden per geregistreerde ouder', margin, y);
    y += 6;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(9);
    for (const group of eveningGroups(sorted)) {
      doc.text(
        group.parent + '    |    Avonden: ' + group.count + '    |    Met hulpknop: ' +
        group.withHelp + '    |    Gem. spanning: ' + group.average +
        '    |    Avonden met score: ' + group.measured, margin, y
      );
      y += 5;
    }
    doc.text('De hulpknop geeft gebruik van de app aan. Daaruit is geen paniekaanval af te leiden.', margin, y);
    y += 10;
  }

  // Compact calendar / overview table
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(40, 32, 60);
  doc.text('Overzicht per dag', margin, y);
  y += 5;

  if (sorted.length === 0) {
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(10);
    doc.setTextColor(110, 96, 126);
    doc.text('Geen registraties gevonden voor deze periode.', margin, y + 4);
    doc.save(`amy-therapeutrapport-${fileDateISO}.pdf`);
    return;
  }

  // Table header
  const tableCols = [
    { label: 'Datum', w: 28 },
    { label: 'Ouder', w: 20 },
    { label: 'Stress', w: 18 },
    { label: 'Hulp', w: 16 },
    { label: 'Inslaaptijd', w: 26 },
    { label: 'Wakker', w: 18 },
    { label: 'Ochtendgevoel', w: 54 },
  ];
  doc.setFillColor(235, 228, 242);
  doc.rect(margin, y, contentWidth, 7, 'F');
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(8);
  doc.setTextColor(50, 40, 70);
  let tx = margin + 2;
  tableCols.forEach((col) => {
    doc.text(col.label, tx, y + 4.8);
    tx += col.w;
  });
  y += 7;

  doc.setFont('helvetica', 'normal');
  doc.setFontSize(8);
  sorted.forEach((log, idx) => {
    ensureSpace(7);
    if (idx % 2 === 1) {
      doc.setFillColor(250, 248, 252);
      doc.rect(margin, y, contentWidth, 6.5, 'F');
    }
    const avg = getAverageStress(log);
    const values = [
      formatDutchDate(log.date),
      log.shiftMode === 'mama' ? 'Mama' : 'Papa',
      avg !== null ? `${String(avg).replace('.', ',')} / 5` : '—',
      `${log.panicCount}x`,
      log.estimatedSleepTime?.trim() || '—',
      typeof log.wakeCount === 'number' ? `${log.wakeCount}x` : '—',
      log.morningMood ? (morningMap.get(log.morningMood) ?? log.morningMood) : '—',
    ];
    tx = margin + 2;
    doc.setTextColor(45, 38, 60);
    values.forEach((val, vIdx) => {
      doc.text(val, tx, y + 4.5);
      tx += tableCols[vIdx].w;
    });
    doc.setDrawColor(228, 222, 236);
    doc.line(margin, y + 6.5, margin + contentWidth, y + 6.5);
    y += 6.5;
  });

  y += 9;

  // Detailed log cards per evening
  ensureSpace(14);
  doc.setFont('helvetica', 'bold');
  doc.setFontSize(11);
  doc.setTextColor(40, 32, 60);
  doc.text('Gedetailleerde avondregistraties', margin, y);
  y += 5;

  sorted.forEach((log) => {
    const avg = getAverageStress(log);
    const feelings = Array.from(
      new Set([
        ...log.checkIns.flatMap((c) => c.feelings.map((f) => feelingMap.get(f) ?? f)),
        ...Object.values(log.stepFeelings ?? {}).flatMap((list) =>
          list.map((f) => feelingMap.get(f) ?? f)
        ),
      ])
    ).join(', ');
    const signals = Array.from(
      new Set(log.checkIns.flatMap((c) => c.bodySignals.map((s) => bodyMap.get(s) ?? s)))
    ).join(', ');
    const tools = log.toolsUsed.map((t) => PANIC_TOOL_LABELS[t] ?? t).join(', ');
    const games = (log.activityLogs ?? [])
      .map((a) => `${ACTIVITY_LABELS[a.kind] ?? a.kind} (${formatDurationDutch(a.durationSeconds)})`)
      .join(', ');
    const ritualFeelings = Object.entries(log.stepFeelings ?? {})
      .filter(([, list]) => list.length > 0)
      .map(
        ([stepId, list]) =>
          `${stepMap.get(stepId) ?? stepId}: ${list.map((f) => feelingMap.get(f) ?? f).join(', ')}`
      )
      .join(' | ');

    const lines: string[] = [
      `Gevoelens: ${feelings || '—'}`,
      `Lichamelijke signalen: ${signals || '—'}`,
      `Hulpknop: ${log.panicCount}x${tools ? ` (${tools})` : ''}   |   Piekerdoosje: ${log.worryCount} op slot`,
      `Inslaaptijd: ${log.estimatedSleepTime?.trim() || '—'}   |   Wakker/geroepen: ${typeof log.wakeCount === 'number' ? `${log.wakeCount}x` : '—'}   |   Ochtendgevoel: ${log.morningMood ? (morningMap.get(log.morningMood) ?? log.morningMood) : '—'}`,
    ];
    if (ritualFeelings) lines.push(`Gevoelens per ritueelkaart: ${ritualFeelings}`);
    if (games) lines.push(`Spelletjes & kletskaartjes: ${games}`);
    if (log.parentNote?.trim()) lines.push(`Oudernotitie: ${log.parentNote.trim()}`);

    const wrappedBlocks = lines.map((line) => doc.splitTextToSize(line, contentWidth - 8));
    const totalTextLines = wrappedBlocks.reduce((acc, b) => acc + b.length, 0);
    const cardHeight = 11 + totalTextLines * 4.4 + 4;

    ensureSpace(cardHeight + 4);

    doc.setFillColor(251, 249, 253);
    doc.setDrawColor(218, 208, 230);
    doc.roundedRect(margin, y, contentWidth, cardHeight, 2, 2, 'FD');

    // Card header bar
    doc.setFillColor(238, 231, 245);
    doc.roundedRect(margin, y, contentWidth, 8, 2, 2, 'F');
    doc.setFont('helvetica', 'bold');
    doc.setFontSize(9.5);
    doc.setTextColor(42, 34, 62);
    const timePart = formatDutchTime(log.lastUpdatedAt);
    const shiftPart = log.shiftMode === 'mama' ? 'Mama (nachtshift papa)' : 'Papa (thuis)';
    doc.text(
      `${formatDutchDate(log.date)}${timePart ? ` · ${timePart}` : ''} · ${shiftPart}`,
      margin + 4,
      y + 5.5
    );
    doc.setTextColor(148, 78, 96);
    doc.text(
      avg !== null ? `Stress: ${String(avg).replace('.', ',')} / 5` : 'Geen check-in',
      pageWidth - margin - 4,
      y + 5.5,
      { align: 'right' }
    );

    // Card body
    let ly = y + 13;
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8.5);
    doc.setTextColor(58, 48, 74);
    wrappedBlocks.forEach((block) => {
      block.forEach((line: string) => {
        doc.text(line, margin + 4, ly);
        ly += 4.4;
      });
    });

    y += cardHeight + 4;
  });

  // Footer page numbers
  const pageCount = doc.getNumberOfPages();
  for (let p = 1; p <= pageCount; p += 1) {
    doc.setPage(p);
    doc.setFont('helvetica', 'normal');
    doc.setFontSize(8);
    doc.setTextColor(140, 128, 154);
    doc.text(
      `Amy's Droomwolkje · Pagina ${p} van ${pageCount}`,
      pageWidth / 2,
      pageHeight - 7,
      { align: 'center' }
    );
  }

  doc.save(`amy-therapeutrapport-${fileDateISO}.pdf`);
}
