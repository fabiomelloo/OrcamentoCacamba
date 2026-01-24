import React from 'react';
import { Tabs } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { Ionicons } from '@expo/vector-icons';

export default function RootLayout() {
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
            title: 'Orçamentos',
            headerTitle: 'JCM Caçamba - Orçamentos',
            tabBarIcon: ({ focused, color, size }) => (
              <Ionicons
                name={focused ? 'home' : 'home-outline'}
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
          name="add-quotation"
          options={{
            title: 'Novo Orçamento',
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
            href: null,
            headerTitle: 'Mapa de Orçamentos',
          }}
        />
        <Tabs.Screen
          name="quotation"
          options={{
            href: null,
          }}
        />
      </Tabs>
    </>
  );
}