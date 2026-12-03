import React, { useState, useMemo } from 'react';
import {
  View,
  Text,
  StyleSheet,
  ScrollView,
  Pressable,
  Modal,
  ActivityIndicator,
  RefreshControl,
  StatusBar,
} from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import LinearGradient from 'react-native-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useAuthStore } from '../stores/auth-store';
import { useMyTrips } from '../features/trips/api/get-my-trips';
import { formatLoadingTime } from '../lib/format-loading-time';
import type { Trip } from '../features/trips/types';
import type { RootStackParamList } from '../navigation/types';
import { COLORS } from '../styles/colors';
import { SPACING, RADIUS } from '../styles/spacing';
import { FONT_SIZE, FONT_FAMILY } from '../styles/typography';
import {
  TruckIcon,
  RadioButtonCheckedIcon,
  LocationOnIcon,
  MapIcon,
  SettingsIcon,
  LogoutIcon,
  ErrorOutlineIcon,
  ChevronRightIcon,
  ArrowForwardIcon,
} from '../components/icons';

export default function HomeScreen() {
  const { t } = useTranslation();
  const { driver, clearAuth } = useAuthStore();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const { data, isLoading, isError, error, refetch } = useMyTrips();

  const trips = useMemo(() => data?.trips ?? [], [data?.trips]);

  const currentTrip = useMemo(
    () =>
      trips.find((tr) => tr.state === 'on_trip') ??
      trips.find((tr) => tr.state === 'assigned'),
    [trips],
  );

  const upcomingTrips = useMemo(
    () =>
      trips.filter(
        (tr) =>
          tr !== currentTrip &&
          (tr.state === 'assigned' || tr.state === 'on_trip'),
      ),
    [trips, currentTrip],
  );

  const stats = useMemo(
    () => ({
      active: trips.filter(
        (tr) => tr.state === 'assigned' || tr.state === 'on_trip',
      ).length,
      onTrip: trips.filter((tr) => tr.state === 'on_trip').length,
    }),
    [trips],
  );

  const [menuOpen, setMenuOpen] = useState(false);
  const [logoutConfirmOpen, setLogoutConfirmOpen] = useState(false);

  const driverInitials =
    driver?.name
      ?.split(' ')
      .map((n) => n[0])
      .join('')
      .slice(0, 2)
      .toUpperCase() ?? 'DR';

  const handleLogout = () => {
    setMenuOpen(false);
    setLogoutConfirmOpen(true);
  };

  const confirmLogout = () => {
    setLogoutConfirmOpen(false);
    clearAuth();
  };

  const insets = useSafeAreaInsets();

  return (
    <View style={styles.safe}>
      <StatusBar barStyle="dark-content" />

      {/* ── Header ── */}
      <View style={[styles.header, { paddingTop: insets.top + SPACING.smallMedium }]}>
        <Text style={styles.headerTitle}>{t('home.title')}</Text>
        <Pressable
          style={styles.avatar}
          onPress={() => setMenuOpen(true)}
          hitSlop={8}>
          <Text style={styles.avatarText}>{driverInitials}</Text>
        </Pressable>
      </View>

      {/* ── Menu dropdown (Modal) ── */}
      <Modal
        visible={menuOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setMenuOpen(false)}>
        <Pressable
          style={styles.menuOverlay}
          onPress={() => setMenuOpen(false)}>
          <View
            style={[
              styles.menuCard,
              { top: insets.top + 48, right: SPACING.medium },
            ]}>
            <Pressable
              style={styles.menuItem}
              onPress={() => setMenuOpen(false)}>
              <SettingsIcon size={18} color={COLORS.text.muted} />
              <Text style={styles.menuItemText}>{t('home.preferences')}</Text>
            </Pressable>
            <View style={styles.menuDivider} />
            <Pressable style={styles.menuItem} onPress={handleLogout}>
              <LogoutIcon size={18} color={COLORS.logout} />
              <Text style={[styles.menuItemText, { color: COLORS.logout }]}>
                {t('home.logout')}
              </Text>
            </Pressable>
          </View>
        </Pressable>
      </Modal>

      {/* ── Logout confirmation modal ── */}
      <Modal
        visible={logoutConfirmOpen}
        transparent
        animationType="fade"
        onRequestClose={() => setLogoutConfirmOpen(false)}>
        <Pressable
          style={styles.logoutOverlay}
          onPress={() => setLogoutConfirmOpen(false)}>
          <View
            style={styles.logoutCard}
            onStartShouldSetResponder={() => true}>
            <View style={styles.logoutIconCircle}>
              <LogoutIcon size={28} color={COLORS.logout} />
            </View>
            <Text style={styles.logoutTitle}>{t('home.logoutTitle')}</Text>
            <Text style={styles.logoutDesc}>
              {t('home.logoutDesc')}
            </Text>
            <View style={styles.logoutActions}>
              <Pressable
                style={styles.logoutCancel}
                onPress={() => setLogoutConfirmOpen(false)}>
                <Text style={styles.logoutCancelText}>{t('common.cancel')}</Text>
              </Pressable>
              <Pressable style={styles.logoutConfirm} onPress={confirmLogout}>
                <Text style={styles.logoutConfirmText}>{t('home.logoutConfirm')}</Text>
              </Pressable>
            </View>
          </View>
        </Pressable>
      </Modal>

      {/* ── Content ── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={styles.scrollContent}
        refreshControl={
          <RefreshControl
            refreshing={isLoading && !!data}
            onRefresh={() => { refetch().catch(() => {}); }}
            tintColor={COLORS.primary.main}
          />
        }>
        {/* Stats */}
        <View style={styles.statsRow}>
          <StatCard
            label={t('home.statOnRoute')}
            value={String(stats.onTrip)}
            color={COLORS.success.text}
          />
          <StatCard
            label={t('home.statActive')}
            value={String(stats.active)}
            color={COLORS.primary.main}
          />
        </View>

        {/* Loading */}
        {isLoading && !data && (
          <View style={styles.center}>
            <ActivityIndicator size="large" color={COLORS.primary.main} />
          </View>
        )}

        {/* Error */}
        {isError && (
          <View style={styles.errorBox}>
            <ErrorOutlineIcon size={16} color={COLORS.error.main} />
            <Text style={styles.errorText}>
              {error instanceof Error
                ? error.message
                : t('home.errorLoadTrips')}
            </Text>
          </View>
        )}

        {/* Current Trip */}
        {currentTrip && (
          <View>
            <Text style={styles.sectionTitle}>{t('home.currentTrip')}</Text>
            <CurrentTripCard
              trip={currentTrip}
              onPress={() =>
                navigation.navigate('TripDetail', {
                  id: String(currentTrip.id),
                })
              }
            />
          </View>
        )}

        {/* Empty */}
        {!isLoading && !isError && trips.length === 0 && (
          <View style={styles.emptyState}>
            <TruckIcon size={56} color={COLORS.text.muted} />
            <Text style={styles.emptyTitle}>{t('home.emptyTitle')}</Text>
            <Text style={styles.emptyText}>
              {t('home.emptyText')}
            </Text>
          </View>
        )}

        {/* Upcoming Trips */}
        {upcomingTrips.length > 0 && (
          <View style={styles.upcomingSection}>
            <Text style={styles.sectionTitle}>{t('home.upcomingTrips')}</Text>
            <View style={styles.upcomingList}>
              {upcomingTrips.map((trip, i) => (
                <UpcomingTripRow
                  key={trip.id}
                  trip={trip}
                  showBorder={i > 0}
                  onPress={() =>
                    navigation.navigate('TripDetail', {
                      id: String(trip.id),
                    })
                  }
                />
              ))}
            </View>
          </View>
        )}
      </ScrollView>
    </View>
  );
}

