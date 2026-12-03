import React, { useState, useRef, useCallback, useEffect } from 'react';
import {
  View,
  Text,
  ScrollView,
  TouchableOpacity,
  TextInput,
  Image,
  StyleSheet,
  ActivityIndicator,
  Platform,
  StatusBar,
  PermissionsAndroid,
  Linking,
} from 'react-native';
import {
  useRoute,
  useNavigation,
  type RouteProp,
} from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { launchCamera, launchImageLibrary } from 'react-native-image-picker';
import { launchScanner } from 'react-native-document-scanner';
import Svg, { Rect as SvgRect } from 'react-native-svg';
import { useTranslation } from 'react-i18next';

import { useTripDetail } from '../features/trips/api/get-trip-detail';
import { useCompleteTrip } from '../features/trips/api/update-trip-state';
import { getCurrentPosition } from '../lib/geolocation';
import SignaturePad, { type SignaturePadRef } from '../components/SignaturePad';
import {
  ArrowBackIcon,
  TruckIcon,
  PhotoCameraIcon,
  AddPhotoIcon,
  ImageAddIcon,
  VerifiedUserIcon,
  TaskAltIcon,
  CloseIcon,
} from '../components/icons';
import { COLORS } from '../styles/colors';
import { SPACING, RADIUS } from '../styles/spacing';
import { FONT_SIZE, FONT_FAMILY } from '../styles/typography';
import type { RootStackParamList } from '../navigation/types';

