import React, { useState, useCallback } from 'react';
import { StyleSheet, View, Text, ActivityIndicator, Alert } from 'react-native';
import MapView, { Marker, Callout } from 'react-native-maps';
import { useFocusEffect } from 'expo-router';
import { StorageService, Quotation } from '../services/StorageService';
import * as Location from 'expo-location';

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
                Alert.alert('Permissão negada', 'Precisamos de acesso à localização para mostrar o mapa.');
                return;
            }

            let location = await Location.getCurrentPositionAsync({});
            setLocation(location);

            const data = await StorageService.getQuotations();
            // Filter only open quotations with location
            const mapQuotations = data.filter(q =>
                q.status === 'OPEN' &&
                q.latitude &&
                q.longitude
            );
            setQuotations(mapQuotations);
        } catch (error) {
            console.error('Error loading map data:', error);
            Alert.alert('Erro', 'Não foi possível carregar o mapa.');
        } finally {
            setLoading(false);
        }
    };

    if (loading || !location) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#2c5530" />
                <Text style={styles.loadingText}>Carregando mapa...</Text>
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <MapView
                style={styles.map}
                initialRegion={{
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude,
                    latitudeDelta: 0.0922,
                    longitudeDelta: 0.0421,
                }}
                showsUserLocation={true}
            >
                {quotations.map((quotation) => (
                    (quotation.latitude && quotation.longitude) && (
                        <Marker
                            key={quotation.id}
                            coordinate={{
                                latitude: quotation.latitude,
                                longitude: quotation.longitude,
                            }}
                            title={quotation.client_name}
                            description={`${quotation.dumpster_type} - ${quotation.client_address}`}
                            pinColor="#2c5530"
                        />
                    )
                ))}
            </MapView>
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
});
