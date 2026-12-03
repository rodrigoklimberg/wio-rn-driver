import React from 'react';
import { View, Text, StyleSheet, StatusBar } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import { COLORS } from '../styles/colors';
import { FONT_SIZE, FONT_FAMILY } from '../styles/typography';
import { SPACING } from '../styles/spacing';
import { NotificationsIcon } from '../components/icons';

export default function AlertsScreen() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <View style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <View style={[styles.header, { paddingTop: insets.top + SPACING.smallMedium }]}>
        <Text style={styles.title}>{t('alerts.title')}</Text>
      </View>
      <View style={styles.empty}>
        <NotificationsIcon size={56} color={COLORS.text.muted} />
        <Text style={styles.emptyTitle}>{t('alerts.emptyTitle')}</Text>
        <Text style={styles.emptyText}>
          {t('alerts.emptyText')}
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  header: {
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.medium,
    paddingVertical: SPACING.smallMedium,
  },
  title: {
    fontSize: FONT_SIZE.large,
    fontFamily: FONT_FAMILY.workSansBlack,
    color: COLORS.primary.main,
    letterSpacing: -0.5,
  },
  empty: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingHorizontal: SPACING.large,
    gap: SPACING.small,
  },
  emptyTitle: {
    fontSize: FONT_SIZE.large,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
    marginTop: SPACING.medium,
  },
  emptyText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },
});
