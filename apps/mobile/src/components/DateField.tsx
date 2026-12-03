import React, { useMemo, useState } from 'react';
import { Modal, Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  ChevronsLeft,
  ChevronsRight,
  X,
} from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';

interface DateFieldProps {
  label: string;
  value: string;
  onChange: (dateStr: string) => void;
  placeholder?: string;
  error?: string | null;
  pickerOnly?: boolean;
}

const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

function toIsoDate(year: number, monthIndex: number, day: number): string {
  const m = String(monthIndex + 1).padStart(2, '0');
  const d = String(day).padStart(2, '0');
  return `${year}-${m}-${d}`;
}

function parseIsoParts(value: string): { year: number; month: number; day: number } {
  const match = /^(\d{4})-(\d{2})-(\d{2})$/.exec(value.trim());
  if (match) {
    const year = Number(match[1]);
    const month = Math.min(11, Math.max(0, Number(match[2]) - 1));
    const day = Math.min(31, Math.max(1, Number(match[3])));
    return { year, month, day };
  }
  const now = new Date();
  return { year: now.getFullYear(), month: now.getMonth(), day: now.getDate() };
}

/**
 * Dual-mode DateField: users can type YYYY-MM-DD directly or pick from a fixed-height
 * 6-row calendar modal with month & year back/forward navigation.
 */
