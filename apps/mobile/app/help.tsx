import React, { useMemo, useState } from 'react';
import { Pressable, StyleSheet, Text, TextInput, View } from 'react-native';
import { useRouter } from 'expo-router';
import {
  Activity,
  AlertTriangle,
  ArrowLeft,
  ChevronLeft,
  ChevronRight,
  HelpCircle,
  Home,
  Lightbulb,
  Lock,
  Rocket,
  Search,
  ShieldCheck,
  Wallet,
  X,
} from 'lucide-react-native';
import { useTranslation } from 'react-i18next';
import { Card } from '../src/components/Card';
import { ScreenContainer } from '../src/components/ScreenContainer';
import {
  USER_MANUAL_CONTENT,
  type ManualChapter,
  type ManualIconKey,
  type ManualItem,
} from '../src/content/userManual';
import { useAppStore } from '../src/store/useAppStore';
import { useTheme } from '../src/theme/ThemeProvider';

function ChapterIcon({ name, color, size = 18 }: { name: ManualIconKey; color: string; size?: number }) {
  switch (name) {
    case 'rocket':
      return <Rocket size={size} color={color} />;
    case 'home':
      return <Home size={size} color={color} />;
    case 'activity':
      return <Activity size={size} color={color} />;
    case 'shield':
      return <ShieldCheck size={size} color={color} />;
    case 'wallet':
      return <Wallet size={size} color={color} />;
    case 'lock':
      return <Lock size={size} color={color} />;
    case 'help':
      return <HelpCircle size={size} color={color} />;
  }
}

