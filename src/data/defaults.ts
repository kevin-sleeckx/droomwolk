import {
  AppSettings,
  BodySignalId,
  ChatCard,
  EveningLog,
  FeelingId,
  MorningMoodId,
  PanicToolId,
  RitualStep,
  ShiftMode,
  WorryIconId,
} from '../types';

export const SHIFT_INFO: Record<
  ShiftMode,
  {
    buttonLabel: string;
    shortLabel: string;
    title: string;
    cardMessage: string;
    subNote: string;
  }
> = {
  mama: {
    buttonLabel: 'Mama (Papa werkt nachtshift)',
    shortLabel: 'Mama',
    title: 'Vanavond brengt mama mij naar bed',
    cardMessage:
      'Papa vertrekt om 20:15 naar zijn werk en komt morgen weer thuis. Nu is mama bij mij en gaan we samen rustig slapen.',
    subNote: 'Dit is bekend. Mama blijft beneden of dichtbij.',
  },
  papa: {
    buttonLabel: 'Papa (Weekend)',
    shortLabel: 'Papa',
    title: 'Vanavond brengt papa mij naar bed',
    cardMessage: 'Het is weekend! Papa gaat vanavond samen met mij mee naar boven.',
    subNote: 'Papa is vandaag en vannacht thuis.',
  },
};

export const ACT_REASSURANCE_TEXT =
  'Ik merk dat mijn hart snel klopt of mijn buik rommelt. Dat is een spannend gevoel, maar het mag er even zijn. Ik ben veilig in mijn bed.';

export const DEFAULT_RITUAL_STEPS: RitualStep[] = [
  { id: 'pyjama', label: 'Pyjama aan', hint: 'Zachte kleren voor de nacht' },
  { id: 'tanden', label: 'Tanden poetsen', hint: 'Boven en beneden' },
  { id: 'plassen', label: 'Plassen', hint: 'Nog even naar het toilet' },
  { id: 'knuffel', label: 'Knuffel pakken', hint: 'Mijn lievelingsknuffel mee' },
  {
    id: 'kusje_papa',
    label: 'Kusje aan papa (20:15)',
    hint: 'Papa gaat om 20:15 werken en komt morgen terug',
    onlyShift: 'mama',
  },
  { id: 'in_bed', label: 'In bed onder mijn deken', hint: 'Tijd voor rust' },
];

export const DEFAULT_CHAT_CARDS: ChatCard[] = [
  { id: 'c1', prompt: 'Wat was het leukste moment vandaag?' },
  { id: 'c2', prompt: 'Welke droom wil je vannacht hebben?' },
  { id: 'c3', prompt: 'Noem 3 lievelingsdingen die zacht zijn.' },
  { id: 'c4', prompt: 'Wat gaan we morgen doen?' },
  { id: 'c5', prompt: 'Welke kleur zou jouw droomwolkje hebben?' },
  { id: 'c6', prompt: 'Welk dier mag vannacht bij jouw wolkje slapen?' },
  { id: 'c7', prompt: 'Wat is jouw lievelingsgeur?' },
  { id: 'c8', prompt: 'Noem 3 mooie roze of paarse dingen die jij kent.' },
];

export const SENSORY_STEPS = [
  {
    number: '5',
    sense: 'Voelen',
    prompt: 'Voel met je handjes aan je zachte deken.',
    detail: 'Is de deken warm? Of een beetje glad?',
  },
  {
    number: '4',
    sense: 'Knuffelen',
    prompt: 'Druk je knuffel zacht tegen je aan.',
    detail: 'Voel hoe zacht zijn oortjes of vacht zijn.',
  },
  {
    number: '3',
    sense: 'Luisteren',
    prompt: 'Luister naar de zachte regen of de warme ruis.',
    detail: 'Kies nog 1 rustig geluid in huis.',
  },
  {
    number: '2',
    sense: 'Kijken',
    prompt: 'Zoek 2 dingen in de kamer die mooi zijn.',
    detail: 'Kijk er rustig naar in het zachte donker.',
  },
  {
    number: '1',
    sense: 'Ruiken',
    prompt: 'Ruik zachtjes aan je kussen of je deken.',
    detail: 'Het ruikt naar thuis en naar jouw bed.',
  },
];

export const FEELING_OPTIONS: { id: FeelingId; label: string }[] = [
  { id: 'blij', label: 'Blij' },
  { id: 'rustig', label: 'Rustig' },
  { id: 'zenuwachtig', label: 'Zenuwachtig' },
  { id: 'bang', label: 'Bang' },
  { id: 'verdrietig', label: 'Verdrietig (afscheid)' },
  { id: 'geliefd', label: 'Geliefd' },
  { id: 'overprikkeld', label: 'Overprikkeld' },
];

