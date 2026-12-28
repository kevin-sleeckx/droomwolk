import { useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowDown,
  ArrowUp,
  Calendar,
  Download,
  FileText,
  Lock,
  LogOut,
  Minus,
  Pencil,
  Plus,
  Printer,
  RotateCcw,
  ShieldCheck,
  Trash2,
  Unlock,
  UploadCloud,
  UserPlus,
  Users,
} from 'lucide-react';
import {
  ACTIVITY_LABELS,
  BODY_SIGNAL_OPTIONS,
  FEELING_OPTIONS,
  MORNING_MOOD_OPTIONS,
  PANIC_TOOL_LABELS,
} from '../data/defaults';
import { ADMIN_EMAIL, InvitableRole, WorkspaceMember, WorkspaceRole } from '../lib/firebase';
import { AppState, EveningLog, MorningMoodId } from '../types';
import {
  PdfPeriodId,
  filterLogsForPeriod,
  generateTherapistPdfReport,
} from '../utils/pdfReport';
import {
  ParentLogPatch,
  formatDurationDutch,
  formatDutchDate,
  formatDutchTime,
  formatLogsAsCSV,
  getAverageStress,
  getSortedLogs,
  validatePinFormat,
} from '../utils/storage';
import { PWAInstallButton } from './PWAInstallButton';
import { ParentCalendar } from './ParentCalendar';

interface ParentViewProps {
  state: AppState;
  onUpdateParentFields: (date: string, patch: ParentLogPatch) => void;
  onAddRitualStep: (label: string, hint?: string) => void;
  onUpdateRitualStep: (stepId: string, label: string, hint?: string) => void;
  onDeleteRitualStep: (stepId: string) => void;
  onMoveRitualStep: (stepId: string, direction: 'up' | 'down') => void;
  onAddChatCard: (prompt: string) => void;
  onDeleteChatCard: (cardId: string) => void;
  onChangePin: (newPin: string) => void;
  onClearWorries: () => void;
  onResetToday: () => void;
  onFullReset: () => void;
  // Cloud & Access control props
  userEmail?: string | null;
  userRole?: WorkspaceRole;
  members?: WorkspaceMember[];
  onSignOut?: () => void;
  onAddMember?: (email: string, displayName: string, role: InvitableRole) => Promise<void>;
  onUpdateMemberRole?: (email: string, role: InvitableRole) => Promise<void>;
  onDeleteMember?: (email: string) => Promise<void>;
  hasLocalDataToMigrate?: boolean;
  onMigrateLocalData?: () => Promise<void>;
  isMigrating?: boolean;
  migrationMessage?: string;
}

function StressTrendChart({ logs }: { logs: EveningLog[] }) {
  const points = useMemo(() => {
    const ordered = logs
      .slice()
      .sort((a, b) => a.date.localeCompare(b.date))
      .slice(-14);
    return ordered.map((l) => {
      const [, month, day] = l.date.split('-');
      return {
        date: l.date,
        label: day && month ? `${day}/${month}` : l.date,
        avg: getAverageStress(l),
        shift: l.shiftMode,
      };
    });
  }, [logs]);

  const width = 680;
  const height = 210;
  const padLeft = 36;
  const padRight = 24;
  const padTop = 20;
  const padBottom = 38;
  const innerW = width - padLeft - padRight;
  const innerH = height - padTop - padBottom;

  const validPoints = points
    .map((p, i) => {
      if (p.avg === null) return null;
      const x =
        points.length === 1
          ? padLeft + innerW / 2
          : padLeft + (i / (points.length - 1)) * innerW;
      const y = padTop + ((5 - p.avg) / 4) * innerH;
      return { ...p, x, y, avg: p.avg };
    })
    .filter((p): p is { date: string; label: string; avg: number; shift: 'mama' | 'papa'; x: number; y: number } => p !== null);

  const linePath = validPoints
    .map((p, idx) => `${idx === 0 ? 'M' : 'L'} ${p.x.toFixed(1)} ${p.y.toFixed(1)}`)
    .join(' ');

  if (validPoints.length === 0) {
    return (
      <p className="py-8 text-center text-sm text-[#A99BB7]">
        Er zijn nog geen stressscores opgeslagen.
      </p>
    );
  }

  return (
    <div className="w-full overflow-x-auto">
      <svg
        viewBox={`0 0 ${width} ${height}`}
        className="h-auto w-full min-w-[460px]"
        role="img"
        aria-label="Grafiek van het stressverloop per avond"
      >
        {[1, 2, 3, 4, 5].map((score) => {
          const y = padTop + ((5 - score) / 4) * innerH;
          return (
            <g key={score}>
              <line
                x1={padLeft}
                y1={y}
                x2={width - padRight}
                y2={y}
                stroke="rgba(200,182,226,0.14)"
                strokeDasharray="4 4"
              />
              <text
                x={padLeft - 10}
                y={y + 4}
                textAnchor="end"
                fontSize="12"
                fill="#A99BB7"
              >
                {score}
              </text>
            </g>
          );
        })}

        {validPoints.length > 1 && (
          <path
            d={linePath}
            fill="none"
            stroke="#E8B4BC"
            strokeWidth="2.8"
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        )}

        {validPoints.map((p) => (
          <g key={p.date}>
            <circle
              cx={p.x}
              cy={p.y}
              r="6"
              fill={p.shift === 'mama' ? '#E8B4BC' : '#C8B6E2'}
              stroke="#1F1B2E"
              strokeWidth="2"
            />
            <text
              x={p.x}
              y={height - 12}
              textAnchor="middle"
              fontSize="11"
              fill="#CEC3D7"
            >
              {p.label}
            </text>
          </g>
        ))}
      </svg>
      <div className="mt-2 flex flex-wrap items-center gap-5 text-xs text-[#CEC3D7]">
        <span>Roze stip: Mama (nachtshift papa)</span>
        <span>Lavendel stip: Papa (weekend)</span>
      </div>
    </div>
  );
}

const SLEEP_TIME_PRESETS = ['15 min', '30 min', '45 min', '60+ min'];

