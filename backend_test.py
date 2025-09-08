#!/usr/bin/env python3
"""
JCM Caçamba Backend API Test Suite
Tests all CRUD operations for clients and quotations
"""

import requests
import json
import sys
from datetime import datetime

# Backend URL from frontend environment
BACKEND_URL = "https://cacamba-quote.preview.emergentagent.com/api"

class JCMCacambaAPITester:
    def __init__(self):
        self.base_url = BACKEND_URL
        self.test_client_id = None
        self.test_quotation_id = None
        self.session = requests.Session()
        self.test_results = {
            'passed': 0,
            'failed': 0,
            'errors': []
        }
    
    def log_result(self, test_name, success, message="", response=None):
        """Log test results"""
        status = "✅ PASS" if success else "❌ FAIL"
        print(f"{status}: {test_name}")
        if message:
            print(f"   {message}")
        if response and not success:
            print(f"   Response: {response.status_code} - {response.text}")
        
        if success:
            self.test_results['passed'] += 1
        else:
            self.test_results['failed'] += 1
            self.test_results['errors'].append(f"{test_name}: {message}")
        print()
    
    def test_api_root(self):
        """Test API root endpoint"""
        try:
            response = self.session.get(f"{self.base_url}/")
            if response.status_code == 200:
                data = response.json()
                if "JCM Caçamba API" in data.get("message", ""):
                    self.log_result("API Root Endpoint", True, "API is accessible")
                    return True
                else:
                    self.log_result("API Root Endpoint", False, "Unexpected response message", response)
            else:
                self.log_result("API Root Endpoint", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("API Root Endpoint", False, f"Connection error: {str(e)}")
        return False
    
    def test_create_client(self):
        """Test creating a new client with Brazilian business data"""
        client_data = {
            "name": "João Silva",
            "phone": "(65) 99999-9999",
            "address": "Rua das Flores, 123 - Centro, Barra do Garças - MT"
        }
        
        try:
            response = self.session.post(
                f"{self.base_url}/clients",
                json=client_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if all(key in data for key in ["id", "name", "phone", "address", "created_at"]):
                    self.test_client_id = data["id"]
                    self.log_result("Create Client", True, f"Client created with ID: {self.test_client_id}")
                    return True
                else:
                    self.log_result("Create Client", False, "Missing required fields in response", response)
            else:
                self.log_result("Create Client", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("Create Client", False, f"Request error: {str(e)}")
        return False
    
    def test_get_clients(self):
        """Test retrieving all clients"""
        try:
            response = self.session.get(f"{self.base_url}/clients")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Get All Clients", True, f"Retrieved {len(data)} clients")
                    return True
                else:
                    self.log_result("Get All Clients", False, "Response is not a list", response)
            else:
                self.log_result("Get All Clients", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("Get All Clients", False, f"Request error: {str(e)}")
        return False
    
    def test_get_client_by_id(self):
        """Test retrieving a specific client by ID"""
        if not self.test_client_id:
            self.log_result("Get Client by ID", False, "No test client ID available")
            return False
        
        try:
            response = self.session.get(f"{self.base_url}/clients/{self.test_client_id}")
            
            if response.status_code == 200:
                data = response.json()
                if data.get("id") == self.test_client_id and data.get("name") == "João Silva":
                    self.log_result("Get Client by ID", True, f"Retrieved client: {data['name']}")
                    return True
                else:
                    self.log_result("Get Client by ID", False, "Client data mismatch", response)
            else:
                self.log_result("Get Client by ID", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("Get Client by ID", False, f"Request error: {str(e)}")
        return False
    
    def test_update_client(self):
        """Test updating a client"""
        if not self.test_client_id:
            self.log_result("Update Client", False, "No test client ID available")
            return False
        
        updated_data = {
            "name": "João Silva Santos",
            "phone": "(65) 98888-8888",
            "address": "Rua das Flores, 456 - Centro, Barra do Garças - MT"
        }
        
        try:
            response = self.session.put(
                f"{self.base_url}/clients/{self.test_client_id}",
                json=updated_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("name") == "João Silva Santos" and data.get("phone") == "(65) 98888-8888":
                    self.log_result("Update Client", True, "Client updated successfully")
                    return True
                else:
                    self.log_result("Update Client", False, "Updated data mismatch", response)
            else:
                self.log_result("Update Client", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("Update Client", False, f"Request error: {str(e)}")
        return False
    
    def test_create_quotation(self):
        """Test creating a quotation for the test client"""
        if not self.test_client_id:
            self.log_result("Create Quotation", False, "No test client ID available")
            return False
        
        quotation_data = {
            "client_id": self.test_client_id,
            "client_name": "João Silva Santos",
            "client_phone": "(65) 98888-8888",
            "client_address": "Rua das Flores, 456 - Centro, Barra do Garças - MT",
            "dumpster_type": "5m³",
            "value": 150.00
        }
        
        try:
            response = self.session.post(
                f"{self.base_url}/quotations",
                json=quotation_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if all(key in data for key in ["id", "client_id", "dumpster_type", "value", "quote_date"]):
                    self.test_quotation_id = data["id"]
                    self.log_result("Create Quotation", True, f"Quotation created with ID: {self.test_quotation_id}")
                    return True
                else:
                    self.log_result("Create Quotation", False, "Missing required fields in response", response)
            else:
                self.log_result("Create Quotation", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("Create Quotation", False, f"Request error: {str(e)}")
        return False
    
    def test_get_quotations(self):
        """Test retrieving all quotations"""
        try:
            response = self.session.get(f"{self.base_url}/quotations")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list):
                    self.log_result("Get All Quotations", True, f"Retrieved {len(data)} quotations")
                    return True
                else:
                    self.log_result("Get All Quotations", False, "Response is not a list", response)
            else:
                self.log_result("Get All Quotations", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("Get All Quotations", False, f"Request error: {str(e)}")
        return False
    
    def test_get_quotation_by_id(self):
        """Test retrieving a specific quotation by ID"""
        if not self.test_quotation_id:
            self.log_result("Get Quotation by ID", False, "No test quotation ID available")
            return False
        
        try:
            response = self.session.get(f"{self.base_url}/quotations/{self.test_quotation_id}")
            
            if response.status_code == 200:
                data = response.json()
                if data.get("id") == self.test_quotation_id and data.get("dumpster_type") == "5m³":
                    self.log_result("Get Quotation by ID", True, f"Retrieved quotation for {data['dumpster_type']}")
                    return True
                else:
                    self.log_result("Get Quotation by ID", False, "Quotation data mismatch", response)
            else:
                self.log_result("Get Quotation by ID", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("Get Quotation by ID", False, f"Request error: {str(e)}")
        return False
    
    def test_update_quotation(self):
        """Test updating a quotation"""
        if not self.test_quotation_id or not self.test_client_id:
            self.log_result("Update Quotation", False, "No test quotation or client ID available")
            return False
        
        updated_data = {
            "client_id": self.test_client_id,
            "client_name": "João Silva Santos",
            "client_phone": "(65) 98888-8888",
            "client_address": "Rua das Flores, 456 - Centro, Barra do Garças - MT",
            "dumpster_type": "7m³",
            "value": 200.00
        }
        
        try:
            response = self.session.put(
                f"{self.base_url}/quotations/{self.test_quotation_id}",
                json=updated_data,
                headers={"Content-Type": "application/json"}
            )
            
            if response.status_code == 200:
                data = response.json()
                if data.get("dumpster_type") == "7m³" and data.get("value") == 200.00:
                    self.log_result("Update Quotation", True, "Quotation updated successfully")
                    return True
                else:
                    self.log_result("Update Quotation", False, "Updated data mismatch", response)
            else:
                self.log_result("Update Quotation", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("Update Quotation", False, f"Request error: {str(e)}")
        return False
    
    def test_get_quotations_by_client(self):
        """Test retrieving quotations by client ID"""
        if not self.test_client_id:
            self.log_result("Get Quotations by Client", False, "No test client ID available")
            return False
        
        try:
            response = self.session.get(f"{self.base_url}/quotations/client/{self.test_client_id}")
            
            if response.status_code == 200:
                data = response.json()
                if isinstance(data, list) and len(data) > 0:
                    # Check if our test quotation is in the results
                    found_quotation = any(q.get("id") == self.test_quotation_id for q in data)
                    if found_quotation:
                        self.log_result("Get Quotations by Client", True, f"Found {len(data)} quotations for client")
                        return True
                    else:
                        self.log_result("Get Quotations by Client", False, "Test quotation not found in client quotations")
                else:
                    self.log_result("Get Quotations by Client", True, "No quotations found for client (valid response)")
                    return True
            else:
                self.log_result("Get Quotations by Client", False, f"HTTP {response.status_code}", response)
        except Exception as e:
            self.log_result("Get Quotations by Client", False, f"Request error: {str(e)}")
        return False
    
    def test_error_cases(self):
        """Test error handling for invalid requests"""
        error_tests_passed = 0
        total_error_tests = 4
        
        # Test invalid client ID
        try:
            response = self.session.get(f"{self.base_url}/clients/invalid_id")
            if response.status_code == 400:
                error_tests_passed += 1
                print("✅ Invalid client ID returns 400")
            else:
                print(f"❌ Invalid client ID returned {response.status_code}, expected 400")
        except Exception as e:
            print(f"❌ Error testing invalid client ID: {str(e)}")
        
        # Test non-existent client ID (valid format but doesn't exist)
        try:
            response = self.session.get(f"{self.base_url}/clients/507f1f77bcf86cd799439011")
            if response.status_code == 404:
                error_tests_passed += 1
                print("✅ Non-existent client ID returns 404")
            else:
                print(f"❌ Non-existent client ID returned {response.status_code}, expected 404")
        except Exception as e:
            print(f"❌ Error testing non-existent client ID: {str(e)}")
        
        # Test invalid quotation ID
        try:
            response = self.session.get(f"{self.base_url}/quotations/invalid_id")
            if response.status_code == 400:
                error_tests_passed += 1
                print("✅ Invalid quotation ID returns 400")
            else:
                print(f"❌ Invalid quotation ID returned {response.status_code}, expected 400")
        except Exception as e:
            print(f"❌ Error testing invalid quotation ID: {str(e)}")
        
        # Test creating client with missing fields
        try:
            response = self.session.post(
                f"{self.base_url}/clients",
                json={"name": "Test"},  # Missing phone and address
                headers={"Content-Type": "application/json"}
            )
            if response.status_code == 422:
                error_tests_passed += 1
                print("✅ Missing required fields returns 422")
            else:
                print(f"❌ Missing fields returned {response.status_code}, expected 422")
        except Exception as e:
            print(f"❌ Error testing missing fields: {str(e)}")
        
        success = error_tests_passed == total_error_tests
        self.log_result("Error Handling Tests", success, f"Passed {error_tests_passed}/{total_error_tests} error tests")
        return success
    
    def cleanup_test_data(self):
        """Clean up test data"""
        cleanup_success = True
        
        # Delete test quotation
        if self.test_quotation_id:
            try:
                response = self.session.delete(f"{self.base_url}/quotations/{self.test_quotation_id}")
                if response.status_code == 200:
                    print("✅ Test quotation deleted successfully")
                else:
                    print(f"❌ Failed to delete test quotation: {response.status_code}")
                    cleanup_success = False
            except Exception as e:
                print(f"❌ Error deleting test quotation: {str(e)}")
                cleanup_success = False
        
        # Delete test client
        if self.test_client_id:
            try:
                response = self.session.delete(f"{self.base_url}/clients/{self.test_client_id}")
                if response.status_code == 200:
                    print("✅ Test client deleted successfully")
                else:
                    print(f"❌ Failed to delete test client: {response.status_code}")
                    cleanup_success = False
            except Exception as e:
                print(f"❌ Error deleting test client: {str(e)}")
                cleanup_success = False
        
        self.log_result("Cleanup Test Data", cleanup_success, "Test data cleanup completed")
        return cleanup_success
    
    def run_all_tests(self):
        """Run all API tests"""
        print("=" * 60)
        print("JCM CAÇAMBA BACKEND API TEST SUITE")
        print("=" * 60)
        print(f"Testing API at: {self.base_url}")
        print()
        
        # Test sequence
        tests = [
            ("API Connectivity", self.test_api_root),
            ("Client Creation", self.test_create_client),
            ("Get All Clients", self.test_get_clients),
            ("Get Client by ID", self.test_get_client_by_id),
            ("Update Client", self.test_update_client),
            ("Quotation Creation", self.test_create_quotation),
            ("Get All Quotations", self.test_get_quotations),
            ("Get Quotation by ID", self.test_get_quotation_by_id),
            ("Update Quotation", self.test_update_quotation),
            ("Get Quotations by Client", self.test_get_quotations_by_client),
            ("Error Handling", self.test_error_cases),
            ("Cleanup", self.cleanup_test_data)
        ]
        
        for test_name, test_func in tests:
            print(f"Running: {test_name}")
            test_func()
        
        # Final results
        print("=" * 60)
        print("TEST RESULTS SUMMARY")
        print("=" * 60)
        print(f"✅ Passed: {self.test_results['passed']}")
        print(f"❌ Failed: {self.test_results['failed']}")
        print(f"Total Tests: {self.test_results['passed'] + self.test_results['failed']}")
        
        if self.test_results['failed'] > 0:
            print("\nFAILED TESTS:")
            for error in self.test_results['errors']:
                print(f"  - {error}")
        
        print("=" * 60)
        
        return self.test_results['failed'] == 0

if __name__ == "__main__":
    tester = JCMCacambaAPITester()
    success = tester.run_all_tests()
    sys.exit(0 if success else 1)