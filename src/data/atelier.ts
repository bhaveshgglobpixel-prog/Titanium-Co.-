export interface BenchStage {
  index: string;
  shortLabel: string;
  title: string;
  description: string;
  spec: string;
  benchTime: string;
  temperatureC: number;
  tempBarRatio: number;
  cropOrigin: string;
  zoomScale: number;
  note: string;
}

export interface BespokeStep {
  index: string;
  title: string;
  description: string;
  meta: string;
}

export interface ProvenanceMetric {
  id: string;
  target: number;
  suffix: string;
  formatComma?: boolean;
  label: string;
  detail: string;
}

export interface CarePromise {
  index: string;
  title: string;
  description: string;
}

export interface CollectorNote {
  id: string;
  quote: string;
  author: string;
  city: string;
  piece: string;
}

export const BENCH_STAGES: BenchStage[] = [
  {
    index: '01',
    shortLabel: 'Forge',
    title: 'Aerospace titanium, forged and turned true',
    description:
      'Every ring begins as reclaimed Grade-5 titanium bar stock—vacuum-annealed for uniform grain, then bored and hand-turned on a manual mandrel to a seamless court interior with zero porosity.',
    spec: 'Grade-5 Ti-6Al-4V · 0.01 mm tolerance · 1,668 °C melt point',
    benchTime: '04:25',
    temperatureC: 1668,
    tempBarRatio: 1.0,
    cropOrigin: '36% 46%',
    zoomScale: 1.08,
    note: 'Vacuum-annealed billet & hand-lathed shoulders',
  },
  {
    index: '02',
    shortLabel: 'Set',
    title: 'The solitaire goes in by hand under 10× optics',
    description:
      'Four cathedral prongs are relieved, seat-cut, and burnished over the girdle under a 10× binocular loupe. Titanium springs back, so each seat is carved exact to hold the stone for life.',
    spec: '10× loupe · 4 cathedral prongs · 1.08 ct brilliant',
    benchTime: '09:40',
    temperatureC: 420,
    tempBarRatio: 0.36,
    cropOrigin: '60% 50%',
    zoomScale: 1.12,
    note: 'Precision stone setting at the peg',
  },
  {
    index: '03',
    shortLabel: 'Finish',
    title: 'Six-pass mirror polish and laser hallmark',
    description:
      'Lapped through six silicon-carbide and sub-micron diamond paste stages until reflection reads pure, then tension-verified and stamped inside with the Ti-6Al-4V assay and Titanium & Co. mark.',
    spec: '6 diamond-paste passes · Laser assay · Maker’s mark T&Co.',
    benchTime: '14:30',
    temperatureC: 21,
    tempBarRatio: 0.08,
    cropOrigin: '50% 52%',
    zoomScale: 1.0,
    note: 'Six-stage mirror finish & studio certification',
  },
];

export const BESPOKE_STEPS: BespokeStep[] = [
  {
    index: '01',
    title: 'Talk it through',
    description:
      'A 30-minute video call or a quiet seat at our SoHo studio. Bring a sketch, a family stone to reset, or simply a silhouette you love.',
    meta: 'Free · no obligation',
  },
  {
    index: '02',
    title: 'See it drawn to scale',
    description:
      'Within five days you receive orthographic drawings and exact millimeter elevations showing band taper, gallery height, and stone seating.',
    meta: '2 rounds of revisions included',
  },
  {
    index: '03',
    title: 'Forged at our bench',
    description:
      'Turned from reclaimed Grade-5 titanium, set, and finished in six passes at our New York bench. We share progress photographs along the way.',
    meta: '3–5 weeks turnaround',
  },
  {
    index: '04',
    title: 'Worn for life',
    description:
      'Delivered fully insured in a tailored burgundy suede box, accompanied by one year of complimentary resizing and lifetime prong inspections.',
    meta: 'Insured courier delivery',
  },
];

export const PROVENANCE_METRICS: ProvenanceMetric[] = [
  {
    id: 'recycled',
    target: 100,
    suffix: '%',
    label: 'Reclaimed titanium',
    detail: 'Every gram is aerospace-certified Grade-5 alloy recovered from precision offcuts.',
  },
  {
    id: 'pieces',
    target: 1240,
    suffix: '',
    formatComma: true,
    label: 'Pieces made last year',
    detail: 'Turned, set, and mirror-finished by four bench jewellers in our SoHo studio.',
  },
  {
    id: 'hours',
    target: 14,
    suffix: 'h',
    label: 'Bench hours per ring',
    detail: 'From initial billet turning to final optical inspection under a 10× loupe.',
  },
  {
    id: 'lighter',
    target: 45,
    suffix: '%',
    label: 'Lighter than platinum',
    detail: 'Remarkable tensile resilience that feels almost weightless through decades of wear.',
  },
];

export const CARE_PROMISES: CarePromise[] = [
  {
    index: '01',
    title: 'Complimentary sizing for a year',
    description:
      'Within twelve months of delivery, we adjust or re-turn your band profile and return it freshly finished in about a week.',
  },
  {
    index: '02',
    title: 'Prong & tension checks for life',
    description:
      'Send your ring in once a year and our bench inspects every claw under magnification, tightening and ultrasonic cleaning at no cost.',
  },
  {
    index: '03',
    title: 'Repolish or satin-refresh any time',
    description:
      'Everyday marks are proof of a piece well lived in. Whenever you wish, we restore the original mirror or satin finish for the cost of postage.',
  },
];

export const COLLECTOR_NOTES: CollectorNote[] = [
  {
    id: 'note-1',
    quote:
      'It arrived with a photograph of the solitaire still resting on the bench peg before final polish. I have never felt so close to how something I wear was made.',
    author: 'Claire D.',
    city: 'New York',
    piece: 'Cathedral Solitaire',
  },
  {
    id: 'note-2',
    quote:
      'We sent two rough phone photos and received a millimeter-accurate elevation drawing four days later. The garnet signet sits flush and feels effortless.',
    author: 'Marcus & Elena',
    city: 'San Francisco',
    piece: 'Orbis Signet',
  },
  {
    id: 'note-3',
    quote:
      'I have worn the Lyra Hoops nearly every single day for ten months. Titanium is so light that I forget they are on, yet the polish still catches light like day one.',
    author: 'Nadia K.',
    city: 'Chicago',
    piece: 'Lyra Hoops',
  },
];
