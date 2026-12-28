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
  Alert,
  Animated,
  type NativeScrollEvent,
  type NativeSyntheticEvent,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  useWindowDimensions,
  View,
} from 'react-native';

import { colors, sizes } from '../../ui/theme';
import { TouchAwayContext } from '../../ui/touchAway';
import { ColumnName } from './ColumnName';
import { GridKeypad } from './GridKeypad';
import {
  addColumn,
  columnTotal,
  displayName,
  type Grid as GridState,
  grandTotal,
  removeColumn,
  removeRound,
  renameColumn,
  roundTotal,
  selectCell,
} from './gridLogic';
import { loadGrid, saveGrid } from './gridStorage';
import { columnsViewport, columnsWidth, columnWidth } from './gridLayout';
import { RoundNumber } from './RoundNumber';
import { useRevealScroll } from './useRevealScroll';

/**
 * The saved grid. The screen holds it, not `Grid`, so that a key pressed just before switching to
 * Tally is still counted and saved after `Grid` is gone.
 */
export function useGrid() {
  // What was saved when the screen opened.
  const [loaded] = useState(loadGrid);
  const [grid, setGrid] = useState(loaded);

  // As for Tally: every change is saved at once, and opening the screen writes nothing, so a saved
  // grid that couldn't be read is left alone until the next change.
  useEffect(() => {
    if (grid !== loaded) saveGrid(grid);
  }, [grid, loaded]);

  return [grid, setGrid] as const;
}

type Props = { grid: GridState; setGrid: Dispatch<SetStateAction<GridState>> };

