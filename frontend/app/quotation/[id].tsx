import React, { useState, useEffect, useCallback } from 'react';
import {
    View,
    Text,
    StyleSheet,
    ScrollView,
    TouchableOpacity,
    Image,
    Alert,
    ActivityIndicator
} from 'react-native';
import { useLocalSearchParams, useRouter, Stack } from 'expo-router';
import { StorageService, Quotation } from '../../services/StorageService';
import { Ionicons } from '@expo/vector-icons';
import * as ImagePicker from 'expo-image-picker';
import * as Location from 'expo-location';
import OSMMap from '../../components/OSMMap';

export default function QuotationDetailsScreen() {
    const { id } = useLocalSearchParams();
    const router = useRouter();
    const [quotation, setQuotation] = useState<Quotation | null>(null);
    const [loading, setLoading] = useState(true);

    useEffect(() => {
        loadQuotation();
    }, [id]);

    const loadQuotation = async () => {
        try {
            setLoading(true);
            const quotations = await StorageService.getQuotations();
            const found = quotations.find(q => q.id === id);
            if (found) {
                setQuotation(found);
            } else {
                Alert.alert('Erro', 'Orçamento não encontrado');
                router.back();
            }
        } catch (error) {
            console.error('Error loading quotation:', error);
        } finally {
            setLoading(false);
        }
    };

    const takePhoto = async () => {
        try {
            const permissionResult = await ImagePicker.requestCameraPermissionsAsync();

            if (permissionResult.granted === false) {
                Alert.alert("Permissão necessária", "Você precisa permitir o acesso à câmera.");
                return;
            }

            const result = await ImagePicker.launchCameraAsync({
                mediaTypes: ImagePicker.MediaTypeOptions.Images,
                allowsEditing: true,
                quality: 0.7,
            });

            if (!result.canceled && quotation) {
                const uri = result.assets[0].uri;
                await StorageService.updateQuotation(quotation.id, { photo_uri: uri });
                loadQuotation(); // Reload to show image
            }
        } catch (error) {
            console.error('Error taking photo:', error);
            Alert.alert('Erro', 'Erro ao tirar foto');
        }
    };

    const captureLocation = async () => {
        try {
            const { status } = await Location.requestForegroundPermissionsAsync();
            if (status !== 'granted') {
                Alert.alert('Permissão negada', 'Permissão de localização necessária.');
                return;
            }

            const location = await Location.getCurrentPositionAsync({});

            if (quotation) {
                // Set installed_at when location is captured (dumpster installed)
                const updates: any = {
                    latitude: location.coords.latitude,
                    longitude: location.coords.longitude
                };

                // Only set installed_at if not already set
                if (!quotation.installed_at) {
                    updates.installed_at = new Date().toISOString();
                }

                await StorageService.updateQuotation(quotation.id, updates);
                loadQuotation();
                Alert.alert('Sucesso', 'Localização salva!');
            }
        } catch (error) {
            console.error('Error capturing location:', error);
            Alert.alert('Erro', 'Erro ao capturar localização');
        }
    };

    if (loading || !quotation) {
        return (
            <View style={styles.centerContainer}>
                <ActivityIndicator size="large" color="#2c5530" />
            </View>
        );
    }

    return (
        <View style={styles.container}>
            <Stack.Screen options={{ title: 'Detalhes do Orçamento' }} />
            <ScrollView contentContainerStyle={styles.scrollContent}>

                {/* Header Info */}
                <View style={styles.card}>
                    <Text style={styles.clientName}>{quotation.client_name}</Text>
                    <Text style={styles.status}>{quotation.status === 'OPEN' ? '🟢 Aberto' : '🔴 Fechado'}</Text>
                    <Text style={styles.infoText}>📱 {quotation.client_phone}</Text>
                    {quotation.client_cpf_cnpj && (
                        <Text style={styles.infoText}>📄 {quotation.client_cpf_cnpj}</Text>
                    )}
                    <Text style={styles.infoText}>📍 {quotation.client_address}</Text>
                    <View style={styles.divider} />
                    <Text style={styles.infoText}>📦 {quotation.dumpster_type}</Text>
                    <Text style={styles.value}>Total: R$ {quotation.value.toFixed(2).replace('.', ',')}</Text>
                    {quotation.discount > 0 && (
                        <Text style={styles.discount}>Desconto: R$ {quotation.discount.toFixed(2).replace('.', ',')}</Text>
                    )}
                </View>

                {/* Photo Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>📸 Foto do Local</Text>
                    {quotation.photo_uri ? (
                        <View>
                            <Image source={{ uri: quotation.photo_uri }} style={styles.photo} />
                            <TouchableOpacity style={styles.retakeButton} onPress={takePhoto}>
                                <Text style={styles.buttonText}>Tirar Nova Foto</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <TouchableOpacity style={styles.photoButton} onPress={takePhoto}>
                            <Ionicons name="camera" size={40} color="#666" />
                            <Text style={styles.photoButtonText}>Tirar Foto</Text>
                        </TouchableOpacity>
                    )}
                </View>

                {/* Map Section */}
                <View style={styles.section}>
                    <Text style={styles.sectionTitle}>📍 Localização</Text>
                    {quotation.latitude && quotation.longitude ? (
                        <View>
                            <OSMMap
                                center={{
                                    latitude: quotation.latitude,
                                    longitude: quotation.longitude,
                                }}
                                markers={[{
                                    id: quotation.id,
                                    latitude: quotation.latitude,
                                    longitude: quotation.longitude,
                                    title: quotation.client_name,
                                    color: quotation.status === 'OPEN' ? '#2c5530' : '#dc3545'
                                }]}
                                zoom={16}
                                style={styles.map}
                            />
                            <TouchableOpacity style={styles.retakeButton} onPress={captureLocation}>
                                <Text style={styles.buttonText}>Atualizar Localização</Text>
                            </TouchableOpacity>
                        </View>
                    ) : (
                        <TouchableOpacity style={styles.locationButton} onPress={captureLocation}>
                            <Ionicons name="location" size={40} color="#666" />
                            <Text style={styles.photoButtonText}>Capturar Localização Atual</Text>
                        </TouchableOpacity>
                    )}
                </View>

            </ScrollView>
        </View>
    );
}