export default function DeliveryScreen() {
  const { t } = useTranslation();
  const route = useRoute<RouteProp<RootStackParamList, 'Delivery'>>();
  const navigation =
    useNavigation<NativeStackNavigationProp<RootStackParamList>>();
  const insets = useSafeAreaInsets();
  const { id } = route.params;

  const { data: trip, isLoading, isError } = useTripDetail(id);
  const completeMutation = useCompleteTrip();

  const signatureRef = useRef<SignaturePadRef>(null);
  const [hasSignature, setHasSignature] = useState(false);

  const [receiverName, setReceiverName] = useState('');
  const [deliveryPhoto, setDeliveryPhoto] = useState<string | null>(null);
  const [additionalPhotos, setAdditionalPhotos] = useState<string[]>([]);
  const [verified, setVerified] = useState(false);

  const [isGettingGps, setIsGettingGps] = useState(false);
  const [toast, setToast] = useState<{
    message: string;
    type: 'success' | 'error';
  } | null>(null);

  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(null), 3000);
    return () => clearTimeout(timer);
  }, [toast]);

  // ── Camera ──────────────────────────────────────────────────────────

  const requestCameraPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS !== 'android') return true;
    const granted = await PermissionsAndroid.request(
      PermissionsAndroid.PERMISSIONS.CAMERA,
    );
    if (granted === PermissionsAndroid.RESULTS.GRANTED) return true;
    if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      setToast({ message: t('delivery.toastCameraPermission'), type: 'error' });
      Linking.openSettings();
    } else {
      setToast({ message: t('delivery.toastCameraPermission'), type: 'error' });
    }
    return false;
  }, [t]);

  const openCamera = useCallback(
    async (onResult: (base64Uri: string) => void) => {
      const hasPermission = await requestCameraPermission();
      if (!hasPermission) return;

      launchCamera(
        {
          mediaType: 'photo',
          cameraType: 'back',
          quality: 0.8 as const,
          includeBase64: true,
          maxWidth: 1200,
          maxHeight: 1200,
        },
        response => {
          if (response.didCancel) return;
          if (response.errorCode) {
            setToast({ message: t('delivery.toastCameraError'), type: 'error' });
            return;
          }
          if (!response.assets?.[0]?.base64) return;
          const asset = response.assets[0];
          const mimeType = asset.type ?? 'image/jpeg';
          onResult(`data:${mimeType};base64,${asset.base64}`);
        },
      );
    },
    [requestCameraPermission, t],
  );

  const handleMainPhoto = useCallback(() => {
    openCamera(base64 => setDeliveryPhoto(base64));
  }, [openCamera]);

  const handleAdditionalPhoto = useCallback(() => {
    openCamera(base64 =>
      setAdditionalPhotos(prev => [...prev, base64]),
    );
  }, [openCamera]);

  const requestGalleryPermission = useCallback(async (): Promise<boolean> => {
    if (Platform.OS !== 'android') return true;
    const permission =
      Number(Platform.Version) >= 33
        ? PermissionsAndroid.PERMISSIONS.READ_MEDIA_IMAGES
        : PermissionsAndroid.PERMISSIONS.READ_EXTERNAL_STORAGE;
    const granted = await PermissionsAndroid.request(permission);
    if (granted === PermissionsAndroid.RESULTS.GRANTED) return true;
    if (granted === PermissionsAndroid.RESULTS.NEVER_ASK_AGAIN) {
      setToast({ message: t('delivery.toastGalleryPermission'), type: 'error' });
      Linking.openSettings();
    } else {
      setToast({ message: t('delivery.toastGalleryPermission'), type: 'error' });
    }
    return false;
  }, [t]);

  const handlePickFromGallery = useCallback(async () => {
    const hasPermission = await requestGalleryPermission();
    if (!hasPermission) return;

    launchImageLibrary(
      {
        mediaType: 'photo',
        selectionLimit: 0,
        quality: 0.8 as const,
        includeBase64: true,
        maxWidth: 1200,
        maxHeight: 1200,
      },
      response => {
        if (response.didCancel) return;
        if (response.errorCode) {
          if (response.errorCode === 'permission') {
            setToast({ message: t('delivery.toastGalleryPermission'), type: 'error' });
          }
          return;
        }
        if (!response.assets) return;
        const uris = response.assets
          .filter(a => a.base64)
          .map(a => `data:${a.type ?? 'image/jpeg'};base64,${a.base64}`);
        if (uris.length > 0) {
          setAdditionalPhotos(prev => [...prev, ...uris]);
        }
      },
    );
  }, [requestGalleryPermission, t]);

  const handleScanDocument = useCallback(async () => {
    try {
      const result = await launchScanner({
        quality: 0.8,
        includeBase64: true,
        maxWidth: 1200,
        maxHeight: 1200,
      });
      if (result.didCancel || result.error || !result.images) return;
      const uris = result.images
        .filter((img: { base64?: string }) => img.base64)
        .map((img: { base64?: string; type?: string }) =>
          `data:${img.type ?? 'image/jpeg'};base64,${img.base64}`,
        );
      if (uris.length > 0) {
        if (!deliveryPhoto) {
          setDeliveryPhoto(uris[0]);
          if (uris.length > 1) {
            setAdditionalPhotos(prev => [...prev, ...uris.slice(1)]);
          }
        } else {
          setAdditionalPhotos(prev => [...prev, ...uris]);
        }
      }
    } catch {
      setToast({ message: t('delivery.toastScanError'), type: 'error' });
    }
  }, [deliveryPhoto, t]);

  const removeMainPhoto = useCallback(() => setDeliveryPhoto(null), []);

  const removeAdditionalPhoto = useCallback((index: number) => {
    setAdditionalPhotos(prev => prev.filter((_, i) => i !== index));
  }, []);

  // ── Signature ───────────────────────────────────────────────────────

  const clearSignature = useCallback(() => {
    signatureRef.current?.clear();
    setHasSignature(false);
  }, []);

  // ── Submit ──────────────────────────────────────────────────────────

  const signatureValid = !hasSignature || receiverName.trim().length > 0;
  const canConfirm =
    verified && signatureValid && !completeMutation.isPending && !isGettingGps;

  const handleConfirm = useCallback(async () => {
    if (!id) return;

    setIsGettingGps(true);
    const coords = await getCurrentPosition();
    setIsGettingGps(false);

    const signature = hasSignature
      ? signatureRef.current?.toBase64() ?? undefined
      : undefined;

    const allPhotos = [deliveryPhoto, ...additionalPhotos].filter(
      (p): p is string => Boolean(p),
    );

    completeMutation.mutate(
      {
        tripId: id,
        delivery_pictures: allPhotos.length > 0 ? allPhotos : undefined,
        signature: signature || undefined,
        signature_name: receiverName.trim() || undefined,
        latitude: coords?.latitude,
        longitude: coords?.longitude,
      },
      {
        onSuccess: () => {
          setToast({
            message: t('delivery.toastSuccess'),
            type: 'success',
          });
          setTimeout(() => navigation.popToTop(), 1500);
        },
        onError: () =>
          setToast({
            message: t('delivery.toastError'),
            type: 'error',
          }),
      },
    );
  }, [
    id,
    hasSignature,
    deliveryPhoto,
    additionalPhotos,
    receiverName,
    completeMutation,
    navigation,
    t,
  ]);

  // ── Loading / Error ─────────────────────────────────────────────────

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
        <Text style={styles.errorText}>{t('delivery.errorLoadTrip')}</Text>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          style={styles.retryBtn}>
          <Text style={styles.retryBtnText}>{t('common.back')}</Text>
        </TouchableOpacity>
      </View>
    );
  }

  const dest = trip.destination_trip_location;

  return (
    <View style={styles.container}>
      <StatusBar barStyle="dark-content" />

      {/* ── HEADER ──────────────────────────────────────────────── */}
      <View style={[styles.header, { paddingTop: insets.top + SPACING.small }]}>
        <TouchableOpacity
          onPress={() => navigation.goBack()}
          hitSlop={{ top: 12, bottom: 12, left: 12, right: 12 }}
          style={styles.headerBackBtn}>
          <ArrowBackIcon size={22} color={COLORS.primary.main} />
        </TouchableOpacity>
        <View>
          <View style={styles.headerTripRow}>
            <TruckIcon size={12} color={COLORS.primary.main} />
            <Text style={styles.headerTripName}>{trip.name}</Text>
          </View>
          <Text style={styles.headerTitle}>{t('delivery.headerTitle')}</Text>
        </View>
      </View>

      {/* ── SCROLL CONTENT ──────────────────────────────────────── */}
      <ScrollView
        style={styles.scroll}
        contentContainerStyle={{ paddingBottom: 140 }}
        keyboardShouldPersistTaps="handled"
        showsVerticalScrollIndicator={false}>
        <View style={styles.content}>
          {/* Destino */}
          {dest?.name && (
            <View style={styles.destRow}>
              <Text style={styles.destName}>{dest.name}</Text>
              {dest.city && (
                <Text style={styles.destCity}> · {dest.city}</Text>
              )}
            </View>
          )}

          {/* ── FIRMA DIGITAL ───────────────────────────────────── */}
          <View style={styles.signatureCard}>
            <View style={styles.signatureHeaderRow}>
              <View>
                <Text style={styles.sectionTitle}>{t('delivery.signatureTitle')}</Text>
                <Text style={styles.sectionSubtitle}>
                  {t('delivery.signatureHint')}
                </Text>
              </View>
              {hasSignature && (
                <TouchableOpacity onPress={clearSignature}>
                  <Text style={styles.clearBtn}>{t('common.clear')}</Text>
                </TouchableOpacity>
              )}
            </View>

            <SignaturePad
              ref={signatureRef}
              height={160}
              strokeColor={COLORS.primary.main}
              onBegin={() => setHasSignature(true)}
            />

            {/* Nombre del receptor */}
            <View style={styles.receiverSection}>
              <Text style={styles.receiverLabel}>{t('delivery.receiverLabel')}</Text>
              <TextInput
                style={styles.receiverInput}
                placeholder={t('delivery.receiverPlaceholder')}
                placeholderTextColor={COLORS.text.muted}
                value={receiverName}
                onChangeText={setReceiverName}
              />
            </View>
          </View>

          {/* ── COMPROBANTE FÍSICO ──────────────────────────────── */}
          <View style={styles.photoCard}>
            <Text style={styles.sectionTitle}>{t('delivery.proofTitle')}</Text>
            <Text style={styles.sectionSubtitle}>
              {t('delivery.proofSubtitle')}
            </Text>

            {/* Scan CMR button */}
            <View style={styles.scanBtnWrapper}>
              <Svg style={StyleSheet.absoluteFill}>
                <SvgRect
                  x={1}
                  y={1}
                  width="99%"
                  height="99%"
                  rx={RADIUS.large}
                  ry={RADIUS.large}
                  fill="none"
                  stroke={COLORS.primary.main}
                  strokeWidth={2}
                  strokeDasharray="6,4"
                />
              </Svg>
              <TouchableOpacity
                style={styles.scanBtnInner}
                onPress={handleScanDocument}
                disabled={completeMutation.isPending}
                activeOpacity={0.7}>
                <AddPhotoIcon size={20} color={COLORS.primary.main} />
                <Text style={styles.scanBtnText}>{t('delivery.scanCmr')}</Text>
              </TouchableOpacity>
            </View>

            {/* Action buttons row */}
            <View style={styles.photoBtnRow}>
              <TouchableOpacity
                style={styles.photoActionBtn}
                onPress={handleMainPhoto}
                disabled={completeMutation.isPending}
                activeOpacity={0.7}>
                <PhotoCameraIcon size={20} color={COLORS.primary.main} />
                <Text style={styles.photoActionBtnText}>{t('delivery.openCamera')}</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={styles.photoActionBtn}
                onPress={handlePickFromGallery}
                disabled={completeMutation.isPending}
                activeOpacity={0.7}>
                <ImageAddIcon size={20} color={COLORS.primary.main} />
                <Text style={styles.photoActionBtnText}>{t('delivery.addImage')}</Text>
              </TouchableOpacity>
            </View>

            {/* Photos grid */}
            {(deliveryPhoto || additionalPhotos.length > 0) && (
              <View style={styles.additionalGrid}>
                {deliveryPhoto && (
                  <View style={styles.additionalThumb}>
                    <Image
                      source={{ uri: deliveryPhoto }}
                      style={styles.additionalImage}
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      style={styles.additionalRemoveBtn}
                      onPress={removeMainPhoto}
                      disabled={completeMutation.isPending}>
                      <CloseIcon size={12} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                )}
                {additionalPhotos.map((photo, index) => (
                  <View key={index} style={styles.additionalThumb}>
                    <Image
                      source={{ uri: photo }}
                      style={styles.additionalImage}
                      resizeMode="cover"
                    />
                    <TouchableOpacity
                      style={styles.additionalRemoveBtn}
                      onPress={() => removeAdditionalPhoto(index)}
                      disabled={completeMutation.isPending}>
                      <CloseIcon size={12} color={COLORS.white} />
                    </TouchableOpacity>
                  </View>
                ))}
              </View>
            )}
          </View>

          {/* ── VALIDACIÓN ──────────────────────────────────────── */}
          <View style={styles.validationCard}>
            <View style={styles.validationLeft} />
            <View style={styles.validationContent}>
              <View style={styles.validationHeader}>
                <VerifiedUserIcon size={22} color="#743e00" />
                <View style={styles.validationTextGroup}>
                  <Text style={styles.validationTitle}>{t('delivery.validationTitle')}</Text>
                  <Text style={styles.validationDesc}>
                    {t('delivery.validationDesc')}
                  </Text>
                </View>
              </View>
              <TouchableOpacity
                style={styles.checkboxRow}
                onPress={() => setVerified(prev => !prev)}
                activeOpacity={0.7}>
                <View
                  style={[
                    styles.checkbox,
                    verified && styles.checkboxChecked,
                  ]}>
                  {verified && (
                    <Text style={styles.checkboxMark}>✓</Text>
                  )}
                </View>
                <Text style={styles.checkboxLabel}>
                  {t('delivery.confirmUnload')}
                </Text>
              </TouchableOpacity>
            </View>
          </View>
        </View>
      </ScrollView>

      {/* ── BOTTOM ACTION ───────────────────────────────────────── */}
      <View
        style={[
          styles.bottomBar,
          { paddingBottom: insets.bottom + SPACING.small },
        ]}>
        <TouchableOpacity
          style={[styles.confirmBtn, !canConfirm && styles.confirmBtnDisabled]}
          disabled={!canConfirm}
          onPress={handleConfirm}
          activeOpacity={0.8}>
          {completeMutation.isPending || isGettingGps ? (
            <View style={styles.confirmBtnContent}>
              <ActivityIndicator size="small" color={COLORS.white} />
              <Text style={styles.confirmBtnText}>
                {isGettingGps ? t('delivery.gettingLocation') : t('delivery.confirming')}
              </Text>
            </View>
          ) : (
            <View style={styles.confirmBtnContent}>
              <Text style={styles.confirmBtnText}>{t('delivery.confirmDelivery')}</Text>
              <TaskAltIcon size={22} color={COLORS.white} />
            </View>
          )}
        </TouchableOpacity>

        {!verified && (
          <Text style={styles.bottomHint}>
            {t('delivery.hintConfirmUnload')}
          </Text>
        )}
        {verified && !signatureValid && (
          <Text style={[styles.bottomHint, { color: COLORS.error.main }]}>
            {t('delivery.hintReceiverName')}
          </Text>
        )}
      </View>

      {/* ── TOAST ───────────────────────────────────────────────── */}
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

// ── Styles ─────────────────────────────────────────────────────────────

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
  retryBtnText: {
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
    gap: SPACING.smallMedium,
  },
  headerBackBtn: {
    padding: SPACING.xSmall,
  },
  headerTripRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  headerTripName: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interBold,
    color: COLORS.primary.main,
    letterSpacing: 1,
    textTransform: 'uppercase',
  },
  headerTitle: {
    fontSize: FONT_SIZE.large,
    fontFamily: FONT_FAMILY.workSansBlack,
    color: COLORS.text.primary,
    letterSpacing: -0.3,
  },

  // Scroll
  scroll: {
    flex: 1,
  },
  content: {
    padding: SPACING.medium,
    gap: SPACING.medium,
  },

  // Destino
  destRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  destName: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interSemiBold,
    color: COLORS.text.primary,
  },
  destCity: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.muted,
  },

  // Signature card
  signatureCard: {
    backgroundColor: COLORS.white,
    borderRadius: RADIUS.large,
    padding: SPACING.medium,
    borderWidth: 1,
    borderColor: COLORS.surface,
    gap: SPACING.smallMedium,
  },
  signatureHeaderRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
  },
  sectionTitle: {
    fontSize: FONT_SIZE.regular,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
    textTransform: 'uppercase',
  },
  sectionSubtitle: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.muted,
    marginTop: 2,
  },
  clearBtn: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interBold,
    color: COLORS.primary.main,
    letterSpacing: 1,
  },

  // Receiver
  receiverSection: {
    marginTop: SPACING.xSmall,
  },
  receiverLabel: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interBold,
    color: COLORS.text.muted,
    letterSpacing: 1,
    marginBottom: SPACING.xSmall,
  },
  receiverInput: {
    backgroundColor: COLORS.inputBg,
    borderTopLeftRadius: RADIUS.medium,
    borderTopRightRadius: RADIUS.medium,
    paddingHorizontal: SPACING.smallMedium,
    paddingVertical: SPACING.smallMedium,
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
    borderBottomWidth: 2,
    borderBottomColor: COLORS.primary.main,
  },

  // Photo card
  photoCard: {
    backgroundColor: COLORS.surfaceRaised,
    borderRadius: RADIUS.large,
    padding: SPACING.medium,
    gap: SPACING.smallMedium,
  },
  scanBtnWrapper: {
    height: 48,
    borderRadius: RADIUS.large,
    overflow: 'hidden',
  },
  scanBtnInner: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.small,
  },
  scanBtnText: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.primary.main,
    letterSpacing: 0.3,
  },
  photoBtnRow: {
    flexDirection: 'row',
    gap: SPACING.small,
  },
  photoActionBtn: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.small,
    height: 48,
    borderRadius: RADIUS.large,
    backgroundColor: COLORS.inputBg,
  },
  photoActionBtnText: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.primary.main,
    letterSpacing: 0.3,
  },

  // Additional photos
  additionalGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.small,
  },
  additionalThumb: {
    width: '31%',
    aspectRatio: 1,
    borderRadius: RADIUS.medium,
    overflow: 'hidden',
  },
  additionalImage: {
    width: '100%',
    height: '100%',
  },
  additionalRemoveBtn: {
    position: 'absolute',
    top: 4,
    right: 4,
    width: 22,
    height: 22,
    borderRadius: 11,
    backgroundColor: 'rgba(0,0,0,0.55)',
    alignItems: 'center',
    justifyContent: 'center',
  },

  // Validation
  validationCard: {
    flexDirection: 'row',
    backgroundColor: 'rgba(255,220,194,0.15)',
    borderRadius: RADIUS.large,
    overflow: 'hidden',
  },
  validationLeft: {
    width: 4,
    backgroundColor: '#ffa95b',
  },
  validationContent: {
    flex: 1,
    padding: SPACING.medium,
    gap: SPACING.smallMedium,
  },
  validationHeader: {
    flexDirection: 'row',
    gap: SPACING.smallMedium,
  },
  validationTextGroup: {
    flex: 1,
    gap: SPACING.small,
  },
  validationTitle: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansBold,
    color: '#743e00',
    textTransform: 'uppercase',
  },
  validationDesc: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interRegular,
    color: '#6d3a00',
    lineHeight: 16,
  },
  checkboxRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.small,
  },
  checkbox: {
    width: 22,
    height: 22,
    borderRadius: 4,
    borderWidth: 2,
    borderColor: '#743e00',
    alignItems: 'center',
    justifyContent: 'center',
  },
  checkboxChecked: {
    backgroundColor: '#743e00',
  },
  checkboxMark: {
    fontSize: 14,
    color: COLORS.white,
    fontWeight: '700',
    marginTop: -1,
  },
  checkboxLabel: {
    flex: 1,
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interBold,
    color: COLORS.text.primary,
  },

  // Bottom bar
  bottomBar: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: 0,
    paddingHorizontal: SPACING.medium,
    paddingTop: SPACING.medium,
    backgroundColor: COLORS.white,
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -4 },
    shadowOpacity: 0.06,
    shadowRadius: 16,
  },
  confirmBtn: {
    height: 56,
    borderRadius: RADIUS.large,
    backgroundColor: COLORS.success.text,
    alignItems: 'center',
    justifyContent: 'center',
    elevation: 4,
    shadowColor: COLORS.success.text,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.3,
    shadowRadius: 6,
  },
  confirmBtnDisabled: {
    backgroundColor: COLORS.disabled,
    elevation: 0,
    shadowOpacity: 0,
  },
  confirmBtnContent: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.smallMedium,
  },
  confirmBtnText: {
    fontSize: FONT_SIZE.regular,
    fontFamily: FONT_FAMILY.workSansBlack,
    color: COLORS.white,
    letterSpacing: 0.3,
  },
  bottomHint: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.muted,
    textAlign: 'center',
    marginTop: SPACING.small,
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