export function Grid({ grid, setGrid }: Props) {
  const { round, column: selectedColumn } = grid.selected;
  const count = grid.columns.length;

  const window = useWindowDimensions();
  const width = columnWidth(window.width, count);
  const allColumns = columnsWidth(window.width, count);
  // Half a point of slack for widths that don't divide evenly.
  const scrollsSideways = allColumns > columnsViewport(window.width) + 0.5;

  const {
    ref: rows,
    reveal: revealRow,
    clamp: clampRows,
    scrolled: rowsScrolled,
    measured: rowsMeasured,
  } = useRevealScroll({ axis: 'y', itemSize: sizes.grid.cell.height, gap: sizes.grid.columnGap });
  const {
    ref: columns,
    reveal: revealColumn,
    clamp: clampColumns,
    scrolled: columnsScrolled,
    measured: columnsMeasured,
  } = useRevealScroll({ axis: 'x', itemSize: width, gap: sizes.grid.columnGap });
  // The rounds' and columns' size when last scrolled for, so that only a change along a
  // ScrollView's own axis scrolls it: adding a column must not move the rounds.
  const roundsHeight = useRef(0);
  const columnsContentWidth = useRef(0);
  // Set by +, until the new column has been scrolled into view.
  const added = useRef(false);
  // Set by Remove, until the new grid is drawn: removing a column or round doesn't scroll to the
  // selection.
  const removing = useRef(false);

  // The round numbers and round totals are outside the rounds' ScrollView and follow it,
  // on the native side so that they don't lag behind.
  const [scrollY] = useState(() => new Animated.Value(0));
  const [follow] = useState(() => ({
    transform: [{ translateY: Animated.multiply(scrollY, -1) }],
  }));
  const [onRoundsScroll] = useState(() =>
    Animated.event([{ nativeEvent: { contentOffset: { y: scrollY } } }], {
      useNativeDriver: true,
      listener: (event: NativeSyntheticEvent<NativeScrollEvent>) => {
        rowsScrolled(event.nativeEvent.contentOffset.y);
      },
    }),
  );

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

  // On each new selection, not on typing or adding a column, which keep `selected` the same
  // object. Removing a column or round can change it too, and is skipped.
  useEffect(() => {
    if (!removing.current) revealRow(round, false);
  }, [revealRow, round, grid.selected]);
  useEffect(() => {
    columnsMeasured(columnsViewport(window.width));
    if (!removing.current) revealColumn(selectedColumn, false);
  }, [revealColumn, columnsMeasured, window.width, selectedColumn, grid.selected]);
  // After the two above, so that both see it.
  useEffect(() => {
    removing.current = false;
  }, [grid]);

  const names = grid.columns.map(displayName);

  function confirmRemove(column: number) {
    // The last column stays.
    if (count === 1) return;
    Alert.alert(`Remove ${names[column]}?`, 'Its numbers will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          removing.current = true;
          setGrid((current) => removeColumn(current, column));
        },
      },
    ]);
  }

  function confirmRemoveRound(r: number) {
    Alert.alert(`Remove round ${r + 1}?`, 'Its numbers will be deleted.', [
      { text: 'Cancel', style: 'cancel' },
      {
        text: 'Remove',
        style: 'destructive',
        onPress: () => {
          removing.current = true;
          setGrid((current) => removeRound(current, r));
        },
      },
    ]);
  }

  return (
    <View style={styles.grid}>
      <View style={styles.table}>
        <View style={[styles.part, styles.roundNumbers]}>
          <View style={styles.header}>
            <Text allowFontScaling={false} style={styles.muted}>
              Rnd
            </Text>
          </View>
          <View style={styles.body}>
            <Animated.View testID="round-numbers" style={[styles.follower, follow]}>
              {grid.rounds.map((_, r) => (
                <RoundNumber
                  key={r}
                  round={r}
                  // The last round stays.
                  removable={grid.rounds.length > 1}
                  onRemove={() => confirmRemoveRound(r)}
                />
              ))}
            </Animated.View>
          </View>
          <View style={styles.footer}>
            <Text allowFontScaling={false} style={styles.muted}>
              Total
            </Text>
          </View>
        </View>

        <ScrollView
          ref={columns}
          testID="grid-columns"
          horizontal
          scrollEnabled={scrollsSideways}
          // iOS ignores a tap on the status bar if two ScrollViews answer to it. This leaves
          // it to the rounds.
          scrollsToTop={false}
          style={[styles.part, styles.columns]}
          keyboardShouldPersistTaps="handled"
          scrollEventThrottle={16}
          onScroll={(event) => {
            columnsScrolled(event.nativeEvent.contentOffset.x);
          }}
          onLayout={() => {
            if (scrollsSideways) revealColumn(selectedColumn, true);
          }}
          onContentSizeChange={(contentWidth) => {
            const before = columnsContentWidth.current;
            if (contentWidth === before) return;
            columnsContentWidth.current = contentWidth;
            // A column was removed: stay put, but not past the end.
            if (contentWidth < before) clampColumns(contentWidth);
            // Only now is there room to scroll to a new column.
            else if (scrollsSideways) {
              revealColumn(added.current ? count - 1 : selectedColumn, true);
            }
            added.current = false;
          }}
        >
          <View style={[styles.stack, { width: allColumns }]}>
            <View style={[styles.header, styles.row]}>
              {grid.columns.map((name, column) => (
                <ColumnName
                  key={column}
                  column={column}
                  width={width}
                  name={name}
                  editing={editing === column}
                  removable={count > 1}
                  onEdit={() => setEditing(column)}
                  onChangeName={(text) => setGrid((current) => renameColumn(current, column, text))}
                  onFinish={() => finish(column)}
                  onRemove={() => confirmRemove(column)}
                />
              ))}
            </View>
            <Animated.ScrollView
              ref={rows}
              testID="grid-rounds"
              style={styles.body}
              // With a name being typed, the first tap on a cell selects it too.
              keyboardShouldPersistTaps="handled"
              contentContainerStyle={styles.rounds}
              scrollEventThrottle={16}
              onScroll={onRoundsScroll}
              onLayout={(event) => {
                const { height } = event.nativeEvent.layout;
                if (rowsMeasured(height)) revealRow(round, true);
              }}
              onContentSizeChange={(_, height) => {
                const before = roundsHeight.current;
                if (height === before) return;
                roundsHeight.current = height;
                // Rounds were removed: stay put, but not past the end.
                if (height < before) clampRows(height);
                else revealRow(round, true);
              }}
            >
              {grid.rounds.map((cells, r) => (
                <View key={r} style={styles.row}>
                  {cells.map((value, column) => {
                    const selected = r === round && column === selectedColumn;
                    return (
                      <Pressable
                        key={column}
                        accessibilityRole="button"
                        accessibilityLabel={`Round ${r + 1}, ${names[column]}, ${value ?? 'blank'}`}
                        accessibilityState={{ selected }}
                        onPress={() => setGrid((current) => selectCell(current, r, column))}
                        style={[styles.cell, { width }, selected && styles.selected]}
                      >
                        <Text numberOfLines={1} allowFontScaling={false} style={styles.value}>
                          {value}
                        </Text>
                      </Pressable>
                    );
                  })}
                </View>
              ))}
            </Animated.ScrollView>
            <View style={[styles.footer, styles.row]}>
              {grid.columns.map((_, column) => (
                <Total
                  key={column}
                  testID={`column-total-${column + 1}`}
                  value={columnTotal(grid, column)}
                  width={width}
                />
              ))}
            </View>
          </View>
        </ScrollView>

        <View style={[styles.part, styles.roundTotals]}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Add column"
            onPress={() => {
              added.current = true;
              setGrid(addColumn);
            }}
            style={[styles.header, styles.add]}
          >
            <Text allowFontScaling={false} style={styles.addLabel}>
              +
            </Text>
          </Pressable>
          <View style={styles.body}>
            <Animated.View testID="round-totals" style={[styles.follower, follow]}>
              {grid.rounds.map((_, r) => (
                <View key={r} style={styles.sideCell}>
                  <Total
                    testID={`round-total-${r + 1}`}
                    // It is apart from its round, so say which one.
                    label={`Round ${r + 1} total, ${roundTotal(grid, r)}`}
                    value={roundTotal(grid, r)}
                    side
                  />
                </View>
              ))}
            </Animated.View>
          </View>
          <View style={styles.footer}>
            <Total testID="grand-total" value={grandTotal(grid)} side grand />
          </View>
        </View>
      </View>
      <GridKeypad setGrid={setGrid} />
    </View>
  );
}

