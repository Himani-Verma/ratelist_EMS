// This script creates a quotation using the API endpoint
// Run: node scripts/create-quotation-via-api.js

const fetch = require('node-fetch');

const API_URL = 'http://localhost:3000/api/quotations';

// Get admin user token - you'll need to login first or provide token
const createQuotation = async () => {
  const quotationData = {
    quotationNo: `ECL-20251027-${Date.now().toString().slice(-6)}-DEMO`,
    date: '2025-10-27',
    customerId: 'CUST-001',
    vendorId: '',
    
    billTo: {
      name: 'ABC Industries Ltd',
      address1: '123 Business Park, Sector 15',
      address2: 'Near Metro Station',
      city: 'Mumbai',
      state: 'Maharashtra',
      pin: '400001',
      email: 'contact@abcindustries.com',
      phone: '+91 98765 43210'
    },
    
    shipTo: {
      name: 'ABC Industries Ltd - Factory',
      address1: '456 Industrial Area, MIDC Phase 2',
      address2: '',
      city: 'Pune',
      state: 'Maharashtra',
      pin: '411019',
      email: '',
      phone: ''
    },
    
    contact: {
      salutation: 'Mr.',
      name: 'Rajesh Kumar',
      phone: '+91 98765 43212',
      email: 'rajesh.kumar@abcindustries.com'
    },
    
    items: [
      {
        sNo: 1,
        sampleName: 'Water Quality Testing',
        testParameters: 'pH, TDS, Hardness, Chlorine, Iron',
        noOfSamples: 10,
        unitPrice: 500,
        total: 5000
      },
      {
        sNo: 2,
        sampleName: 'Air Quality Monitoring',
        testParameters: 'PM2.5, PM10, SO2, NO2',
        noOfSamples: 5,
        unitPrice: 3000,
        total: 15000
      }
    ],
    
    additionalCharges: [
      {
        label: 'Sample Collection',
        amount: 3000
      }
    ],
    
    subtotal: 23000,
    taxes: {
      cgstRate: 9,
      sgstRate: 9,
      cgstAmount: 2070,
      sgstAmount: 2070
    },
    grandTotal: 27140,
    amountInWords: 'Twenty Seven Thousand One Hundred Forty Rupees Only',
    
    preparedBy: {
      name: 'Dr. Priya Sharma',
      phone: '+91 98765 11111',
      email: 'priya@envirocarelabs.com'
    },
    
    bankDetails: {
      accountName: 'Envirocare Environmental Services',
      accountNumber: '1234567890123456',
      ifsc: 'HDFC0001234',
      bankNameBranch: 'HDFC Bank, Mumbai Branch',
      accountType: 'Current'
    },
    
    terms: '1. This quotation is valid for 30 days from the date of issue.\n2. Payment terms: 50% advance, 50% on completion.\n3. All prices are exclusive of applicable taxes.\n4. NABL accredited laboratory services.',
    
    customerName: 'ABC Industries Ltd',
    contactPerson: 'Mr. Rajesh Kumar'
  };
  
  try {
    const response = await fetch(API_URL, {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json'
      },
      body: JSON.stringify({
        quotationData,
        userId: '68e5e5657eec0ec1f322d80c',
        userName: 'System Administrator'
      })
    });
    
    const result = await response.json();
    
    if (result.success) {
      console.log('✅ Quotation created successfully via API!');
      console.log('📄 Quotation No:', result.quotation.quotationNo);
      console.log('💰 Total Amount: ₹', result.quotation.grandTotal.toLocaleString('en-IN'));
      console.log('\n🌐 Refresh your dashboard to see it!');
    } else {
      console.log('❌ Failed to create quotation:', result.error);
    }
  } catch (error) {
    console.error('❌ Error:', error.message);
  }
};

console.log('📝 Creating quotation via API...\n');
createQuotation();

