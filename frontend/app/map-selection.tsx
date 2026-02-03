import React, { useState, useEffect } from 'react';
import { StyleSheet, View, Text, TouchableOpacity, ActivityIndicator, Alert } from 'react-native';
import { useRouter, useLocalSearchParams, Stack } from 'expo-router';
import * as Location from 'expo-location';
import { Ionicons } from '@expo/vector-icons';
import OSMMap, { OSMMarker } from '../components/OSMMap';

export default function MapSelectionScreen() {
    const router = useRouter();
    const params = useLocalSearchParams();

    // Default location (Barra do Garças)
    const [region, setRegion] = useState({
        latitude: -15.8900,
        longitude: -52.2569,
        latitudeDelta: 0.01,
        longitudeDelta: 0.01,
    });

    const [marker, setMarker] = useState<{ latitude: number, longitude: number } | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        setupLocation();
    }, []);

    const setupLocation = async () => {
        try {
            setLoading(true);
            const { status } = await Location.requestForegroundPermissionsAsync();

            if (status === 'granted') {
                const currentLocation = await Location.getCurrentPositionAsync({});
                const newRegion = {
                    latitude: currentLocation.coords.latitude,
                    longitude: currentLocation.coords.longitude,
                    latitudeDelta: 0.01,
                    longitudeDelta: 0.01,
                };
                setRegion(newRegion);

                // If we passed existing coordinates, show them
                if (params.latitude && params.longitude) {
                    setMarker({
                        latitude: parseFloat(params.latitude as string),
                        longitude: parseFloat(params.longitude as string)
                    });
                }
            } else {
                Alert.alert('Aviso', 'Permissão de localização negada. Usando localização padrão.');
            }
        } catch (error) {
            console.error('Error getting location:', error);
        } finally {
            setLoading(false);
        }
    };

    const handleMapPress = (latitude: number, longitude: number) => {
        setMarker({ latitude, longitude });
    };

    const handleConfirm = () => {
        if (!marker) {
            Alert.alert('Erro', 'Por favor, toque no mapa para marcar o local da caçamba.');
            return;
        }

        router.navigate({
            pathname: '/add-quotation',
            params: {
                selectedLat: marker.latitude.toString(),
                selectedLng: marker.longitude.toString()
            }
        });
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#2c5530" />
                <Text style={styles.loadingText}>Carregando mapa...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Stack.Screen options={{ title: 'Marcar Local da Caçamba' }} />

            <OSMMap
                center={region}
                onMapPress={handleMapPress}
                markers={marker ? [{
                    id: 'selection',
                    latitude: marker.latitude,
                    longitude: marker.longitude,
                    color: '#2c5530'
                }] : []}
                zoom={16}
            />

            <View style={styles.footer}>
                <Text style={styles.tipText}>
                    {marker ? 'Local marcado! Clique em confirmar.' : 'Toque no mapa para marcar o local.'}
                </Text>
                <TouchableOpacity
                    style={[styles.confirmButton, !marker && styles.disabledButton]}
                    onPress={handleConfirm}
                >
                    <Ionicons name="checkmark-circle" size={24} color="#fff" />
                    <Text style={styles.confirmText}>Confirmar Localização</Text>
                </TouchableOpacity>
            </View>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    map: {
        flex: 1,
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
        backgroundColor: '#f5f5f5',
    },
    loadingText: {
        marginTop: 16,
        color: '#666',
    },
    footer: {
        position: 'absolute',
        bottom: 20,
        left: 20,
        right: 20,
        backgroundColor: 'rgba(255, 255, 255, 0.9)',
        padding: 16,
        borderRadius: 12,
        elevation: 5,
        shadowColor: '#000',
        shadowOffset: { width: 0, height: 2 },
        shadowOpacity: 0.25,
        shadowRadius: 3.84,
        alignItems: 'center',
    },
    tipText: {
        marginBottom: 12,
        fontSize: 14,
        color: '#333',
        fontWeight: '500',
    },
    confirmButton: {
        backgroundColor: '#2c5530',
        flexDirection: 'row',
        alignItems: 'center',
        justifyContent: 'center',
        paddingVertical: 12,
        paddingHorizontal: 24,
        borderRadius: 25,
        width: '100%',
    },
    disabledButton: {
        backgroundColor: '#ccc',
    },
    confirmText: {
        color: '#fff',
        fontSize: 16,
        fontWeight: 'bold',
        marginLeft: 8,
    },
});
