import React, { useState, useCallback } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, Alert } from 'react-native';
import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
import { StorageService, Client, Quotation } from '../services/StorageService';
import * as Location from 'expo-location';
import OSMMap, { OSMMarker } from '../components/OSMMap';

export default function MapScreen() {
    const [quotations, setQuotations] = useState<Quotation[]>([]);
    const [loading, setLoading] = useState(true);
    const [location, setLocation] = useState<Location.LocationObject | null>(null);

    useFocusEffect(
        useCallback(() => {
            loadData();
        }, [])
    );

    const loadData = async () => {
        try {
            setLoading(true);

            // Request permissions
            let { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                // Use default location (Barra do Garças) if permission denied
                setLocation({
                    coords: {
                        latitude: -15.8900,
                        longitude: -52.2569,
                        altitude: null,
                        accuracy: null,
                        altitudeAccuracy: null,
                        heading: null,
                        speed: null,
                    },
                    timestamp: Date.now(),
                } as Location.LocationObject);
                setLoading(false);
                return;
            }

            try {
                let currentLocation = await Location.getCurrentPositionAsync({
                    accuracy: Location.Accuracy.Balanced,
                });
                setLocation(currentLocation);
            } catch (locationError) {
                // Fallback to default location if GPS fails
                console.warn('GPS error, using default location:', locationError);
                setLocation({
                    coords: {
                        latitude: -15.8900,
                        longitude: -52.2569,
                        altitude: null,
                        accuracy: null,
                        altitudeAccuracy: null,
                        heading: null,
                        speed: null,
                    },
                    timestamp: Date.now(),
                } as Location.LocationObject);
            }

            const data = await StorageService.getQuotations();
            // Filter all quotations with location (removing the OPEN filter)
            const mapQuotations = data.filter(q =>
                q.latitude &&
                q.longitude
            );
            setQuotations(mapQuotations);
        } catch (error) {
            console.error('Error loading map data:', error);
            // Set default location even on error
            setLocation({
                coords: {
                    latitude: -15.8900,
                    longitude: -52.2569,
                    altitude: null,
                    accuracy: null,
                    altitudeAccuracy: null,
                    heading: null,
                    speed: null,
                },
                timestamp: Date.now(),
            } as Location.LocationObject);
        } finally {
            setLoading(false);
        }
    };

    if (loading) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#2c5530" />
                <Text style={styles.loadingText}>Carregando mapa...</Text>
            </View>
        );
    }

    if (!location) {
        return (
            <View style={styles.centerContainer}>
                <Text style={styles.loadingText}>Erro ao carregar localização</Text>
            </View>
        );
    }

    const getDaysCounter = (quotation: Quotation) => {
        if (quotation.status === 'CLOSED') return 'Coletado';

        const dateToUse = quotation.installed_at || quotation.created_at;
        const installed = new Date(dateToUse);
        const today = new Date();
        const diffTime = Math.abs(today.getTime() - installed.getTime());
        const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

        if (diffDays === 0) return 'Hoje';
        if (diffDays === 1) return '1 dia';
        return `${diffDays} dias`;
    };

    const mapMarkers: OSMMarker[] = quotations.map(q => ({
        id: q.id,
        latitude: q.latitude!,
        longitude: q.longitude!,
        title: q.client_name,
        description: `${q.dumpster_type} - ${q.status === 'OPEN' ? `🟢 ${getDaysCounter(q)}` : '🔴 Coletado'}`,
        color: q.status === 'OPEN' ? '#2c5530' : '#dc3545'
    }));

    return (
        <View style={styles.container}>
            <OSMMap
                center={{
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                }}
                markers={mapMarkers}
                zoom={13}
            />
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
    },
    map: {
        width: '100%',
        height: '100%',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    loadingText: {
        marginTop: 16,
        color: '#666',
    },
    callout: {
        padding: 8,
        minWidth: 150,
    },
    calloutTitle: {
        fontWeight: 'bold',
        fontSize: 14,
        marginBottom: 2,
    },
    calloutText: {
        fontSize: 12,
        color: '#444',
    },
    calloutStatus: {
        fontSize: 12,
        fontWeight: 'bold',
        marginVertical: 4,
    },
    calloutAddress: {
        fontSize: 10,
        color: '#666',
    },
});
