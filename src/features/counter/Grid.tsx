import {
  type Dispatch,
  type SetStateAction,
  useCallback,
  useContext,
  useEffect,
  useRef,
  useState,
} from 'react';
import {
  Pressable,
  ScrollView,
  type ScrollViewInstance,
  StyleSheet,
  Text,
  View,
} from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { TouchAwayContext } from '../../ui/touchAway';
import { ColumnName } from './ColumnName';
import { GridKeypad } from './GridKeypad';
import {
  columnTotal,
  displayName,
  type Grid as GridState,
  grandTotal,
  renameColumn,
  roundTotal,
  selectCell,
} from './gridLogic';
import { offsetToReveal } from './gridScroll';

type Props = { grid: GridState; setGrid: Dispatch<SetStateAction<GridState>> };

export function Grid({ grid, setGrid }: Props) {
  const scroll = useRef<ScrollViewInstance>(null);
  // The offset last asked for, or where the user has scrolled to since.
  const offset = useRef(0);
  const height = useRef(0);
  const { round } = grid.selected;
  // The column whose name is being typed.
  const [editing, setEditing] = useState<number | null>(null);
  const onTouchAway = useContext(TouchAwayContext);

  // Done, leaving the field and a touch elsewhere all end here, sometimes more than one of them.
  const finish = useCallback(
    (column: number) => {
      setGrid((current) => renameColumn(current, column, (current.columns[column] ?? '').trim()));
      // A late call for one name must not close the next one.
      setEditing((current) => (current === column ? null : current));
    },
    [setGrid],
  );

  useEffect(() => {
    if (editing === null) return;
    return onTouchAway(() => finish(editing));
  }, [editing, finish, onTouchAway]);

  // Scrolls the selected round into view. `resend` asks again for the last offset: iOS cuts a
  // request short if the rounds haven't grown yet, so it is repeated once their size is known.
  const reveal = useCallback(
    (resend: boolean) => {
      const target = offsetToReveal(round, {
        rowHeight: sizes.grid.cell.height,
        gap: sizes.grid.columnGap,
        offset: offset.current,
        height: height.current,
      });
      if (target !== null) offset.current = target;
      if (target !== null || resend) {
        scroll.current?.scrollTo({ y: offset.current, animated: false });
      }
    },
    [round],
  );

  // On each new selection, not on typing, which keeps `selected` the same object.
  useEffect(() => reveal(false), [reveal, grid.selected]);

  const names = grid.columns.map(displayName);

  return (
    <View style={styles.grid}>
      <View style={styles.row}>
        <Text allowFontScaling={false} style={[styles.side, styles.muted]}>
          Rnd
        </Text>
        {grid.columns.map((name, column) => (
          <ColumnName
            key={column}
            column={column}
            name={name}
            editing={editing === column}
            onEdit={() => setEditing(column)}
            onChangeName={(text) => setGrid((current) => renameColumn(current, column, text))}
            onFinish={() => finish(column)}
          />
        ))}
        <View style={styles.totalColumn} />
      </View>
      <ScrollView
        ref={scroll}
        testID="grid-rounds"
        style={styles.rounds}
        // With a name being typed, the first tap on a cell selects it too.
        keyboardShouldPersistTaps="handled"
        contentContainerStyle={styles.roundsContent}
        scrollEventThrottle={16}
        onScroll={(event) => {
          offset.current = event.nativeEvent.contentOffset.y;
        }}
        onLayout={(event) => {
          height.current = event.nativeEvent.layout.height;
          reveal(true);
        }}
        onContentSizeChange={() => reveal(true)}
      >
        {grid.rounds.map((cells, r) => (
          <View key={r} style={styles.row}>
            <Text allowFontScaling={false} style={[styles.side, styles.muted]}>
              {r + 1}
            </Text>
            {cells.map((value, column) => {
              const selected = r === round && column === grid.selected.column;
              return (
                <Pressable
                  key={column}
                  accessibilityRole="button"
                  accessibilityLabel={`Round ${r + 1}, ${names[column]}, ${value ?? 'blank'}`}
                  accessibilityState={{ selected }}
                  onPress={() => setGrid((current) => selectCell(current, r, column))}
                  style={[styles.cell, selected && styles.selected]}
                >
                  <Text numberOfLines={1} allowFontScaling={false} style={styles.value}>
                    {value}
                  </Text>
                </Pressable>
              );
            })}
            <Total testID={`round-total-${r + 1}`} value={roundTotal(grid, r)} side />
          </View>
        ))}
      </ScrollView>
      <View style={[styles.row, styles.totals]}>
        <Text allowFontScaling={false} style={[styles.side, styles.muted]}>
          Total
        </Text>
        {grid.columns.map((_, column) => (
          <Total
            key={column}
            testID={`column-total-${column + 1}`}
            value={columnTotal(grid, column)}
          />
        ))}
        <Total testID="grand-total" value={grandTotal(grid)} side grand />
      </View>
      <GridKeypad setGrid={setGrid} />
    </View>
  );
}

/** `side` puts it in the column at the right; `grand` is the total of everything. */
function Total(props: { testID: string; value: number; side?: boolean; grand?: boolean }) {
  return (
    <Text
      testID={props.testID}
      numberOfLines={1}
      adjustsFontSizeToFit
      allowFontScaling={false}
      style={[
        styles.total,
        props.side ? styles.sideTotal : styles.flex,
        props.grand && styles.grand,
      ]}
    >
      {props.value}
    </Text>
  );
}

const { grid: size } = sizes;

const styles = StyleSheet.create({
  grid: { flex: 1, gap: size.gap, paddingBottom: size.gap },
  flex: { flex: 1 },
  row: { flexDirection: 'row', alignItems: 'center', gap: size.columnGap },
  side: { width: size.roundWidth },
  muted: { ...size.label, color: colors.mutedText },
  totalColumn: { width: size.totalWidth },
  // The only part that gives up height on a small screen, down to one round.
  rounds: { flex: 1, minHeight: size.cell.height },
  roundsContent: { gap: size.columnGap },
  cell: {
    flex: 1,
    height: size.cell.height,
    borderRadius: size.cell.borderRadius,
    // Always there, so selecting a cell doesn't move anything.
    borderWidth: size.cell.borderWidth,
    borderColor: 'transparent',
    backgroundColor: colors.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  selected: { borderColor: colors.accent },
  value: {
    fontSize: size.cell.fontSize,
    fontWeight: size.cell.fontWeight,
    fontVariant: ['tabular-nums'],
    color: colors.text,
  },
  totals: {
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: size.totalsPadding,
  },
  total: { ...size.total, fontVariant: ['tabular-nums'], color: colors.text, textAlign: 'center' },
  sideTotal: { width: size.totalWidth, textAlign: 'right' },
  grand: { color: colors.accent },
});
