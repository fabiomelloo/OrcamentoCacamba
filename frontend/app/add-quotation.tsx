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
import AsyncStorage from '@react-native-async-storage/async-storage';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Client {
  id: string;
  name: string;
  phone: string;
  address: string;
}

const DUMPSTER_TYPES = [
  { label: 'Selecione o tipo de caçamba', value: '' },
  { label: '5m³ - Pequena', value: '5m³' },
  { label: '7m³ - Média', value: '7m³' },
  { label: '10m³ - Grande', value: '10m³' },
];

export default function AddQuotationScreen() {
  const [clients, setClients] = useState<Client[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Form fields
  const [selectedClient, setSelectedClient] = useState<Client | null>(null);
  const [clientName, setClientName] = useState('');
  const [clientPhone, setClientPhone] = useState('');
  const [clientAddress, setClientAddress] = useState('');
  const [dumpsterType, setDumpsterType] = useState('');
  const [value, setValue] = useState('');
  const [isNewClient, setIsNewClient] = useState(false);

  useEffect(() => {
    loadClients();
  }, []);

  const loadClients = async () => {
    try {
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/clients`);
      if (response.ok) {
        const data = await response.json();
        setClients(data);
      } else {
        // Load from local storage if API fails
        const stored = await AsyncStorage.getItem('@clients');
        if (stored) {
          setClients(JSON.parse(stored));
        }
      }
    } catch (error) {
      console.error('Error loading clients:', error);
      try {
        const stored = await AsyncStorage.getItem('@clients');
        if (stored) {
          setClients(JSON.parse(stored));
        }
      } catch (storageError) {
        console.error('Error loading from storage:', storageError);
      }
    }
  };

  const resetForm = () => {
    setSelectedClient(null);
    setClientName('');
    setClientPhone('');
    setClientAddress('');
    setDumpsterType('');
    setValue('');
    setIsNewClient(false);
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

  const selectClient = (client: Client) => {
    setSelectedClient(client);
    setClientName(client.name);
    setClientPhone(client.phone);
    setClientAddress(client.address);
    setIsNewClient(false);
  };

  const toggleNewClient = () => {
    setIsNewClient(!isNewClient);
    if (!isNewClient) {
      setSelectedClient(null);
      setClientName('');
      setClientPhone('');
      setClientAddress('');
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

      // If it's a new client, create the client first
      if (isNewClient || !selectedClient) {
        const clientData = {
          name: clientName.trim(),
          phone: clientPhone.trim(),
          address: clientAddress.trim(),
        };

        const clientResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/clients`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
          },
          body: JSON.stringify(clientData),
        });

        if (clientResponse.ok) {
          const newClient = await clientResponse.json();
          clientId = newClient.id;
        } else {
          Alert.alert('Erro', 'Erro ao criar cliente');
          return;
        }
      }

      // Convert value to number
      const numericValue = parseFloat(value.replace(/\./g, '').replace(',', '.'));

      // Create quotation
      const quotationData = {
        client_id: clientId,
        client_name: clientName.trim(),
        client_phone: clientPhone.trim(),
        client_address: clientAddress.trim(),
        dumpster_type: dumpsterType,
        value: numericValue,
      };

      const quotationResponse = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/quotations`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify(quotationData),
      });

      if (quotationResponse.ok) {
        Alert.alert(
          'Sucesso',
          'Orçamento criado com sucesso!',
          [
            {
              text: 'OK',
              onPress: () => {
                resetForm();
                // Refresh clients list
                loadClients();
              },
            },
          ]
        );
      } else {
        Alert.alert('Erro', 'Erro ao criar orçamento');
      }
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
});
</content>
<parameter name="check_services">false