/** `side` puts it in the column at the right; `grand` is the total of everything. */
function Total(props: {
  testID: string;
  value: number;
  label?: string;
  width?: number;
  side?: boolean;
  grand?: boolean;
}) {
  return (
    <Text
      testID={props.testID}
      accessibilityLabel={props.label}
      numberOfLines={1}
      adjustsFontSizeToFit
      allowFontScaling={false}
      style={[
        styles.total,
        { width: props.width },
        props.side && styles.sideTotal,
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
  // Three parts side by side, each with a header, rounds and a total at the same heights.
  table: { flex: 1, flexDirection: 'row' },
  part: {
    // Room for one round, on the smallest screens.
    minHeight: size.headerHeight + size.cell.height + size.totalsHeight + 2 * size.gap,
  },
  // No gaps between the parts, so the line above the totals is unbroken. The space is inside.
  roundNumbers: { width: size.roundWidth + size.columnGap, gap: size.gap },
  columns: { flex: 1 },
  stack: { gap: size.gap },
  roundTotals: { width: size.totalWidth + size.columnGap, gap: size.gap },
  header: { height: size.headerHeight, justifyContent: 'center' },
  // The only part that gives up height on a small screen.
  body: { flex: 1, minHeight: size.cell.height, overflow: 'hidden' },
  footer: {
    height: size.totalsHeight,
    justifyContent: 'center',
    borderTopWidth: 1,
    borderTopColor: colors.border,
    paddingTop: size.totalsPadding,
  },
  // Out of the layout, so that many rounds don't make the part taller. The rows overflow its
  // height of 0, which never changes: when a view changes size, iOS applies React's `transform`
  // again, undoing the native scroll offset (round totals stayed shifted after Reset).
  follower: { position: 'absolute', top: 0, left: 0, right: 0, height: 0, gap: size.columnGap },
  sideCell: { height: size.cell.height, justifyContent: 'center' },
  rounds: { gap: size.columnGap },
  row: { flexDirection: 'row', alignItems: 'center', gap: size.columnGap },
  muted: { ...size.label, color: colors.mutedText },
  add: {
    marginLeft: size.columnGap,
    alignItems: 'center',
    borderRadius: size.addColumn.borderRadius,
    backgroundColor: colors.surface,
  },
  addLabel: {
    fontSize: size.addColumn.fontSize,
    fontWeight: size.addColumn.fontWeight,
    color: colors.text,
  },
  cell: {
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
  total: { ...size.total, fontVariant: ['tabular-nums'], color: colors.text, textAlign: 'center' },
  sideTotal: { width: size.totalWidth, marginLeft: size.columnGap, textAlign: 'right' },
  grand: { color: colors.accent },
});