/* ── Local components (same pattern as the web's StatCard) ── */

function StatCard({
  label,
  value,
  color,
}: Readonly<{
  label: string;
  value: string;
  color: string;
}>) {
  return (
    <View style={styles.statCard}>
      <Text style={styles.statLabel}>{label}</Text>
      <Text style={[styles.statValue, { color }]}>{value}</Text>
    </View>
  );
}

function CurrentTripCard({
  trip,
  onPress,
}: Readonly<{
  trip: Trip;
  onPress: () => void;
}>) {
  const { t } = useTranslation();
  const dateStr = trip.trip_date
    ? new Date(trip.trip_date).toLocaleDateString('es-ES')
    : null;
  const timeStr = formatLoadingTime(trip.loading_time);

  return (
    <View style={styles.tripCard}>
      <View style={styles.tripCardInner}>
        {/* Header row */}
        <View style={styles.tripHeader}>
          <View style={styles.tripHeaderLeft}>
            <View style={styles.badge}>
              <Text style={styles.badgeText}>
                {t(`tripStates.${trip.state}`)}
              </Text>
            </View>
            <Text style={styles.tripName}>{trip.name}</Text>
          </View>
          {(dateStr || timeStr) && (
            <Text style={styles.tripDate}>
              {dateStr}
              {timeStr ? ` · ${timeStr}` : ''}
            </Text>
          )}
        </View>

        {/* Route */}
        <View style={styles.route}>
          {/* Origin */}
          <View style={styles.routeRow}>
            <View style={styles.routeIconCol}>
              <RadioButtonCheckedIcon
                size={16}
                color={COLORS.primary.main}
              />
              <View style={styles.routeLine} />
            </View>
            <View style={styles.routeTextCol}>
              <Text style={styles.routeLabel}>{t('home.originLabel')}</Text>
              <Text style={styles.routePlace}>
                {trip.origin_location_name || t('home.originUnspecified')}
              </Text>
            </View>
          </View>
          {/* Destination */}
          <View style={styles.routeRow}>
            <View style={styles.routeIconCol}>
              <LocationOnIcon size={16} color={COLORS.success.text} />
            </View>
            <View style={styles.routeTextCol}>
              <Text style={styles.routeLabel}>{t('home.destinationLabel')}</Text>
              <Text style={styles.routePlace}>
                {trip.destination_location_name ||
                  t('home.destinationUnspecified')}
              </Text>
            </View>
          </View>
        </View>

        {/* Action button */}
        <Pressable onPress={onPress}>
          {({ pressed }) => (
            <LinearGradient
              colors={[COLORS.primary.main, COLORS.primary.dark]}
              start={{ x: 0, y: 0 }}
              end={{ x: 1, y: 1 }}
              style={[
                styles.detailsButton,
                pressed && styles.detailsButtonPressed,
              ]}>
              <MapIcon size={16} color={COLORS.white} />
              <Text style={styles.detailsButtonText}>{t('home.viewDetails')}</Text>
            </LinearGradient>
          )}
        </Pressable>
      </View>
    </View>
  );
}

