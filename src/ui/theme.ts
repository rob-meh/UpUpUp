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
} as const;
