// ===================================================================
// BROWSER CONSOLE SCRIPT - Create Sample Quotation
// ===================================================================
// Copy this entire script and paste it in your browser console (F12)
// while on the quotations page to create a sample quotation
// ===================================================================

const sampleQuotation = {
  id: `${Date.now()}`,
  quotationNo: `ECL-20251027-${Date.now().toString().slice(-6)}-TEST`,
  date: new Date().toISOString().split('T')[0],
  customerName: "ABC Industries Ltd",
  contactPerson: "Mr. Rajesh Kumar",
  totalAmount: 125000,
  status: "draft",
  createdAt: new Date().toISOString(),
  lastModified: new Date().toISOString(),
  fullData: {
    quotationNo: `ECL-20251027-${Date.now().toString().slice(-6)}-TEST`,
    date: new Date().toISOString().split('T')[0],
    customerId: "CUST-001",
    vendorId: "VEND-001",
    billTo: {
      name: "ABC Industries Ltd",
      address1: "123 Business Park",
      address2: "Sector 15",
      city: "Mumbai",
      state: "Maharashtra",
      pin: "400001",
      email: "contact@abcindustries.com",
      phone: "+91 98765 43210"
    },
    shipTo: {
      name: "ABC Industries Ltd - Factory",
      address1: "456 Industrial Area",
      address2: "MIDC Phase 2",
      city: "Pune",
      state: "Maharashtra",
      pin: "411019",
      email: "factory@abcindustries.com",
      phone: "+91 98765 43211"
    },
    contact: {
      salutation: "Mr.",
      name: "Rajesh Kumar",
      phone: "+91 98765 43212",
      email: "rajesh.kumar@abcindustries.com"
    },
    items: [
      {
        id: "item-1",
        sNo: 1,
        sampleName: "Water Quality Testing",
        testParameters: "pH, TDS, Hardness, Chlorine, Iron, Fluoride",
        noOfSamples: 10,
        unitPrice: 500,
        total: 5000
      },
      {
        id: "item-2",
        sNo: 2,
        sampleName: "Air Quality Monitoring",
        testParameters: "PM2.5, PM10, SO2, NO2, CO, Ozone",
        noOfSamples: 5,
        unitPrice: 3000,
        total: 15000
      },
      {
        id: "item-3",
        sNo: 3,
        sampleName: "Soil Testing",
        testParameters: "pH, Organic Content, NPK, Heavy Metals",
        noOfSamples: 8,
        unitPrice: 1200,
        total: 9600
      },
      {
        id: "item-4",
        sNo: 4,
        sampleName: "Environmental Impact Assessment",
        testParameters: "Complete EIA Study with Report",
        noOfSamples: 1,
        unitPrice: 75000,
        total: 75000
      }
    ],
    additionalCharges: [
      {
        id: "charge-1",
        label: "Sample Collection Charges",
        amount: 5000
      },
      {
        id: "charge-2",
        label: "Transportation",
        amount: 2000
      },
      {
        id: "charge-3",
        label: "Report Preparation",
        amount: 3000
      }
    ],
    subtotal: 114600,
    taxes: {
      cgstRate: 9,
      sgstRate: 9,
      cgstAmount: 10314,
      sgstAmount: 10314
    },
    grandTotal: 135228,
    amountInWords: "One Lakh Thirty Five Thousand Two Hundred Twenty Eight Rupees Only",
    preparedBy: {
      name: "Dr. Priya Sharma",
      phone: "+91 98765 11111",
      email: "priya.sharma@envirocarelabs.com"
    },
    bankDetails: {
      accountName: "Envirocare Environmental Services",
      accountNumber: "1234567890123456",
      ifsc: "HDFC0001234",
      bankNameBranch: "HDFC Bank, Mumbai Branch",
      accountType: "Current",
      micr: "400240001"
    },
    terms: "1. This quotation is valid for 30 days from the date of issue.\n2. Payment terms: 50% advance, 50% on completion.\n3. All prices are exclusive of applicable taxes as shown above.\n4. Sampling charges are as per standard rates.\n5. NABL accredited laboratory services.\n6. Reports will be delivered within 7-10 working days.\n7. Additional charges may apply for urgent processing."
  }
};

// Save to localStorage
let existingQuotations = [];
try {
  const saved = localStorage.getItem('envirocare_quotations');
  if (saved) {
    existingQuotations = JSON.parse(saved);
  }
} catch (e) {
  console.error('Error loading existing quotations:', e);
}

existingQuotations.push(sampleQuotation);
localStorage.setItem('envirocare_quotations', JSON.stringify(existingQuotations));

console.log('✅ Sample quotation created successfully!');
console.log('📄 Quotation No:', sampleQuotation.quotationNo);
console.log('👤 Customer:', sampleQuotation.customerName);
console.log('💰 Total Amount:', `₹${sampleQuotation.totalAmount.toLocaleString('en-IN')}`);
console.log('\n🔄 Refresh the page to see the quotation!');

// Return the quotation for verification
sampleQuotation;