function UpcomingTripRow({
  trip,
  showBorder,
  onPress,
}: Readonly<{
  trip: Trip;
  showBorder: boolean;
  onPress: () => void;
}>) {
  const { t } = useTranslation();
  const dayStr = trip.trip_date
    ? new Date(trip.trip_date).toLocaleDateString('es-ES', {
        weekday: 'short',
      })
    : '--';
  const timeStr = formatLoadingTime(trip.loading_time) ?? '--:--';

  return (
    <Pressable
      style={[styles.upcomingRow, showBorder && styles.upcomingRowBorder]}
      onPress={onPress}>
      <View style={styles.upcomingLeft}>
        <View style={styles.upcomingDateCol}>
          <Text style={styles.upcomingDay}>{dayStr}</Text>
          <Text style={styles.upcomingTime}>{timeStr}</Text>
        </View>
        <View style={styles.upcomingRouteCol}>
          <Text style={styles.upcomingOrigin} numberOfLines={1}>
            {trip.origin_location_name || t('common.origin')}
          </Text>
          <View style={styles.upcomingDestRow}>
            <ArrowForwardIcon size={12} color={COLORS.text.primary} />
            <Text style={styles.upcomingDest} numberOfLines={1}>
              {trip.destination_location_name || t('common.destination')}
            </Text>
          </View>
        </View>
      </View>
      <ChevronRightIcon size={20} color={COLORS.primary.main} />
    </Pressable>
  );
}

