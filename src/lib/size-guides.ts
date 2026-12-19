/** Size guides shown on product pages of these categories. Written for Lunara; check the numbers against your own pieces. */
export type Table = { heading: string; columns: string[]; rows: string[][]; note?: string };
export type MeasureMethod = { title: string; steps: string[] };
export type SizeGuideData = {
  title: string;
  intro: string;
  tables: Table[];
  methods: MeasureMethod[];
  tip: string;
};

const BANGLES: SizeGuideData = {
  title: 'Bangle size guide',
  intro: 'Bangle sizes are the inside width of the bangle, as it sits over your hand. Most women wear 2.4 or 2.6.',
  tables: [
    {
      heading: 'Sizes',
      columns: ['Size', 'Inside width', 'Around the hand', 'Usually fits'],
      rows: [
        ['2.2', '2.25 in (57 mm)', '17.9 cm', 'Small hands, teens'],
        ['2.4', '2.5 in (64 mm)', '20.0 cm', 'Small to medium hands'],
        ['2.6', '2.75 in (70 mm)', '22.0 cm', 'Medium hands'],
        ['2.8', '3 in (76 mm)', '23.9 cm', 'Large hands'],
        ['2.10', '3.25 in (83 mm)', '26.1 cm', 'Extra large hands'],
      ],
      note: '"Around the hand" is the measurement you take in the steps on the next tab.',
    },
  ],
  methods: [
    {
      title: 'Option 1: measure your hand',
      steps: [
        'Fold your thumb in towards the little finger, so your hand is as narrow as it will go.',
        'Wrap a soft tape or a strip of paper around the widest part of your hand, across the knuckles.',
        'Note the length. Find the closest number in the "Around the hand" column.',
      ],
    },
    {
      title: 'Option 2: use a bangle you already own',
      steps: [
        'Pick a bangle that slides over your hand without a struggle.',
        'Measure straight across the inside, from one edge to the opposite edge.',
        'Match that width to the "Inside width" column.',
      ],
    },
  ],
  tip: 'Between two sizes? Choose the larger one. A bangle that is too tight is hard to put on, and a slightly loose one is easy to wear.',
};

const RINGS: SizeGuideData = {
  title: 'Ring size guide',
  intro: 'Find your size by measuring the inside of a ring that fits, or by measuring your finger. Adjustable rings fit most fingers.',
  tables: [
    {
      heading: 'Sizes',
      columns: ['Ring size (US)', 'Inside diameter', 'Inside circumference'],
      rows: [
        ['5', '15.7 mm', '49.3 mm'],
        ['6', '16.5 mm', '51.9 mm'],
        ['7', '17.3 mm', '54.4 mm'],
        ['8', '18.2 mm', '57.0 mm'],
        ['9', '19.0 mm', '59.5 mm'],
        ['10', '19.8 mm', '62.1 mm'],
      ],
    },
  ],
  methods: [
    {
      title: 'Option 1: use a ring you already own',
      steps: [
        'Choose a ring that fits the finger you want to wear the new one on.',
        'Measure the width of the inside, edge to edge, in millimetres.',
        'Match it to the "Inside diameter" column.',
      ],
    },
    {
      title: 'Option 2: use a piece of string',
      steps: [
        'Wrap a thin string or a strip of paper around the base of your finger.',
        'Mark where the ends meet, then lay it flat and measure the length in millimetres.',
        'Match it to the "Inside circumference" column.',
      ],
    },
  ],
  tip: 'Measure at the end of the day, when fingers are a little larger. If your knuckle is wider than the base of your finger, pick the size that slides over the knuckle.',
};

const ANKLETS: SizeGuideData = {
  title: 'Anklet size guide',
  intro: 'Anklets are sold by length. Measure around your ankle, then add about 1 inch (2.5 cm) so it sits comfortably.',
  tables: [
    {
      heading: 'Which length to choose',
      columns: ['Your ankle', 'Anklet length'],
      rows: [
        ['Up to 8 in (20 cm)', '9 in (23 cm)'],
        ['8 to 9 in (20 to 23 cm)', '10 in (25 cm)'],
        ['9 to 10 in (23 to 25 cm)', '11 in (28 cm)'],
      ],
      note: 'Many of our anklets have an adjustable chain. The product description says so.',
    },
  ],
  methods: [
    {
      title: 'Measure your ankle',
      steps: [
        'Wrap a soft tape or a strip of paper around the narrowest part of your ankle, just above the bone.',
        'Note the length in inches or centimetres.',
        'Add 1 inch (2.5 cm) and choose the closest length.',
      ],
    },
  ],
  tip: 'Like it a little looser so it moves? Add 1.5 inches (4 cm) instead.',
};

const CHAINS: SizeGuideData = {
  title: 'Chain length guide',
  intro: 'Chain lengths are measured end to end. This shows where each length usually falls on the body.',
  tables: [
    {
      heading: 'Where it sits',
      columns: ['Length', 'Sits at'],
      rows: [
        ['16 in (41 cm)', 'Close around the base of the neck'],
        ['18 in (46 cm)', 'Just at the collarbone'],
        ['20 in (51 cm)', 'Just below the collarbone'],
        ['22 in (56 cm)', 'On the upper chest'],
        ['24 in (61 cm)', 'Mid chest'],
        ['30 in (76 cm)', 'Long, can be worn doubled'],
      ],
      note: 'The exact spot changes a little with height and neckline.',
    },
  ],
  methods: [
    {
      title: 'Find your length',
      steps: [
        'Hold a string or a chain you already own around your neck, the way you want the new one to sit.',
        'Mark where the ends meet and measure the string against a ruler or tape.',
        'Pick the closest length from the table.',
      ],
    },
  ],
  tip: 'Not sure? 18 in suits most necklines, and 20 in is a good second chain to layer with it.',
};

const BY_CATEGORY: Record<string, SizeGuideData> = { bangles: BANGLES, rings: RINGS, anklets: ANKLETS, chains: CHAINS };

export function sizeGuideFor(categorySlug?: string): SizeGuideData | null {
  return (categorySlug && BY_CATEGORY[categorySlug]) || null;
}
