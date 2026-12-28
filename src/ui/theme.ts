// Colors and shared sizes from design/README.md. Screens import these
// instead of typing hex colors or repeating sizes.

export const colors = {
  background: '#0E0F11',
  surface: '#1A1C20', // cards, buttons, inputs
  text: '#F5F6F7',
  mutedText: '#A6ABB3', // also inactive tabs
  accent: '#FF7A1A',
  onAccent: '#0E0F11',
  // "HELL YEA!" (SPEC.md 4.5)
  steel: '#3E444B', // under the diamond plate picture, and its average color
  hellYeaText: '#FFF4D6', // white-hot
  hellYeaOutline: '#0E0F11',
  ember: '#FFC24A',
  border: '#6B717B', // inputs, chips, Grid lines
  tabBarBorder: '#2A2D33',
  barbellShaft: '#8B919A', // shaft and sleeve
  barbellCollar: '#C3C8CF',
} as const;

export const sizes = {
  screenPadding: 20,
  screenTitle: { fontSize: 34, fontWeight: '800' },
  disabledOpacity: 0.4,
  minTouch: 44,
  mainButton: {
    height: 56,
    borderRadius: 14,
    paddingHorizontal: 16,
    fontSize: 18,
    fontWeight: '700',
    heavyFontWeight: '800', // Undo and Reset
    // The orange buttons: a key in a frame (SPEC.md section 3).
    framePadding: 6,
    travel: 4, // how far the key drops
    facePaddingVertical: 8,
  },
  input: {
    height: 52,
    borderRadius: 12,
    borderWidth: 1,
    paddingHorizontal: 14,
    fontSize: 18,
  },
  fieldLabel: { fontSize: 14, marginBottom: 6 },
  chip: {
    height: 44,
    borderRadius: 22,
    paddingHorizontal: 16,
    fontSize: 15,
    fontWeight: '700',
  },
  bigButton: { height: 180, fontSize: 56, fontWeight: '800' },
  hellYea: {
    showMs: 2000, // SPEC.md 4.5
    ignoreTapsMs: 500,
    popMs: 250,
    popFrom: 0.6,
    text: { fontSize: 72, fontWeight: '900' },
    outline: 5, // around each letter
    drop: 5, // how far the outline reaches down, which lifts the text off the steel
  },
  stepChip: { height: 48, borderRadius: 24, gap: 8, paddingHorizontal: 0 },
  tally: { countFontSize: 140, countFontWeight: '800', gap: 14, bottomPadding: 14 },
  actionRow: { gap: 12 },
  // A smaller button, as high as the keys beside it: Grid's Next and Reset.
  compactButton: {
    height: 52,
    fontSize: 22,
    fontWeight: '800',
    // A secondary one, one key wide, has less room for its label.
    secondary: { fontSize: 15, paddingHorizontal: 4 },
  },
  // The Tally/Grid switch.
  modeSwitch: {
    height: 44,
    padding: 4,
    borderRadius: 14,
    partRadius: 11,
    marginTop: 14, // under the title
    marginBottom: 8,
    fontSize: 16,
    fontWeight: '700',
  },
  // Heights are fixed, not minimums: Grid's text doesn't scale, so that it fits a small iPhone.
  grid: {
    gap: 8, // between the header, rounds, totals and keypad
    columnGap: 6,
    roundWidth: 44,
    totalWidth: 60,
    headerHeight: 44,
    underline: 2,
    name: { fontSize: 17, fontWeight: '800' },
    label: { fontSize: 14 }, // Rnd, Total and the round numbers
    minColumnWidth: 44,
    visibleColumns: 4, // with more, they scroll sideways
    addColumn: { borderRadius: 12, fontSize: 22, fontWeight: '800' }, // as high as the header
    cell: { height: 48, borderRadius: 10, borderWidth: 2, fontSize: 22, fontWeight: '800' },
    total: { fontSize: 20, fontWeight: '800' },
    totalsPadding: 8,
    totalsHeight: 34, // with its line and padding
    key: { height: 52, borderRadius: 14, gap: 8, fontSize: 22, fontWeight: '800' },
  },
  reset: { confirmMs: 3000 }, // SPEC.md section 5
  tabLabel: { height: 48, fontSize: 15, fontWeight: '700' },
  link: { height: 44, fontSize: 17 }, // Back and Cancel
  prRow: {
    minHeight: 68,
    borderRadius: 14,
    paddingHorizontal: 18,
    paddingVertical: 12,
    rowGap: 10,
    nameScoreGap: 12,
    nameMinWidth: 100,
    name: { fontSize: 18, fontWeight: '600' },
    score: { fontSize: 22, fontWeight: '800' },
  },
  sectionTitle: { fontSize: 18, fontWeight: '700' },
  bestCard: {
    gap: 10,
    padding: 14,
    borderRadius: 14,
    label: { fontSize: 14 },
    value: { fontSize: 22, fontWeight: '800' },
  },
  historyRow: {
    minHeight: 60,
    borderRadius: 12,
    paddingHorizontal: 16,
    paddingVertical: 10,
    rowGap: 8,
    detailsMinWidth: 110,
    date: { fontSize: 16, fontWeight: '600' },
    notes: { fontSize: 13 },
    score: { fontSize: 18, fontWeight: '800' },
  },
  plates: {
    total: { fontSize: 56, fontWeight: '800' },
    unit: { fontSize: 22 },
    rowHeight: 56,
    rowRadius: 14,
    rowPadding: 6,
    gap: 8,
    stepRadius: 10, // − and +, which are minTouch square
    step: { fontSize: 26, fontWeight: '800' },
    name: { fontSize: 19, fontWeight: '800' },
    count: { fontSize: 12 },
    clearHeight: 48,
    targetMinWidth: 120,
    message: { fontSize: 14, minHeight: 18 },
    bar: {
      height: 48,
      width: 72,
      paddingHorizontal: 12,
      borderRadius: 12,
      label: { fontSize: 14, fontWeight: '700' },
    },
    // The diagram, at full size. A load too wide for the screen scales all of it.
    barbell: {
      height: 96,
      gap: 3, // between the sleeve, plates, collar and shaft
      shaft: { width: 120, height: 12 }, // the sleeves are as high as the shaft
      sleeveMinWidth: 18, // what shows beyond the outermost plate
      collar: { width: 8, height: 34, borderRadius: 2 },
      plate: {
        width: 22,
        borderRadius: 5,
        height: { 55: 96, 45: 92, 35: 80, 25: 68, 15: 56, 10: 48, 5: 40, 2.5: 34 },
      },
      label: { fontSize: 11, fontWeight: '800' },
    },
  },
} as const;