export function ParentView({
  state,
  onUpdateParentFields,
  onAddRitualStep,
  onUpdateRitualStep,
  onDeleteRitualStep,
  onMoveRitualStep,
  onAddChatCard,
  onDeleteChatCard,
  onChangePin,
  onClearWorries,
  onResetToday,
  onFullReset,
  userEmail,
  userRole = 'parent',
  members = [],
  onSignOut,
  onAddMember,
  onUpdateMemberRole,
  onDeleteMember,
  hasLocalDataToMigrate = false,
  onMigrateLocalData,
  isMigrating = false,
  migrationMessage = '',
}: ParentViewProps) {
  const isTherapist = userRole === 'therapist';
  const isAdmin = userRole === 'admin';
  const [unlocked, setUnlocked] = useState(isTherapist);
  const [pinInput, setPinInput] = useState('');
  const [pinError, setPinError] = useState('');
  const [activeTab, setActiveTab] = useState<'logboek' | 'instellingen'>('logboek');

  // Access management state (admin only)
  const [memberEmail, setMemberEmail] = useState('');
  const [memberName, setMemberName] = useState('');
  const [memberRole, setMemberRole] = useState<InvitableRole>('parent');
  const [memberBusy, setMemberBusy] = useState(false);
  const [memberError, setMemberError] = useState('');
  const [memberSuccess, setMemberSuccess] = useState('');

  // Calendar & PDF selection
  const initialDateParts = state.activeDate.split('-').map(Number);
  const [calYear, setCalYear] = useState(initialDateParts[0] || new Date().getFullYear());
  const [calMonth, setCalMonth] = useState((initialDateParts[1] || new Date().getMonth() + 1) - 1);
  const [selectedDate, setSelectedDate] = useState(state.activeDate);
  const [pdfPeriod, setPdfPeriod] = useState<PdfPeriodId>('7d');
  const [checkedPdfDates, setCheckedPdfDates] = useState<string[]>([]);
  const [pdfMessage, setPdfMessage] = useState('');

  // Ritual editing
  const [newStepLabel, setNewStepLabel] = useState('');
  const [newStepHint, setNewStepHint] = useState('');
  const [editingStepId, setEditingStepId] = useState<string | null>(null);
  const [editLabel, setEditLabel] = useState('');
  const [editHint, setEditHint] = useState('');

  // Chat cards
  const [newCardText, setNewCardText] = useState('');

  // PIN change
  const [newPin, setNewPin] = useState('');
  const [pinMessage, setPinMessage] = useState('');

  // Reset & beheer
  const [confirmResetMode, setConfirmResetMode] = useState<'none' | 'today' | 'full'>('none');
  const [resetMessage, setResetMessage] = useState('');

  const feelingMap = useMemo(
    () => new Map(FEELING_OPTIONS.map((o) => [o.id, o.label])),
    []
  );
  const bodyMap = useMemo(
    () => new Map(BODY_SIGNAL_OPTIONS.map((o) => [o.id, o.label])),
    []
  );
  const morningMoodMap = useMemo(
    () => new Map(MORNING_MOOD_OPTIONS.map((o) => [o.id, o.label])),
    []
  );
  const stepLabelMap = useMemo(
    () => new Map(state.settings.ritualSteps.map((s) => [s.id, s.label])),
    [state.settings.ritualSteps]
  );

  const sortedLogs = useMemo(() => getSortedLogs(state.logs), [state.logs]);

  const stats = useMemo(() => {
    const withScores = state.logs
      .map((l) => getAverageStress(l))
      .filter((s): s is number => s !== null);
    const avgStress =
      withScores.length > 0
        ? (withScores.reduce((a, b) => a + b, 0) / withScores.length)
            .toFixed(1)
            .replace('.', ',')
        : '—';
    const totalPanic = state.logs.reduce((acc, l) => acc + l.panicCount, 0);
    const totalWorries = state.logs.reduce((acc, l) => acc + l.worryCount, 0);
    return {
      nights: state.logs.length,
      avgStress,
      totalPanic,
      totalWorries,
    };
  }, [state.logs]);

  const handlePinSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (pinInput === state.settings.pinCode) {
      setUnlocked(true);
      setPinError('');
      setPinInput('');
    } else {
      setPinError('Deze pincode klopt niet. Probeer het opnieuw.');
    }
  };

  const handleExportCSV = () => {
    const csv = formatLogsAsCSV(state.logs);
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `amy-slaaplogboek-${state.activeDate}.csv`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  const handleTogglePdfDate = (dateISO: string) => {
    setCheckedPdfDates((prev) =>
      prev.includes(dateISO) ? prev.filter((d) => d !== dateISO) : [...prev, dateISO]
    );
  };

  const handleExportPDF = () => {
    const datesForSelected =
      checkedPdfDates.length > 0 ? checkedPdfDates : selectedDate ? [selectedDate] : [];
    const { filtered, label } = filterLogsForPeriod(
      state.logs,
      pdfPeriod,
      state.activeDate,
      datesForSelected
    );
    generateTherapistPdfReport(
      filtered,
      state.settings.ritualSteps,
      label,
      state.activeDate
    );
    setPdfMessage(
      `PDF-rapport opgeslagen (${filtered.length} ${filtered.length === 1 ? 'avond' : 'avonden'}).`
    );
    window.setTimeout(() => setPdfMessage(''), 4000);
  };

  const selectedLog = state.logs.find((l) => l.date === selectedDate) ?? null;

  const renderEveningCard = (log: EveningLog, idPrefix: string) => {
    const avg = getAverageStress(log);
    const feelingsText = Array.from(
      new Set([
        ...log.checkIns.flatMap((c) => c.feelings.map((f) => feelingMap.get(f) ?? f)),
        ...Object.values(log.stepFeelings ?? {}).flatMap((list) =>
          list.map((f) => feelingMap.get(f) ?? f)
        ),
      ])
    ).join(', ');
    const ritualFeelingEntries = Object.entries(log.stepFeelings ?? {}).filter(
      ([, list]) => list.length > 0
    );
    const signalsText = Array.from(
      new Set(log.checkIns.flatMap((c) => c.bodySignals.map((s) => bodyMap.get(s) ?? s)))
    ).join(', ');
    const toolsText = log.toolsUsed.map((t) => PANIC_TOOL_LABELS[t] ?? t).join(', ');
    const currentWakes = typeof log.wakeCount === 'number' ? log.wakeCount : 0;

    return (
      <article
        key={`${idPrefix}-${log.id}`}
        className="print-surface rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5"
      >
        <div className="flex flex-wrap items-baseline justify-between gap-2 border-b border-[#C8B6E2]/12 pb-3">
          <div className="flex flex-wrap items-baseline gap-2">
            <h3 className="print-text-dark text-base font-bold text-[#EFE6DF]">
              {formatDutchDate(log.date)}
            </h3>
            <span className="print-muted text-sm text-[#A99BB7] tabular-nums">
              {formatDutchTime(log.lastUpdatedAt)}
            </span>
            <span aria-hidden="true" className="text-[#6F627D]">·</span>
            <span className="print-text-dark text-sm font-medium text-[#C8B6E2]">
              {log.shiftMode === 'mama' ? 'Mama (nachtshift papa)' : 'Papa (weekend)'}
            </span>
          </div>
          <span className="print-text-dark text-sm font-semibold text-[#F4CBB2] tabular-nums">
            {avg !== null
              ? `Stress: ${String(avg).replace('.', ',')} / 5`
              : 'Geen check-in'}
          </span>
        </div>

        <div className="mt-3 grid grid-cols-1 gap-2 text-sm text-[#CEC3D7] sm:grid-cols-2">
          <p>
            <strong className="print-text-dark text-[#EFE6DF]">Gevoelens:</strong>{' '}
            {feelingsText || '—'}
          </p>
          <p>
            <strong className="print-text-dark text-[#EFE6DF]">Lichaam:</strong>{' '}
            {signalsText || '—'}
          </p>
          <p className="tabular-nums">
            <strong className="print-text-dark text-[#EFE6DF]">Paniekknop:</strong>{' '}
            {log.panicCount}x
            {toolsText ? ` (${toolsText})` : ''}
          </p>
          <p className="tabular-nums">
            <strong className="print-text-dark text-[#EFE6DF]">Piekerdoosje:</strong>{' '}
            {log.worryCount} op slot gezet
          </p>
        </div>

        {ritualFeelingEntries.length > 0 && (
          <div className="mt-3 border-t border-[#C8B6E2]/10 pt-3 text-sm text-[#CEC3D7]">
            <p className="print-text-dark font-semibold text-[#EFE6DF]">
              Gevoelens per ritueelkaart:
            </p>
            <ul className="mt-1.5 space-y-1">
              {ritualFeelingEntries.map(([stepId, list]) => (
                <li key={stepId}>
                  <span className="print-text-dark text-[#E8B4BC]">
                    {stepLabelMap.get(stepId) ?? stepId}:
                  </span>{' '}
                  {list.map((f) => feelingMap.get(f) ?? f).join(', ')}
                </li>
              ))}
            </ul>
          </div>
        )}

        {log.activityLogs && log.activityLogs.length > 0 && (
          <div className="mt-3 border-t border-[#C8B6E2]/10 pt-3 text-sm text-[#CEC3D7]">
            <p className="print-text-dark font-semibold text-[#EFE6DF]">
              Spelletjes &amp; kletskaartjes:
            </p>
            <p className="mt-1 tabular-nums">
              {log.activityLogs
                .map(
                  (entry) =>
                    `${ACTIVITY_LABELS[entry.kind] ?? entry.kind} (${formatDurationDutch(entry.durationSeconds)})`
                )
                .join(' · ')}
            </p>
          </div>
        )}

        {/* Extra parent sleep fields */}
        {isTherapist ? (
          <div className="mt-4 grid grid-cols-1 gap-2 border-t border-[#C8B6E2]/12 pt-4 text-sm text-[#CEC3D7] sm:grid-cols-3">
            <p>
              <strong className="print-text-dark text-[#EFE6DF]">Inslaaptijd:</strong>{' '}
              {log.estimatedSleepTime || '—'}
            </p>
            <p className="tabular-nums">
              <strong className="print-text-dark text-[#EFE6DF]">Wakker / geroepen:</strong>{' '}
              {typeof log.wakeCount === 'number' ? `${log.wakeCount}x` : '—'}
            </p>
            <p>
              <strong className="print-text-dark text-[#EFE6DF]">Ochtendgevoel:</strong>{' '}
              {log.morningMood ? (morningMoodMap.get(log.morningMood) ?? log.morningMood) : '—'}
            </p>
            {log.parentNote && (
              <p className="sm:col-span-3">
                <strong className="print-text-dark text-[#EFE6DF]">Notitie ouders:</strong>{' '}
                {log.parentNote}
              </p>
            )}
          </div>
        ) : (
          <>
            <div className="mt-4 grid grid-cols-1 gap-4 border-t border-[#C8B6E2]/12 pt-4 sm:grid-cols-2">
              <div>
                <label
                  htmlFor={`${idPrefix}-sleep-${log.date}`}
                  className="print-muted mb-1.5 block text-xs font-medium text-[#A99BB7]"
                >
                  Geschatte inslaaptijd
                </label>
                <input
                  id={`${idPrefix}-sleep-${log.date}`}
                  type="text"
                  value={log.estimatedSleepTime ?? ''}
                  onChange={(e) =>
                    onUpdateParentFields(log.date, { estimatedSleepTime: e.target.value })
                  }
                  placeholder="Bijv. 25 min of 21:15"
                  className="print-surface w-full rounded-xl border border-[#C8B6E2]/16 bg-[#1F1B2E] px-3 py-2 text-sm text-[#EFE6DF] placeholder-[#7C6F8C] focus:border-[#E8B4BC]/50"
                />
                <div className="no-print mt-1.5 flex flex-wrap gap-1.5">
                  {SLEEP_TIME_PRESETS.map((preset) => {
                    const active = log.estimatedSleepTime === preset;
                    return (
                      <button
                        key={preset}
                        type="button"
                        onClick={() => onUpdateParentFields(log.date, { estimatedSleepTime: preset })}
                        className={`rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                          active
                            ? 'bg-[#E8B4BC]/85 text-[#1F1B2E]'
                            : 'bg-[#1F1B2E] text-[#CEC3D7] hover:bg-[#332C4A]'
                        }`}
                      >
                        {preset}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="print-muted mb-1.5 block text-xs font-medium text-[#A99BB7]">
                  Aantal keer wakker / geroepen
                </p>
                <div className="inline-flex items-center gap-2 rounded-xl border border-[#C8B6E2]/16 bg-[#1F1B2E] p-1">
                  <button
                    type="button"
                    aria-label="Minder keer wakker"
                    onClick={() =>
                      onUpdateParentFields(log.date, {
                        wakeCount: Math.max(0, currentWakes - 1),
                      })
                    }
                    className="no-print flex h-8 w-8 items-center justify-center rounded-lg text-[#CEC3D7] hover:bg-[#332C4A]"
                  >
                    <Minus className="h-4 w-4" aria-hidden="true" />
                  </button>
                  <span className="min-w-[3rem] text-center text-sm font-bold text-[#EFE6DF] tabular-nums">
                    {typeof log.wakeCount === 'number' ? `${log.wakeCount}x` : '—'}
                  </span>
                  <button
                    type="button"
                    aria-label="Vaker wakker"
                    onClick={() =>
                      onUpdateParentFields(log.date, { wakeCount: currentWakes + 1 })
                    }
                    className="no-print flex h-8 w-8 items-center justify-center rounded-lg text-[#CEC3D7] hover:bg-[#332C4A]"
                  >
                    <Plus className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </div>
            </div>

            {/* Morning mood */}
            <div className="mt-4">
              <p className="print-muted mb-1.5 text-xs font-medium text-[#A99BB7]">Ochtendgevoel</p>
              <div className="flex flex-wrap gap-1.5" role="group" aria-label="Kies ochtendgevoel">
                {MORNING_MOOD_OPTIONS.map((opt) => {
                  const active = log.morningMood === opt.id;
                  return (
                    <button
                      key={opt.id}
                      type="button"
                      aria-pressed={active}
                      onClick={() =>
                        onUpdateParentFields(log.date, {
                          morningMood: active ? undefined : (opt.id as MorningMoodId),
                        })
                      }
                      className={`min-h-[34px] rounded-xl border px-3 py-1 text-xs font-semibold transition ${
                        active
                          ? 'border-[#EFE6DF]/70 bg-[#3C3355] text-[#EFE6DF]'
                          : 'border-[#C8B6E2]/16 bg-[#1F1B2E] text-[#CEC3D7] hover:bg-[#332C4A]'
                      }`}
                    >
                      <span
                        aria-hidden="true"
                        className="mr-1.5 inline-block h-2 w-2 rounded-full"
                        style={{ backgroundColor: opt.color }}
                      />
                      {opt.label}
                    </button>
                  );
                })}
              </div>
            </div>

            {/* Free parent note */}
            <div className="mt-4">
              <label
                htmlFor={`${idPrefix}-note-${log.date}`}
                className="print-muted mb-1 block text-xs font-medium text-[#A99BB7]"
              >
                Vrije oudernotitie
              </label>
              <textarea
                id={`${idPrefix}-note-${log.date}`}
                rows={2}
                value={log.parentNote}
                onChange={(e) => onUpdateParentFields(log.date, { parentNote: e.target.value })}
                placeholder="Bijv. Afscheid om 20:15 ging goed, fluisterkaartjes hielpen..."
                className="print-surface w-full rounded-2xl border border-[#C8B6E2]/16 bg-[#1F1B2E] px-3.5 py-2.5 text-sm text-[#EFE6DF] placeholder-[#7C6F8C] focus:border-[#E8B4BC]/50"
              />
            </div>
          </>
        )}
      </article>
    );
  };

  const handleAddStep = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newStepLabel.trim()) return;
    onAddRitualStep(newStepLabel, newStepHint);
    setNewStepLabel('');
    setNewStepHint('');
  };

  const handleSaveStepEdit = (stepId: string) => {
    if (!editLabel.trim()) return;
    onUpdateRitualStep(stepId, editLabel, editHint);
    setEditingStepId(null);
  };

  const handleAddCard = (e: React.FormEvent) => {
    e.preventDefault();
    if (!newCardText.trim()) return;
    onAddChatCard(newCardText);
    setNewCardText('');
  };

  const handlePinChangeSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!validatePinFormat(newPin)) {
      setPinMessage('Kies precies 4 cijfers.');
      return;
    }
    onChangePin(newPin);
    setNewPin('');
    setPinMessage('De nieuwe pincode is opgeslagen.');
  };

  const handleAddMemberSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!onAddMember) return;
    setMemberError('');
    setMemberSuccess('');
    setMemberBusy(true);
    try {
      await onAddMember(memberEmail, memberName, memberRole);
      setMemberSuccess(`Toegang verleend aan ${memberEmail.trim().toLowerCase()}.`);
      setMemberEmail('');
      setMemberName('');
    } catch (err) {
      setMemberError(err instanceof Error ? err.message : 'Toevoegen is niet gelukt.');
    } finally {
      setMemberBusy(false);
    }
  };

  if (!unlocked && !isTherapist) {
    return (
      <div className="mx-auto max-w-md py-6">
        <section className="rounded-3xl border border-[#C8B6E2]/20 bg-[#29233C]/95 p-6 text-center sm:p-8">
          <div className="mx-auto flex h-14 w-14 items-center justify-center rounded-2xl bg-[#C8B6E2]/15 text-[#C8B6E2]">
            <Lock className="h-7 w-7" aria-hidden="true" />
          </div>
          <h1 className="mt-4 text-2xl font-bold text-[#EFE6DF]">Oudergedeelte</h1>
          <p className="mt-2 text-sm text-[#CEC3D7]">
            Voer de pincode van 4 cijfers in om het logboek en de instellingen te openen.
            Standaard is dit 1234.
          </p>

          <form onSubmit={handlePinSubmit} className="mt-6 space-y-4">
            <div>
              <label htmlFor="parent-pin" className="sr-only">
                Pincode van 4 cijfers
              </label>
              <input
                id="parent-pin"
                type="password"
                inputMode="numeric"
                maxLength={4}
                value={pinInput}
                onChange={(e) => {
                  setPinInput(e.target.value.replace(/\D/g, '').slice(0, 4));
                  setPinError('');
                }}
                placeholder="••••"
                className="w-full rounded-2xl border border-[#C8B6E2]/25 bg-[#1F1B2E] px-4 py-3 text-center text-2xl tracking-[0.5em] text-[#EFE6DF] placeholder-[#6E607E] tabular-nums"
              />
            </div>

            {pinError && (
              <p role="alert" className="text-sm font-medium text-[#E8B4BC]">
                {pinError}
              </p>
            )}

            <button
              type="submit"
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-5 py-3 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
            >
              <Unlock className="h-4 w-4" aria-hidden="true" />
              Open oudergedeelte
            </button>
          </form>
        </section>
      </div>
    );
  }

  return (
    <div className="space-y-6 pb-4">
      {/* Header & Tabs */}
      <div className="no-print flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h1 className="text-2xl font-bold text-[#EFE6DF]">
            {isTherapist ? 'Therapeut-overzicht' : 'Oudergedeelte'}
          </h1>
          <p className="mt-0.5 text-sm text-[#CEC3D7]">
            {isTherapist
              ? `Meekijk-toegang (alleen lezen) · ${userEmail ?? ''}`
              : 'Gedeeld logboek, rapport voor de therapeut en instellingen voor Amy.'}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {!isTherapist && (
            <div className="flex rounded-2xl bg-[#1F1B2E] p-1">
              <button
                type="button"
                onClick={() => setActiveTab('logboek')}
                className={`min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold transition whitespace-nowrap ${
                  activeTab === 'logboek'
                    ? 'bg-[#332C4A] text-[#EFE6DF]'
                    : 'text-[#A99BB7] hover:text-[#EFE6DF]'
                }`}
              >
                Logboek &amp; Grafiek
              </button>
              <button
                type="button"
                onClick={() => setActiveTab('instellingen')}
                className={`min-h-[40px] rounded-xl px-4 py-2 text-sm font-semibold transition whitespace-nowrap ${
                  activeTab === 'instellingen'
                    ? 'bg-[#332C4A] text-[#EFE6DF]'
                    : 'text-[#A99BB7] hover:text-[#EFE6DF]'
                }`}
              >
                Instellingen
              </button>
            </div>
          )}
          {!isTherapist && (
            <button
              type="button"
              onClick={() => setUnlocked(false)}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#C8B6E2]/22 bg-[#29233C] px-3.5 py-2 text-sm font-medium text-[#CEC3D7] hover:bg-[#332C4A]"
            >
              <Lock className="h-4 w-4" aria-hidden="true" />
              Vergrendel
            </button>
          )}
          {onSignOut && (
            <button
              type="button"
              onClick={onSignOut}
              className="inline-flex min-h-[44px] items-center gap-1.5 rounded-2xl border border-[#C8B6E2]/22 bg-[#29233C] px-3.5 py-2 text-sm font-medium text-[#E8B4BC] hover:bg-[#332C4A]"
            >
              <LogOut className="h-4 w-4" aria-hidden="true" />
              Uitloggen
            </button>
          )}
        </div>
      </div>

      {/* Optional one-click localStorage -> Cloud migration notice */}
      {!isTherapist && hasLocalDataToMigrate && onMigrateLocalData && (
        <section className="no-print flex flex-col gap-3 rounded-3xl border border-[#F4CBB2]/35 bg-[#29233C]/95 p-5 sm:flex-row sm:items-center sm:justify-between">
          <div className="flex items-start gap-3">
            <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#F4CBB2]/15 text-[#F4CBB2]">
              <UploadCloud className="h-5 w-5" aria-hidden="true" />
            </span>
            <div>
              <h2 className="text-sm font-semibold text-[#EFE6DF]">
                Lokale gegevens gevonden op dit toestel
              </h2>
              <p className="mt-0.5 text-xs text-[#CEC3D7]">
                Zet eerder opgeslagen avonden en instellingen veilig over naar de gedeelde cloud.
              </p>
            </div>
          </div>
          <button
            type="button"
            disabled={isMigrating}
            onClick={() => void onMigrateLocalData()}
            className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-2xl bg-[#F4CBB2]/90 px-4 py-2 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#F4CBB2] disabled:opacity-60"
          >
            <UploadCloud className="h-4 w-4" aria-hidden="true" />
            {isMigrating ? 'Overzetten...' : 'Zet over naar cloud'}
          </button>
        </section>
      )}
      {migrationMessage && (
        <p
          role="status"
          className="no-print rounded-2xl border border-[#B7C9BD]/35 bg-[#B7C9BD]/12 px-4 py-2.5 text-sm font-medium text-[#EFE6DF]"
        >
          {migrationMessage}
        </p>
      )}

      {isTherapist || activeTab === 'logboek' ? (
        <div className="space-y-6">
          {/* Summary metrics */}
          <section className="print-surface grid grid-cols-2 gap-4 rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 md:grid-cols-4">
            <div>
              <p className="print-muted text-xs text-[#A99BB7]">Avonden in logboek</p>
              <p className="print-text-dark mt-1 text-2xl font-bold text-[#EFE6DF] tabular-nums">
                {stats.nights}
              </p>
            </div>
            <div>
              <p className="print-muted text-xs text-[#A99BB7]">Gem. stressscore</p>
              <p className="print-text-dark mt-1 text-2xl font-bold text-[#E8B4BC] tabular-nums">
                {stats.avgStress} / 5
              </p>
            </div>
            <div>
              <p className="print-muted text-xs text-[#A99BB7]">Keer paniekknop</p>
              <p className="print-text-dark mt-1 text-2xl font-bold text-[#C8B6E2] tabular-nums">
                {stats.totalPanic}
              </p>
            </div>
            <div>
              <p className="print-muted text-xs text-[#A99BB7]">Piekers in doosje</p>
              <p className="print-text-dark mt-1 text-2xl font-bold text-[#F4CBB2] tabular-nums">
                {stats.totalWorries}
              </p>
            </div>
          </section>

          {/* Chart & PDF/CSV Therapist Export */}
          <section className="print-surface rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6">
            <div className="mb-4 flex flex-col gap-4 lg:flex-row lg:items-start lg:justify-between">
              <div>
                <h2 className="print-text-dark text-lg font-semibold text-[#EFE6DF]">
                  Stressverloop &amp; rapportage
                </h2>
                <p className="print-muted text-sm text-[#CEC3D7]">
                  Gemiddelde score per avond (1 = rustig, 5 = veel paniek)
                </p>
              </div>
              <div className="no-print flex flex-wrap items-center gap-2">
                <label htmlFor="pdf-period-select" className="sr-only">
                  Periode voor PDF-rapport
                </label>
                <select
                  id="pdf-period-select"
                  value={pdfPeriod}
                  onChange={(e) => setPdfPeriod(e.target.value as PdfPeriodId)}
                  className="min-h-[44px] rounded-2xl border border-[#C8B6E2]/25 bg-[#1F1B2E] px-3.5 py-2 text-sm text-[#EFE6DF]"
                >
                  <option value="7d">Laatste 7 dagen</option>
                  <option value="30d">Laatste 30 dagen</option>
                  <option value="month">Deze maand</option>
                  <option value="all">Alle avonden</option>
                  <option value="selected">
                    Geselecteerde dagen ({checkedPdfDates.length > 0 ? checkedPdfDates.length : 1})
                  </option>
                </select>
                <button
                  type="button"
                  onClick={handleExportPDF}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#E8B4BC]/92 px-4 py-2 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC] whitespace-nowrap"
                >
                  <FileText className="h-4 w-4" aria-hidden="true" />
                  Exporteer PDF-rapport
                </button>
                <button
                  type="button"
                  onClick={handleExportCSV}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#C8B6E2]/25 bg-[#332C4A] px-3.5 py-2 text-sm font-medium text-[#EFE6DF] transition hover:bg-[#3E3559] whitespace-nowrap"
                >
                  <Download className="h-4 w-4" aria-hidden="true" />
                  CSV
                </button>
                <button
                  type="button"
                  onClick={() => window.print()}
                  className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#C8B6E2]/25 bg-[#332C4A] px-3.5 py-2 text-sm font-medium text-[#EFE6DF] transition hover:bg-[#3E3559] whitespace-nowrap"
                >
                  <Printer className="h-4 w-4" aria-hidden="true" />
                  Print
                </button>
              </div>
            </div>
            {pdfMessage && (
              <p
                role="status"
                className="no-print mb-3 rounded-2xl border border-[#B7C9BD]/35 bg-[#B7C9BD]/12 px-4 py-2 text-sm font-medium text-[#EFE6DF]"
              >
                {pdfMessage}
              </p>
            )}
            <StressTrendChart logs={state.logs} />
          </section>

          {/* Interactive Month Calendar + Selected Day Detail */}
          <section className="no-print grid grid-cols-1 gap-6 lg:grid-cols-12">
            <div className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6 lg:col-span-6">
              <div className="mb-4 flex items-center gap-2.5">
                <span className="flex h-9 w-9 items-center justify-center rounded-xl bg-[#C8B6E2]/15 text-[#C8B6E2]">
                  <Calendar className="h-5 w-5" aria-hidden="true" />
                </span>
                <div>
                  <h2 className="text-lg font-semibold text-[#EFE6DF]">Maandkalender</h2>
                  <p className="text-xs text-[#A99BB7]">
                    Klik op een dag om het logboek en de extra velden te openen.
                  </p>
                </div>
              </div>
              <ParentCalendar
                year={calYear}
                month={calMonth}
                logs={state.logs}
                selectedDate={selectedDate}
                checkedDates={checkedPdfDates}
                onChangeMonth={(y, m) => {
                  setCalYear(y);
                  setCalMonth(m);
                }}
                onSelectDate={(d) => setSelectedDate(d)}
                onToggleCheckedDate={handleTogglePdfDate}
              />
            </div>

            <div className="lg:col-span-6">
              {selectedLog ? (
                <div className="space-y-2.5">
                  <p className="px-1 text-sm font-semibold text-[#F4CBB2]">
                    Geselecteerde avond: {formatDutchDate(selectedDate)}
                  </p>
                  {renderEveningCard(selectedLog, 'selected')}
                </div>
              ) : (
                <div className="flex h-full min-h-[260px] flex-col items-center justify-center rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-6 text-center">
                  <Calendar className="h-10 w-10 text-[#A99BB7]" aria-hidden="true" />
                  <p className="mt-3 text-base font-semibold text-[#EFE6DF]">
                    Geen registratie op {formatDutchDate(selectedDate)}
                  </p>
                  <p className="mt-1 max-w-xs text-sm text-[#A99BB7]">
                    {isTherapist
                      ? 'Kies een gemarkeerde dag op de kalender om het logboek te bekijken.'
                      : 'Kies een gemarkeerde dag op de kalender, of voeg zelf slaapgegevens toe.'}
                  </p>
                  {!isTherapist && (
                    <button
                      type="button"
                      onClick={() => onUpdateParentFields(selectedDate, { parentNote: '' })}
                      className="mt-4 min-h-[44px] rounded-2xl bg-[#E8B4BC]/90 px-5 py-2 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC]"
                    >
                      Logboek voor deze dag aanmaken
                    </button>
                  )}
                </div>
              )}
            </div>
          </section>

          {/* Complete Evening Logs List */}
          <section className="space-y-3">
            <h2 className="print-text-dark px-1 text-lg font-semibold text-[#EFE6DF]">
              Alle registraties per avond
            </h2>

            {sortedLogs.length === 0 ? (
              <p className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-6 text-sm text-[#A99BB7]">
                Nog geen gegevens opgeslagen.
              </p>
            ) : (
              sortedLogs.map((log) => renderEveningCard(log, 'list'))
            )}
          </section>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12">
          {/* Manage Ritual Steps */}
          <section className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6 lg:col-span-7">
            <h2 className="text-lg font-semibold text-[#EFE6DF]">Avondritueel beheren</h2>
            <p className="mt-1 text-sm text-[#CEC3D7]">
              Pas de tekst of volgorde van de stappen aan met de pijltjes.
            </p>

            <ul className="mt-4 space-y-2.5">
              {state.settings.ritualSteps.map((step, index) => {
                const isEditing = editingStepId === step.id;
                return (
                  <li
                    key={step.id}
                    className="rounded-2xl border border-[#C8B6E2]/14 bg-[#1F1B2E]/80 p-3.5"
                  >
                    {isEditing ? (
                      <div className="space-y-2.5">
                        <input
                          type="text"
                          value={editLabel}
                          onChange={(e) => setEditLabel(e.target.value)}
                          aria-label="Stapnaam aanpassen"
                          className="w-full rounded-xl border border-[#C8B6E2]/25 bg-[#29233C] px-3 py-2 text-sm text-[#EFE6DF]"
                        />
                        <input
                          type="text"
                          value={editHint}
                          onChange={(e) => setEditHint(e.target.value)}
                          placeholder="Korte uitleg (optioneel)"
                          aria-label="Korte uitleg aanpassen"
                          className="w-full rounded-xl border border-[#C8B6E2]/20 bg-[#29233C] px-3 py-2 text-sm text-[#CEC3D7]"
                        />
                        <div className="flex gap-2">
                          <button
                            type="button"
                            onClick={() => handleSaveStepEdit(step.id)}
                            className="min-h-[38px] rounded-xl bg-[#E8B4BC]/90 px-4 py-1.5 text-xs font-semibold text-[#1F1B2E]"
                          >
                            Opslaan
                          </button>
                          <button
                            type="button"
                            onClick={() => setEditingStepId(null)}
                            className="min-h-[38px] rounded-xl border border-[#C8B6E2]/20 px-4 py-1.5 text-xs text-[#CEC3D7]"
                          >
                            Annuleer
                          </button>
                        </div>
                      </div>
                    ) : (
                      <div className="flex items-center justify-between gap-3">
                        <div className="min-w-0 flex-1">
                          <p className="text-sm font-semibold text-[#EFE6DF]">
                            <span className="mr-2 text-[#A99BB7] tabular-nums">{index + 1}.</span>
                            {step.label}
                          </p>
                          {step.hint && (
                            <p className="mt-0.5 text-xs text-[#A99BB7]">{step.hint}</p>
                          )}
                          {step.onlyShift === 'mama' && (
                            <p className="mt-0.5 text-xs text-[#E8B4BC]">
                              Alleen bij nachtshift papa (mama)
                            </p>
                          )}
                        </div>
                        <div className="flex shrink-0 items-center gap-1">
                          <button
                            type="button"
                            disabled={index === 0}
                            onClick={() => onMoveRitualStep(step.id, 'up')}
                            aria-label={`Verplaats '${step.label}' omhoog`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#CEC3D7] hover:bg-[#332C4A] disabled:opacity-30"
                          >
                            <ArrowUp className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            disabled={index === state.settings.ritualSteps.length - 1}
                            onClick={() => onMoveRitualStep(step.id, 'down')}
                            aria-label={`Verplaats '${step.label}' omlaag`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#CEC3D7] hover:bg-[#332C4A] disabled:opacity-30"
                          >
                            <ArrowDown className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingStepId(step.id);
                              setEditLabel(step.label);
                              setEditHint(step.hint ?? '');
                            }}
                            aria-label={`Bewerk '${step.label}'`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#CEC3D7] hover:bg-[#332C4A]"
                          >
                            <Pencil className="h-4 w-4" aria-hidden="true" />
                          </button>
                          <button
                            type="button"
                            onClick={() => onDeleteRitualStep(step.id)}
                            aria-label={`Verwijder '${step.label}'`}
                            className="flex h-9 w-9 items-center justify-center rounded-xl text-[#E8B4BC] hover:bg-[#332C4A]"
                          >
                            <Trash2 className="h-4 w-4" aria-hidden="true" />
                          </button>
                        </div>
                      </div>
                    )}
                  </li>
                );
              })}
            </ul>

            <form onSubmit={handleAddStep} className="mt-5 space-y-2.5 border-t border-[#C8B6E2]/12 pt-4">
              <p className="text-sm font-medium text-[#EFE6DF]">Nieuwe stap toevoegen</p>
              <input
                type="text"
                value={newStepLabel}
                onChange={(e) => setNewStepLabel(e.target.value)}
                placeholder="Bijv. Klein slokje water drinken"
                className="w-full rounded-2xl border border-[#C8B6E2]/20 bg-[#1F1B2E] px-3.5 py-2.5 text-sm text-[#EFE6DF] placeholder-[#7C6F8C]"
              />
              <input
                type="text"
                value={newStepHint}
                onChange={(e) => setNewStepHint(e.target.value)}
                placeholder="Korte uitleg (optioneel)"
                className="w-full rounded-2xl border border-[#C8B6E2]/20 bg-[#1F1B2E] px-3.5 py-2.5 text-sm text-[#CEC3D7] placeholder-[#7C6F8C]"
              />
              <button
                type="submit"
                className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl bg-[#E8B4BC]/90 px-4 py-2 text-sm font-semibold text-[#1F1B2E] hover:bg-[#E8B4BC]"
              >
                <Plus className="h-4 w-4" aria-hidden="true" />
                Voeg stap toe
              </button>
            </form>
          </section>

          {/* Right column: Chat cards, PIN, and PWA install */}
          <div className="space-y-6 lg:col-span-5">
            <section className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-[#EFE6DF]">Kletskaartjes beheren</h2>
              <p className="mt-1 text-sm text-[#CEC3D7]">
                Voeg eigen rustige fluistervragen toe voor Amy.
              </p>

              <form onSubmit={handleAddCard} className="mt-4 flex gap-2">
                <input
                  type="text"
                  value={newCardText}
                  onChange={(e) => setNewCardText(e.target.value)}
                  placeholder="Typ een lieve vraag..."
                  aria-label="Nieuw kletskaartje"
                  className="min-w-0 flex-1 rounded-2xl border border-[#C8B6E2]/20 bg-[#1F1B2E] px-3.5 py-2.5 text-sm text-[#EFE6DF] placeholder-[#7C6F8C]"
                />
                <button
                  type="submit"
                  className="inline-flex min-h-[44px] shrink-0 items-center justify-center rounded-2xl bg-[#C8B6E2]/90 px-4 py-2 text-sm font-semibold text-[#1F1B2E] hover:bg-[#C8B6E2]"
                >
                  Toevoegen
                </button>
              </form>

              <ul className="mt-4 max-h-60 space-y-2 overflow-y-auto pr-1">
                {state.settings.chatCards.map((card) => (
                  <li
                    key={card.id}
                    className="flex items-center justify-between gap-2 rounded-xl bg-[#1F1B2E]/80 px-3 py-2 text-sm text-[#CEC3D7]"
                  >
                    <span className="min-w-0">{card.prompt}</span>
                    {state.settings.chatCards.length > 1 && (
                      <button
                        type="button"
                        onClick={() => onDeleteChatCard(card.id)}
                        aria-label={`Verwijder kletskaartje '${card.prompt}'`}
                        className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg text-[#E8B4BC] hover:bg-[#332C4A]"
                      >
                        <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                      </button>
                    )}
                  </li>
                ))}
              </ul>
            </section>

            <section className="rounded-3xl border border-[#C8B6E2]/16 bg-[#29233C]/90 p-5 sm:p-6">
              <h2 className="text-lg font-semibold text-[#EFE6DF]">Pincode wijzigen</h2>
              <form onSubmit={handlePinChangeSubmit} className="mt-3 flex gap-2">
                <input
                  type="text"
                  inputMode="numeric"
                  maxLength={4}
                  value={newPin}
                  onChange={(e) => {
                    setNewPin(e.target.value.replace(/\D/g, '').slice(0, 4));
                    setPinMessage('');
                  }}
                  placeholder="4 cijfers"
                  aria-label="Nieuwe pincode"
                  className="w-32 rounded-2xl border border-[#C8B6E2]/20 bg-[#1F1B2E] px-3.5 py-2.5 text-center text-sm tracking-[0.25em] text-[#EFE6DF] tabular-nums"
                />
                <button
                  type="submit"
                  className="min-h-[44px] rounded-2xl bg-[#332C4A] px-4 py-2 text-sm font-semibold text-[#EFE6DF] hover:bg-[#3E3559]"
                >
                  Opslaan
                </button>
              </form>
              {pinMessage && (
                <p role="status" className="mt-2 text-xs text-[#F4CBB2]">
                  {pinMessage}
                </p>
              )}

              <div className="mt-5 flex flex-wrap gap-2 border-t border-[#C8B6E2]/12 pt-4">
                <PWAInstallButton />
                {state.worries.length > 0 && (
                  <button
                    type="button"
                    onClick={onClearWorries}
                    className="min-h-[44px] rounded-2xl border border-[#C8B6E2]/20 bg-[#1F1B2E] px-4 py-2 text-sm text-[#CEC3D7] hover:bg-[#332C4A]"
                  >
                    Maak piekerdoosje leeg ({state.worries.length})
                  </button>
                )}
              </div>
            </section>
          </div>

          {/* Access Management (Admin Only) */}
          {isAdmin && (
            <section className="rounded-3xl border border-[#C8B6E2]/22 bg-[#29233C]/95 p-5 sm:p-6 lg:col-span-12">
              <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                <div className="flex items-start gap-3">
                  <span className="flex h-10 w-10 shrink-0 items-center justify-center rounded-2xl bg-[#C8B6E2]/15 text-[#C8B6E2]">
                    <Users className="h-5 w-5" aria-hidden="true" />
                  </span>
                  <div>
                    <h2 className="text-lg font-semibold text-[#EFE6DF]">
                      Toegang beheren (privé-lijst)
                    </h2>
                    <p className="mt-0.5 max-w-2xl text-sm text-[#CEC3D7]">
                      Alleen onderstaande Google-accounts mogen de app openen. Ouders kunnen alles
                      bijwerken; een therapeut heeft alleen meekijk-toegang tot het logboek en de
                      rapportages.
                    </p>
                  </div>
                </div>
                {userEmail && (
                  <span className="inline-flex items-center gap-1.5 rounded-xl border border-[#B7C9BD]/30 bg-[#B7C9BD]/12 px-3 py-1.5 text-xs font-medium text-[#EFE6DF] whitespace-nowrap">
                    <ShieldCheck className="h-3.5 w-3.5 text-[#B7C9BD]" aria-hidden="true" />
                    Aangemeld als {userEmail}
                  </span>
                )}
              </div>

              <ul className="mt-5 space-y-2.5">
                <li className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#B7C9BD]/25 bg-[#1F1B2E]/85 px-4 py-3">
                  <div>
                    <p className="text-sm font-semibold text-[#EFE6DF]">{ADMIN_EMAIL}</p>
                    <p className="text-xs text-[#A99BB7]">Beheerder · Volledige toegang</p>
                  </div>
                  <span className="rounded-xl bg-[#B7C9BD]/18 px-3 py-1 text-xs font-semibold text-[#B7C9BD]">
                    Altijd actief
                  </span>
                </li>

                {members.map((m) => (
                  <li
                    key={m.email}
                    className="flex flex-wrap items-center justify-between gap-3 rounded-2xl border border-[#C8B6E2]/16 bg-[#1F1B2E]/85 px-4 py-3"
                  >
                    <div className="min-w-0">
                      <p className="text-sm font-semibold text-[#EFE6DF]">
                        {m.displayName ? `${m.displayName} ` : ''}
                        <span className="font-normal text-[#CEC3D7]">{m.email}</span>
                      </p>
                      <p className="text-xs text-[#A99BB7]">
                        {m.role === 'parent'
                          ? 'Ouder · Kan lezen en bewerken'
                          : 'Therapeut · Alleen lezen (logboek & PDF)'}
                      </p>
                    </div>
                    <div className="flex items-center gap-2">
                      {onUpdateMemberRole && (
                        <select
                          aria-label={`Rol voor ${m.email}`}
                          value={m.role}
                          onChange={(e) =>
                            void onUpdateMemberRole(m.email, e.target.value as InvitableRole)
                          }
                          className="min-h-[38px] rounded-xl border border-[#C8B6E2]/22 bg-[#29233C] px-2.5 py-1 text-xs text-[#EFE6DF]"
                        >
                          <option value="parent">Ouder</option>
                          <option value="therapist">Therapeut (lezen)</option>
                        </select>
                      )}
                      {onDeleteMember && (
                        <button
                          type="button"
                          onClick={() => void onDeleteMember(m.email)}
                          aria-label={`Verwijder toegang voor ${m.email}`}
                          className="flex h-9 w-9 items-center justify-center rounded-xl text-[#E8B4BC] hover:bg-[#332C4A]"
                        >
                          <Trash2 className="h-4 w-4" aria-hidden="true" />
                        </button>
                      )}
                    </div>
                  </li>
                ))}
              </ul>

              <form
                onSubmit={(e) => void handleAddMemberSubmit(e)}
                className="mt-5 grid grid-cols-1 gap-2.5 border-t border-[#C8B6E2]/12 pt-4 md:grid-cols-12"
              >
                <input
                  type="email"
                  required
                  value={memberEmail}
                  onChange={(e) => {
                    setMemberEmail(e.target.value);
                    setMemberError('');
                    setMemberSuccess('');
                  }}
                  placeholder="E-mailadres (bijv. mama@voorbeeld.be)"
                  aria-label="E-mailadres uitnodigen"
                  className="rounded-2xl border border-[#C8B6E2]/20 bg-[#1F1B2E] px-3.5 py-2.5 text-sm text-[#EFE6DF] placeholder-[#7C6F8C] md:col-span-5"
                />
                <input
                  type="text"
                  value={memberName}
                  onChange={(e) => setMemberName(e.target.value)}
                  placeholder="Naam (optioneel)"
                  aria-label="Naam (optioneel)"
                  className="rounded-2xl border border-[#C8B6E2]/20 bg-[#1F1B2E] px-3.5 py-2.5 text-sm text-[#EFE6DF] placeholder-[#7C6F8C] md:col-span-3"
                />
                <select
                  aria-label="Kies rol"
                  value={memberRole}
                  onChange={(e) => setMemberRole(e.target.value as InvitableRole)}
                  className="min-h-[44px] rounded-2xl border border-[#C8B6E2]/20 bg-[#1F1B2E] px-3 py-2 text-sm text-[#EFE6DF] md:col-span-2"
                >
                  <option value="parent">Ouder</option>
                  <option value="therapist">Therapeut</option>
                </select>
                <button
                  type="submit"
                  disabled={memberBusy}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 rounded-2xl bg-[#E8B4BC]/90 px-4 py-2 text-sm font-semibold text-[#1F1B2E] transition hover:bg-[#E8B4BC] disabled:opacity-60 md:col-span-2"
                >
                  <UserPlus className="h-4 w-4" aria-hidden="true" />
                  Toegang geven
                </button>
              </form>

              {memberError && (
                <p role="alert" className="mt-2.5 text-xs font-medium text-[#E8B4BC]">
                  {memberError}
                </p>
              )}
              {memberSuccess && (
                <p role="status" className="mt-2.5 text-xs font-medium text-[#B7C9BD]">
                  {memberSuccess}
                </p>
              )}
            </section>
          )}

          {/* Reset & beheer */}
          <section className="rounded-3xl border border-[#E8B4BC]/24 bg-[#29233C]/95 p-5 sm:p-6 lg:col-span-12">
            <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
              <div>
                <h2 className="text-lg font-semibold text-[#EFE6DF]">Reset &amp; beheer</h2>
                <p className="mt-1 max-w-2xl text-sm text-[#CEC3D7]">
                  Kies hieronder of je alleen vandaag opnieuw wilt laten beginnen, of alle
                  opgeslagen logboeken en sessies wilt wissen. Stappen, kletskaartjes en de
                  pincode worden apart bewaard.
                </p>
              </div>
              <button
                type="button"
                onClick={handleExportCSV}
                className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 rounded-2xl border border-[#C8B6E2]/28 bg-[#332C4A] px-4 py-2 text-sm font-semibold text-[#EFE6DF] transition hover:bg-[#3E3559] whitespace-nowrap"
              >
                <Download className="h-4 w-4 text-[#E8B4BC]" aria-hidden="true" />
                Exporteer rapport voor therapeut
              </button>
            </div>

            {resetMessage && (
              <p
                role="status"
                className="mt-4 rounded-2xl border border-[#B7C9BD]/35 bg-[#B7C9BD]/12 px-4 py-3 text-sm font-medium text-[#EFE6DF]"
              >
                {resetMessage}
              </p>
            )}

            <div className="mt-5 grid grid-cols-1 gap-4 md:grid-cols-2">
              {/* Today-only reset */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#C8B6E2]/16 bg-[#1F1B2E]/85 p-4 sm:p-5">
                <div>
                  <h3 className="text-base font-semibold text-[#EFE6DF]">Enkel vandaag resetten</h3>
                  <p className="mt-1 text-sm text-[#CEC3D7]">
                    Wist alleen de voortgang, keuzes, check-ins en spelletjes-logs van{' '}
                    <strong className="text-[#F4CBB2]">{formatDutchDate(state.activeDate)}</strong>.
                    Eerdere avonden blijven veilig in het logboek staan.
                  </p>
                </div>

                {confirmResetMode === 'today' ? (
                  <div className="mt-4 space-y-3 rounded-2xl border border-[#F4CBB2]/35 bg-[#2B243F] p-3.5">
                    <p className="text-sm font-medium text-[#EFE6DF]">
                      Weet je zeker dat je alleen de gegevens van vandaag wilt wissen?
                    </p>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onResetToday();
                          setConfirmResetMode('none');
                          setResetMessage('De voortgang en keuzes van vandaag zijn gereset.');
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#F4CBB2]/90 px-4 py-2 text-sm font-semibold text-[#1F1B2E] hover:bg-[#F4CBB2]"
                      >
                        <RotateCcw className="h-4 w-4" aria-hidden="true" />
                        Ja, enkel vandaag resetten
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetMode('none')}
                        className="min-h-[42px] rounded-xl border border-[#C8B6E2]/25 px-4 py-2 text-sm text-[#CEC3D7] hover:bg-[#332C4A]"
                      >
                        Annuleren
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setResetMessage('');
                        setConfirmResetMode('today');
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#F4CBB2]/35 bg-[#332C4A] px-4 py-2 text-sm font-semibold text-[#F4CBB2] transition hover:bg-[#3E3559]"
                    >
                      <RotateCcw className="h-4 w-4" aria-hidden="true" />
                      Enkel vandaag resetten
                    </button>
                  </div>
                )}
              </div>

              {/* Full reset preserving settings */}
              <div className="flex flex-col justify-between rounded-2xl border border-[#E8B4BC]/25 bg-[#1F1B2E]/85 p-4 sm:p-5">
                <div>
                  <h3 className="text-base font-semibold text-[#E8B4BC]">
                    Volledige reset (logboek &amp; sessies wissen)
                  </h3>
                  <p className="mt-1 text-sm text-[#CEC3D7]">
                    Wist alle opgeslagen check-ins, spelletjes-logs, piekers en sessies uit de
                    gedeelde cloud. De ingestelde avondritueel-stappen, kletskaartjes en
                    ouder-pincode blijven bewaard.
                  </p>
                </div>

                {confirmResetMode === 'full' ? (
                  <div className="mt-4 space-y-3 rounded-2xl border border-[#E8B4BC]/45 bg-[#2B223B] p-3.5">
                    <div className="flex items-start gap-2 text-sm text-[#EFE6DF]">
                      <AlertTriangle
                        className="mt-0.5 h-4 w-4 shrink-0 text-[#E8B4BC]"
                        aria-hidden="true"
                      />
                      <p>
                        Sla eerst het rapport voor de therapeut op als je het logboek wilt bewaren.
                        Daarna worden alle sessies en logboeken definitief gewist.
                      </p>
                    </div>
                    <button
                      type="button"
                      onClick={handleExportCSV}
                      className="inline-flex min-h-[42px] w-full items-center justify-center gap-2 rounded-xl border border-[#C8B6E2]/30 bg-[#332C4A] px-4 py-2 text-sm font-semibold text-[#EFE6DF] hover:bg-[#3E3559]"
                    >
                      <Download className="h-4 w-4 text-[#E8B4BC]" aria-hidden="true" />
                      Eerst rapport exporteren (CSV)
                    </button>
                    <div className="flex flex-wrap gap-2">
                      <button
                        type="button"
                        onClick={() => {
                          onFullReset();
                          setConfirmResetMode('none');
                          setResetMessage(
                            'Alle logboeken en sessies zijn gewist. De stappen, kletskaartjes en pincode zijn bewaard.'
                          );
                        }}
                        className="inline-flex min-h-[42px] items-center gap-1.5 rounded-xl bg-[#E8B4BC]/92 px-4 py-2 text-sm font-semibold text-[#1F1B2E] hover:bg-[#E8B4BC]"
                      >
                        <Trash2 className="h-4 w-4" aria-hidden="true" />
                        Ja, alles wissen
                      </button>
                      <button
                        type="button"
                        onClick={() => setConfirmResetMode('none')}
                        className="min-h-[42px] rounded-xl border border-[#C8B6E2]/25 px-4 py-2 text-sm text-[#CEC3D7] hover:bg-[#332C4A]"
                      >
                        Annuleren
                      </button>
                    </div>
                  </div>
                ) : (
                  <div className="mt-4">
                    <button
                      type="button"
                      onClick={() => {
                        setResetMessage('');
                        setConfirmResetMode('full');
                      }}
                      className="inline-flex min-h-[44px] items-center gap-2 rounded-2xl border border-[#E8B4BC]/40 bg-[#332C4A] px-4 py-2 text-sm font-semibold text-[#E8B4BC] transition hover:bg-[#3E3559]"
                    >
                      <Trash2 className="h-4 w-4" aria-hidden="true" />
                      Volledige reset (logboek &amp; sessies wissen)
                    </button>
                  </div>
                )}
              </div>
            </div>
          </section>
        </div>
      )}
    </div>
  );
}
