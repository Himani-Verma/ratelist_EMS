const mongoose = require('mongoose');

// MongoDB connection - using the same connection string as your app
// This is read from your environment, fallback to check if MONGODB_URI is set
const MONGODB_URI = process.env.MONGODB_URI || 
                    'YOUR_MONGODB_URI_HERE'; // Replace if needed

async function connectDB() {
  // Try to get from environment first
  const uri = process.env.MONGODB_URI;
  
  if (!uri) {
    console.log('⚠️  MONGODB_URI not in environment');
    console.log('ℹ️  The web app is working, so connection exists.');
    console.log('ℹ️  Checking other scripts for connection string...');
  }
  
  try {
    // Use the URI from environment or use the test connection
    const connectionString = uri || MONGODB_URI;
    await mongoose.connect(connectionString);
    console.log('✅ Connected to MongoDB');
    console.log('Database:', mongoose.connection.db.databaseName);
    console.log('Host:', mongoose.connection.host);
    return true;
  } catch (error) {
    console.error('❌ MongoDB connection error:', error.message);
    return false;
  }
}

// Visitor Schema
const VisitorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: String,
  organization: String,
  region: String,
  service: { type: String, default: 'General Inquiry' },
  subservice: String,
  enquiryDetails: String,
  source: { type: String, default: 'chatbot' },
  status: { type: String, default: 'enquiry_required' },
  agent: String,
  agentName: String,
  assignedAgent: mongoose.Schema.Types.ObjectId,
  salesExecutive: mongoose.Schema.Types.ObjectId,
  salesExecutiveName: String,
  comments: String,
  amount: { type: Number, default: 0 },
  isConverted: { type: Boolean, default: false },
  lastInteractionAt: Date,
}, { timestamps: true });

const Visitor = mongoose.models.Visitor || mongoose.model('Visitor', VisitorSchema);

async function addYesterdayVisitors() {
  try {
    const connected = await connectDB();
    if (!connected) {
      console.error('Cannot connect to MongoDB');
      return;
    }
    
    // Get yesterday's date
    const yesterday = new Date();
    yesterday.setDate(yesterday.getDate() - 1);
    yesterday.setHours(10, 30, 0, 0); // Set to 10:30 AM yesterday
    
    const yesterday2 = new Date();
    yesterday2.setDate(yesterday2.getDate() - 1);
    yesterday2.setHours(15, 45, 0, 0); // Set to 3:45 PM yesterday
    
    console.log('\n📅 Creating visitors for yesterday:', yesterday.toISOString().split('T')[0]);
    
    // Visitor 1 - Morning
    const visitor1 = new Visitor({
      name: 'Priya Mehta',
      email: 'priya.mehta@techcorp.com',
      phone: '+91 98765 12345',
      organization: 'TechCorp Industries',
      region: 'Mumbai',
      service: 'Water Quality Testing',
      subservice: 'Industrial Water Analysis',
      enquiryDetails: 'Need comprehensive water quality testing for our manufacturing facility. Testing should include pH, TDS, heavy metals, and microbial analysis.',
      source: 'chatbot',
      status: 'enquiry_required',
      agentName: 'Sanjana Pawar',
      amount: 15000,
      isConverted: false,
      createdAt: yesterday,
      updatedAt: yesterday,
      lastInteractionAt: yesterday
    });
    
    // Visitor 2 - Afternoon
    const visitor2 = new Visitor({
      name: 'Amit Sharma',
      email: 'amit.sharma@greenenergy.in',
      phone: '+91 98765 67890',
      organization: 'Green Energy Solutions',
      region: 'Pune',
      service: 'Air Quality Monitoring',
      subservice: 'Ambient Air Quality',
      enquiryDetails: 'Require air quality monitoring services for our solar plant site. Need PM2.5, PM10, SO2, NO2 testing as per CPCB guidelines.',
      source: 'website',
      status: 'contact_initiated',
      agentName: 'Sanjana Pawar',
      salesExecutiveName: 'Shreyas',
      amount: 25000,
      isConverted: false,
      createdAt: yesterday2,
      updatedAt: yesterday2,
      lastInteractionAt: yesterday2
    });
    
    // Save visitors
    await visitor1.save();
    await visitor2.save();
    
    console.log('\n✅ Successfully created 2 visitors for yesterday!');
    console.log('\n📊 Visitor Details:');
    console.log('   1. Priya Mehta - Water Quality Testing (10:30 AM)');
    console.log('      Organization: TechCorp Industries');
    console.log('      Amount: ₹15,000');
    console.log('      Status: Enquiry Required');
    console.log('');
    console.log('   2. Amit Sharma - Air Quality Monitoring (3:45 PM)');
    console.log('      Organization: Green Energy Solutions');
    console.log('      Amount: ₹25,000');
    console.log('      Status: Contact Initiated');
    console.log('\n🎉 Data added successfully!');
    console.log('🔄 Refresh your dashboard to see the visitors in:');
    console.log('   - Visitors page');
    console.log('   - Daily Visitors graph (will show 2 for yesterday)');
    console.log('   - Statistics will update');
    console.log('\n📈 Your Daily Visitors graph will now show:');
    console.log('   Yesterday: 2 visitors');
    console.log('   Today: 0 visitors (so far)');
    
  } catch (error) {
    console.error('\n❌ Error adding visitors:', error.message);
  } finally {
    await mongoose.connection.close();
    console.log('\n👋 Database connection closed');
  }
}

// Run the script
addYesterdayVisitors();

