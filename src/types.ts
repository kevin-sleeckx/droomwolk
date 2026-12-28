export type ShiftMode = 'mama' | 'papa';

export type TabId = 'home' | 'ritueel' | 'checkin' | 'geluiden' | 'ouders';

export type FeelingId =
  | 'blij'
  | 'rustig'
  | 'zenuwachtig'
  | 'bang'
  | 'verdrietig'
  | 'geliefd'
  | 'overprikkeld';

export type BodySignalId =
  | 'buikje_rommelt'
  | 'hartje_snel'
  | 'handjes_klappen'
  | 'warm_zweten';

export type PanicToolId =
  | 'kletskaartjes'
  | 'zintuigen'
  | 'ademwolkje'
  | 'sterrenstof';

export type WorryIconId = 'wolkje' | 'hartje' | 'ster' | 'maan' | 'druppel';

export type ActivityKind = 'sterrenstof' | 'wolkjes' | 'kleuren' | 'kletskaartje';

export type MorningMoodId = 'uitgerust' | 'rustig' | 'moe' | 'gespannen' | 'verdrietig';

export interface ActivityLogEntry {
  id: string;
  kind: ActivityKind;
  startedAt: string;
  durationSeconds: number;
}

export interface RitualStep {
  id: string;
  label: string;
  hint?: string;
  onlyShift?: ShiftMode;
}

export interface WorryItem {
  id: string;
  text: string;
  icon: WorryIconId;
  createdAt: string;
  locked: boolean;
}

export interface CheckInEntry {
  id: string;
  timestamp: string;
  stressScore: 1 | 2 | 3 | 4 | 5;
  feelings: FeelingId[];
  bodySignals: BodySignalId[];
}

export interface EveningLog {
  id: string;
  date: string; // YYYY-MM-DD
  lastUpdatedAt: string;
  shiftMode: ShiftMode;
  ritualCompletedIds: string[];
  stepFeelings?: Record<string, FeelingId[]>;
  checkIns: CheckInEntry[];
  panicCount: number;
  panicEvents: { timestamp: string; tool?: PanicToolId }[];
  toolsUsed: PanicToolId[];
  activityLogs?: ActivityLogEntry[];
  worryCount: number;
  estimatedSleepTime?: string;
  wakeCount?: number;
  morningMood?: MorningMoodId;
  parentNote: string;
}

export interface ChatCard {
  id: string;
  prompt: string;
  isCustom?: boolean;
}

export interface AppSettings {
  pinCode: string;
  ritualSteps: RitualStep[];
  chatCards: ChatCard[];
}

export interface AppState {
  currentShift: ShiftMode;
  activeDate: string; // YYYY-MM-DD (local device date)
  currentCardIndex: number;
  completedStepIdsByDate: Record<string, string[]>;
  worries: WorryItem[];
  logs: EveningLog[];
  settings: AppSettings;
}
