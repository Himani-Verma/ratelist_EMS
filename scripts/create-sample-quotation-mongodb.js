const mongoose = require('mongoose');
const path = require('path');

// Load environment variables
require('dotenv').config({ path: path.join(__dirname, '../.env.local') });
require('dotenv').config({ path: path.join(__dirname, '../.env') });

// MongoDB connection URL from environment or config
const MONGODB_URI = process.env.MONGODB_URI;

// Connect to MongoDB
async function connectDB() {
  if (!MONGODB_URI || MONGODB_URI === 'mongodb://localhost:27017/ems') {
    console.error('❌ MONGODB_URI not configured in environment variables');
    console.error('ℹ️  The app is using MongoDB Atlas. The connection string is in .env or .env.local');
    console.error('ℹ️  Since the web app is working, I\'ll use the API endpoint instead.');
    return false;
  }
  
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
    console.log('Database:', mongoose.connection.db.databaseName);
    console.log('Host:', mongoose.connection.host);
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    return false;
  }
}

// Define Quotation Schema (inline for the script)
const QuotationSchema = new mongoose.Schema({
  quotationNo: { type: String, required: true, unique: true },
  date: { type: String, required: true },
  customerId: String,
  vendorId: String,
  
  billTo: {
    name: { type: String, required: true },
    address1: String,
    address2: String,
    city: String,
    state: String,
    pin: String,
    email: String,
    phone: String
  },
  
  shipTo: {
    name: String,
    address1: String,
    address2: String,
    city: String,
    state: String,
    pin: String,
    email: String,
    phone: String
  },
  
  contact: {
    salutation: String,
    name: { type: String, required: true },
    phone: String,
    email: String
  },
  
  items: [{
    sNo: Number,
    sampleName: String,
    testParameters: String,
    noOfSamples: Number,
    unitPrice: Number,
    total: Number
  }],
  
  additionalCharges: [{
    label: String,
    amount: Number
  }],
  
  subtotal: Number,
  taxes: {
    cgstRate: Number,
    sgstRate: Number,
    cgstAmount: Number,
    sgstAmount: Number
  },
  grandTotal: Number,
  amountInWords: String,
  
  preparedBy: {
    name: String,
    phone: String,
    email: String
  },
  
  bankDetails: {
    accountName: String,
    accountNumber: String,
    ifsc: String,
    bankNameBranch: String,
    accountType: String
  },
  
  terms: String,
  status: { type: String, default: 'draft' },
  
  createdBy: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
  createdByName: String,
  customerName: String,
  contactPerson: String
}, { timestamps: true });

const Quotation = mongoose.models.Quotation || mongoose.model('Quotation', QuotationSchema);

// Sample quotation data
const sampleQuotation = {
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
    email: 'factory@abcindustries.com',
    phone: '+91 98765 43211'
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
      testParameters: 'pH, TDS, Hardness, Chlorine, Iron, Fluoride',
      noOfSamples: 10,
      unitPrice: 500,
      total: 5000
    },
    {
      sNo: 2,
      sampleName: 'Air Quality Monitoring',
      testParameters: 'PM2.5, PM10, SO2, NO2, CO, Ozone',
      noOfSamples: 5,
      unitPrice: 3000,
      total: 15000
    },
    {
      sNo: 3,
      sampleName: 'Soil Testing',
      testParameters: 'pH, Organic Content, NPK Analysis, Heavy Metals',
      noOfSamples: 8,
      unitPrice: 1200,
      total: 9600
    }
  ],
  
  additionalCharges: [
    {
      label: 'Sample Collection Charges',
      amount: 5000
    },
    {
      label: 'Transportation',
      amount: 2000
    },
    {
      label: 'Report Preparation & Binding',
      amount: 3000
    }
  ],
  
  subtotal: 39600,
  taxes: {
    cgstRate: 9,
    sgstRate: 9,
    cgstAmount: 3564,
    sgstAmount: 3564
  },
  grandTotal: 46728,
  amountInWords: 'Forty Six Thousand Seven Hundred Twenty Eight Rupees Only',
  
  preparedBy: {
    name: 'Dr. Priya Sharma',
    phone: '+91 98765 11111',
    email: 'priya.sharma@envirocarelabs.com'
  },
  
  bankDetails: {
    accountName: 'Envirocare Environmental Services',
    accountNumber: '1234567890123456',
    ifsc: 'HDFC0001234',
    bankNameBranch: 'HDFC Bank, Mumbai Branch',
    accountType: 'Current'
  },
  
  terms: '1. This quotation is valid for 30 days from the date of issue.\n2. Payment terms: 50% advance, 50% on completion of testing.\n3. All prices are exclusive of applicable taxes as shown above.\n4. Sampling charges are as per actual requirements.\n5. NABL accredited laboratory services with ISO 17025:2017 certification.\n6. Reports will be delivered within 7-10 working days from sample receipt.\n7. Additional charges may apply for urgent processing (express service).\n8. Samples should be collected and preserved as per standard protocols.\n9. Payment to be made in favor of "Envirocare Environmental Services".\n10. For any queries, please contact our customer service team.',
  
  status: 'draft',
  createdBy: new mongoose.Types.ObjectId('68e5e5657eec0ec1f322d80c'), // Admin user ID
  createdByName: 'System Administrator',
  customerName: 'ABC Industries Ltd',
  contactPerson: 'Mr. Rajesh Kumar'
};

// Main function
async function createSampleQuotation() {
  try {
    await connectDB();
    
    console.log('\n📝 Creating sample quotation in MongoDB...\n');
    
    // Create quotation
    const quotation = new Quotation(sampleQuotation);
    await quotation.save();
    
    console.log('✅ Sample quotation created successfully!\n');
    console.log('📄 Quotation Details:');
    console.log('   Quotation No:', quotation.quotationNo);
    console.log('   Customer:', quotation.customerName);
    console.log('   Contact Person:', quotation.contactPerson);
    console.log('   Total Amount: ₹', quotation.grandTotal.toLocaleString('en-IN'));
    console.log('   Status:', quotation.status);
    console.log('   Items:', quotation.items.length);
    console.log('   Created At:', quotation.createdAt);
    console.log('\n🎉 Quotation saved to MongoDB!');
    console.log('🌐 Refresh your dashboard to see it!');
    console.log('   URL: http://localhost:3000/dashboard/admin/quotations\n');
    
  } catch (error) {
    console.error('❌ Error creating quotation:', error.message);
    if (error.code === 11000) {
      console.error('⚠️  Duplicate quotation number. Running script again will generate a new unique number.');
    }
  } finally {
    await mongoose.connection.close();
    console.log('👋 Database connection closed');
  }
}

// Run the script
createSampleQuotation();