export const BODY_SIGNAL_OPTIONS: { id: BodySignalId; label: string }[] = [
  { id: 'buikje_rommelt', label: 'Buikje rommelt' },
  { id: 'hartje_snel', label: 'Hartje klopt snel' },
  { id: 'handjes_klappen', label: 'Handjes klappen / onrustig' },
  { id: 'warm_zweten', label: 'Warm / zweten' },
];

export const STRESS_LEVELS: {
  score: 1 | 2 | 3 | 4 | 5;
  label: string;
  shortLabel: string;
  color: string;
}[] = [
  { score: 1, label: 'Helemaal rustig', shortLabel: 'Rustig', color: '#B7C9BD' },
  { score: 2, label: 'Een beetje onrustig', shortLabel: 'Beetje', color: '#C8B6E2' },
  { score: 3, label: 'Middel stress', shortLabel: 'Middel', color: '#F4CBB2' },
  { score: 4, label: 'Veel stress', shortLabel: 'Veel', color: '#E8B4BC' },
  { score: 5, label: 'Heel veel paniek', shortLabel: 'Paniek', color: '#D993A0' },
];

export const WORRY_ICON_OPTIONS: { id: WorryIconId; label: string }[] = [
  { id: 'wolkje', label: 'Druk wolkje' },
  { id: 'hartje', label: 'Snel hartje' },
  { id: 'ster', label: 'Gedachte' },
  { id: 'maan', label: 'Slaapzorgen' },
  { id: 'druppel', label: 'Verdriet' },
];

export const PANIC_TOOL_LABELS: Record<PanicToolId, string> = {
  kletskaartjes: 'Kletskaartjes',
  zintuigen: 'Zintuigen-spelletje',
  ademwolkje: 'Ademhalingswolkje',
  sterrenstof: 'Sterrenstof tekenen',
};

export const ACTIVITY_LABELS: Record<
  'sterrenstof' | 'wolkjes' | 'kleuren' | 'kletskaartje',
  string
> = {
  sterrenstof: 'Sterrenstof tekenen',
  wolkjes: 'Tel de wolkjes / schaapjes',
  kleuren: 'Kleur de parel / het hartje',
  kletskaartje: 'Kletskaartje',
};

export const MORNING_MOOD_OPTIONS: { id: MorningMoodId; label: string; color: string }[] = [
  { id: 'uitgerust', label: 'Uitgerust', color: '#B7C9BD' },
  { id: 'rustig', label: 'Rustig', color: '#C8B6E2' },
  { id: 'moe', label: 'Nog moe', color: '#F4CBB2' },
  { id: 'gespannen', label: 'Gespannen', color: '#E8B4BC' },
  { id: 'verdrietig', label: 'Verdrietig', color: '#B8A8D6' },
];

export const DEFAULT_SETTINGS: AppSettings = {
  pinCode: '1234',
  ritualSteps: DEFAULT_RITUAL_STEPS,
  chatCards: DEFAULT_CHAT_CARDS,
};