const styles = StyleSheet.create({
    container: {
        flex: 1,
        backgroundColor: '#f5f5f5',
    },
    centerContainer: {
        flex: 1,
        justifyContent: 'center',
        alignItems: 'center',
    },
    scrollContent: {
        padding: 16,
    },
    card: {
        backgroundColor: '#fff',
        borderRadius: 12,
        padding: 16,
        marginBottom: 16,
        elevation: 2,
    },
    clientName: {
        fontSize: 22,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 4,
    },
    status: {
        fontSize: 14,
        fontWeight: 'bold',
        marginBottom: 12,
        color: '#666',
    },
    infoText: {
        fontSize: 16,
        color: '#555',
        marginBottom: 4,
    },
    divider: {
        height: 1,
        backgroundColor: '#eee',
        marginVertical: 12,
    },
    value: {
        fontSize: 20,
        fontWeight: 'bold',
        color: '#2c5530',
    },
    discount: {
        fontSize: 14,
        color: '#e67e22',
        marginTop: 2,
    },
    section: {
        marginBottom: 24,
    },
    sectionTitle: {
        fontSize: 18,
        fontWeight: 'bold',
        color: '#333',
        marginBottom: 12,
    },
    photoButton: {
        backgroundColor: '#ddd',
        height: 200,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderStyle: 'dashed',
        borderWidth: 2,
        borderColor: '#bbb',
    },
    photoButtonText: {
        marginTop: 8,
        fontSize: 16,
        color: '#666',
    },
    photo: {
        width: '100%',
        height: 300,
        borderRadius: 12,
    },
    locationButton: {
        backgroundColor: '#ddd',
        height: 150,
        borderRadius: 12,
        justifyContent: 'center',
        alignItems: 'center',
        borderStyle: 'dashed',
        borderWidth: 2,
        borderColor: '#bbb',
    },
    map: {
        width: '100%',
        height: 200,
        borderRadius: 12,
    },
    retakeButton: {
        marginTop: 8,
        alignItems: 'center',
        padding: 8,
    },
    buttonText: {
        color: '#2c5530',
        fontWeight: '600',
    },
});