export function DateField({
  label,
  value,
  onChange,
  placeholder = 'YYYY-MM-DD',
  error,
  pickerOnly = false,
}: DateFieldProps) {
  const { colors, layout, radius, spacing, typography } = useTheme();
  const [open, setOpen] = useState(false);
  const initial = parseIsoParts(value);
  const [viewYear, setViewYear] = useState(initial.year);
  const [viewMonth, setViewMonth] = useState(initial.month);

  const openCalendar = () => {
    const parts = parseIsoParts(value);
    setViewYear(parts.year);
    setViewMonth(parts.month);
    setOpen(true);
  };

  // Always render exactly 42 cells (6 rows x 7 columns) so the calendar never jumps in height.
  const daysGrid = useMemo(() => {
    const firstWeekday = new Date(viewYear, viewMonth, 1).getDay();
    const totalDays = new Date(viewYear, viewMonth + 1, 0).getDate();
    const cells: (number | null)[] = [];
    for (let i = 0; i < firstWeekday; i++) cells.push(null);
    for (let d = 1; d <= totalDays; d++) cells.push(d);
    while (cells.length < 42) cells.push(null);
    return cells;
  }, [viewYear, viewMonth]);

  const prevMonth = () => {
    if (viewMonth === 0) {
      setViewMonth(11);
      setViewYear((y) => y - 1);
    } else {
      setViewMonth((m) => m - 1);
    }
  };

  const nextMonth = () => {
    if (viewMonth === 11) {
      setViewMonth(0);
      setViewYear((y) => y + 1);
    } else {
      setViewMonth((m) => m + 1);
    }
  };

  const prevYear = () => setViewYear((y) => y - 1);
  const nextYear = () => setViewYear((y) => y + 1);

  const selectOffsetDays = (offset: number) => {
    const d = new Date();
    d.setDate(d.getDate() + offset);
    onChange(toIsoDate(d.getFullYear(), d.getMonth(), d.getDate()));
    setOpen(false);
  };

  return (
    <View style={{ gap: spacing.xs }}>
      <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
        {label}
      </Text>
      {pickerOnly ? (
        <Pressable
          accessibilityRole="button"
          accessibilityLabel={`Open Calendar for ${label}`}
          onPress={openCalendar}
          style={({ pressed }) => [
            styles.inputRow,
            {
              minHeight: layout.minTouchTarget,
              borderRadius: radius.input,
              backgroundColor: colors.surfaceElevated,
              borderColor: error ? colors.critical : colors.border,
              paddingHorizontal: spacing.md,
              justifyContent: 'space-between',
              gap: spacing.xs,
              opacity: pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text
            numberOfLines={1}
            style={[
              typography.body,
              {
                flex: 1,
                color: value ? colors.textPrimary : colors.textMuted,
                fontWeight: value ? '600' : '400',
              },
            ]}
          >
            {value || placeholder}
          </Text>
          <Calendar size={17} color={colors.primary} />
        </Pressable>
      ) : (
        <View
          style={[
            styles.inputRow,
            {
              minHeight: layout.minTouchTarget,
              borderRadius: radius.input,
              backgroundColor: colors.surfaceElevated,
              borderColor: error ? colors.critical : colors.border,
            },
          ]}
        >
          <TextInput
            value={value}
            onChangeText={onChange}
            placeholder={placeholder}
            placeholderTextColor={colors.textMuted}
            style={[
              typography.bodyLarge,
              {
                flex: 1,
                minWidth: 0,
                color: colors.textPrimary,
                paddingHorizontal: spacing.md,
                outlineStyle: 'none',
              } as never,
            ]}
          />
          <Pressable
            accessibilityRole="button"
            accessibilityLabel="Open Calendar"
            onPress={openCalendar}
            style={[
              styles.calBtn,
              {
                minWidth: layout.minTouchTarget,
                minHeight: layout.minTouchTarget,
                borderLeftWidth: 1,
                borderLeftColor: colors.border,
              },
            ]}
          >
            <Calendar size={18} color={colors.primary} />
          </Pressable>
        </View>
      )}
      {error ? (
        <Text style={[typography.caption, { color: colors.critical }]}>{error}</Text>
      ) : null}

      <Modal visible={open} transparent animationType="fade" onRequestClose={() => setOpen(false)}>
        <View style={styles.backdrop}>
          {/* Sibling backdrop prevents nested-Pressable click swallowing on web/mobile */}
          <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />

          <View
            style={[
              styles.calendarCard,
              {
                backgroundColor: colors.secondaryBackground,
                borderColor: colors.border,
                borderRadius: radius.card,
                padding: spacing.lg,
                gap: spacing.md,
              },
            ]}
          >
            <View style={styles.rowBetween}>
              <Text style={[typography.heading3, { color: colors.textPrimary }]}>
                {MONTH_NAMES[viewMonth]} {viewYear}
              </Text>
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Close Calendar"
                onPress={() => setOpen(false)}
                style={{ padding: 4 }}
              >
                <X size={18} color={colors.textSecondary} />
              </Pressable>
            </View>

            {/* MONTH & YEAR NAVIGATION + QUICK CHIPS */}
            <View style={styles.rowBetween}>
              <View style={styles.navGroup}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous Year"
                  onPress={prevYear}
                  style={[styles.navBtn, { backgroundColor: colors.surface, borderRadius: radius.input }]}
                >
                  <ChevronsLeft size={17} color={colors.textSecondary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Previous Month"
                  onPress={prevMonth}
                  style={[styles.navBtn, { backgroundColor: colors.surface, borderRadius: radius.input }]}
                >
                  <ChevronLeft size={18} color={colors.textPrimary} />
                </Pressable>
              </View>

              <View style={styles.navGroup}>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => selectOffsetDays(-1)}
                  style={[
                    styles.quickChip,
                    { backgroundColor: colors.surface, borderColor: colors.border, borderRadius: radius.full },
                  ]}
                >
                  <Text style={[typography.caption, { color: colors.textSecondary }]}>Yesterday</Text>
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  onPress={() => selectOffsetDays(0)}
                  style={[
                    styles.quickChip,
                    { backgroundColor: colors.surface, borderColor: colors.primary, borderRadius: radius.full },
                  ]}
                >
                  <Text style={[typography.caption, { color: colors.primary, fontWeight: '600' }]}>
                    Today
                  </Text>
                </Pressable>
              </View>

              <View style={styles.navGroup}>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next Month"
                  onPress={nextMonth}
                  style={[styles.navBtn, { backgroundColor: colors.surface, borderRadius: radius.input }]}
                >
                  <ChevronRight size={18} color={colors.textPrimary} />
                </Pressable>
                <Pressable
                  accessibilityRole="button"
                  accessibilityLabel="Next Year"
                  onPress={nextYear}
                  style={[styles.navBtn, { backgroundColor: colors.surface, borderRadius: radius.input }]}
                >
                  <ChevronsRight size={17} color={colors.textSecondary} />
                </Pressable>
              </View>
            </View>

            <View style={styles.gridRow}>
              {WEEKDAYS.map((wd) => (
                <Text
                  key={wd}
                  style={[
                    styles.cellText,
                    typography.caption,
                    { color: colors.textMuted, fontWeight: '600' },
                  ]}
                >
                  {wd}
                </Text>
              ))}
            </View>

            {/* FIXED 6-ROW GRID (6 * 40 = 240px CONSTANT HEIGHT) */}
            <View style={styles.gridWrap}>
              {daysGrid.map((day, idx) => {
                if (day === null) {
                  return <View key={`empty-${idx}`} style={styles.dayCell} />;
                }
                const iso = toIsoDate(viewYear, viewMonth, day);
                const selected = value === iso;
                return (
                  <Pressable
                    key={iso}
                    accessibilityRole="button"
                    onPress={() => {
                      onChange(iso);
                      setOpen(false);
                    }}
                    style={[
                      styles.dayCell,
                      {
                        borderRadius: radius.full,
                        backgroundColor: selected ? colors.primary : 'transparent',
                      },
                    ]}
                  >
                    <Text
                      style={[
                        typography.body,
                        {
                          color: selected ? '#FFFFFF' : colors.textPrimary,
                          fontWeight: selected ? '700' : '400',
                        },
                      ]}
                    >
                      {day}
                    </Text>
                  </Pressable>
                );
              })}
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    borderWidth: 1,
    overflow: 'hidden',
  },
  calBtn: {
    alignItems: 'center',
    justifyContent: 'center',
  },
  backdrop: {
    flex: 1,
    backgroundColor: 'rgba(8, 12, 22, 0.72)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 20,
  },
  calendarCard: {
    width: '100%',
    maxWidth: 360,
    borderWidth: 1,
    zIndex: 1,
  },
  rowBetween: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: 6,
  },
  navGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  navBtn: {
    width: 32,
    height: 32,
    alignItems: 'center',
    justifyContent: 'center',
  },
  quickChip: {
    paddingHorizontal: 9,
    paddingVertical: 5,
    borderWidth: 1,
  },
  gridRow: {
    flexDirection: 'row',
  },
  gridWrap: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    height: 240,
  },
  cellText: {
    width: '14.285%',
    textAlign: 'center',
  },
  dayCell: {
    width: '14.285%',
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
