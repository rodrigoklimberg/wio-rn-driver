import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useTranslation } from 'react-i18next';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import { COLORS } from '../styles/colors';
import { SPACING, RADIUS } from '../styles/spacing';
import { FONT_SIZE, FONT_FAMILY } from '../styles/typography';
import { TruckIcon, LockIcon, ArrowForwardIcon, ArrowBackIcon, VisibilityIcon } from '../components/icons';
import { useSelectServer } from '../features/auth/api/selectServer';
import { useServerConfigStore } from '../stores/server-config-store';
import type { RootStackParamList } from '../navigation/types';

type Nav = NativeStackNavigationProp<RootStackParamList, 'SelectServer'>;

export default function SelectServerScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const [code, setCode] = useState('');
  const [codeFocused, setCodeFocused] = useState(false);
  const [showCode, setShowCode] = useState(false);

  const hasServer = useServerConfigStore((s) => s.config !== null);
  const selectServer = useSelectServer();
  const loading = selectServer.isPending;
  const errorMessage = selectServer.isError ? t('selectServer.invalidCode') : null;

  const canSubmit = code.trim().length > 0 && !loading;

  const handleSubmit = () => {
    if (!canSubmit) return;
    selectServer.mutate(code.trim(), {
      onSuccess: () => {
        navigation.navigate('Login');
      },
    });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      {hasServer && (
        <Pressable
          style={styles.backButton}
          onPress={() => navigation.goBack()}
          hitSlop={12}>
          <ArrowBackIcon size={24} color={COLORS.primary.dark} />
        </Pressable>
      )}
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>
          <View style={styles.inner}>
            {/* Logo — 50% bigger than login */}
            <View style={styles.logoSection}>
              <View style={styles.logoBox}>
                <TruckIcon size={42} color={COLORS.white} />
              </View>
              <View style={styles.logoTextWrap}>
                <Text style={styles.brandTitle} numberOfLines={1} adjustsFontSizeToFit>
                  WIO DRIVER
                </Text>
                <Text style={styles.brandSubtitle}>{t('selectServer.title')}</Text>
              </View>
            </View>

            {/* Card */}
            <View style={styles.card}>
              <Text style={styles.cardSubtitle}>
                {t('selectServer.subtitle')}
              </Text>

              {errorMessage ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              {/* Company Code */}
              <View style={styles.field}>
                <Text style={styles.label}>{t('selectServer.companyCodeLabel')}</Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    style={[styles.input, codeFocused && styles.inputFocused]}
                    placeholder={t('selectServer.companyCodePlaceholder')}
                    placeholderTextColor={COLORS.text.muted}
                    value={code}
                    onChangeText={(text) => {
                      setCode(text);
                      if (selectServer.isError) selectServer.reset();
                    }}
                    onFocus={() => setCodeFocused(true)}
                    onBlur={() => setCodeFocused(false)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    secureTextEntry={!showCode}
                    editable={!loading}
                  />
                  <Pressable
                    style={styles.inputIcon}
                    onPress={() => setShowCode((v) => !v)}
                    hitSlop={8}>
                    {showCode ? (
                      <VisibilityIcon size={18} color={COLORS.text.muted} />
                    ) : (
                      <LockIcon size={18} color={COLORS.text.muted} />
                    )}
                  </Pressable>
                </View>
              </View>

              {/* Button */}
              <Pressable onPress={handleSubmit} disabled={!canSubmit}>
                {({ pressed }) => (
                  <LinearGradient
                    colors={[COLORS.primary.main, COLORS.primary.dark]}
                    start={{ x: 0, y: 0 }}
                    end={{ x: 1, y: 1 }}
                    style={[
                      styles.button,
                      !canSubmit && styles.buttonDisabled,
                      pressed && styles.buttonPressed,
                    ]}>
                    {loading ? (
                      <>
                        <ActivityIndicator color={COLORS.white} size="small" />
                        <Text style={styles.buttonText}>
                          {t('selectServer.connecting')}
                        </Text>
                      </>
                    ) : (
                      <>
                        <Text style={styles.buttonText}>
                          {t('selectServer.continue')}
                        </Text>
                        <ArrowForwardIcon size={16} color={COLORS.white} />
                      </>
                    )}
                  </LinearGradient>
                )}
              </Pressable>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  backButton: {
    position: 'absolute',
    top: 50,
    left: 16,
    zIndex: 10,
    padding: SPACING.small,
  },
  flex: { flex: 1 },
  container: {
    flex: 1,
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.large,
  },
  inner: {
    width: '100%',
    maxWidth: 384,
    gap: SPACING.large,
  },

  // Logo — 50% bigger than login (72x72 vs 48x48)
  logoSection: { alignItems: 'center', gap: SPACING.small },
  logoBox: {
    width: 72,
    height: 72,
    borderRadius: RADIUS.large,
    backgroundColor: COLORS.primary.dark,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  logoTextWrap: { alignItems: 'center' },
  brandTitle: {
    fontSize: 32,
    fontFamily: FONT_FAMILY.workSansBlack,
    color: COLORS.primary.main,
    textTransform: 'uppercase',
    letterSpacing: -1,
  },
  brandSubtitle: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interSemiBold,
    color: COLORS.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
    marginTop: SPACING.xSmall,
  },

  // Card
  card: {
    backgroundColor: COLORS.card,
    padding: SPACING.mediumLarge,
    borderRadius: RADIUS.large,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: SPACING.medium,
    shadowColor: COLORS.primary.main,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  cardSubtitle: {
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.secondary,
    textAlign: 'center',
  },

  // Fields
  field: { gap: SPACING.xSmall },
  label: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interBold,
    color: COLORS.primary.main,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },
  inputWrap: { position: 'relative', justifyContent: 'center' },
  input: {
    height: 44,
    backgroundColor: COLORS.inputBg,
    paddingHorizontal: SPACING.medium,
    paddingRight: 40,
    paddingVertical: 0,
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansMedium,
    color: COLORS.text.primary,
    borderBottomWidth: 3,
    borderBottomColor: 'transparent',
  },
  inputFocused: { borderBottomColor: COLORS.primary.main },
  inputIcon: { position: 'absolute', right: SPACING.smallMedium, top: 13 },

  // Button
  button: {
    height: 44,
    borderRadius: RADIUS.medium,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: SPACING.small,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 3,
  },
  buttonDisabled: { opacity: 0.6 },
  buttonPressed: { transform: [{ scale: 0.98 }] },
  buttonText: {
    color: COLORS.white,
    fontSize: FONT_SIZE.small,
    fontFamily: FONT_FAMILY.workSansExtraBold,
    textTransform: 'uppercase',
    letterSpacing: 0.5,
  },

  // Error
  errorBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.small,
    padding: 10,
    borderRadius: RADIUS.medium,
    backgroundColor: COLORS.error.light,
  },
  errorText: {
    color: COLORS.error.main,
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interMedium,
    flex: 1,
  },
});
