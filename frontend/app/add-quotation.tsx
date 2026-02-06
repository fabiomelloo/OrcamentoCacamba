import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  TextInput,
  TouchableOpacity,
  Alert,
  ScrollView,
  KeyboardAvoidingView,
  Platform,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import { Picker } from '@react-native-picker/picker';
import { useFocusEffect, useRouter, useLocalSearchParams } from 'expo-router';
import { StorageService, Client, Quotation } from '../services/StorageService';

const DUMPSTER_TYPES = [
  { label: 'Selecione o tipo de caçamba', value: '' },
  { label: '5m³ - Pequena', value: '5m³' },
  { label: '7m³ - Média', value: '7m³' },
  { label: '10m³ - Grande', value: '10m³' },
];

export default function AddQuotationScreen() {
  const router = useRouter();
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);

  // Form fields
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [dumpsterType, setDumpsterType] = useState('');
  const [value, setValue] = useState('');
  const [discount, setDiscount] = useState('');
  const [isNewClient, setIsNewClient] = useState(false);
  const [coordinates, setCoordinates] = useState<{ lat: number, lng: number } | null>(null);
  const [clientCpfCnpj, setClientCpfCnpj] = useState('');
  const [obs, setObs] = useState('');

  const params = useLocalSearchParams();

  useEffect(() => {
    loadClients();
  }, []);

  useEffect(() => {
    if (params?.selectedLat && params?.selectedLng) {
      const lat = parseFloat(params.selectedLat as string);
      const lng = parseFloat(params.selectedLng as string);

      if (coordinates?.lat !== lat || coordinates?.lng !== lng) {
        setCoordinates({ lat, lng });
      }
    }
  }, [params.selectedLat, params.selectedLng]);

  const loadClients = async () => {
    try {
      const data = await StorageService.getClients();
      setClients(data);
    } catch (error) {
      console.error('Error loading clients:', error);
      Alert.alert('Erro', 'Não foi possível carregar os clientes.');
    }
  };

  const resetForm = () => {
    setSelectedClient(null);
    setClientName('');
    setClientPhone('');
    setClientAddress('');
    setClientCpfCnpj('');
    setDumpsterType('');
    setDumpsterType('');
    setValue('');
    setDiscount('');
    setIsNewClient(false);
    setCoordinates(null);
    setObs('');
  };

  const formatPhone = (text: string) => {
    const cleaned = text.replace(/\D/g, '');

    if (cleaned.length <= 2) {
      return `(${cleaned}`;
    } else if (cleaned.length <= 7) {
      return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2)}`;
    } else {
      return `(${cleaned.slice(0, 2)}) ${cleaned.slice(2, 7)}-${cleaned.slice(7, 11)}`;
    }
  };

  const handlePhoneChange = (text: string) => {
    const formatted = formatPhone(text);
    setClientPhone(formatted);
  };

  const formatCurrency = (text: string) => {
    const cleaned = text.replace(/\D/g, '');
    const number = parseInt(cleaned) / 100;

    if (isNaN(number)) return '';

    return number.toLocaleString('pt-BR', {
      minimumFractionDigits: 2,
      maximumFractionDigits: 2,
    });
  };

  const handleValueChange = (text: string) => {
    const formatted = formatCurrency(text);
    setValue(formatted);
  };

  const handleDiscountChange = (text: string) => {
    const formatted = formatCurrency(text);
    setDiscount(formatted);
  };

  const formatCpfCnpj = (text: string) => {
    const cleaned = text.replace(/\D/g, '');

    if (cleaned.length <= 11) {
      // CPF format: XXX.XXX.XXX-XX
      if (cleaned.length <= 3) return cleaned;
      if (cleaned.length <= 6) return `${cleaned.slice(0, 3)}.${cleaned.slice(3)}`;
      if (cleaned.length <= 9) return `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6)}`;
      return `${cleaned.slice(0, 3)}.${cleaned.slice(3, 6)}.${cleaned.slice(6, 9)}-${cleaned.slice(9, 11)}`;
    } else {
      // CNPJ format: XX.XXX.XXX/XXXX-XX
      if (cleaned.length <= 2) return cleaned;
      if (cleaned.length <= 5) return `${cleaned.slice(0, 2)}.${cleaned.slice(2)}`;
      if (cleaned.length <= 8) return `${cleaned.slice(0, 2)}.${cleaned.slice(2, 5)}.${cleaned.slice(5)}`;
      if (cleaned.length <= 12) return `${cleaned.slice(0, 2)}.${cleaned.slice(2, 5)}.${cleaned.slice(5, 8)}/${cleaned.slice(8)}`;
      return `${cleaned.slice(0, 2)}.${cleaned.slice(2, 5)}.${cleaned.slice(5, 8)}/${cleaned.slice(8, 12)}-${cleaned.slice(12, 14)}`;
    }
  };

  const handleCpfCnpjChange = (text: string) => {
    const formatted = formatCpfCnpj(text);
    setClientCpfCnpj(formatted);
  };

  const selectClient = (client: Client) => {
    setSelectedClient(client);
    setClientName(client.name);
    setClientPhone(client.phone);
    setClientAddress(client.address);
    setClientCpfCnpj(client.cpf_cnpj || '');
    setIsNewClient(false);
  };

  const toggleNewClient = () => {
    setIsNewClient(!isNewClient);
    if (!isNewClient) {
      setSelectedClient(null);
      setClientName('');
      setClientPhone('');
      setClientAddress('');
      setClientCpfCnpj('');
    }
  };

  const validateForm = () => {
    if (!clientName.trim()) {
      Alert.alert('Erro', 'Nome do cliente é obrigatório');
      return false;
    }
    if (!clientPhone.trim()) {
      Alert.alert('Erro', 'Telefone do cliente é obrigatório');
      return false;
    }
    if (!clientAddress.trim()) {
      Alert.alert('Erro', 'Endereço do cliente é obrigatório');
      return false;
    }
    if (!dumpsterType) {
      Alert.alert('Erro', 'Selecione o tipo de caçamba');
      return false;
    }
    if (!value.trim()) {
      Alert.alert('Erro', 'Valor é obrigatório');
      return false;
    }
    return true;
  };

  const createQuotation = async () => {
    if (!validateForm()) return;

    setLoading(true);
    try {
      let clientId = selectedClient?.id;
      let clientNameFinal = selectedClient?.name || clientName.trim();
      let clientPhoneFinal = selectedClient?.phone || clientPhone.trim();
      let clientAddressFinal = selectedClient?.address || clientAddress.trim();

      // If it's a new client, create the client first
      if (isNewClient || !selectedClient) {
        const newClient = await StorageService.saveClient({
          name: clientNameFinal,
          phone: clientPhoneFinal,
          address: clientAddressFinal,
          cpf_cnpj: clientCpfCnpj.trim() || undefined,
        });
        clientId = newClient.id;
      }

      // Convert value and discount to numbers
      const numericValue = parseFloat(value.replace(/\./g, '').replace(',', '.')) || 0;
      const numericDiscount = parseFloat(discount.replace(/\./g, '').replace(',', '.')) || 0;
      const finalValue = Math.max(0, numericValue - numericDiscount);

      if (!clientId) throw new Error("Client ID required");

      // Create quotation
      const clientCpfCnpjFinal = selectedClient?.cpf_cnpj || clientCpfCnpj.trim() || undefined;
      const newQuotation = await StorageService.saveQuotation({
        client_id: clientId,
        client_name: clientNameFinal,
        client_phone: clientPhoneFinal,
        client_address: clientAddressFinal,
        client_cpf_cnpj: clientCpfCnpjFinal,
        dumpster_type: dumpsterType,
        value: finalValue,
        discount: numericDiscount,
        status: 'OPEN',
        latitude: coordinates?.lat,
        longitude: coordinates?.lng,
        // Set installed_at if coordinates are provided (dumpster is being installed)
        installed_at: coordinates ? new Date().toISOString() : undefined,
        obs: obs.trim() || undefined,
      });

      Alert.alert(
        'Sucesso',
        'Orçamento criado com sucesso!',
        [
          {
            text: 'Ver Detalhes (Foto/Local)',
            onPress: () => {
              resetForm();
              router.push(`/quotation/${newQuotation.id}` as any);
            },
          },
          {
            text: 'OK',
            onPress: () => {
              resetForm();
              loadClients();
            },
          }
        ]
      );
    } catch (error) {
      console.error('Error creating quotation:', error);
      Alert.alert('Erro', 'Erro ao criar orçamento');
    } finally {
      setLoading(false);
    }
  };

  return (
    <SafeAreaView style={styles.container}>
      <KeyboardAvoidingView
        behavior={Platform.OS === 'ios' ? 'padding' : 'height'}
        style={styles.container}
      >
        <ScrollView
          contentContainerStyle={styles.scrollContent}
          showsVerticalScrollIndicator={false}
        >
          <View style={styles.form}>
            {/* Client Selection */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Cliente</Text>

              <View style={styles.clientToggle}>
                <TouchableOpacity
                  style={[
                    styles.toggleButton,
                    !isNewClient && styles.toggleButtonActive,
                  ]}
                  onPress={() => setIsNewClient(false)}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      !isNewClient && styles.toggleTextActive,
                    ]}
                  >
                    Cliente Existente
                  </Text>
                </TouchableOpacity>

                <TouchableOpacity
                  style={[
                    styles.toggleButton,
                    isNewClient && styles.toggleButtonActive,
                  ]}
                  onPress={toggleNewClient}
                >
                  <Text
                    style={[
                      styles.toggleText,
                      isNewClient && styles.toggleTextActive,
                    ]}
                  >
                    Novo Cliente
                  </Text>
                </TouchableOpacity>
              </View>

              {!isNewClient && clients.length > 0 && (
                <View style={styles.clientList}>
                  <Text style={styles.label}>Selecionar Cliente:</Text>
                  <ScrollView horizontal showsHorizontalScrollIndicator={false}>
                    {clients.map((client) => (
                      <TouchableOpacity
                        key={client.id}
                        style={[
                          styles.clientItem,
                          selectedClient?.id === client.id && styles.clientItemSelected,
                        ]}
                        onPress={() => selectClient(client)}
                      >
                        <Text
                          style={[
                            styles.clientItemText,
                            selectedClient?.id === client.id && styles.clientItemTextSelected,
                          ]}
                        >
                          {client.name}
                        </Text>
                      </TouchableOpacity>
                    ))}
                  </ScrollView>
                </View>
              )}
            </View>

            {/* Client Details */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Dados do Cliente</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Nome *</Text>
                <TextInput
                  style={styles.input}
                  value={clientName}
                  onChangeText={setClientName}
                  placeholder="Nome completo"
                  autoCapitalize="words"
                  editable={isNewClient || !selectedClient}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Telefone *</Text>
                <TextInput
                  style={styles.input}
                  value={clientPhone}
                  onChangeText={handlePhoneChange}
                  placeholder="(XX) XXXXX-XXXX"
                  keyboardType="numeric"
                  maxLength={15}
                  editable={isNewClient || !selectedClient}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Endereço *</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={clientAddress}
                  onChangeText={setClientAddress}
                  placeholder="Endereço completo"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                  editable={isNewClient || !selectedClient}
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>CPF/CNPJ</Text>
                <TextInput
                  style={styles.input}
                  value={clientCpfCnpj}
                  onChangeText={handleCpfCnpjChange}
                  placeholder="000.000.000-00 ou 00.000.000/0000-00"
                  keyboardType="numeric"
                  maxLength={18}
                  editable={isNewClient || !selectedClient}
                />
              </View>
            </View>

            {/* Quotation Details */}
            <View style={styles.section}>
              <Text style={styles.sectionTitle}>Detalhes do Orçamento</Text>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Tipo de Caçamba *</Text>
                <View style={styles.pickerContainer}>
                  <Picker
                    selectedValue={dumpsterType}
                    onValueChange={setDumpsterType}
                    style={styles.picker}
                  >
                    {DUMPSTER_TYPES.map((type) => (
                      <Picker.Item
                        key={type.value}
                        label={type.label}
                        value={type.value}
                      />
                    ))}
                  </Picker>
                </View>
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Valor (R$) *</Text>
                <TextInput
                  style={styles.input}
                  value={value}
                  onChangeText={handleValueChange}
                  placeholder="0,00"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Desconto (R$)</Text>
                <TextInput
                  style={styles.input}
                  value={discount}
                  onChangeText={handleDiscountChange}
                  placeholder="0,00"
                  keyboardType="numeric"
                />
              </View>

              <View style={styles.inputGroup}>
                <Text style={styles.label}>Observações</Text>
                <TextInput
                  style={[styles.input, styles.textArea]}
                  value={obs}
                  onChangeText={setObs}
                  placeholder="Observações adicionais sobre o orçamento"
                  multiline
                  numberOfLines={3}
                  textAlignVertical="top"
                />
              </View>

              {/* Map Selection Button */}
              <TouchableOpacity
                style={[styles.mapSelectButton, coordinates && styles.mapSelectButtonActive]}
                onPress={() => router.push('/map-selection' as any)}
              >
                <Ionicons
                  name={coordinates ? "location" : "location-outline"}
                  size={20}
                  color={coordinates ? "#fff" : "#2c5530"}
                />
                <Text style={[styles.mapSelectButtonText, coordinates && styles.mapSelectButtonTextActive]}>
                  {coordinates ? 'Localização Selecionada ✅' : 'Marcar Local da Caçamba no Mapa'}
                </Text>
              </TouchableOpacity>
              {coordinates && (
                <Text style={styles.coordinatesText}>
                  Lat: {coordinates.lat.toFixed(6)}, Lng: {coordinates.lng.toFixed(6)}
                </Text>
              )}
            </View>

            <TouchableOpacity
              style={[styles.createButton, loading && styles.createButtonDisabled]}
              onPress={createQuotation}
              disabled={loading}
              activeOpacity={0.8}
            >
              {loading ? (
                <ActivityIndicator color="#fff" />
              ) : (
                <>
                  <Ionicons name="document-text" size={20} color="#fff" />
                  <Text style={styles.createButtonText}>Criar Orçamento</Text>
                </>
              )}
            </TouchableOpacity>
          </View>
        </ScrollView>
      </KeyboardAvoidingView>
    </SafeAreaView>
  );
}

const styles = StyleSheet.create({
  container: {
    flex: 1,
    backgroundColor: '#f5f5f5',
  },
  scrollContent: {
    flexGrow: 1,
  },
  form: {
    padding: 16,
  },
  section: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 16,
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 2,
  },
  sectionTitle: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c5530',
    marginBottom: 16,
  },
  clientToggle: {
    flexDirection: 'row',
    backgroundColor: '#f0f0f0',
    borderRadius: 8,
    padding: 4,
    marginBottom: 16,
  },
  toggleButton: {
    flex: 1,
    paddingVertical: 8,
    paddingHorizontal: 16,
    borderRadius: 6,
    alignItems: 'center',
  },
  toggleButtonActive: {
    backgroundColor: '#2c5530',
  },
  toggleText: {
    fontSize: 14,
    color: '#666',
    fontWeight: '500',
  },
  toggleTextActive: {
    color: '#fff',
  },
  clientList: {
    marginBottom: 16,
  },
  clientItem: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    marginRight: 8,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  clientItemSelected: {
    backgroundColor: '#2c5530',
    borderColor: '#2c5530',
  },
  clientItemText: {
    fontSize: 14,
    color: '#333',
  },
  clientItemTextSelected: {
    color: '#fff',
  },
  inputGroup: {
    marginBottom: 16,
  },
  label: {
    fontSize: 16,
    fontWeight: '600',
    color: '#333',
    marginBottom: 8,
  },
  input: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    padding: 12,
    fontSize: 16,
    backgroundColor: '#fff',
  },
  textArea: {
    height: 80,
  },
  pickerContainer: {
    borderWidth: 1,
    borderColor: '#ddd',
    borderRadius: 8,
    backgroundColor: '#fff',
  },
  picker: {
    height: 50,
  },
  createButton: {
    backgroundColor: '#2c5530',
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 16,
    borderRadius: 12,
    marginTop: 20,
  },
  createButtonDisabled: {
    backgroundColor: '#ccc',
  },
  createButtonText: {
    color: '#fff',
    fontSize: 18,
    fontWeight: 'bold',
    marginLeft: 8,
  },
  mapSelectButton: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    padding: 12,
    borderRadius: 8,
    borderWidth: 1,
    borderColor: '#2c5530',
    marginTop: 8,
    gap: 8,
  },
  mapSelectButtonActive: {
    backgroundColor: '#2c5530',
  },
  mapSelectButtonText: {
    color: '#2c5530',
    fontWeight: '600',
    fontSize: 14,
  },
  mapSelectButtonTextActive: {
    color: '#fff',
  },
  coordinatesText: {
    fontSize: 12,
    color: '#666',
    textAlign: 'center',
    marginTop: 4,
  },
});