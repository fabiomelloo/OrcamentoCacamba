import React, { useState, useCallback } from 'react';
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
import { StorageService, Quotation } from '../services/StorageService';
import { useFocusEffect, useRouter } from 'expo-router';
import { LOGO_BASE64 } from '../constants/Logo';

export default function HomeScreen() {
  const router = useRouter();
  const [quotations, setQuotations] = useState<Quotation[]>([]);
  const [filteredQuotations, setFilteredQuotations] = useState<Quotation[]>([]);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [filter, setFilter] = useState<'ALL' | 'OPEN' | 'CLOSED'>('ALL');

  useFocusEffect(
    useCallback(() => {
      loadQuotations();
    }, [])
  );

  const loadQuotations = async () => {
    try {
      setLoading(true);
      const data = await StorageService.getQuotations();
      // Sort by newer first
      data.sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime());
      setQuotations(data);
      applyFilter(data, filter);
    } catch (error) {
      console.error('Error loading quotations:', error);
      Alert.alert('Erro', 'Não foi possível carregar os orçamentos.');
    } finally {
      setLoading(false);
      setRefreshing(false);
    }
  };

  const applyFilter = (data: Quotation[], status: 'ALL' | 'OPEN' | 'CLOSED') => {
    if (status === 'ALL') {
      setFilteredQuotations(data);
    } else {
      setFilteredQuotations(data.filter(q => q.status === status));
    }
  };

  const handleFilterChange = (newStatus: 'ALL' | 'OPEN' | 'CLOSED') => {
    setFilter(newStatus);
    applyFilter(quotations, newStatus);
  };

  const getDaysCounter = (quotation: Quotation) => {
    // Use installed_at if available, otherwise fall back to created_at
    const dateToUse = quotation.installed_at || quotation.created_at;
    const installed = new Date(dateToUse);
    const today = new Date();
    const diffTime = Math.abs(today.getTime() - installed.getTime());
    const diffDays = Math.floor(diffTime / (1000 * 60 * 60 * 24));

    if (diffDays === 0) return 'Instalado hoje';
    if (diffDays === 1) return '1 dia no local';
    return `${diffDays} dias no local`;
  };

  const onRefresh = () => {
    setRefreshing(true);
    loadQuotations();
  };

  const closeDemand = (quotation: Quotation) => {
    Alert.alert(
      'Fechar Demanda',
      `Deseja marcar o serviço de ${quotation.client_name} como concluído?`,
      [
        { text: 'Cancelar', style: 'cancel' },
        {
          text: 'Concluir',
          onPress: async () => {
            try {
              await StorageService.updateQuotation(quotation.id, { status: 'CLOSED' });
              loadQuotations();
              // Ask about sending receipt
              Alert.alert(
                'Enviar Recibo',
                'Deseja enviar o recibo para o cliente?',
                [
                  { text: 'Não', style: 'cancel' },
                  {
                    text: 'Sim, enviar',
                    onPress: () => sendReceipt(quotation),
                  },
                ]
              );
            } catch (error) {
              console.error('Error closing demand:', error);
              Alert.alert('Erro', 'Erro ao fechar demanda');
            }
          },
        },
      ]
    );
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
            background: linear-gradient(135deg, #2c5530 0%, #1a3a1d 100%);
            color: white;
            padding: 25px;
            margin-bottom: 30px;
            border-radius: 8px;
          }
          .header img {
            max-width: 120px;
            margin-bottom: 10px;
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
          .observations {
            margin-bottom: 30px;
            padding: 15px;
            background: #fff3cd;
            border: 1px solid #ffc107;
            border-radius: 5px;
          }
          .observations h3 {
            color: #856404;
            margin-top: 0;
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
          <img src="${LOGO_BASE64}" alt="JCM Leva Entulhos" />
          <h1>📋 ORÇAMENTO DE ALUGUEL DE CAÇAMBA</h1>
        </div>

        <div class="company-info">
          <h2>LEVA ENTULHO JCM - Prestação de Serviços</h2>
          <p>Rua Don Aquino número 334<br>
             Bairro Alto Boa Vista<br>
             Barra do Garças</p>
        </div>

        <div class="client-info">
          <h3>Dados do Cliente</h3>
          <p><strong>Nome:</strong> ${quotation.client_name}</p>
          <p><strong>Telefone:</strong> ${quotation.client_phone}</p>
          ${quotation.client_cpf_cnpj ? `<p><strong>CPF/CNPJ:</strong> ${quotation.client_cpf_cnpj}</p>` : ''}
          <p><strong>Endereço:</strong> ${quotation.client_address}</p>
          <p><strong>Data do Orçamento:</strong> ${quotation.quote_date}</p>
        </div>

        ${quotation.obs ? `
        <div class="observations">
          <h3>📝 Observações</h3>
          <p>${quotation.obs}</p>
        </div>
        ` : ''}

        <table class="service-table">
          <thead>
            <tr>
              <th>Serviço</th>
              <th>Tipo de Caçamba</th>
              <th>Valor Original</th>
              <th>Desconto</th>
              <th>Total</th>
            </tr>
          </thead>
          <tbody>
            <tr>
              <td>Aluguel de Caçamba</td>
              <td>${quotation.dumpster_type}</td>
              <td>R$ ${(quotation.value + (quotation.discount || 0)).toFixed(2).replace('.', ',')}</td>
              <td>R$ ${(quotation.discount || 0).toFixed(2).replace('.', ',')}</td>
              <td>R$ ${quotation.value.toFixed(2).replace('.', ',')}</td>
            </tr>
          </tbody>
        </table>

        <div class="total">
          <p>VALOR TOTAL: R$ ${quotation.value.toFixed(2).replace('.', ',')}</p>
        </div>

        <div class="footer">
          <h3>Condições</h3>
          <p>✔️ <strong>Dias de Locação:</strong> 7 dias</p>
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
      const total = quotation.value;
      const original = quotation.value + (quotation.discount || 0);

      let valorText = `Valor: R$ ${total.toFixed(2).replace('.', ',')}`;
      if (quotation.discount && quotation.discount > 0) {
        valorText = `Valor Original: R$ ${original.toFixed(2).replace('.', ',')}\nDesconto: R$ ${quotation.discount.toFixed(2).replace('.', ',')}\nTotal: R$ ${total.toFixed(2).replace('.', ',')}`;
      }

      const message = `Orcamento - Leva Entulhos JCM\n\nOla ${quotation.client_name}!\n\nSegue em anexo o orcamento para aluguel de cacamba ${quotation.dumpster_type}.\n\n${valorText}\n\nValidade: 7 dias\nPagamento: Dinheiro ou PIX\n\nQualquer duvida, entre em contato!\n\nJCM Prestacao de Servicos`;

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

  const generateReceiptContent = (quotation: Quotation) => {
    const currentDate = new Date().toLocaleDateString('pt-BR');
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
            background: linear-gradient(135deg, #2c5530 0%, #1a3a1d 100%);
            color: white;
            padding: 25px;
            margin-bottom: 30px;
            border-radius: 8px;
          }
          .header img {
            max-width: 120px;
            margin-bottom: 10px;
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
          .service-details {
            margin: 20px 0;
            padding: 15px;
            background: #f9f9f9;
            border-radius: 5px;
          }
          .total {
            font-size: 24px;
            font-weight: bold;
            text-align: center;
            margin: 30px 0;
            color: #2c5530;
            padding: 20px;
            background: #e8f5e9;
            border-radius: 8px;
          }
          .footer {
            margin-top: 40px;
            text-align: center;
            font-size: 12px;
            color: #666;
          }
          .signature {
            margin-top: 60px;
            text-align: center;
          }
          .signature-line {
            border-top: 1px solid #333;
            width: 300px;
            margin: 0 auto;
            padding-top: 8px;
          }
        </style>
      </head>
      <body>
        <div class="header">
          <img src="${LOGO_BASE64}" alt="JCM Leva Entulhos" />
          <h1>🧾 RECIBO DE PAGAMENTO</h1>
        </div>

        <div class="company-info">
          <h2>LEVA ENTULHO JCM - Prestação de Serviços</h2>
          <p>Rua Don Aquino número 334<br>
             Bairro Alto Boa Vista<br>
             Barra do Garças</p>
        </div>

        <div class="client-info">
          <h3>Dados do Cliente</h3>
          <p><strong>Nome:</strong> ${quotation.client_name}</p>
          <p><strong>Telefone:</strong> ${quotation.client_phone}</p>
          ${quotation.client_cpf_cnpj ? `<p><strong>CPF/CNPJ:</strong> ${quotation.client_cpf_cnpj}</p>` : ''}
          <p><strong>Endereço:</strong> ${quotation.client_address}</p>
        </div>

        <div class="service-details">
          <h3>Serviço Prestado</h3>
          <p><strong>Descrição:</strong> Aluguel de Caçamba ${quotation.dumpster_type}</p>
          <p><strong>Data do Orçamento:</strong> ${quotation.quote_date}</p>
          <p><strong>Data do Recibo:</strong> ${currentDate}</p>
        </div>

        <div class="total">
          VALOR RECEBIDO: R$ ${quotation.value.toFixed(2).replace('.', ',')}
        </div>

        <div class="signature">
          <div class="signature-line">
            JCM Prestação de Serviços
          </div>
        </div>

        <div class="footer">
          <p>Este recibo comprova o pagamento do serviço de aluguel de caçamba.</p>
          <p>Documento gerado em ${currentDate}</p>
        </div>
      </body>
      </html>
    `;
  };

  const sendReceipt = async (quotation: Quotation) => {
    try {
      const htmlContent = generateReceiptContent(quotation);
      const { uri } = await Print.printToFileAsync({
        html: htmlContent,
        base64: false,
      });

      const message = `Recibo Leva Entulhos - JCM Cacamba\n\nOla ${quotation.client_name}!\n\nSegue em anexo o recibo referente ao servico de aluguel de cacamba ${quotation.dumpster_type}.\n\nValor: R$ ${quotation.value.toFixed(2).replace('.', ',')}\n\nAgradecemos pela preferencia!\n\nJCM Prestacao de Servicos`;

      const phoneNumber = quotation.client_phone.replace(/\D/g, '');
      const whatsappURL = `https://wa.me/55${phoneNumber}?text=${encodeURIComponent(message)}`;

      const canOpen = await Linking.canOpenURL(whatsappURL);
      if (canOpen) {
        await Linking.openURL(whatsappURL);

        // Also share the PDF receipt
        if (await Sharing.isAvailableAsync()) {
          setTimeout(async () => {
            await Sharing.shareAsync(uri, {
              mimeType: 'application/pdf',
              dialogTitle: `Recibo - ${quotation.client_name}`,
            });
          }, 2000);
        }
      } else {
        // If WhatsApp is not available, just share the PDF
        if (await Sharing.isAvailableAsync()) {
          await Sharing.shareAsync(uri, {
            mimeType: 'application/pdf',
            dialogTitle: `Recibo - ${quotation.client_name}`,
          });
        }
      }
    } catch (error) {
      console.error('Error sending receipt:', error);
      Alert.alert('Erro', 'Erro ao enviar recibo. Tente novamente.');
    }
  };

  const renderQuotationItem = ({ item }: { item: Quotation }) => (
    <TouchableOpacity
      style={[styles.quotationCard, item.status === 'CLOSED' && styles.quotationCardClosed]}
      onPress={() => router.push(`/quotation/${item.id}` as any)}
      activeOpacity={0.7}
    >
      <View style={styles.cardHeader}>
        <View style={styles.nameContainer}>
          <Text style={styles.clientName}>{item.client_name}</Text>
          {item.status === 'CLOSED' && (
            <View style={styles.statusBadge}>
              <Text style={styles.statusText}>FECHADO</Text>
            </View>
          )}
        </View>
        <Text style={[styles.value, item.status === 'CLOSED' && styles.valueClosed]}>
          R$ {item.value.toFixed(2).replace('.', ',')}
        </Text>
      </View>

      <View style={styles.cardBody}>
        <Text style={styles.dumpsterType}>📦 {item.dumpster_type}</Text>
        <Text style={styles.date}>📅 {item.quote_date}</Text>
        {item.status === 'OPEN' && (
          <Text style={styles.counter}>⏱️ {getDaysCounter(item)}</Text>
        )}
        {item.discount !== undefined && item.discount > 0 && (
          <Text style={styles.discount}>💰 Desconto: R$ {item.discount.toFixed(2).replace('.', ',')}</Text>
        )}
      </View>

      <View style={styles.cardFooter}>
        <Text style={styles.phone}>📱 {item.client_phone}</Text>
        <View style={styles.actions}>
          {item.status !== 'CLOSED' && (
            <TouchableOpacity
              style={styles.closeButton}
              onPress={() => closeDemand(item)}
            >
              <Text style={styles.closeButtonText}>Fechar</Text>
            </TouchableOpacity>
          )}
          <TouchableOpacity onPress={() => generatePDFAndShare(item)}>
            <Ionicons name="send" size={20} color={item.status === 'CLOSED' ? '#999' : '#2c5530'} />
          </TouchableOpacity>
        </View>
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
        <>
          <View style={styles.headerContainer}>
            <View style={styles.filterBar}>
              <TouchableOpacity
                style={[styles.filterButton, filter === 'ALL' && styles.filterButtonActive]}
                onPress={() => handleFilterChange('ALL')}
              >
                <Text style={[styles.filterText, filter === 'ALL' && styles.filterTextActive]}>Todos</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, filter === 'OPEN' && styles.filterButtonActive]}
                onPress={() => handleFilterChange('OPEN')}
              >
                <Text style={[styles.filterText, filter === 'OPEN' && styles.filterTextActive]}>Abertos</Text>
              </TouchableOpacity>
              <TouchableOpacity
                style={[styles.filterButton, filter === 'CLOSED' && styles.filterButtonActive]}
                onPress={() => handleFilterChange('CLOSED')}
              >
                <Text style={[styles.filterText, filter === 'CLOSED' && styles.filterTextActive]}>Fechados</Text>
              </TouchableOpacity>
            </View>

            <TouchableOpacity
              style={styles.mapButton}
              onPress={() => router.push('/map')}
            >
              <Ionicons name="map" size={20} color="#fff" />
              <Text style={styles.mapButtonText}>Mapa</Text>
            </TouchableOpacity>
          </View>

          <FlatList
            data={filteredQuotations}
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
        </>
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
  quotationCardClosed: {
    borderLeftColor: '#999',
    opacity: 0.8,
  },
  cardHeader: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    marginBottom: 8,
  },
  nameContainer: {
    flex: 1,
    flexDirection: 'row',
    alignItems: 'center',
  },
  clientName: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#333',
    marginRight: 8,
    flexShrink: 1,
  },
  statusBadge: {
    backgroundColor: '#eee',
    paddingHorizontal: 8,
    paddingVertical: 2,
    borderRadius: 4,
  },
  statusText: {
    fontSize: 10,
    color: '#666',
    fontWeight: 'bold',
  },
  value: {
    fontSize: 18,
    fontWeight: 'bold',
    color: '#2c5530',
  },
  valueClosed: {
    color: '#666',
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
  discount: {
    fontSize: 14,
    color: '#e67e22',
    marginTop: 2,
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
  actions: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 16,
  },
  closeButton: {
    backgroundColor: '#f8f9fa',
    paddingHorizontal: 12,
    paddingVertical: 6,
    borderRadius: 4,
    borderWidth: 1,
    borderColor: '#ddd',
  },
  closeButtonText: {
    fontSize: 12,
    color: '#dc3545',
    fontWeight: '600',
  },
  mapButton: {
    flexDirection: 'row',
    backgroundColor: '#2c5530',
    paddingHorizontal: 16,
    paddingVertical: 8,
    borderRadius: 20,
    alignItems: 'center',
    gap: 8,
  },
  mapButtonText: {
    color: '#fff',
    fontWeight: '600',
  },
  headerContainer: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'center',
    paddingHorizontal: 16,
    paddingTop: 16,
    paddingBottom: 8,
    gap: 12,
  },
  filterBar: {
    flex: 1,
    flexDirection: 'row',
    backgroundColor: '#eee',
    borderRadius: 8,
    padding: 2,
  },
  filterButton: {
    flex: 1,
    paddingVertical: 6,
    paddingHorizontal: 4,
    borderRadius: 6,
    alignItems: 'center',
  },
  filterButtonActive: {
    backgroundColor: '#fff',
    elevation: 2,
    shadowColor: '#000',
    shadowOffset: { width: 0, height: 1 },
    shadowOpacity: 0.1,
    shadowRadius: 1,
  },
  filterText: {
    fontSize: 12,
    color: '#666',
    fontWeight: '500',
  },
  filterTextActive: {
    color: '#2c5530',
    fontWeight: 'bold',
  },
  counter: {
    fontSize: 14,
    color: '#2c5530',
    fontWeight: '600',
    marginTop: 4,
  },
});