import React, { useEffect, useMemo, useRef, useState } from 'react';
import {
  Dimensions,
  Modal,
  Pressable,
  ScrollView,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Check, ChevronDown, ChevronUp, Search, X } from 'lucide-react-native';
import { useTheme } from '../theme/ThemeProvider';
import { CategoryIcon } from './CategoryIcon';

export interface SelectDropdownOption {
  value: string;
  label: string;
  subtitle?: string;
  searchText?: string;
  iconName?: string;
  tintColor?: string;
  tintBg?: string;
}

interface SelectDropdownProps {
  label?: string;
  value: string;
  options: readonly SelectDropdownOption[];
  onChange: (value: string) => void;
  placeholder?: string;
  error?: string | null;
  isOpen?: boolean;
  onToggle?: (nextOpen: boolean) => void;
  searchable?: boolean;
  searchPlaceholder?: string;
  /** Renders the list inline inside a dedicated picker modal (e.g. Currency modal). */
  inline?: boolean;
  /** Hides the trigger button when used as a standalone inline picker list. */
  hideTrigger?: boolean;
}

interface AnchorRect {
  x: number;
  y: number;
  width: number;
  height: number;
}

/**
 * Compact 48px dropdown selector that opens downward as a floating overlay right below
 * the trigger button so BottomSheetModal never jumps or resizes upward.
 */
