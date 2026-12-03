import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  Modal,
  TextInput,
  StyleSheet,
  Linking,
  ActivityIndicator,
  LayoutAnimation,
  Platform,
  StatusBar,
  UIManager,
  KeyboardAvoidingView,
} from 'react-native';
import {
  useRoute,
  useNavigation,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { Map, Camera, ViewAnnotation, type CameraRef } from '@maplibre/maplibre-react-native';
import Pdf from 'react-native-pdf';
import LinearGradient from 'react-native-linear-gradient';
import { format } from 'date-fns';
import { es } from 'date-fns/locale';
import { useTranslation } from 'react-i18next';

import { useTripDetail } from '../features/trips/api/get-trip-detail';
import {
  useStartTrip,
  useCancelTrip,
} from '../features/trips/api/update-trip-state';
import { useCreateDecaCustom } from '../features/trips/api/create-deca-custom';
import { useDeca } from '../features/trips/api/use-deca';
import { useOnlineStatus } from '../hooks/use-online-status';
import { getCurrentPosition } from '../lib/geolocation';
import { tokenStorage } from '../lib/storage';
import { env } from '../config/env';
import { COLORS } from '../styles/colors';
import { SPACING, RADIUS } from '../styles/spacing';
import { FONT_SIZE, FONT_FAMILY } from '../styles/typography';
import {
  ArrowBackIcon,
  TruckIcon,
  LocationOnIcon,
  NavigationIcon,
  CallIcon,
  ExpandMoreIcon,
  DescriptionIcon,
  NoteAddIcon,
  PdfIcon,
  InfoIcon,
  CloseIcon,
  CheckCircleIcon,
  MapIcon,
  CancelCircleIcon,
} from '../components/icons';
import type { RootStackParamList } from '../navigation/types';
import type { AttachmentItem } from '../features/trips/types';

if (
  Platform.OS === 'android' &&
  UIManager.setLayoutAnimationEnabledExperimental
) {
  UIManager.setLayoutAnimationEnabledExperimental(true);
}

const STATE_COLORS: Record<string, { bg: string; text: string }> = {
  assigned: { bg: 'rgba(0,49,120,0.1)', text: COLORS.primary.main },
  on_trip: { bg: 'rgba(27,109,36,0.1)', text: COLORS.success.text },
  completed: { bg: 'rgba(27,109,36,0.1)', text: COLORS.success.text },
  cancelled: { bg: 'rgba(147,0,10,0.1)', text: COLORS.error.main },
};

export default function TripDetailScreen() {
  const { t } = useTranslation();
  const route = useRoute<RouteProp<RootStackParamList, 'TripDetail'>>();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { id } = route.params;

  const { data: trip, isLoading, isError, refetch } = useTripDetail(id);
  const startMutation = useStartTrip();
  const cancelMutation = useCancelTrip();
  const createDecaMutation = useCreateDecaCustom();
  const isOnline = useOnlineStatus();
  const { status: decaStatus, url: decaResolvedUrl } = useDeca(trip?.deca_qr_url, id);

  const [manifestOpen, setManifestOpen] = useState(false);
  const [cancelConfirmOpen, setCancelConfirmOpen] = useState(false);
  const [createDecaOpen, setCreateDecaOpen] = useState(false);
  const [selectedAttachment, setSelectedAttachment] =
    useState<AttachmentItem | null>(null);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);
  const [isGettingGps, setIsGettingGps] = useState(false);

  const [decaPreviewOpen, setDecaPreviewOpen] = useState(false);
  const [decaOrigin, setDecaOrigin] = useState('');
  const [decaDestination, setDecaDestination] = useState('');
  const [decaWeight, setDecaWeight] = useState('');

  const cameraRef = useRef<CameraRef>(null);

  const showToast = useCallback(
    (message: string, type: 'success' | 'error') => {
      setToast({ message, type });
      setTimeout(() => setToast(null), 3000);
    },
    [],
  );

  // ── Handlers ──────────────────────────────────────────────────────────

  const handleStart = useCallback(async () => {
    if (!trip) return;
    setIsGettingGps(true);
    try {
      const coords = await getCurrentPosition();
      await startMutation.mutateAsync({
        tripId: String(trip.id),
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      });
      showToast(t('tripDetail.toastTripStarted'), 'success');
    } catch {
      showToast(t('tripDetail.toastTripStartError'), 'error');
    } finally {
      setIsGettingGps(false);
    }
  }, [trip, startMutation, showToast, t]);

  const handleCancel = useCallback(() => setCancelConfirmOpen(true), []);

  const confirmCancel = useCallback(async () => {
    if (!trip) return;
    try {
      await cancelMutation.mutateAsync({ tripId: String(trip.id) });
      setCancelConfirmOpen(false);
      showToast(t('tripDetail.toastTripCancelled'), 'success');
      navigation.goBack();
    } catch {
      showToast(t('tripDetail.toastTripCancelError'), 'error');
    }
  }, [trip, cancelMutation, navigation, showToast, t]);

  const handleComplete = useCallback(() => {
    if (!trip) return;
    navigation.navigate('Delivery', { id: String(trip.id) });
  }, [trip, navigation]);

  const handleOpenDeca = useCallback(() => {
    if (decaStatus !== 'ready' || !decaResolvedUrl) return;
    setDecaPreviewOpen(true);
  }, [decaStatus, decaResolvedUrl]);

  const handleOpenInMaps = useCallback(
    (lat: number, lng: number, label?: string) => {
      const webUrl = `https://www.google.com/maps/dir/?api=1&destination=${lat},${lng}`;
      if (Platform.OS === 'android') {
        Linking.openURL(`google.navigation:q=${lat},${lng}`).catch(() =>
          Linking.openURL(webUrl),
        );
      } else {
        Linking.openURL(
          `comgooglemaps://?daddr=${lat},${lng}&directionsmode=driving`,
        ).catch(() =>
          Linking.openURL(
            `maps://app?daddr=${lat},${lng}&q=${encodeURIComponent(label ?? '')}`,
          ).catch(() => Linking.openURL(webUrl)),
        );
      }
    },
    [],
  );

  const handleCall = useCallback(() => {
    Linking.openURL('tel:').catch(() =>
      showToast(t('tripDetail.toastPhoneError'), 'error'),
    );
  }, [showToast, t]);

  const handleCreateDeca = useCallback(async () => {
    if (!trip?.order_id) return;
    try {
      await createDecaMutation.mutateAsync({
        orderId: trip.order_id,
        origin: decaOrigin,
        destination: decaDestination,
        weight: parseFloat(decaWeight) || 0,
      });
      setCreateDecaOpen(false);
      setDecaOrigin('');
      setDecaDestination('');
      setDecaWeight('');
      showToast(t('tripDetail.toastDecaCreated'), 'success');
      refetch();
    } catch {
      showToast(t('tripDetail.toastDecaError'), 'error');
    }
  }, [
    trip,
    decaOrigin,
    decaDestination,
    decaWeight,
    createDecaMutation,
    showToast,
    refetch,
    t,
  ]);

  const toggleManifest = useCallback(() => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setManifestOpen(prev => !prev);
  }, []);

  // ── Derived ───────────────────────────────────────────────────────────

  const originCoords = trip?.origin_trip_location?.coordinates;
  const destCoords = trip?.destination_trip_location?.coordinates;

  useEffect(() => {
    if (cameraRef.current && originCoords && destCoords) {
      setTimeout(() => {
        const west = Math.min(originCoords[1], destCoords[1]);
        const south = Math.min(originCoords[0], destCoords[0]);
        const east = Math.max(originCoords[1], destCoords[1]);
        const north = Math.max(originCoords[0], destCoords[0]);
        cameraRef.current?.fitBounds(
          [west, south, east, north],
          { padding: { top: 40, right: 40, bottom: 40, left: 40 } },
        );
      }, 200);
    }
  }, [originCoords, destCoords]);

  const tripDate = trip?.trip_date
    ? format(new Date(trip.trip_date), 'dd MMM yyyy', { locale: es })
    : null;
  const vehicleName = trip?.vehicle_name?.split('/').pop()?.trim();
  const canStart = trip?.state === 'assigned' && isOnline;
  const canComplete = trip?.state === 'on_trip';
  const canCreateDeca =
    trip?.deca_extra_trips_enabled && trip?.state === 'on_trip';
  const hasAttachments = (trip?.attachments?.length ?? 0) > 0;
  const stateColor = STATE_COLORS[trip?.state ?? ''] ?? STATE_COLORS.assigned;

  // ── Loading / Error ───────────────────────────────────────────────────

  if (isLoading) {
    return (
      <View style={[styles.centered, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />
        <ActivityIndicator size="large" color={COLORS.primary.main} />
      </View>
    );
  }

  if (isError || !trip) {
    return (
      <View style={[styles.centered, { paddingTop: insets.top }]}>
        <StatusBar barStyle="dark-content" />
        <Text style={styles.errorText}>{t('tripDetail.errorLoadTrip')}</Text>
        <TouchableOpacity
          onPress={() => {
            refetch();
          }}
          style={styles.retryBtn}>
          <Text style={styles.retryText}>{t('common.retry')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const origin = trip.origin_trip_location;
  const destination = trip.destination_trip_location;
  const showBottomBar = trip.state === 'assigned' || trip.state === 'on_trip';

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* ── HEADER ──────────────────────────────────────────────────── */}
      <View style={[styles.header, { paddingTop: insets.top + SPACING.small }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.headerBtn}>
          <ArrowBackIcon size={22} color={COLORS.primary.main} />
        </TouchableOpacity>

        <Text style={styles.headerTitle} numberOfLines={1}>
          {t('tripDetail.headerTitle')}
        </Text>

        <View style={styles.headerRight}>
          {canCreateDeca && (
            <TouchableOpacity
              onPress={() => setCreateDecaOpen(true)}
              hitSlop={{ top: 8, bottom: 8, left: 8, right: 8 }}
              style={styles.headerBtn}>
              <NoteAddIcon size={22} color={COLORS.primary.main} />
            </TouchableOpacity>
          )}
          {decaStatus === 'ready' && decaResolvedUrl ? (
            <TouchableOpacity
              onPress={handleOpenDeca}
              style={styles.decaBtn}>
              <PdfIcon size={22} color={COLORS.primary.main} />
              <Text style={[styles.decaBtnText, { color: COLORS.primary.main }]}>
                DECA
              </Text>
            </TouchableOpacity>
          ) : null}
        </View>
      </View>

      {/* ── SCROLL CONTENT ──────────────────────────────────────────── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{
          paddingBottom: showBottomBar ? 160 : SPACING.large,
        }}
        showsVerticalScrollIndicator={false}>
        {/* Trip info bar */}
        <View style={styles.tripInfoBar}>
          <View
            style={[styles.stateBadge, { backgroundColor: stateColor.bg }]}>
            <Text style={[styles.stateBadgeText, { color: stateColor.text }]}>
              {t(`tripStatesUpper.${trip.state}`, { defaultValue: trip.state_label ?? trip.state })}
            </Text>
          </View>
          <View style={styles.tripInfoMiddle}>
            <View style={styles.tripInfoLeft}>
              <Text style={styles.tripName} numberOfLines={1}>
                {trip.name}
              </Text>
              {tripDate && (
                <Text style={styles.tripInfoMeta}>
                  {tripDate}
                  {trip.loading_time ? ` · ${trip.loading_time}` : ''}
                </Text>
              )}
            </View>
            {vehicleName && (
              <View style={styles.vehicleCard}>
                <View style={styles.vehicleCardTop}>
                  <TruckIcon size={12} color={COLORS.text.secondary} />
                  <Text style={styles.vehicleLabel}>{t('tripDetail.vehicleLabel')}</Text>
                </View>
                <Text style={styles.vehiclePlate}>{vehicleName}</Text>
              </View>
            )}
          </View>
        </View>

        {/* Map */}
        <View style={styles.mapContainer}>
          {originCoords && destCoords ? (
            <Map
              mapStyle="https://tiles.openfreemap.org/styles/liberty"
              style={styles.map}
              dragPan={false}
              touchZoom={false}
              doubleTapZoom={false}
              touchRotate={false}
              touchPitch={false}
              attribution={false}
              logo={false}
              compass={false}>
              <Camera
                ref={cameraRef}
                initialViewState={{
                  bounds: [
                    Math.min(originCoords[1], destCoords[1]),
                    Math.min(originCoords[0], destCoords[0]),
                    Math.max(originCoords[1], destCoords[1]),
                    Math.max(originCoords[0], destCoords[0]),
                  ],
                  padding: { top: 40, right: 40, bottom: 40, left: 40 },
                }}
              />
              <ViewAnnotation
                id="origin"
                lngLat={[originCoords[1], originCoords[0]]}
                anchor="center">
                <View
                  style={[
                    styles.marker,
                    { backgroundColor: COLORS.primary.main },
                  ]}
                />
              </ViewAnnotation>
              <ViewAnnotation
                id="destination"
                lngLat={[destCoords[1], destCoords[0]]}
                anchor="center">
                <View
                  style={[
                    styles.marker,
                    { backgroundColor: COLORS.success.text },
                  ]}
                />
              </ViewAnnotation>
            </Map>
          ) : (
            <View style={styles.mapPlaceholder}>
              <MapIcon size={32} color={COLORS.text.muted} />
              <Text style={styles.mapPlaceholderText}>
                {t('tripDetail.noCoordinates')}
              </Text>
            </View>
          )}
        </View>

        {/* Navigation buttons */}
        {(originCoords || destCoords) && (
          <View style={styles.navButtonsRow}>
            {originCoords && (
              <TouchableOpacity
                style={styles.navButton}
                onPress={() =>
                  handleOpenInMaps(
                    originCoords[0],
                    originCoords[1],
                    origin?.name ?? t('common.origin'),
                  )
                }>
                <NavigationIcon size={16} color={COLORS.primary.main} />
                <Text style={styles.navButtonText}>{t('tripDetail.navToOrigin')}</Text>
              </TouchableOpacity>
            )}
            {destCoords && (
              <TouchableOpacity
                style={styles.navButton}
                onPress={() =>
                  handleOpenInMaps(
                    destCoords[0],
                    destCoords[1],
                    destination?.name ?? t('common.destination'),
                  )
                }>
                <NavigationIcon size={16} color={COLORS.primary.main} />
                <Text style={styles.navButtonText}>{t('tripDetail.navToDestination')}</Text>
              </TouchableOpacity>
            )}
          </View>
        )}

        {/* Origin card */}
        {origin && (
          <View style={styles.locationCard}>
            <View
              style={[
                styles.locationHeaderBar,
                { backgroundColor: 'rgba(0,49,120,0.06)' },
              ]}>
              <Text
                style={[
                  styles.locationTitle,
                  { color: COLORS.primary.main },
                ]}>
                {t('tripDetail.pickupOrigin')}
              </Text>
              <TruckIcon size={20} color={COLORS.primary.main} />
            </View>
            <View style={styles.locationBody}>
              <Text style={styles.locationName}>{origin.name ?? '—'}</Text>
              {(origin.street || origin.city) && (
                <Text style={styles.locationAddress}>
                  {[origin.street, origin.street2, origin.city]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              )}
              {origin.contact_person && (
                <Text style={styles.locationContact}>
                  {t('tripDetail.contact', { name: origin.contact_person })}
                </Text>
              )}
              {origin.mobile && (
                <TouchableOpacity
                  onPress={() => Linking.openURL(`tel:${origin.mobile}`)}>
                  <Text style={styles.locationPhone}>{origin.mobile}</Text>
                </TouchableOpacity>
              )}
              {origin.pickup_window && (
                <Text style={styles.locationWindow}>
                  {t('tripDetail.window', { window: origin.pickup_window })}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Destination card */}
        {destination && (
          <View style={styles.locationCard}>
            <View
              style={[
                styles.locationHeaderBar,
                { backgroundColor: 'rgba(27,109,36,0.06)' },
              ]}>
              <Text
                style={[
                  styles.locationTitle,
                  { color: COLORS.success.text },
                ]}>
                {t('tripDetail.deliveryDestination')}
              </Text>
              <LocationOnIcon size={20} color={COLORS.success.text} />
            </View>
            <View style={styles.locationBody}>
              <Text style={styles.locationName}>
                {destination.name ?? '—'}
              </Text>
              {(destination.street || destination.city) && (
                <Text style={styles.locationAddress}>
                  {[destination.street, destination.street2, destination.city]
                    .filter(Boolean)
                    .join(', ')}
                </Text>
              )}
              {destination.contact_person && (
                <Text style={styles.locationContact}>
                  {t('tripDetail.contact', { name: destination.contact_person })}
                </Text>
              )}
              {destination.mobile && (
                <TouchableOpacity
                  onPress={() =>
                    Linking.openURL(`tel:${destination.mobile}`)
                  }>
                  <Text style={styles.locationPhone}>
                    {destination.mobile}
                  </Text>
                </TouchableOpacity>
              )}
              {destination.delivery_window && (
                <Text style={styles.locationWindow}>
                  {t('tripDetail.window', { window: destination.delivery_window })}
                </Text>
              )}
            </View>
          </View>
        )}

        {/* Notes */}
        {(trip.notes || trip.order_notes) && (
          <View style={styles.notesCard}>
            <View style={styles.notesHeader}>
              <InfoIcon size={18} color={COLORS.text.secondary} />
              <Text style={styles.notesTitle}>{t('tripDetail.notes')}</Text>
            </View>
            {trip.notes ? (
              <Text style={styles.notesText}>{trip.notes}</Text>
            ) : null}
            {trip.order_notes ? (
              <Text style={styles.notesText}>{trip.order_notes}</Text>
            ) : null}
          </View>
        )}

        {/* Manifest (collapsible) */}
        <TouchableOpacity
          style={styles.manifestHeader}
          onPress={toggleManifest}
          activeOpacity={0.7}>
          <View style={styles.manifestHeaderLeft}>
            <DescriptionIcon size={20} color={COLORS.text.primary} />
            <Text style={styles.manifestTitle}>{t('tripDetail.manifestTitle')}</Text>
          </View>
          <View
            style={
              manifestOpen
                ? { transform: [{ rotate: '180deg' }] }
                : undefined
            }>
            <ExpandMoreIcon size={24} color={COLORS.text.secondary} />
          </View>
        </TouchableOpacity>

        {manifestOpen && (
          <View style={styles.manifestContent}>
            {trip.order_name ? (
              <View style={styles.manifestRow}>
                <Text style={styles.manifestLabel}>{t('tripDetail.orderLabel')}</Text>
                <Text style={styles.manifestValue}>{trip.order_name}</Text>
              </View>
            ) : null}
            {trip.order_weight_in_origin != null && (
              <View style={styles.manifestRow}>
                <Text style={styles.manifestLabel}>{t('tripDetail.weightLabel')}</Text>
                <Text style={styles.manifestValue}>
                  {trip.order_weight_in_origin} kg
                </Text>
              </View>
            )}
            {trip.order_material ? (
              <View style={styles.manifestRow}>
                <Text style={styles.manifestLabel}>{t('tripDetail.materialLabel')}</Text>
                <Text style={styles.manifestValue}>
                  {trip.order_material}
                </Text>
              </View>
            ) : null}

            <Text style={styles.manifestSubtitle}>{t('tripDetail.attachmentsTitle')}</Text>
            {hasAttachments ? (
              trip.attachments!.map(att => (
                <TouchableOpacity
                  key={att.id}
                  style={styles.attachmentRow}
                  onPress={() => setSelectedAttachment(att)}>
                  <PdfIcon size={18} color={COLORS.primary.main} />
                  <Text style={styles.attachmentName} numberOfLines={1}>
                    {att.name}
                  </Text>
                </TouchableOpacity>
              ))
            ) : (
              <Text style={styles.manifestEmpty}>
                {t('tripDetail.noAttachments')}
              </Text>
            )}
          </View>
        )}

        {/* Call office */}
        <View style={styles.callCard}>
          <View style={styles.callCardContent}>
            <View style={styles.callIconCircle}>
              <CallIcon size={20} color={COLORS.white} />
            </View>
            <View style={styles.callTextGroup}>
              <Text style={styles.callTitle}>{t('tripDetail.needHelp')}</Text>
              <Text style={styles.callSubtitle}>{t('tripDetail.callOffice')}</Text>
            </View>
            <TouchableOpacity
              style={styles.callButtonOutline}
              onPress={handleCall}>
              <Text style={styles.callButtonOutlineText}>{t('common.call')}</Text>
            </TouchableOpacity>
          </View>
        </View>
      </ScrollView>

      {/* ── BOTTOM ACTION BAR ───────────────────────────────────────── */}
      {showBottomBar && (
        <View
          style={[
            styles.bottomBar,
            { paddingBottom: insets.bottom + SPACING.small },
          ]}>
          <TouchableOpacity
            style={styles.cancelBtn}
            onPress={handleCancel}
            disabled={cancelMutation.isPending}
            activeOpacity={0.7}>
            <CancelCircleIcon size={24} color={COLORS.error.main} />
            <Text style={styles.cancelBtnText}>
              {cancelMutation.isPending ? t('tripDetail.cancellingUpper') : t('tripDetail.cancelUpper')}
            </Text>
          </TouchableOpacity>

          {canStart && (
            <TouchableOpacity
              style={[
                styles.actionBtn,
                (isGettingGps || startMutation.isPending) &&
                  styles.actionBtnDisabled,
              ]}
              onPress={handleStart}
              disabled={isGettingGps || startMutation.isPending || !isOnline}
              activeOpacity={0.8}>
              {isGettingGps || startMutation.isPending ? (
                <ActivityIndicator size="small" color={COLORS.white} />
              ) : (
                <>
                  <TruckIcon size={24} color={COLORS.white} />
                  <Text style={styles.actionBtnText}>{t('tripDetail.startTrip')}</Text>
                </>
              )}
            </TouchableOpacity>
          )}

          {canComplete && (
            <TouchableOpacity
              style={styles.completeBtn}
              onPress={handleComplete}
              activeOpacity={0.8}>
              <CheckCircleIcon size={24} color={COLORS.white} />
              <Text style={styles.actionBtnText}>{t('tripDetail.complete')}</Text>
            </TouchableOpacity>
          )}
        </View>
      )}

      {/* ── CANCEL CONFIRMATION MODAL ───────────────────────────────── */}
      <Modal visible={cancelConfirmOpen} transparent animationType="fade">
        <View style={styles.modalOverlay}>
          <View style={styles.modalCard}>
            <Text style={styles.modalTitle}>{t('tripDetail.cancelTrip')}</Text>
            <Text style={styles.modalMessage}>
              {t('tripDetail.cancelConfirmMessage')}
            </Text>
            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={() => setCancelConfirmOpen(false)}>
                <Text style={styles.modalSecondaryText}>{t('common.back')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.modalDangerBtn}
                onPress={confirmCancel}
                disabled={cancelMutation.isPending}>
                <Text style={styles.modalDangerText}>
                  {cancelMutation.isPending ? t('tripDetail.cancelling') : t('tripDetail.yesCancel')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </Modal>

      {/* ── CREATE DECA MODAL ───────────────────────────────────────── */}
      <Modal visible={createDecaOpen} transparent animationType="slide">
        <KeyboardAvoidingView
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
          style={styles.modalOverlay}>
          <View style={[styles.modalCard, styles.modalCardWide]}>
            <Text style={styles.modalTitle}>{t('tripDetail.createDeca')}</Text>

            <Text style={styles.inputLabel}>{t('tripDetail.decaOriginLabel')}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t('tripDetail.decaOriginPlaceholder')}
              value={decaOrigin}
              onChangeText={setDecaOrigin}
              placeholderTextColor={COLORS.text.muted}
            />

            <Text style={styles.inputLabel}>{t('tripDetail.decaDestLabel')}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder={t('tripDetail.decaDestPlaceholder')}
              value={decaDestination}
              onChangeText={setDecaDestination}
              placeholderTextColor={COLORS.text.muted}
            />

            <Text style={styles.inputLabel}>{t('tripDetail.decaWeightLabel')}</Text>
            <TextInput
              style={styles.modalInput}
              placeholder="0.00"
              value={decaWeight}
              onChangeText={setDecaWeight}
              keyboardType="decimal-pad"
              placeholderTextColor={COLORS.text.muted}
            />

            {createDecaMutation.isError && (
              <Text style={styles.modalError}>
                {t('tripDetail.decaCreateError')}
              </Text>
            )}

            <View style={styles.modalActions}>
              <TouchableOpacity
                style={styles.modalSecondaryBtn}
                onPress={() => {
                  setCreateDecaOpen(false);
                  createDecaMutation.reset();
                }}>
                <Text style={styles.modalSecondaryText}>{t('common.back')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                onPress={handleCreateDeca}
                disabled={
                  createDecaMutation.isPending ||
                  !decaOrigin ||
                  !decaDestination
                }
                activeOpacity={0.8}>
                <LinearGradient
                  colors={[COLORS.primary.main, COLORS.primary.dark]}
                  start={{ x: 0, y: 0 }}
                  end={{ x: 1, y: 0 }}
                  style={[
                    styles.modalPrimaryBtn,
                    (!decaOrigin || !decaDestination) &&
                      styles.actionBtnDisabled,
                  ]}>
                  {createDecaMutation.isPending ? (
                    <ActivityIndicator size="small" color={COLORS.white} />
                  ) : (
                    <Text style={styles.modalPrimaryText}>{t('common.create')}</Text>
                  )}
                </LinearGradient>
              </TouchableOpacity>
            </View>
          </View>
        </KeyboardAvoidingView>
      </Modal>

      {/* ── ATTACHMENT PREVIEW MODAL ────────────────────────────────── */}
      <Modal
        visible={selectedAttachment !== null}
        transparent
        animationType="fade">
        <View style={styles.attachPreviewOverlay}>
          <View
            style={[
              styles.attachPreviewHeader,
              { paddingTop: insets.top + SPACING.small },
            ]}>
            <Text style={styles.attachPreviewName} numberOfLines={1}>
              {selectedAttachment?.name}
            </Text>
            <TouchableOpacity
              onPress={() => setSelectedAttachment(null)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <CloseIcon size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
          <View style={styles.attachPreviewBody}>
            {selectedAttachment && (
              <Pdf
                source={{
                  uri: `${env.apiBaseUrl}/attachment/download/${selectedAttachment.id}`,
                  headers: {
                    Authorization: `Bearer ${tokenStorage.get() ?? ''}`,
                  },
                  cache: true,
                }}
                trustAllCerts={false}
                style={styles.pdfView}
                onError={(error) => {
                  console.warn('PDF load error:', error);
                }}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* ── DECA PREVIEW MODAL ─────────────────────────────────────── */}
      <Modal
        visible={decaPreviewOpen}
        transparent
        animationType="fade">
        <View style={styles.attachPreviewOverlay}>
          <View
            style={[
              styles.attachPreviewHeader,
              { paddingTop: insets.top + SPACING.small },
            ]}>
            <Text style={styles.attachPreviewName} numberOfLines={1}>
              DECA
            </Text>
            <TouchableOpacity
              onPress={() => setDecaPreviewOpen(false)}
              hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}>
              <CloseIcon size={24} color={COLORS.white} />
            </TouchableOpacity>
          </View>
          <View style={styles.attachPreviewBody}>
            {decaResolvedUrl && (
              <Pdf
                source={{
                  uri: decaResolvedUrl,
                  ...(decaResolvedUrl.startsWith(env.apiBaseUrl) && {
                    headers: {
                      Authorization: `Bearer ${tokenStorage.get() ?? ''}`,
                    },
                  }),
                  cache: true,
                }}
                trustAllCerts={false}
                style={styles.pdfView}
                onError={(error) => {
                  console.warn('PDF load error:', error);
                }}
              />
            )}
          </View>
        </View>
      </Modal>

      {/* ── TOAST ───────────────────────────────────────────────────── */}
      {toast && (
        <View
          style={[
            styles.toast,
            { top: insets.top + 60 },
            toast.type === 'error' ? styles.toastError : styles.toastSuccess,
          ]}>
          <Text style={styles.toastText}>{toast.message}</Text>
        </View>
      )}
    </View>
  );
}

// ── Styles ────────────────────────────────────────────────────────────────

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: COLORS.surface,
  },
  centered: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surface,
  },
  errorText: {
    fontSize: FONT_SIZE.regular,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.secondary,
    marginBottom: SPACING.medium,
  },
  retryBtn: {
    paddingHorizontal: SPACING.mediumLarge,
    paddingVertical: SPACING.small,
    borderRadius: RADIUS.medium,
    backgroundColor: COLORS.primary.main,
  },
  retryText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.white,
  },

  // Header
  header: {
    flexDirection: 'row',
    alignItems: 'center',
    backgroundColor: COLORS.white,
    paddingHorizontal: SPACING.medium,
    paddingBottom: SPACING.smallMedium,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  headerBtn: {
    padding: SPACING.xSmall,
  },
  headerTitle: {
    flex: 1,
    fontSize: FONT_SIZE.regular,
    fontFamily: FONT_FAMILY.workSansBlack,
    color: COLORS.primary.main,
    letterSpacing: -0.3,
    marginLeft: SPACING.small,
  },
  headerRight: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.small,
  },
  decaBtn: {
    alignItems: 'center',
    paddingHorizontal: SPACING.small,
    gap: 2,
  },
  decaBtnText: {
    fontSize: 9,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.primary.main,
    letterSpacing: 0.3,
  },

  // Scroll
  scroll: {
    flex: 1,
  },

  // Trip info bar
  tripInfoBar: {
    paddingHorizontal: SPACING.medium,
    paddingVertical: SPACING.smallMedium,
    gap: 2,
  },
  stateBadge: {
    alignSelf: 'flex-start',
    paddingHorizontal: SPACING.small,
    paddingVertical: 3,
    borderRadius: RADIUS.small,
  },
  stateBadgeText: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.workSansBold,
    letterSpacing: 0.5,
  },
  tripInfoMiddle: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  tripInfoLeft: {
    flex: 1,
    gap: 2,
    marginRight: SPACING.small,
  },
  tripName: {
    fontSize: FONT_SIZE.xLarge,
    fontFamily: FONT_FAMILY.workSansExtraBold,
    color: COLORS.primary.main,
  },
  tripInfoMeta: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.secondary,
  },
  vehicleCard: {
    backgroundColor: COLORS.white,
    borderWidth: 1,
    borderColor: COLORS.divider,
    borderLeftWidth: 3,
    borderLeftColor: COLORS.primary.main,
    borderRadius: RADIUS.medium,
    paddingHorizontal: SPACING.smallMedium,
    paddingVertical: SPACING.xSmall,
  },
  vehicleCardTop: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  vehicleLabel: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.secondary,
    letterSpacing: 0.3,
  },
  vehiclePlate: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interSemiBold,
    color: COLORS.text.primary,
    marginTop: 2,
  },

  // Map
  mapContainer: {
    marginHorizontal: SPACING.medium,
    marginTop: SPACING.smallMedium,
    borderRadius: RADIUS.large,
    overflow: 'hidden',
    backgroundColor: COLORS.white,
    elevation: 2,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 4,
  },
  map: {
    height: 160,
  },
  mapPlaceholder: {
    height: 160,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.surfaceRaised,
    gap: SPACING.small,
  },
  mapPlaceholderText: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.muted,
  },
  marker: {
    width: 18,
    height: 18,
    borderRadius: 9,
    borderWidth: 3,
    borderColor: COLORS.white,
    elevation: 3,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.3,
    shadowRadius: 2,
  },

  // Navigation buttons
  navButtonsRow: {
    flexDirection: 'row',
    paddingHorizontal: SPACING.medium,
    marginTop: SPACING.smallMedium,
    gap: SPACING.small,
  },
  navButton: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: COLORS.white,
    paddingVertical: SPACING.smallMedium,
    borderRadius: RADIUS.medium,
    borderWidth: 1,
    borderColor: COLORS.primary.main,
    gap: SPACING.xSmall,
  },
  navButtonText: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.primary.main,
    letterSpacing: 0.3,
  },

  // Location cards
  locationCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.medium,
    marginTop: SPACING.smallMedium,
    borderRadius: RADIUS.large,
    overflow: 'hidden',
    elevation: 1,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  locationHeaderBar: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.medium,
    paddingVertical: SPACING.smallMedium,
  },
  locationTitle: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.workSansBold,
    letterSpacing: 0.5,
  },
  locationBody: {
    padding: SPACING.medium,
    paddingTop: SPACING.smallMedium,
    gap: SPACING.xSmall,
  },
  locationName: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
  },
  locationAddress: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.secondary,
  },
  locationContact: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.secondary,
    marginTop: SPACING.xSmall,
  },
  locationPhone: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.primary.main,
    textDecorationLine: 'underline',
  },
  locationWindow: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.muted,
  },

  // Notes
  notesCard: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.medium,
    marginTop: SPACING.smallMedium,
    borderRadius: RADIUS.large,
    padding: SPACING.medium,
    gap: SPACING.small,
    elevation: 1,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  notesHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.small,
  },
  notesTitle: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
  },
  notesText: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.secondary,
    lineHeight: 18,
  },

  // Manifest
  manifestHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    backgroundColor: COLORS.surfaceRaised,
    marginHorizontal: SPACING.medium,
    marginTop: SPACING.smallMedium,
    borderRadius: RADIUS.large,
    padding: SPACING.medium,
    elevation: 1,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  manifestHeaderLeft: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.small,
  },
  manifestTitle: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
  },
  manifestContent: {
    backgroundColor: COLORS.white,
    marginHorizontal: SPACING.medium,
    marginTop: 1,
    borderBottomLeftRadius: RADIUS.large,
    borderBottomRightRadius: RADIUS.large,
    padding: SPACING.medium,
    gap: SPACING.small,
    elevation: 1,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  manifestRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingVertical: SPACING.xSmall,
    borderBottomWidth: 1,
    borderBottomColor: COLORS.divider,
  },
  manifestLabel: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.secondary,
  },
  manifestValue: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interSemiBold,
    color: COLORS.text.primary,
    textAlign: 'right',
  },
  manifestSubtitle: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.secondary,
    letterSpacing: 0.3,
    marginTop: SPACING.small,
  },
  attachmentRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.small,
    paddingVertical: SPACING.xSmall,
  },
  attachmentName: {
    flex: 1,
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.primary.main,
  },
  manifestEmpty: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.muted,
    fontStyle: 'italic',
  },

  // Call office
  callCard: {
    backgroundColor: 'rgba(0,49,120,0.04)',
    marginHorizontal: SPACING.medium,
    marginTop: SPACING.smallMedium,
    borderRadius: RADIUS.large,
    padding: SPACING.medium,
    borderWidth: 1,
    borderColor: COLORS.primary.main,
    elevation: 1,
    shadowColor: COLORS.shadow,
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 1,
    shadowRadius: 2,
  },
  callCardContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.smallMedium,
  },
  callIconCircle: {
    width: 40,
    height: 40,
    borderRadius: 20,
    backgroundColor: COLORS.primary.main,
    alignItems: 'center',
    justifyContent: 'center',
  },
  callTextGroup: {
    flex: 1,
  },
  callTitle: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
  },
  callSubtitle: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.secondary,
    marginTop: 2,
  },
  callButtonOutline: {
    paddingHorizontal: SPACING.mediumLarge,
    paddingVertical: SPACING.small,
    borderRadius: RADIUS.medium,
    borderWidth: 1.5,
    borderColor: COLORS.primary.main,
  },
  callButtonOutlineText: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.primary.main,
  },

  // Bottom bar
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    flexDirection: 'row',
    paddingHorizontal: SPACING.medium,
    paddingTop: SPACING.smallMedium,
    gap: SPACING.smallMedium,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 8,
  },
  cancelBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.smallMedium,
    borderRadius: RADIUS.large,
    backgroundColor: COLORS.surfaceRaised,
    gap: SPACING.xSmall,
  },
  cancelBtnText: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.error.main,
    letterSpacing: 0.5,
  },
  actionBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.smallMedium,
    borderRadius: RADIUS.large,
    backgroundColor: COLORS.primary.main,
    gap: SPACING.xSmall,
  },
  completeBtn: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    paddingVertical: SPACING.smallMedium,
    borderRadius: RADIUS.large,
    backgroundColor: COLORS.success.text,
    gap: SPACING.xSmall,
  },
  actionBtnDisabled: {
    opacity: 0.5,
  },
  actionBtnText: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.white,
    letterSpacing: 0.5,
  },

  // Modals shared
  modalOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.large,
  },
  modalCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.large,
    padding: SPACING.mediumLarge,
    width: '100%',
    maxWidth: 400,
    gap: SPACING.smallMedium,
  },
  modalCardWide: {
    maxWidth: 440,
  },
  modalTitle: {
    fontSize: FONT_SIZE.large,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
  },
  modalMessage: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.secondary,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    justifyContent: 'flex-end',
    gap: SPACING.smallMedium,
    marginTop: SPACING.small,
  },
  modalSecondaryBtn: {
    paddingHorizontal: SPACING.mediumLarge,
    paddingVertical: SPACING.small,
    borderRadius: RADIUS.medium,
    borderWidth: 1,
    borderColor: COLORS.divider,
  },
  modalSecondaryText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.secondary,
  },
  modalDangerBtn: {
    paddingHorizontal: SPACING.mediumLarge,
    paddingVertical: SPACING.small,
    borderRadius: RADIUS.medium,
    backgroundColor: COLORS.error.main,
  },
  modalDangerText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.white,
  },
  modalPrimaryBtn: {
    paddingHorizontal: SPACING.mediumLarge,
    paddingVertical: SPACING.small,
    borderRadius: RADIUS.medium,
  },
  modalPrimaryText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.white,
  },
  inputLabel: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interSemiBold,
    color: COLORS.text.secondary,
    marginTop: SPACING.xSmall,
  },
  modalInput: {
    borderWidth: 1,
    borderColor: COLORS.divider,
    borderRadius: RADIUS.medium,
    paddingHorizontal: SPACING.smallMedium,
    paddingVertical: SPACING.small,
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.primary,
    backgroundColor: COLORS.surfaceRaised,
  },
  modalError: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.error.main,
  },

  // Attachment preview
  attachPreviewOverlay: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.9)',
  },
  attachPreviewHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    paddingHorizontal: SPACING.medium,
    paddingBottom: SPACING.smallMedium,
  },
  attachPreviewName: {
    flex: 1,
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.white,
    marginRight: SPACING.medium,
  },
  attachPreviewBody: {
    flex: 1,
  },
  webview: {
    flex: 1,
    backgroundColor: 'transparent',
  },
  webviewLoading: {
    position: 'absolute',
    top: 0,
    left: 0,
    right: 0,
    bottom: 0,
    alignItems: 'center',
    justifyContent: 'center',
    backgroundColor: 'rgba(0,0,0,0.5)',
  },
  pdfView: {
    flex: 1,
    backgroundColor: '#333',
  },

  // Toast
  toast: {
    position: 'absolute',
    left: SPACING.medium,
    right: SPACING.medium,
    paddingHorizontal: SPACING.medium,
    paddingVertical: SPACING.smallMedium,
    borderRadius: RADIUS.medium,
    elevation: 6,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.15,
    shadowRadius: 6,
    zIndex: 100,
  },
  toastSuccess: {
    backgroundColor: COLORS.success.text,
  },
  toastError: {
    backgroundColor: COLORS.error.main,
  },
  toastText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.white,
    textAlign: 'center',
  },
});
