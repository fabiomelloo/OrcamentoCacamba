#!/usr/bin/env python3
"""
Additional JCM Caçamba Backend API Tests
Tests edge cases and data validation
"""

import requests
import json

BACKEND_URL = "https://cacamba-quote.preview.emergentagent.com/api"

def test_data_persistence():
    """Test that data persists correctly"""
    print("Testing data persistence...")
    
    # Create a client
    client_data = {
        "name": "Maria Santos",
        "phone": "(65) 91234-5678",
        "address": "Av. Brasil, 789 - Jardim América, Barra do Garças - MT"
    }
    
    response = requests.post(f"{BACKEND_URL}/clients", json=client_data)
    if response.status_code != 200:
        print(f"❌ Failed to create client: {response.status_code}")
        return False
    
    client_id = response.json()["id"]
    print(f"✅ Created client with ID: {client_id}")
    
    # Create multiple quotations for the same client
    quotations = []
    for i, (dumpster_type, value) in enumerate([("5m³", 150.0), ("7m³", 200.0), ("10m³", 300.0)]):
        quotation_data = {
            "client_id": client_id,
            "client_name": client_data["name"],
            "client_phone": client_data["phone"],
            "client_address": client_data["address"],
            "dumpster_type": dumpster_type,
            "value": value
        }
        
        response = requests.post(f"{BACKEND_URL}/quotations", json=quotation_data)
        if response.status_code == 200:
            quotation_id = response.json()["id"]
            quotations.append(quotation_id)
            print(f"✅ Created quotation {i+1}: {dumpster_type} - R$ {value}")
        else:
            print(f"❌ Failed to create quotation {i+1}: {response.status_code}")
    
    # Test getting quotations by client
    response = requests.get(f"{BACKEND_URL}/quotations/client/{client_id}")
    if response.status_code == 200:
        client_quotations = response.json()
        if len(client_quotations) == 3:
            print(f"✅ Retrieved {len(client_quotations)} quotations for client")
        else:
            print(f"❌ Expected 3 quotations, got {len(client_quotations)}")
    else:
        print(f"❌ Failed to get quotations by client: {response.status_code}")
    
    # Cleanup
    for quotation_id in quotations:
        requests.delete(f"{BACKEND_URL}/quotations/{quotation_id}")
    requests.delete(f"{BACKEND_URL}/clients/{client_id}")
    print("✅ Cleanup completed")
    
    return True

def test_brazilian_data_formats():
    """Test Brazilian phone and address formats"""
    print("\nTesting Brazilian data formats...")
    
    test_cases = [
        {
            "name": "José da Silva",
            "phone": "(65) 99999-9999",
            "address": "Rua XV de Novembro, 100 - Centro, Barra do Garças - MT"
        },
        {
            "name": "Ana Paula Oliveira",
            "phone": "(11) 98765-4321",
            "address": "Av. Paulista, 1000 - Bela Vista, São Paulo - SP"
        },
        {
            "name": "Carlos Eduardo Santos",
            "phone": "(21) 97654-3210",
            "address": "Rua das Laranjeiras, 200 - Laranjeiras, Rio de Janeiro - RJ"
        }
    ]
    
    created_clients = []
    
    for i, client_data in enumerate(test_cases):
        response = requests.post(f"{BACKEND_URL}/clients", json=client_data)
        if response.status_code == 200:
            client_id = response.json()["id"]
            created_clients.append(client_id)
            print(f"✅ Created Brazilian client {i+1}: {client_data['name']}")
        else:
            print(f"❌ Failed to create client {i+1}: {response.status_code}")
    
    # Cleanup
    for client_id in created_clients:
        requests.delete(f"{BACKEND_URL}/clients/{client_id}")
    
    print(f"✅ Successfully tested {len(created_clients)} Brazilian data formats")
    return True

def test_quotation_calculations():
    """Test quotation value calculations and dumpster types"""
    print("\nTesting quotation calculations...")
    
    # Create a test client
    client_data = {
        "name": "Pedro Almeida",
        "phone": "(65) 99876-5432",
        "address": "Rua das Acácias, 50 - Vila Nova, Barra do Garças - MT"
    }
    
    response = requests.post(f"{BACKEND_URL}/clients", json=client_data)
    if response.status_code != 200:
        print(f"❌ Failed to create test client: {response.status_code}")
        return False
    
    client_id = response.json()["id"]
    
    # Test different dumpster types and values
    dumpster_tests = [
        {"type": "5m³", "value": 150.00},
        {"type": "7m³", "value": 200.50},
        {"type": "10m³", "value": 299.99},
        {"type": "15m³", "value": 450.00}
    ]
    
    created_quotations = []
    
    for test in dumpster_tests:
        quotation_data = {
            "client_id": client_id,
            "client_name": client_data["name"],
            "client_phone": client_data["phone"],
            "client_address": client_data["address"],
            "dumpster_type": test["type"],
            "value": test["value"]
        }
        
        response = requests.post(f"{BACKEND_URL}/quotations", json=quotation_data)
        if response.status_code == 200:
            quotation = response.json()
            created_quotations.append(quotation["id"])
            
            # Verify the data was stored correctly
            if quotation["dumpster_type"] == test["type"] and quotation["value"] == test["value"]:
                print(f"✅ Quotation for {test['type']} - R$ {test['value']:.2f} created correctly")
            else:
                print(f"❌ Data mismatch for {test['type']}")
        else:
            print(f"❌ Failed to create quotation for {test['type']}: {response.status_code}")
    
    # Cleanup
    for quotation_id in created_quotations:
        requests.delete(f"{BACKEND_URL}/quotations/{quotation_id}")
    requests.delete(f"{BACKEND_URL}/clients/{client_id}")
    
    print(f"✅ Successfully tested {len(created_quotations)} quotation calculations")
    return True

if __name__ == "__main__":
    print("=" * 60)
    print("ADDITIONAL JCM CAÇAMBA BACKEND TESTS")
    print("=" * 60)
    
    test_data_persistence()
    test_brazilian_data_formats()
    test_quotation_calculations()
    
    print("\n" + "=" * 60)
    print("ADDITIONAL TESTS COMPLETED")
    print("=" * 60)