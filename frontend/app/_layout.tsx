import 'react-native-gesture-handler';
import React, { useEffect } from 'react';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';
import * as SplashScreen from 'expo-splash-screen';

// Prevent splash screen from hiding automatically
SplashScreen.preventAutoHideAsync();

export default function RootLayout() {
  useEffect(() => {
    const prepare = async () => {
      try {
        // Pre-load fonts, make any API calls you need to do here
        await new Promise(resolve => setTimeout(resolve, 1000));
      } catch (e) {
        console.warn(e);
      } finally {
        // Hide the splash screen
        await SplashScreen.hideAsync();
      }
    };

    prepare();
  }, []);

  return (
    <>
      <StatusBar style="light" backgroundColor="#2c5530" />
      <Tabs
        screenOptions={{
          tabBarActiveTintColor: '#2c5530',
          tabBarInactiveTintColor: '#666',
          headerStyle: {
            backgroundColor: '#2c5530',
          },
          headerTintColor: '#fff',
          headerTitleStyle: {
            fontWeight: 'bold',
          },
          tabBarStyle: {
            backgroundColor: '#fff',
            borderTopColor: '#ddd',
            borderTopWidth: 1,
          },
        }}
      >
        <Tabs.Screen
          name="index"
          options={{
            title: 'Início',
            headerTitle: 'JCM Caçamba - Orçamentos',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                name={focused ? 'list' : 'list-outline'}
                size={size}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="add-quotation"
          options={{
            title: 'Novo',
            headerTitle: 'Criar Orçamento',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                name={focused ? 'add-circle' : 'add-circle-outline'}
                size={size}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="map"
          options={{
            title: 'Mapa',
            headerTitle: 'Mapa de Caçambas',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                name={focused ? 'map' : 'map-outline'}
                size={size}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="clients"
          options={{
            title: 'Clientes',
            headerTitle: 'Gerenciar Clientes',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                name={focused ? 'people' : 'people-outline'}
                size={size}
                color={color}
              />
            ),
          }}
        />
        <Tabs.Screen
          name="quotation"
          options={{
            href: null,
          }}
        />
        <Tabs.Screen
          name="map-selection"
          options={{
            href: null,
            headerTitle: 'Marcar Local da Caçamba',
            headerStyle: {
              backgroundColor: '#2c5530',
            },
            headerTintColor: '#fff',
          }}
        />
      </Tabs>
    </>
  );
}