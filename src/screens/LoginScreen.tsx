import React, { useState } from 'react';
import {
  View,
  Text,
  TextInput,
  Image,
  StyleSheet,
  Pressable,
  KeyboardAvoidingView,
  Platform,
  StatusBar,
  ActivityIndicator,
  useWindowDimensions,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import LinearGradient from 'react-native-linear-gradient';
import { useTranslation } from 'react-i18next';
import { COLORS } from '../styles/colors';
import { SPACING, RADIUS } from '../styles/spacing';
import { FONT_SIZE, FONT_FAMILY } from '../styles/typography';
import {
  TruckIcon,
  PersonIcon,
  LockIcon,
  ArrowForwardIcon,
  CheckCircleIcon,
  SettingsIcon,
  VisibilityIcon,
} from '../components/icons';
import { useNavigation } from '@react-navigation/native';
import type { NativeStackNavigationProp } from '@react-navigation/native-stack';
import type { RootStackParamList } from '../navigation/types';
import { useLogin } from '../features/auth/api/login';
import { useColors } from '../hooks/useColors';
import { useServerConfigStore } from '../stores/server-config-store';

function getErrorMessage(err: unknown, fallback: string): string {
  const anyErr = err as { response?: { data?: { message?: string } } };
  if (anyErr?.response?.data?.message) return anyErr.response.data.message;
  if (err instanceof Error && err.message) return err.message;
  return fallback;
}

type Nav = NativeStackNavigationProp<RootStackParamList, 'Login'>;

export default function LoginScreen() {
  const { t } = useTranslation();
  const navigation = useNavigation<Nav>();
  const colors = useColors();
  const logoUrl = useServerConfigStore((s) => s.config?.logoUrl);
  const { width: screenWidth } = useWindowDimensions();
  const logoSize = Math.round(screenWidth * 0.4);
  const [user, setUser] = useState('');
  const [password, setPassword] = useState('');
  const [userFocused, setUserFocused] = useState(false);
  const [passwordFocused, setPasswordFocused] = useState(false);
  const [showPassword, setShowPassword] = useState(false);

  const login = useLogin();
  const loading = login.isPending;
  const errorMessage = login.isError ? getErrorMessage(login.error, t('login.defaultError')) : null;

  const canSubmit = user.trim().length > 0 && password.trim().length > 0 && !loading;

  const handleSubmit = () => {
    if (!canSubmit) return;
    login.mutate({ user: user.trim(), password });
  };

  return (
    <SafeAreaView style={styles.safe}>
      <StatusBar barStyle="dark-content" />
      <Pressable
        style={styles.settingsButton}
        onPress={() => navigation.navigate('SelectServer')}
        hitSlop={12}>
        <SettingsIcon size={26} color={colors.primary.dark} />
      </Pressable>
      <KeyboardAvoidingView
        style={styles.flex}
        behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
        <View style={styles.container}>
          <View style={styles.inner}>
            {/* Logo */}
            <View style={styles.logoSection}>
              {logoUrl ? (
                <Image
                  source={{ uri: logoUrl }}
                  style={{ width: logoSize, height: logoSize }}
                  resizeMode="contain"
                />
              ) : (
                <View style={[styles.logoBox, { backgroundColor: colors.primary.dark }]}>
                  <TruckIcon size={28} color={COLORS.white} />
                </View>
              )}
              <View style={styles.logoTextWrap}>
                <Text style={styles.brandSubtitle}>{t('login.brandDescription')}</Text>
              </View>
            </View>

            {/* Card de acceso */}
            <View style={styles.card}>
              <Text style={styles.cardTitle}>{t('login.accessTitle')}</Text>

              {errorMessage ? (
                <View style={styles.errorBox}>
                  <Text style={styles.errorText}>{errorMessage}</Text>
                </View>
              ) : null}

              {/* Usuario */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.primary.main }]}>
                  {t('login.userLabel')}
                </Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    style={[
                      styles.input,
                      userFocused && { borderBottomColor: colors.primary.main },
                    ]}
                    placeholder={t('login.userPlaceholder')}
                    placeholderTextColor={COLORS.text.muted}
                    value={user}
                    onChangeText={setUser}
                    onFocus={() => setUserFocused(true)}
                    onBlur={() => setUserFocused(false)}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                  />
                  <View style={styles.inputIcon} pointerEvents="none">
                    <PersonIcon size={18} color={COLORS.text.muted} />
                  </View>
                </View>
              </View>

              {/* Contraseña */}
              <View style={styles.field}>
                <Text style={[styles.label, { color: colors.primary.main }]}>
                  {t('login.passwordLabel')}
                </Text>
                <View style={styles.inputWrap}>
                  <TextInput
                    style={[
                      styles.input,
                      passwordFocused && { borderBottomColor: colors.primary.main },
                    ]}
                    placeholder="••••••••"
                    placeholderTextColor={COLORS.text.muted}
                    value={password}
                    onChangeText={setPassword}
                    onFocus={() => setPasswordFocused(true)}
                    onBlur={() => setPasswordFocused(false)}
                    secureTextEntry={!showPassword}
                    autoCapitalize="none"
                    autoCorrect={false}
                    editable={!loading}
                  />
                  <Pressable
                    style={styles.inputIcon}
                    onPress={() => setShowPassword((v) => !v)}
                    hitSlop={8}>
                    {showPassword ? (
                      <VisibilityIcon size={18} color={COLORS.text.muted} />
                    ) : (
                      <LockIcon size={18} color={COLORS.text.muted} />
                    )}
                  </Pressable>
                </View>
              </View>

              {/* Botón */}
              <Pressable onPress={handleSubmit} disabled={!canSubmit}>
                {({ pressed }) => (
                  <LinearGradient
                    colors={[colors.primary.main, colors.primary.dark]}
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
                        <Text style={styles.buttonText}>{t('login.loggingIn')}</Text>
                      </>
                    ) : (
                      <>
                        <Text style={styles.buttonText}>{t('login.loginButton')}</Text>
                        <ArrowForwardIcon size={16} color={COLORS.white} />
                      </>
                    )}
                  </LinearGradient>
                )}
              </Pressable>
            </View>

            {/* Estado del sistema */}
            <View style={styles.statusBox}>
              <View style={styles.statusCircle}>
                <CheckCircleIcon size={16} color={COLORS.success.icon} />
              </View>
              <View style={styles.flex}>
                <Text style={styles.statusTitle}>{t('login.systemOperational')}</Text>
                <Text style={styles.statusText}>
                  {t('login.allServicesActive')}
                </Text>
              </View>
            </View>

            {/* Footer */}
            <View style={styles.footer}>
              <Text style={styles.footerText}>
                {t('login.accessHelp')}
              </Text>
            </View>
          </View>
        </View>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  safe: { flex: 1, backgroundColor: COLORS.surface },
  settingsButton: {
    position: 'absolute',
    top: 50,
    right: 16,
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
    gap: SPACING.medium,
  },

  // Logo
  logoSection: { alignItems: 'center' },
  logoBox: {
    width: 48,
    height: 48,
    borderRadius: RADIUS.medium,
    alignItems: 'center',
    justifyContent: 'center',
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.2,
    shadowRadius: 4,
    elevation: 4,
  },
  logoTextWrap: { alignItems: 'center', marginTop: -12 },
  brandSubtitle: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interSemiBold,
    color: COLORS.text.muted,
    textTransform: 'uppercase',
    letterSpacing: 1.5,
  },

  // Card
  card: {
    backgroundColor: COLORS.card,
    padding: SPACING.mediumLarge,
    borderRadius: RADIUS.large,
    borderWidth: 1,
    borderColor: COLORS.cardBorder,
    gap: SPACING.medium,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: 8 },
    shadowOpacity: 0.08,
    shadowRadius: 16,
    elevation: 4,
  },
  cardTitle: {
    fontSize: FONT_SIZE.regular,
    fontFamily: FONT_FAMILY.workSansBold,
    color: COLORS.text.primary,
  },

  // Campos
  field: { gap: SPACING.xSmall },
  label: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interBold,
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
  inputIcon: { position: 'absolute', right: SPACING.smallMedium, top: 13 },

  // Botón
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

  // Estado del sistema
  statusBox: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.smallMedium,
    padding: SPACING.smallMedium,
    borderRadius: RADIUS.medium,
    backgroundColor: COLORS.surfaceRaised,
  },
  statusCircle: {
    width: 32,
    height: 32,
    borderRadius: RADIUS.full,
    backgroundColor: COLORS.success.light,
    alignItems: 'center',
    justifyContent: 'center',
  },
  statusTitle: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interBold,
    color: COLORS.success.text,
    textTransform: 'uppercase',
  },
  statusText: {
    fontSize: FONT_SIZE.xSmall,
    fontFamily: FONT_FAMILY.interMedium,
    color: COLORS.text.secondary,
  },

  // Footer
  footer: {
    borderTopWidth: 1,
    borderTopColor: COLORS.divider,
    paddingTop: SPACING.small,
    alignItems: 'center',
  },
  footerText: {
    fontSize: FONT_SIZE.tiny,
    fontFamily: FONT_FAMILY.interRegular,
    color: COLORS.text.muted,
    textTransform: 'uppercase',
    letterSpacing: -0.3,
    textAlign: 'center',
  },
});
