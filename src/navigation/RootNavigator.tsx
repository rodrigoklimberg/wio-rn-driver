import React, { useEffect, useState } from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createNativeStackNavigator } from '@react-navigation/native-stack';
import { useAuthStore } from '../stores/auth-store';
import { useServerConfigStore } from '../stores/server-config-store';
import { setBaseUrl } from '../lib/api';
import type { RootStackParamList } from './types';
import SelectServerScreen from '../screens/SelectServerScreen';
import LoginScreen from '../screens/LoginScreen';
import { MainTabs } from './MainTabs';
import TripDetailScreen from '../screens/TripDetailScreen';
import DeliveryScreen from '../screens/DeliveryScreen';

const Stack = createNativeStackNavigator<RootStackParamList>();

export function RootNavigator() {
  const isAuthenticated = useAuthStore((s) => s.isAuthenticated);
  const isTokenExpired = useAuthStore((s) => s.isTokenExpired);
  const config = useServerConfigStore((s) => s.config);
  const loadConfig = useServerConfigStore((s) => s.loadConfig);
  const [ready, setReady] = useState(false);

  useEffect(() => {
    const loaded = loadConfig();
    if (loaded?.apiUrl) {
      setBaseUrl(loaded.apiUrl);
    }
    setReady(true);
  }, [loadConfig]);

  if (!ready) return null;

  const authed = isAuthenticated && !isTokenExpired();
  const hasServer = !!config?.apiUrl;

  return (
    <NavigationContainer>
      <Stack.Navigator>
        {authed ? (
          <>
            <Stack.Screen
              name="MainTabs"
              component={MainTabs}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="TripDetail"
              component={TripDetailScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Delivery"
              component={DeliveryScreen}
              options={{ headerShown: false }}
            />
          </>
        ) : hasServer ? (
          <>
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="SelectServer"
              component={SelectServerScreen}
              options={{ headerShown: false }}
            />
          </>
        ) : (
          <>
            <Stack.Screen
              name="SelectServer"
              component={SelectServerScreen}
              options={{ headerShown: false }}
            />
            <Stack.Screen
              name="Login"
              component={LoginScreen}
              options={{ headerShown: false }}
            />
          </>
        )}
      </Stack.Navigator>
    </NavigationContainer>
  );
}