/* ── Styles ── */

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  scroll: { flex: 1 },
  scrollContent: { padding: SPACING.medium, gap: SPACING.medium },

  // Header
  header: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.medium,
    paddingVertical: SPACING.smallMedium,
  },
  headerTitle: {
    fontSize: FONT_SIZE.large,
    fontFamily: FONT_FAMILY.workSansBlack,
    color: COLORS.primary.main,
    letterSpacing: -0.5,
  },
  avatar: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.primary.main,
    borderWidth: 2,
    borderColor: COLORS.primary.main,
    alignItems: 'center',
    justifyContent: 'center',
  },
  avatarText: {
    color: COLORS.white,
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interBold,
  },

  // Menu dropdown
  menuOverlay: { flex: 1 },
  menuCard: {
    position: 'absolute',
    width: 192,
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.large,
    overflow: 'hidden',
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 0.15,
    shadowRadius: 12,
    borderWidth: 1,
    borderColor: COLORS.menuBorder,
  },
  menuItem: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.smallMedium,
    paddingHorizontal: SPACING.medium,
    paddingVertical: SPACING.smallMedium,
  },
  menuItemText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.primary,
  },
  menuDivider: { height: 1, backgroundColor: COLORS.surface },

  // Logout modal
  logoutOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.35)',
    justifyContent: 'flex-end',
    padding: SPACING.medium,
  },
  logoutCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.large + 4,
    paddingHorizontal: SPACING.large,
    paddingTop: 28,
    paddingBottom: SPACING.large,
    alignItems: 'center',
    gap: SPACING.smallMedium,
  },
  logoutIconCircle: {
    width: 56,
    height: 56,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.error.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutTitle: {
    fontSize: FONT_SIZE.large,
    fontFamily: FONT_FAMILY.workSansBlack,
    color: COLORS.text.primary,
  },
  logoutDesc: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.secondary,
    textAlign: 'center',
    lineHeight: 20,
  },
  logoutActions: {
    flexDirection: 'row',
    gap: SPACING.smallMedium,
    marginTop: SPACING.small,
    width: '100%',
  },
  logoutCancel: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.large,
    backgroundColor: COLORS.surface,
    alignItems: 'center',
    justifyContent: 'center',
  },
  logoutCancelText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
    letterSpacing: 0.3,
  },
  logoutConfirm: {
    flex: 1,
    height: 48,
    borderRadius: RADIUS.large,
    backgroundColor: COLORS.logout,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 2,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  logoutConfirmText: {
    color: COLORS.white,
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    letterSpacing: 0.3,
  },

  // Stats
  statsRow: { flexDirection: 'row', gap: SPACING.smallMedium },
  statCard: {
    flex: 1,
    padding: SPACING.smallMedium,
    borderRadius: RADIUS.medium,
    backgroundColor: COLORS.statBg,
  },
  statLabel: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.muted,
    letterSpacing: 0.5,
  },
  statValue: {
    fontSize: 18,
    fontFamily: FONT_FAMILY.workSansBlack,
  },

  // Loading / Error
  center: { paddingVertical: 48, alignItems: 'center' },
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.small,
    padding: SPACING.medium,
    borderRadius: RADIUS.large,
    backgroundColor: COLORS.error.light,
  },
  errorText: {
    flex: 1,
    color: COLORS.error.main,
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interMedium,
  },

  // Section header
  sectionTitle: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interBold,
    color: COLORS.text.secondary,
    letterSpacing: 1.5,
    marginBottom: SPACING.small,
  },

  // Current trip card
  tripCard: {
    borderRadius: RADIUS.large,
    overflow: 'hidden',
    backgroundColor: COLORS.white,
    borderLeftWidth: 4,
    borderLeftColor: COLORS.primary.main,
    elevation: 2,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 4 },
    shadowOpacity: 1,
    shadowRadius: 8,
  },
  tripCardInner: {
    padding: SPACING.smallMedium,
    gap: SPACING.smallMedium,
  },
  tripHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tripHeaderLeft: { flexDirection: 'row', alignItems: 'center', gap: 8 },
  badge: {
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: RADIUS.small,
    backgroundColor: COLORS.warning.bg,
  },
  badgeText: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interBold,
    color: COLORS.warning.text,
    textTransform: 'uppercase',
  },
  tripName: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.secondary,
  },
  tripDate: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.muted,
  },

  // Route
  route: { gap: SPACING.small },
  routeRow: { flexDirection: 'row', gap: SPACING.smallMedium },
  routeIconCol: { alignItems: 'center', paddingTop: 2 },
  routeLine: {
    width: 1,
    height: 24,
    marginVertical: 4,
    backgroundColor: COLORS.menuBorder,
  },
  routeTextCol: { flex: 1 },
  routeLabel: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.muted,
    letterSpacing: 0.5,
  },
  routePlace: {
    fontSize: FONT_SIZE.regular,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
    lineHeight: 22,
  },

  // Details button
  detailsButton: {
    height: 48,
    borderRadius: RADIUS.medium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.small,
    elevation: 3,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
  },
  detailsButtonPressed: { transform: [{ scale: 0.98 }] },
  detailsButtonText: {
    color: COLORS.white,
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansExtraBold,
    letterSpacing: 0.5,
  },

  // Empty state
  emptyState: {
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: 64,
    gap: SPACING.small,
  },
  emptyTitle: {
    fontSize: 18,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
    marginTop: SPACING.medium,
  },
  emptyText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.secondary,
  },

  // Upcoming trips
  upcomingSection: { paddingBottom: SPACING.large },
  upcomingList: {
    borderRadius: RADIUS.large,
    overflow: 'hidden',
    backgroundColor: COLORS.surfaceRaised,
  },
  upcomingRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.smallMedium,
    paddingVertical: SPACING.smallMedium,
  },
  upcomingRowBorder: { borderTopWidth: 1, borderTopColor: COLORS.menuBorder },
  upcomingLeft: { flexDirection: 'row', alignItems: 'center', gap: SPACING.medium, flex: 1 },
  upcomingDateCol: { minWidth: 50, alignItems: 'center' },
  upcomingDay: {
    fontSize: 9,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.muted,
    textTransform: 'uppercase',
  },
  upcomingTime: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
  },
  upcomingRouteCol: { flex: 1 },
  upcomingOrigin: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.muted,
    marginBottom: 2,
  },
  upcomingDestRow: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  upcomingDest: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
    flex: 1,
  },
});
