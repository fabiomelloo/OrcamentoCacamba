import AsyncStorage from '@react-native-async-storage/async-storage';

export interface Client {
  id: string;
  name: string;
  phone: string;
  address: string;
  cpf_cnpj?: string;
  obs?: string;
  created_at: string;
}

export interface Quotation {
  id: string;
  client_id: string;
  client_name: string;
  client_phone: string;
  client_address: string;
  client_cpf_cnpj?: string;
  dumpster_type: string;
  value: number;
  // New fields
  status: 'OPEN' | 'CLOSED';
  discount: number;
  photo_uri?: string;
  latitude?: number;
  longitude?: number;
  installed_at?: string;
  obs?: string;
  // Metadata
  quote_date: string;
  created_at: string;
}

const CLIENTS_KEY = '@clients';
const QUOTATIONS_KEY = '@quotations';

const generateId = () => {
  return Date.now().toString(36) + Math.random().toString(36).substr(2);
};

export const StorageService = {
  // Clients
  getClients: async (): Promise<Client[]> => {
    try {
      const jsonValue = await AsyncStorage.getItem(CLIENTS_KEY);
      return jsonValue != null ? JSON.parse(jsonValue) : [];
    } catch (e) {
      console.error('Error reading clients', e);
      return [];
    }
  },

  saveClient: async (client: Omit<Client, 'id' | 'created_at'>): Promise<Client> => {
    try {
      const clients = await StorageService.getClients();

      const newClient: Client = {
        id: generateId(),
        created_at: new Date().toISOString(),
        ...client,
      };

      const updatedClients = [newClient, ...clients];
      await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(updatedClients));
      return newClient;
    } catch (e) {
      console.error('Error saving client', e);
      throw e;
    }
  },

  updateClient: async (clientId: string, updates: Partial<Client>): Promise<Client> => {
    try {
      const clients = await StorageService.getClients();
      const index = clients.findIndex(c => c.id === clientId);

      if (index === -1) throw new Error('Client not found');

      const updatedClient = { ...clients[index], ...updates };
      clients[index] = updatedClient;

      await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(clients));
      return updatedClient;
    } catch (e) {
      console.error('Error updating client', e);
      throw e;
    }
  },

  deleteClient: async (clientId: string): Promise<void> => {
    try {
      const clients = await StorageService.getClients();
      const filteredClients = clients.filter(c => c.id !== clientId);
      await AsyncStorage.setItem(CLIENTS_KEY, JSON.stringify(filteredClients));
    } catch (e) {
      console.error('Error deleting client', e);
      throw e;
    }
  },

  // Quotations
  getQuotations: async (): Promise<Quotation[]> => {
    try {
      const jsonValue = await AsyncStorage.getItem(QUOTATIONS_KEY);
      return jsonValue != null ? JSON.parse(jsonValue) : [];
    } catch (e) {
      console.error('Error reading quotations', e);
      return [];
    }
  },

  saveQuotation: async (quotationData: Omit<Quotation, 'id' | 'created_at' | 'quote_date'>): Promise<Quotation> => {
    try {
      const quotations = await StorageService.getQuotations();

      const newQuotation: Quotation = {
        id: generateId(),
        created_at: new Date().toISOString(),
        quote_date: new Date().toLocaleDateString('pt-BR'),
        ...quotationData,
      };

      const updatedQuotations = [newQuotation, ...quotations];
      await AsyncStorage.setItem(QUOTATIONS_KEY, JSON.stringify(updatedQuotations));
      return newQuotation;
    } catch (e) {
      console.error('Error saving quotation', e);
      throw e;
    }
  },

  updateQuotation: async (id: string, updates: Partial<Quotation>): Promise<Quotation> => {
    try {
      const quotations = await StorageService.getQuotations();
      const index = quotations.findIndex(q => q.id === id);

      if (index === -1) throw new Error('Quotation not found');

      const updatedQuotation = { ...quotations[index], ...updates };
      quotations[index] = updatedQuotation;

      await AsyncStorage.setItem(QUOTATIONS_KEY, JSON.stringify(quotations));
      return updatedQuotation;
    } catch (e) {
      console.error('Error updating quotation', e);
      throw e;
    }
  }
};