export default function HelpCenterScreen() {
  const router = useRouter();
  const { colors, layout, radius, spacing, typography } = useTheme();
  const { t } = useTranslation();
  const language = useAppStore((s) => s.language);

  const chapters = USER_MANUAL_CONTENT[language] ?? USER_MANUAL_CONTENT.en;
  const [selectedChapterId, setSelectedChapterId] = useState<string | null>(null);
  const [query, setQuery] = useState('');

  const trimmedQuery = query.trim().toLowerCase();

  const selectedIndex = useMemo(
    () => (selectedChapterId ? chapters.findIndex((c) => c.id === selectedChapterId) : -1),
    [chapters, selectedChapterId]
  );
  const selectedChapter: ManualChapter | null =
    selectedIndex >= 0 ? (chapters[selectedIndex] ?? null) : null;

  const searchMatches = useMemo<Array<{ chapter: ManualChapter; item: ManualItem }>>(() => {
    if (!trimmedQuery) return [];
    const results: Array<{ chapter: ManualChapter; item: ManualItem }> = [];
    for (const chapter of chapters) {
      const chapterMatches =
        chapter.title.toLowerCase().includes(trimmedQuery) ||
        chapter.summary.toLowerCase().includes(trimmedQuery);
      for (const item of chapter.items) {
        const itemMatches =
          chapterMatches ||
          item.heading.toLowerCase().includes(trimmedQuery) ||
          item.body.toLowerCase().includes(trimmedQuery) ||
          (item.steps ?? []).some((s) => s.toLowerCase().includes(trimmedQuery)) ||
          (item.tip ?? '').toLowerCase().includes(trimmedQuery) ||
          (item.warning ?? '').toLowerCase().includes(trimmedQuery);
        if (itemMatches) {
          results.push({ chapter, item });
        }
      }
    }
    return results;
  }, [chapters, trimmedQuery]);

  const handleBack = () => {
    if (selectedChapter) {
      setSelectedChapterId(null);
      return;
    }
    if (router.canGoBack()) {
      router.back();
    } else {
      router.replace('/(tabs)/profile');
    }
  };

  const prevChapter = selectedIndex > 0 ? chapters[selectedIndex - 1] ?? null : null;
  const nextChapter =
    selectedIndex >= 0 && selectedIndex < chapters.length - 1
      ? chapters[selectedIndex + 1] ?? null
      : null;

  return (
    <ScreenContainer
      scrollResetKey={selectedChapterId ?? '__index__'}
      header={
        <View style={styles.headerRow}>
          <Pressable
            accessibilityRole="button"
            accessibilityLabel={t('common.back')}
            onPress={handleBack}
            style={[
              styles.backBtn,
              {
                minWidth: layout.minTouchTarget,
                minHeight: layout.minTouchTarget,
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.button,
              },
            ]}
          >
            <ArrowLeft size={20} color={colors.textPrimary} />
          </Pressable>
          <View style={{ flex: 1 }}>
            <Text
              numberOfLines={1}
              style={[typography.heading3, { color: colors.textPrimary, fontWeight: '700' }]}
            >
              {selectedChapter ? selectedChapter.title : t('manual.title')}
            </Text>
            <Text numberOfLines={1} style={[typography.caption, { color: colors.textMuted }]}>
              {selectedChapter ? selectedChapter.summary : t('manual.subtitle')}
            </Text>
          </View>
        </View>
      }
    >
      {!selectedChapter ? (
        <>
          {/* LEVEL 1: SEARCH + CLEAN CHAPTER INDEX */}
          <View
            style={[
              styles.searchBar,
              {
                backgroundColor: colors.surface,
                borderColor: colors.border,
                borderRadius: radius.input,
              },
            ]}
          >
            <Search size={17} color={colors.textMuted} />
            <TextInput
              value={query}
              onChangeText={setQuery}
              placeholder={t('manual.searchPlaceholder')}
              placeholderTextColor={colors.textMuted}
              style={[
                styles.searchInput,
                typography.body,
                { color: colors.textPrimary, outlineStyle: 'none' } as never,
              ]}
            />
            {query.length > 0 && (
              <Pressable
                accessibilityRole="button"
                onPress={() => setQuery('')}
                style={styles.clearBtn}
              >
                <X size={16} color={colors.textMuted} />
              </Pressable>
            )}
          </View>

          {trimmedQuery.length > 0 ? (
            searchMatches.length === 0 ? (
              <Card>
                <Text
                  style={[
                    typography.body,
                    { color: colors.textSecondary, textAlign: 'center', paddingVertical: 12 },
                  ]}
                >
                  {t('manual.noResults')}
                </Text>
              </Card>
            ) : (
              <View style={{ gap: spacing.sm }}>
                {searchMatches.map(({ chapter, item }) => (
                  <Pressable
                    key={`${chapter.id}-${item.heading}`}
                    accessibilityRole="button"
                    onPress={() => setSelectedChapterId(chapter.id)}
                    style={({ pressed }) => [
                      styles.searchResultCard,
                      {
                        backgroundColor: colors.surface,
                        borderColor: colors.border,
                        borderRadius: radius.card,
                        opacity: pressed ? 0.85 : 1,
                      },
                    ]}
                  >
                    <Text style={[typography.caption, { color: colors.primary, fontWeight: '700' }]}>
                      {chapter.title}
                    </Text>
                    <Text
                      style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '600' }]}
                    >
                      {item.heading}
                    </Text>
                    <Text
                      numberOfLines={2}
                      style={[typography.caption, { color: colors.textSecondary }]}
                    >
                      {item.body}
                    </Text>
                  </Pressable>
                ))}
              </View>
            )
          ) : (
            <Card style={styles.chapterListCard}>
              {chapters.map((chapter, idx) => (
                <Pressable
                  key={chapter.id}
                  accessibilityRole="button"
                  onPress={() => setSelectedChapterId(chapter.id)}
                  style={({ pressed }) => [
                    styles.chapterRow,
                    idx > 0 && { borderTopWidth: 1, borderTopColor: colors.border },
                    { opacity: pressed ? 0.8 : 1 },
                  ]}
                >
                  <View
                    style={[
                      styles.iconWrap,
                      {
                        backgroundColor: colors.secondaryBackground,
                        borderRadius: radius.input,
                      },
                    ]}
                  >
                    <ChapterIcon name={chapter.icon} color={colors.primary} size={19} />
                  </View>
                  <View style={{ flex: 1, gap: 2 }}>
                    <Text
                      style={[typography.bodyLarge, { color: colors.textPrimary, fontWeight: '600' }]}
                    >
                      {chapter.title}
                    </Text>
                    <Text
                      numberOfLines={2}
                      style={[typography.caption, { color: colors.textMuted }]}
                    >
                      {chapter.summary}
                    </Text>
                  </View>
                  <View style={styles.rowRight}>
                    <Text style={[typography.caption, { color: colors.textMuted }]}>
                      {t('manual.topicCount', { count: chapter.items.length })}
                    </Text>
                    <ChevronRight size={18} color={colors.textMuted} />
                  </View>
                </Pressable>
              ))}
            </Card>
          )}
        </>
      ) : (
        <>
          {/* LEVEL 2: FULL-SCREEN CHAPTER READING VIEW */}
          {selectedChapter.items.map((item) => (
            <Card key={item.heading} style={{ gap: spacing.sm }}>
              <Text
                style={[typography.heading3, { color: colors.textPrimary, fontWeight: '700' }]}
              >
                {item.heading}
              </Text>
              <Text style={[typography.body, { color: colors.textSecondary, lineHeight: 22 }]}>
                {item.body}
              </Text>

              {item.steps && item.steps.length > 0 && (
                <View style={{ gap: 8, paddingTop: 2 }}>
                  {item.steps.map((step, idx) => (
                    <View key={step} style={styles.stepRow}>
                      <View
                        style={[
                          styles.stepBadge,
                          {
                            backgroundColor: colors.secondaryBackground,
                            borderRadius: radius.full,
                          },
                        ]}
                      >
                        <Text
                          style={[
                            typography.caption,
                            { color: colors.primary, fontWeight: '700' },
                          ]}
                        >
                          {idx + 1}
                        </Text>
                      </View>
                      <Text
                        style={[
                          typography.body,
                          { color: colors.textSecondary, flex: 1, lineHeight: 22 },
                        ]}
                      >
                        {step}
                      </Text>
                    </View>
                  ))}
                </View>
              )}

              {item.tip && (
                <View
                  style={[
                    styles.calloutBox,
                    {
                      backgroundColor: 'rgba(56, 217, 169, 0.10)',
                      borderColor: colors.accent,
                      borderRadius: radius.input,
                    },
                  ]}
                >
                  <Lightbulb size={16} color={colors.accent} style={{ marginTop: 2 }} />
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textPrimary, flex: 1, lineHeight: 20 },
                    ]}
                  >
                    {item.tip}
                  </Text>
                </View>
              )}

              {item.warning && (
                <View
                  style={[
                    styles.calloutBox,
                    {
                      backgroundColor: 'rgba(255, 180, 84, 0.12)',
                      borderColor: colors.warning,
                      borderRadius: radius.input,
                    },
                  ]}
                >
                  <AlertTriangle size={16} color={colors.warning} style={{ marginTop: 2 }} />
                  <Text
                    style={[
                      typography.caption,
                      { color: colors.textPrimary, flex: 1, lineHeight: 20 },
                    ]}
                  >
                    {item.warning}
                  </Text>
                </View>
              )}
            </Card>
          ))}

          {/* PREVIOUS / NEXT CHAPTER NAVIGATION */}
          <View style={[styles.pagerRow, { gap: spacing.sm }]}>
            {prevChapter ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelectedChapterId(prevChapter.id)}
                style={[
                  styles.pagerBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.button,
                  },
                ]}
              >
                <ChevronLeft size={16} color={colors.primary} />
                <View style={{ flex: 1 }}>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {t('manual.previous')}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}
                  >
                    {prevChapter.title}
                  </Text>
                </View>
              </Pressable>
            ) : (
              <View style={{ flex: 1 }} />
            )}

            {nextChapter ? (
              <Pressable
                accessibilityRole="button"
                onPress={() => setSelectedChapterId(nextChapter.id)}
                style={[
                  styles.pagerBtn,
                  {
                    backgroundColor: colors.surface,
                    borderColor: colors.border,
                    borderRadius: radius.button,
                  },
                ]}
              >
                <View style={{ flex: 1, alignItems: 'flex-end' }}>
                  <Text style={[typography.caption, { color: colors.textMuted }]}>
                    {t('manual.next')}
                  </Text>
                  <Text
                    numberOfLines={1}
                    style={[typography.caption, { color: colors.textPrimary, fontWeight: '600' }]}
                  >
                    {nextChapter.title}
                  </Text>
                </View>
                <ChevronRight size={16} color={colors.primary} />
              </Pressable>
            ) : (
              <View style={{ flex: 1 }} />
            )}
          </View>
        </>
      )}
    </ScreenContainer>
  );
}

