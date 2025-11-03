const mongoose = require('mongoose');
const path = require('path');

// MongoDB connection URL - adjust if needed
const MONGODB_URI = process.env.MONGODB_URI || 'mongodb://localhost:27017/envirocare_ems';

// Connect to MongoDB
async function connectDB() {
  try {
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB');
  } catch (error) {
    console.error('❌ MongoDB connection error:', error);
    process.exit(1);
  }
}

// Define Visitor Schema (inline for the script)
const VisitorSchema = new mongoose.Schema(
  {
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
    comments: String,
    amount: { type: Number, default: 0 },
    isConverted: { type: Boolean, default: false },
    lastInteractionAt: Date,
  },
  { timestamps: true }
);

const Visitor = mongoose.models.Visitor || mongoose.model('Visitor', VisitorSchema);

// Sample data generator
function generateVisitors() {
  const names = ['John Doe', 'Jane Smith', 'Bob Johnson', 'Alice Williams', 'Charlie Brown', 'Diana Prince', 'Eve Anderson', 'Frank Miller'];
  const services = ['Water Quality Testing', 'Air Quality Monitoring', 'Waste Management', 'Environmental Consulting', 'Compliance Auditing'];
  const regions = ['Mumbai', 'Delhi', 'Bangalore', 'Chennai', 'Pune', 'Hyderabad'];
  const sources = ['chatbot', 'website', 'email', 'phone'];
  const statuses = ['enquiry_required', 'contacted', 'proposal_sent', 'converted'];
  
  const visitors = [];
  const today = new Date();
  
  // Generate visitors for the last 7 days
  for (let day = 6; day >= 0; day--) {
    const date = new Date(today);
    date.setDate(date.getDate() - day);
    date.setHours(Math.floor(Math.random() * 12) + 8, Math.floor(Math.random() * 60), 0, 0); // Random time between 8 AM and 8 PM
    
    // Generate 2-8 visitors per day with variation
    const visitorCount = Math.floor(Math.random() * 7) + 2;
    
    for (let i = 0; i < visitorCount; i++) {
      const name = names[Math.floor(Math.random() * names.length)];
      const service = services[Math.floor(Math.random() * services.length)];
      
      const visitor = {
        name: `${name} ${day}${i}`,
        email: `visitor${day}${i}@example.com`,
        phone: `+91 ${Math.floor(Math.random() * 9000000000) + 1000000000}`,
        organization: `Company ${day}${i}`,
        region: regions[Math.floor(Math.random() * regions.length)],
        service: service,
        enquiryDetails: `Interested in ${service} for our facility`,
        source: sources[Math.floor(Math.random() * sources.length)],
        status: statuses[Math.floor(Math.random() * statuses.length)],
        amount: Math.floor(Math.random() * 50000) + 10000,
        isConverted: Math.random() > 0.7,
        createdAt: date,
        updatedAt: date,
        lastInteractionAt: date
      };
      
      visitors.push(visitor);
    }
  }
  
  return visitors;
}

// Main function
async function createTestVisitors() {
  try {
    await connectDB();
    
    console.log('🔄 Generating test visitors...');
    const visitors = generateVisitors();
    
    console.log(`📝 Creating ${visitors.length} test visitors...`);
    
    // Insert visitors
    const result = await Visitor.insertMany(visitors);
    
    console.log(`✅ Successfully created ${result.length} test visitors!`);
    
    // Show summary by day
    const summary = {};
    visitors.forEach(v => {
      const dateKey = v.createdAt.toISOString().split('T')[0];
      summary[dateKey] = (summary[dateKey] || 0) + 1;
    });
    
    console.log('\n📊 Visitors by day:');
    Object.entries(summary).sort().forEach(([date, count]) => {
      console.log(`  ${date}: ${count} visitors`);
    });
    
    console.log('\n🎉 Test data created successfully!');
    console.log('🌐 Refresh your dashboard to see the visitor graph with real data!');
    
  } catch (error) {
    console.error('❌ Error creating test visitors:', error);
  } finally {
    await mongoose.connection.close();
    console.log('👋 Database connection closed');
  }
}

// Run the script
createTestVisitors();

