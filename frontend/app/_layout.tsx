import React from 'react';
import { NavigationContainer } from '@react-navigation/native';
import { createBottomTabNavigator } from '@react-navigation/bottom-tabs';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';

import HomeScreen from './index';
import ClientsScreen from './clients';
import AddQuotationScreen from './add-quotation';

const Tab = createBottomTabNavigator();

export default function RootLayout() {
  return (
    <SafeAreaProvider>
      <StatusBar style="light" backgroundColor="#2c5530" />
      <NavigationContainer independent={true}>
        <Tab.Navigator
          screenOptions={({ route }) => ({
            tabBarIcon: ({ focused, color, size }) => {
              let iconName;

              if (route.name === 'index') {
                iconName = focused ? 'home' : 'home-outline';
              } else if (route.name === 'clients') {
                iconName = focused ? 'people' : 'people-outline';
              } else if (route.name === 'add-quotation') {
                iconName = focused ? 'add-circle' : 'add-circle-outline';
              }

              return <Ionicons name={iconName} size={size} color={color} />;
            },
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
          })}
        >
          <Tab.Screen 
            name="index" 
            component={HomeScreen} 
            options={{ 
              title: 'Orçamentos',
              headerTitle: 'JCM Caçamba - Orçamentos'
            }} 
          />
          <Tab.Screen 
            name="clients" 
            component={ClientsScreen} 
            options={{ 
              title: 'Clientes',
              headerTitle: 'Gerenciar Clientes'
            }} 
          />
          <Tab.Screen 
            name="add-quotation" 
            component={AddQuotationScreen} 
            options={{ 
              title: 'Novo Orçamento',
              headerTitle: 'Criar Orçamento'
            }} 
          />
        </Tab.Navigator>
      </NavigationContainer>
    </SafeAreaProvider>
  );
}