const styles = StyleSheet.create({
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
  },
  backBtn: {
    alignItems: 'center',
    justifyContent: 'center',
    borderWidth: 1,
  },
  searchBar: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 14,
    borderWidth: 1,
    minHeight: 46,
  },
  searchInput: {
    flex: 1,
    paddingVertical: 10,
  },
  clearBtn: {
    padding: 4,
  },
  chapterListCard: {
    padding: 0,
    gap: 0,
    overflow: 'hidden',
  },
  chapterRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 12,
    paddingHorizontal: 14,
    paddingVertical: 14,
  },
  iconWrap: {
    width: 40,
    height: 40,
    alignItems: 'center',
    justifyContent: 'center',
  },
  rowRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  searchResultCard: {
    padding: 14,
    borderWidth: 1,
    gap: 4,
  },
  stepRow: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
  },
  stepBadge: {
    width: 22,
    height: 22,
    alignItems: 'center',
    justifyContent: 'center',
    marginTop: 1,
  },
  calloutBox: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 10,
    padding: 12,
    borderWidth: 1,
  },
  pagerRow: {
    flexDirection: 'row',
    alignItems: 'stretch',
    marginTop: 4,
  },
  pagerBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 8,
    paddingHorizontal: 12,
    paddingVertical: 10,
    borderWidth: 1,
  },
});
