import React from 'react';
import { StyleSheet } from 'react-native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useTranslation } from 'react-i18next';
import HomeScreen from '../screens/HomeScreen';
import AlertsScreen from '../screens/AlertsScreen';
import { TruckIcon, NotificationsIcon } from '../components/icons';
import { COLORS } from '../styles/colors';
import { FONT_FAMILY } from '../styles/typography';
import type { MainTabParamList } from './types';

const Tab = createBottomTabNavigator<MainTabParamList>();

export function MainTabs() {
  const insets = useSafeAreaInsets();
  const { t } = useTranslation();

  return (
    <Tab.Navigator
      screenOptions={{
        headerShown: false,
        tabBarActiveTintColor: COLORS.primary.dark,
        tabBarInactiveTintColor: COLORS.text.muted,
        tabBarStyle: [styles.tabBar, { paddingBottom: 8 + insets.bottom }],
        tabBarLabelStyle: styles.tabBarLabel,
      }}>
      <Tab.Screen
        name="TripsTab"
        component={HomeScreen}
        options={{
          tabBarLabel: t('tabs.trips'),
          tabBarIcon: ({ color, size }) => (
            <TruckIcon size={size} color={color} />
          ),
        }}
      />
      <Tab.Screen
        name="AlertsTab"
        component={AlertsScreen}
        options={{
          tabBarLabel: t('tabs.alerts'),
          tabBarIcon: ({ color, size }) => (
            <NotificationsIcon size={size} color={color} />
          ),
        }}
      />
    </Tab.Navigator>
  );
}

const styles = StyleSheet.create({
  tabBar: {
    backgroundColor: 'rgba(252,249,248,0.95)',
    borderTopColor: COLORS.divider,
    paddingTop: 8,
    elevation: 8,
    shadowColor: COLORS.black,
    shadowOffset: { width: 0, height: -2 },
    shadowOpacity: 0.05,
    shadowRadius: 12,
  },
  tabBarLabel: {
    fontFamily: FONT_FAMILY.interBold,
    fontSize: 9,
    letterSpacing: 0.5,
  },
});