function offsetDateISO(baseDate: Date, daysAgo: number): string {
  const d = new Date(baseDate.getTime());
  d.setDate(d.getDate() - daysAgo);
  const year = d.getFullYear();
  const month = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function createSeedLogs(now = new Date()): EveningLog[] {
  const d1 = offsetDateISO(now, 6);
  const d2 = offsetDateISO(now, 5);
  const d3 = offsetDateISO(now, 4);
  const d4 = offsetDateISO(now, 3);
  const d5 = offsetDateISO(now, 2);
  const d6 = offsetDateISO(now, 1);

  return [
    {
      id: `log-${d1}`,
      date: d1,
      lastUpdatedAt: `${d1}T20:42:00`,
      shiftMode: 'mama',
      ritualCompletedIds: ['pyjama', 'tanden', 'plassen', 'knuffel', 'kusje_papa', 'in_bed'],
      checkIns: [
        {
          id: `ci-${d1}-1`,
          timestamp: `${d1}T20:28:00`,
          stressScore: 4,
          feelings: ['zenuwachtig', 'verdrietig'],
          bodySignals: ['buikje_rommelt', 'hartje_snel'],
        },
      ],
      panicCount: 2,
      panicEvents: [
        { timestamp: `${d1}T20:32:00`, tool: 'kletskaartjes' },
        { timestamp: `${d1}T20:40:00`, tool: 'sterrenstof' },
      ],
      toolsUsed: ['kletskaartjes', 'sterrenstof'],
      worryCount: 1,
      estimatedSleepTime: '45 min',
      wakeCount: 2,
      morningMood: 'moe',
      parentNote: 'Afscheid om 20:15 was moeilijk. Fluisterkaartjes hielpen goed om haar af te leiden.',
    },
    {
      id: `log-${d2}`,
      date: d2,
      lastUpdatedAt: `${d2}T20:35:00`,
      shiftMode: 'mama',
      ritualCompletedIds: ['pyjama', 'tanden', 'plassen', 'knuffel', 'kusje_papa', 'in_bed'],
      checkIns: [
        {
          id: `ci-${d2}-1`,
          timestamp: `${d2}T20:25:00`,
          stressScore: 3,
          feelings: ['overprikkeld'],
          bodySignals: ['handjes_klappen'],
        },
      ],
      panicCount: 1,
      panicEvents: [{ timestamp: `${d2}T20:30:00`, tool: 'zintuigen' }],
      toolsUsed: ['zintuigen'],
      worryCount: 1,
      estimatedSleepTime: '25 min',
      wakeCount: 1,
      morningMood: 'rustig',
      parentNote: 'Warme ruis stond aan op 50%. Binnen 20 minuten rustig.',
    },
    {
      id: `log-${d3}`,
      date: d3,
      lastUpdatedAt: `${d3}T20:22:00`,
      shiftMode: 'papa',
      ritualCompletedIds: ['pyjama', 'tanden', 'plassen', 'knuffel', 'in_bed'],
      checkIns: [
        {
          id: `ci-${d3}-1`,
          timestamp: `${d3}T20:15:00`,
          stressScore: 2,
          feelings: ['blij', 'rustig'],
          bodySignals: [],
        },
      ],
      panicCount: 0,
      panicEvents: [],
      toolsUsed: [],
      worryCount: 0,
      estimatedSleepTime: '15 min',
      wakeCount: 0,
      morningMood: 'uitgerust',
      parentNote: 'Weekendavond met papa. Hele rustige avond.',
    },
    {
      id: `log-${d4}`,
      date: d4,
      lastUpdatedAt: `${d4}T20:29:00`,
      shiftMode: 'papa',
      ritualCompletedIds: ['pyjama', 'tanden', 'plassen', 'knuffel', 'in_bed'],
      checkIns: [
        {
          id: `ci-${d4}-1`,
          timestamp: `${d4}T20:19:00`,
          stressScore: 1,
          feelings: ['rustig'],
          bodySignals: [],
        },
      ],
      panicCount: 0,
      panicEvents: [],
      toolsUsed: [],
      worryCount: 0,
      estimatedSleepTime: '15 min',
      wakeCount: 0,
      morningMood: 'uitgerust',
      parentNote: 'Slaapliedje op 30 minuten timer. Viel snel in slaap.',
    },
    {
      id: `log-${d5}`,
      date: d5,
      lastUpdatedAt: `${d5}T20:48:00`,
      shiftMode: 'mama',
      ritualCompletedIds: ['pyjama', 'tanden', 'plassen', 'knuffel', 'kusje_papa', 'in_bed'],
      checkIns: [
        {
          id: `ci-${d5}-1`,
          timestamp: `${d5}T20:30:00`,
          stressScore: 3,
          feelings: ['bang', 'zenuwachtig'],
          bodySignals: ['buikje_rommelt'],
        },
      ],
      panicCount: 1,
      panicEvents: [{ timestamp: `${d5}T20:34:00`, tool: 'kletskaartjes' }],
      toolsUsed: ['kletskaartjes', 'ademwolkje'],
      worryCount: 1,
      estimatedSleepTime: '35 min',
      wakeCount: 1,
      morningMood: 'gespannen',
      parentNote: 'Buikje rommelde even. Kletskaartjes en piekerdoosje hielpen.',
    },
    {
      id: `log-${d6}`,
      date: d6,
      lastUpdatedAt: `${d6}T20:27:00`,
      shiftMode: 'mama',
      ritualCompletedIds: ['pyjama', 'tanden', 'plassen', 'knuffel', 'kusje_papa', 'in_bed'],
      checkIns: [
        {
          id: `ci-${d6}-1`,
          timestamp: `${d6}T20:22:00`,
          stressScore: 2,
          feelings: ['rustig', 'zenuwachtig'],
          bodySignals: [],
        },
      ],
      panicCount: 0,
      panicEvents: [],
      toolsUsed: [],
      worryCount: 0,
      estimatedSleepTime: '20 min',
      wakeCount: 0,
      morningMood: 'rustig',
      parentNote: 'Afscheid om 20:15 ging veel rustiger vanavond.',
    },
  ];
}