export function SelectDropdown({
  label,
  value,
  options,
  onChange,
  placeholder,
  error,
  isOpen,
  onToggle,
  searchable = false,
  searchPlaceholder = 'Search...',
  inline = false,
  hideTrigger = false,
}: SelectDropdownProps) {
  const { colors, layout, radius, spacing, typography } = useTheme();
  const [internalOpen, setInternalOpen] = useState(false);
  const [query, setQuery] = useState('');
  const [searchFocused, setSearchFocused] = useState(false);
  const [anchor, setAnchor] = useState<AnchorRect | null>(null);
  const triggerRef = useRef<View>(null);

  const open = isOpen !== undefined ? isOpen : internalOpen;
  const setOpen = (next: boolean) => {
    if (!next) setQuery('');
    if (onToggle) {
      onToggle(next);
    } else {
      setInternalOpen(next);
    }
  };

  const measureAndOpen = () => {
    if (inline) {
      setOpen(!open);
      return;
    }
    if (open) {
      setOpen(false);
      return;
    }
    const node = triggerRef.current;
    if (node && typeof node.measureInWindow === 'function') {
      node.measureInWindow((x, y, width, height) => {
        if (width > 0) {
          setAnchor({ x, y, width, height });
        } else {
          setAnchor(null);
        }
        setOpen(true);
      });
    } else {
      setAnchor(null);
      setOpen(true);
    }
  };

  useEffect(() => {
    if (!open) {
      setQuery('');
    }
  }, [open]);

  const selected = options.find((o) => o.value === value);

  const filteredOptions = useMemo(() => {
    const q = query.trim().toLowerCase();
    if (!searchable || !q) return options;
    return options.filter((opt) => {
      const hay = `${opt.value} ${opt.label} ${opt.subtitle ?? ''} ${opt.searchText ?? ''}`.toLowerCase();
      return hay.includes(q);
    });
  }, [options, query, searchable]);

  const renderMenuContent = (maxListHeight: number) => (
    <View
      style={[
        styles.menu,
        {
          backgroundColor: colors.secondaryBackground,
          borderColor: colors.border,
          borderRadius: radius.input,
        },
      ]}
    >
      {searchable && (
        <View
          style={[
            styles.searchWrap,
            {
              borderBottomColor: colors.border,
              backgroundColor: colors.secondaryBackground,
              padding: spacing.sm,
            },
          ]}
        >
          <View
            style={[
              styles.searchRow,
              {
                backgroundColor: colors.surface,
                borderColor: searchFocused ? colors.primary : colors.border,
                borderRadius: radius.input,
                paddingHorizontal: spacing.sm,
              },
            ]}
          >
            <Search size={16} color={searchFocused ? colors.primary : colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              onFocus={() => setSearchFocused(true)}
              onBlur={() => setSearchFocused(false)}
              placeholder={searchPlaceholder}
              placeholderTextColor={colors.textMuted}
              autoCapitalize="none"
              style={[
                typography.body,
                {
                  flex: 1,
                  color: colors.textPrimary,
                  paddingVertical: 9,
                  // Removes raw browser default focus ring on React Native Web
                  outlineStyle: 'none',
                } as never,
              ]}
            />
            {query.length > 0 && (
              <Pressable
                accessibilityRole="button"
                accessibilityLabel="Clear search"
                onPress={() => setQuery('')}
                style={{ padding: 4 }}
              >
                <X size={15} color={colors.textMuted} />
              </Pressable>
            )}
          </View>
        </View>
      )}

      <ScrollView
        nestedScrollEnabled
        keyboardShouldPersistTaps="handled"
        style={{ maxHeight: maxListHeight }}
      >
        {filteredOptions.length === 0 ? (
          <View style={{ padding: spacing.md, alignItems: 'center' }}>
            <Text style={[typography.caption, { color: colors.textMuted }]}>—</Text>
          </View>
        ) : (
          filteredOptions.map((opt, idx) => {
            const isSelected = opt.value === value;
            return (
              <Pressable
                key={opt.value}
                accessibilityRole="button"
                onPress={() => {
                  onChange(opt.value);
                  setOpen(false);
                }}
                style={[
                  styles.optionRow,
                  idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                  {
                    backgroundColor: isSelected ? colors.surfaceElevated : 'transparent',
                    paddingHorizontal: spacing.md,
                  },
                ]}
              >
                {opt.iconName && (
                  <View
                    style={[
                      styles.iconPill,
                      {
                        backgroundColor: opt.tintBg ?? colors.surface,
                        borderRadius: radius.full,
                      },
                    ]}
                  >
                    <CategoryIcon
                      name={opt.iconName}
                      color={opt.tintColor ?? colors.primary}
                      size={14}
                    />
                  </View>
                )}
                <View style={{ flex: 1 }}>
                  <Text
                    style={[
                      typography.body,
                      {
                        color: isSelected ? colors.textPrimary : colors.textSecondary,
                        fontWeight: isSelected ? '700' : '500',
                      },
                    ]}
                    numberOfLines={1}
                  >
                    {opt.label}
                  </Text>
                  {opt.subtitle ? (
                    <Text
                      style={[typography.caption, { color: colors.textMuted }]}
                      numberOfLines={1}
                    >
                      {opt.subtitle}
                    </Text>
                  ) : null}
                </View>
                {isSelected && <Check size={16} color={colors.primary} />}
              </Pressable>
            );
          })
        )}
      </ScrollView>
    </View>
  );

  const windowHeight = Dimensions.get('window').height;
  const searchOverhead = searchable ? 64 : 0;
  const minDesiredHeight = searchable ? 250 : 190;
  const spaceBelow = anchor ? windowHeight - (anchor.y + anchor.height + 6) - 16 : 300;
  const spaceAbove = anchor ? anchor.y - 6 - 16 : 300;
  const openUpward = Boolean(anchor) && spaceBelow < minDesiredHeight && spaceAbove > spaceBelow;
  const availableSpace = openUpward ? spaceAbove : spaceBelow;
  const overlayMaxHeight = Math.max(120, Math.min(260, availableSpace - searchOverhead));

  return (
    <View style={{ gap: spacing.xs }}>
      {label ? (
        <Text style={[typography.body, { color: colors.textSecondary, fontWeight: '600' }]}>
          {label}
        </Text>
      ) : null}

      {!hideTrigger && (
        <View ref={triggerRef} collapsable={false}>
          <Pressable
            accessibilityRole="button"
            accessibilityState={{ expanded: open }}
            onPress={measureAndOpen}
            style={[
              styles.trigger,
              {
                minHeight: layout.minTouchTarget,
                backgroundColor: colors.surface,
                borderColor: error ? colors.critical : open ? colors.primary : colors.border,
                borderRadius: radius.input,
                paddingHorizontal: spacing.md,
              },
            ]}
          >
            {selected?.iconName && (
              <View
                style={[
                  styles.iconPill,
                  {
                    backgroundColor: selected.tintBg ?? colors.secondaryBackground,
                    borderRadius: radius.full,
                  },
                ]}
              >
                <CategoryIcon
                  name={selected.iconName}
                  color={selected.tintColor ?? colors.primary}
                  size={15}
                />
              </View>
            )}
            <View style={{ flex: 1 }}>
              <Text
                style={[
                  typography.bodyLarge,
                  {
                    color: selected ? colors.textPrimary : colors.textMuted,
                    fontWeight: selected ? '500' : '400',
                  },
                ]}
                numberOfLines={1}
              >
                {selected ? selected.label : (placeholder ?? '')}
              </Text>
              {selected?.subtitle ? (
                <Text style={[typography.caption, { color: colors.textMuted }]} numberOfLines={1}>
                  {selected.subtitle}
                </Text>
              ) : null}
            </View>
            {open ? (
              <ChevronUp size={18} color={colors.textSecondary} />
            ) : (
              <ChevronDown size={18} color={colors.textSecondary} />
            )}
          </Pressable>
        </View>
      )}

      {inline && open ? renderMenuContent(260) : null}

      {!inline && (
        <Modal
          visible={open}
          transparent
          animationType="none"
          onRequestClose={() => setOpen(false)}
        >
          <View style={styles.overlayRoot}>
            <Pressable style={StyleSheet.absoluteFill} onPress={() => setOpen(false)} />
            <View
              style={[
                styles.floatingMenuWrap,
                anchor
                  ? openUpward
                    ? {
                        position: 'absolute',
                        bottom: windowHeight - anchor.y + 6,
                        left: anchor.x,
                        width: anchor.width,
                      }
                    : {
                        position: 'absolute',
                        top: anchor.y + anchor.height + 6,
                        left: anchor.x,
                        width: anchor.width,
                      }
                  : styles.centeredFallback,
              ]}
            >
              {renderMenuContent(overlayMaxHeight)}
            </View>
          </View>
        </Modal>
      )}

      {error ? (
        <Text style={[typography.caption, { color: colors.critical }]}>{error}</Text>
      ) : null}
    </View>
  );
}

const styles = StyleSheet.create({
  trigger: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    borderWidth: 1,
    paddingVertical: 10,
  },
  iconPill: {
    width: 26,
    height: 26,
    alignItems: 'center',
    justifyContent: 'center',
  },
  menu: {
    borderWidth: 1,
    overflow: 'hidden',
    shadowColor: '#000000',
    shadowOpacity: 0.35,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 8 },
    elevation: 10,
  },
  searchWrap: {
    borderBottomWidth: 1,
  },
  searchRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    borderWidth: 1,
  },
  optionRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingVertical: 11,
  },
  overlayRoot: {
    flex: 1,
  },
  floatingMenuWrap: {
    zIndex: 10,
  },
  centeredFallback: {
    marginHorizontal: 20,
    marginTop: 120,
  },
});
