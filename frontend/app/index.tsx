import React, { useState, useEffect } from 'react';
import {
  View,
  Text,
  StyleSheet,
  FlatList,
  TouchableOpacity,
  Alert,
  RefreshControl,
  ActivityIndicator,
} from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';
import { Ionicons } from '@expo/vector-icons';
import * as Print from 'expo-print';
import * as Sharing from 'expo-sharing';
import * as Linking from 'expo-linking';
import AsyncStorage from '@react-native-async-storage/async-storage';

const EXPO_PUBLIC_BACKEND_URL = process.env.EXPO_PUBLIC_BACKEND_URL;

interface Quotation {
  id: string;
  client_name: string;
  client_phone: string;
  client_address: string;
  dumpster_type: string;
  value: number;
  quote_date: string;
  created_at: string;
}

export default function HomeScreen() {
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);

  useEffect(() => {
    loadQuotations();
  }, []);

  const loadQuotations = async () => {
    try {
      setLoading(true);
      const response = await fetch(`${EXPO_PUBLIC_BACKEND_URL}/api/quotations`);
      if (response.ok) {
        const data = await response.json();
        setQuotations(data);
        
        // Save to local storage as backup
        await AsyncStorage.setItem('@quotations', JSON.stringify(data));
      } else {
        // Try to load from local storage if API fails
        const stored = await AsyncStorage.getItem('@quotations');
        if (stored) {
          setQuotations(JSON.parse(stored));
        }
      }
    } catch (error) {
      console.error('Error loading quotations:', error);
      // Load from local storage on error
      try {
        const stored = await AsyncStorage.getItem('@quotations');
        if (stored) {
          setQuotations(JSON.parse(stored));
        }
      } catch (storageError) {
        console.error('Error loading from storage:', storageError);
      }
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadQuotations();
  };

  const generatePDFContent = (quotation: Quotation) => {
    return `
      <!DOCTYPE html>
      <html>
      <head>
        <meta charset="UTF-8">
        <style>
          body {
            font-family: Arial, sans-serif;
            margin: 20px;
            line-height: 1.6;
            color: #333;
          }
          .header {
            text-align: center;
            background: #2c5530;
            color: white;
            padding: 20px;
            margin-bottom: 30px;
            border-radius: 8px;
          }
          .company-info {
            text-align: center;
            margin-bottom: 30px;
            padding: 15px;
            background: #f5f5f5;
            border-radius: 5px;
          }
          .client-info {
            margin-bottom: 30px;
            padding: 15px;
            border: 2px solid #2c5530;
            border-radius: 5px;
          }
          .service-table {
            width: 100%;
            border-collapse: collapse;
            margin: 20px 0;
          }
          .service-table th,
          .service-table td {
            border: 1px solid #ddd;
            padding: 12px;
            text-align: left;
          }
          .service-table th {
            background: #2c5530;
            color: white;
          }
          .total {
            font-size: 20px;
            font-weight: bold;
            text-align: right;
            margin: 20px 0;
            color: #2c5530;
          }
          .footer {
            margin-top: 40px;
            padding: 20px;
            background: #f9f9f9;
            border-radius: 5px;
            text-align: center;
          }
          .terms {
            margin-top: 20px;
            font-size: 12px;
            color: #666;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <h1>📋 ORÇAMENTO DE ALUGUEL DE CAÇAMBA</h1>
        </div>

        <div class="company-info">
          <h2>JCM Prestação de Serviços</h2>
          <p>Rua Don Aquino número 334<br>
             Bairro Alto Boa Vista<br>
             Barra do Garças</p>
        </div>

        <div class="client-info">
          <h3>Dados do Cliente</h3>
          <p><strong>Nome:</strong> ${quotation.client_name}</p>
          <p><strong>Telefone:</strong> ${quotation.client_phone}</p>
          <p><strong>Endereço:</strong> ${quotation.client_address}</p>
          <p><strong>Data do Orçamento:</strong> ${quotation.quote_date}</p>
        </div>

        <table class="service-table">
          <thead>
            <tr>
              <th>Serviço</th>
              <th>Tipo de Caçamba</th>
              <th>Valor</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Aluguel de Caçamba</td>
              <td>${quotation.dumpster_type}</td>
              <td>R$ ${quotation.value.toFixed(2).replace('.', ',')}</td>
            </tr>
          </tbody>
        </table>

        <div class="total">
          <p>VALOR TOTAL: R$ ${quotation.value.toFixed(2).replace('.', ',')}</p>
        </div>

        <div class="footer">
          <h3>Condições</h3>
          <p>✔️ <strong>Validade:</strong> 7 dias</p>
          <p>✔️ <strong>Formas de Pagamento:</strong> Dinheiro ou PIX</p>
          <p>✔️ <strong>Serviço Incluso:</strong> Entrega e retirada da caçamba</p>
          
          <div class="terms">
            <p>Este orçamento é válido por 7 dias a partir da data de emissão.</p>
            <p>Entre em contato para mais informações ou para confirmar o serviço.</p>
          </div>
        </div>
      </body>
      </html>
    `;
  };

  const generatePDFAndShare = async (quotation: Quotation) => {
    try {
      Alert.alert(
        'Gerar PDF',
        'Escolha uma opção:',
        [
          {
            text: 'Cancelar',
            style: 'cancel',
          },
          {
            text: 'Compartilhar PDF',
            onPress: async () => {
              const htmlContent = generatePDFContent(quotation);
              const { uri } = await Print.printToFileAsync({
                html: htmlContent,
                base64: false,
              });
              
              if (await Sharing.isAvailableAsync()) {
                await Sharing.shareAsync(uri, {
                  mimeType: 'application/pdf',
                  dialogTitle: `Orçamento - ${quotation.client_name}`,
                });
              }
            },
          },
          {
            text: 'Enviar WhatsApp',
            onPress: () => sendWhatsApp(quotation),
          },
        ]
      );
    } catch (error) {
      console.error('Error generating PDF:', error);
      Alert.alert('Erro', 'Erro ao gerar PDF. Tente novamente.');
    }
  };

  const sendWhatsApp = async (quotation: Quotation) => {
    try {
      const htmlContent = generatePDFContent(quotation);
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      // Create WhatsApp message
      const message = `📋 *Orçamento JCM Caçamba*\n\nOlá ${quotation.client_name}!\n\nSegue em anexo o orçamento para aluguel de caçamba ${quotation.dumpster_type}.\n\n*Valor: R$ ${quotation.value.toFixed(2).replace('.', ',)}*\n\nValidade: 7 dias\nPagamento: Dinheiro ou PIX\n\nQualquer dúvida, entre em contato!\n\n*JCM Prestação de Serviços*`;
      
      const phoneNumber = quotation.client_phone.replace(/\D/g, '');
      const whatsappURL = `https://wa.me/55${phoneNumber}?text=${encodeURIComponent(message)}`;
      
      const canOpen = await Linking.canOpenURL(whatsappURL);
      if (canOpen) {
        await Linking.openURL(whatsappURL);
        
        // Also share the PDF
        if (await Sharing.isAvailableAsync()) {
          setTimeout(async () => {
            await Sharing.shareAsync(uri, {
              mimeType: 'application/pdf',
              dialogTitle: `Orçamento - ${quotation.client_name}`,
            });
          }, 2000);
        }
      } else {
        Alert.alert('Erro', 'WhatsApp não está instalado ou número inválido.');
      }
    } catch (error) {
      console.error('Error sending WhatsApp:', error);
      Alert.alert('Erro', 'Erro ao enviar WhatsApp. Tente novamente.');
    }
  };

  const renderQuotationItem = ({ item }: { item: Quotation }) => (
    <TouchableOpacity
      style={styles.quotationCard}
      onPress={() => generatePDFAndShare(item)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <Text style={styles.clientName}>{item.client_name}</Text>
        <Text style={styles.value}>R$ {item.value.toFixed(2).replace('.', ',')}</Text>
      </View>
      
      <View style={styles.cardBody}>
        <Text style={styles.dumpsterType}>📦 {item.dumpster_type}</Text>
        <Text style={styles.date}>📅 {item.quote_date}</Text>
      </View>
      
      <View style={styles.cardFooter}>
        <Text style={styles.phone}>📱 {item.client_phone}</Text>
        <Ionicons name="send" size={20} color="#2c5530" />
      </View>
    </TouchableOpacity>
  );

  if (loading && quotations.length === 0) {
    return (
      <SafeAreaView style={styles.container}>
        <View style={styles.centerContainer}>
          <ActivityIndicator size="large" color="#2c5530" />
          <Text style={styles.loadingText}>Carregando orçamentos...</Text>
        </View>
      </SafeAreaView>
    );
  }

  return (
    <SafeAreaView style={styles.container}>
      {quotations.length === 0 ? (
        <View style={styles.emptyContainer}>
          <Ionicons name="document-text-outline" size={80} color="#ccc" />
          <Text style={styles.emptyTitle}>Nenhum orçamento encontrado</Text>
          <Text style={styles.emptySubtitle}>
            Comece criando seu primeiro orçamento na aba "Novo Orçamento"
          </Text>
        </View>
      ) : (
        <FlatList
          data={quotations}
          renderItem={renderQuotationItem}
          keyExtractor={(item) => item.id}
          contentContainerStyle={styles.listContainer}
          refreshControl={
            <RefreshControl
              refreshing={refreshing}
              onRefresh={onRefresh}
              colors={['#2c5530']}
              tintColor="#2c5530"
            />
          }
          showsVerticalScrollIndicator={false}
        />
      )}
    </SafeAreaView>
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
  loadingText: {
    marginTop: 16,
    fontSize: 16,
    color: '#666',
  },
  emptyContainer: {
    flex: 1,
    justifyContent: 'center',
    alignItems: 'center',
    paddingHorizontal: 32,
  },
  emptyTitle: {
    fontSize: 20,
    fontWeight: 'bold',
    color: '#333',
    marginTop: 16,
    textAlign: 'center',
  },
  emptySubtitle: {
    fontSize: 16,
    color: '#666',
    marginTop: 8,
    textAlign: 'center',
    lineHeight: 24,
  },
  listContainer: {
    padding: 16,
  },
  quotationCard: {
    backgroundColor: '#fff',
    borderRadius: 12,
    padding: 16,
    marginBottom: 12,
    elevation: 3,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 2 },
    shadowOpacity: 0.1,
    shadowRadius: 4,
    borderLeftWidth: 4,
    borderLeftColor: '#2c5530',
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  clientName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    flex: 1,
  },
  value: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c5530',
  },
  cardBody: {
    marginBottom: 8,
  },
  dumpsterType: {
    fontSize: 16,
    color: '#555',
    marginBottom: 4,
  },
  date: {
    fontSize: 14,
    color: '#777',
  },
  cardFooter: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginTop: 8,
    paddingTop: 8,
    borderTopWidth: 1,
    borderTopColor: '#eee',
  },
  phone: {
    fontSize: 14,
    color: '#666',
  },
});