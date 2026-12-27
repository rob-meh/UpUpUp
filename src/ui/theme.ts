// Colors and shared sizes from design/README.md. Screens import these
// instead of typing hex colors or repeating sizes.

export const colors = {
  background: '#0E0F11',
  surface: '#1A1C20', // cards, buttons, inputs
  text: '#F5F6F7',
  mutedText: '#A6ABB3', // also inactive tabs
  accent: '#FF7A1A',
  onAccent: '#0E0F11',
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
  tabLabel: { height: 48, fontSize: 15, fontWeight: '700' },
  link: { height: 44, fontSize: 17 }, // Back and Cancel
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
  },
} as const;
