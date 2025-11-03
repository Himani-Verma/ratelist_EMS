const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://himani:ems@ems.z3zxn2h.mongodb.net/?retryWrites=true&w=majority&appName=EMS';

const VisitorSchema = new mongoose.Schema({
  name: { type: String, required: true },
  email: { type: String, required: true },
  phone: String,
  organization: String,
  region: String,
  service: String,
  subservice: String,
  enquiryDetails: String,
  source: String,
  status: String,
  // ... other fields
}, { 
  timestamps: true, 
  collection: "visitors",
  strict: false
});

const EnquirySchema = new mongoose.Schema({
  visitorId: { type: mongoose.Schema.Types.ObjectId, ref: "Visitor" },
  visitorName: String,
  phoneNumber: String,
  email: String,
  service: String,
  subservice: String,
  enquiryDetails: String,
  status: String,
  // ... other fields
}, { 
  timestamps: true, 
  collection: "enquiries",
  strict: false
});

async function listServicesAndSubservices() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const Visitor = mongoose.models.Visitor || mongoose.model('Visitor', VisitorSchema);
    const Enquiry = mongoose.models.Enquiry || mongoose.model('Enquiry', EnquirySchema);

    // Get distinct services from Visitors
    console.log('📊 Fetching services and subservices from Visitors collection...\n');
    const visitorServices = await Visitor.distinct('service', { service: { $exists: true, $ne: null, $ne: '' } });
    const visitorSubservices = await Visitor.distinct('subservice', { subservice: { $exists: true, $ne: null, $ne: '' } });

    // Get distinct services from Enquiries
    const enquiryServices = await Enquiry.distinct('service', { service: { $exists: true, $ne: null, $ne: '' } });
    const enquirySubservices = await Enquiry.distinct('subservice', { subservice: { $exists: true, $ne: null, $ne: '' } });

    // Combine and deduplicate
    const allServices = [...new Set([...visitorServices, ...enquiryServices])].sort();
    const allSubservices = [...new Set([...visitorSubservices, ...enquirySubservices])].sort();

    // Get service-subservice pairs from Visitors
    const visitorPairs = await Visitor.find(
      { service: { $exists: true, $ne: null, $ne: '' }, subservice: { $exists: true, $ne: null, $ne: '' } },
      { service: 1, subservice: 1 }
    ).lean();

    // Get service-subservice pairs from Enquiries
    const enquiryPairs = await Enquiry.find(
      { service: { $exists: true, $ne: null, $ne: '' }, subservice: { $exists: true, $ne: null, $ne: '' } },
      { service: 1, subservice: 1 }
    ).lean();

    // Combine all pairs
    const allPairs = [...visitorPairs, ...enquiryPairs];
    
    // Group subservices by service
    const serviceSubserviceMap = {};
    allPairs.forEach(pair => {
      if (!serviceSubserviceMap[pair.service]) {
        serviceSubserviceMap[pair.service] = new Set();
      }
      serviceSubserviceMap[pair.service].add(pair.subservice);
    });

    // Convert Sets to Arrays and sort
    Object.keys(serviceSubserviceMap).forEach(service => {
      serviceSubserviceMap[service] = Array.from(serviceSubserviceMap[service]).sort();
    });

    console.log('═══════════════════════════════════════════════════════════');
    console.log('📋 ALL SERVICES IN DATABASE');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    if (allServices.length === 0) {
      console.log('   No services found in database.\n');
    } else {
      allServices.forEach((service, index) => {
        console.log(`   ${index + 1}. ${service}`);
      });
      console.log(`\n   Total: ${allServices.length} unique service(s)\n`);
    }

    console.log('═══════════════════════════════════════════════════════════');
    console.log('📋 ALL SUBSERVICES IN DATABASE');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    if (allSubservices.length === 0) {
      console.log('   No subservices found in database.\n');
    } else {
      allSubservices.forEach((subservice, index) => {
        console.log(`   ${index + 1}. ${subservice}`);
      });
      console.log(`\n   Total: ${allSubservices.length} unique subservice(s)\n`);
    }

    console.log('═══════════════════════════════════════════════════════════');
    console.log('📋 SERVICES WITH THEIR SUBSERVICES');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    if (Object.keys(serviceSubserviceMap).length === 0) {
      console.log('   No service-subservice pairs found.\n');
    } else {
      Object.keys(serviceSubserviceMap).sort().forEach((service, index) => {
        console.log(`   ${index + 1}. ${service}`);
        if (serviceSubserviceMap[service].length > 0) {
          serviceSubserviceMap[service].forEach((subservice, subIndex) => {
            console.log(`      ${subIndex + 1}. ${subservice}`);
          });
        } else {
          console.log('      (No subservices)');
        }
        console.log('');
      });
    }

    // Count documents
    const visitorCount = await Visitor.countDocuments({ service: { $exists: true, $ne: null, $ne: '' } });
    const enquiryCount = await Enquiry.countDocuments({ service: { $exists: true, $ne: null, $ne: '' } });
    
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📊 STATISTICS');
    console.log('═══════════════════════════════════════════════════════════\n');
    console.log(`   Visitors with service: ${visitorCount}`);
    console.log(`   Enquiries with service: ${enquiryCount}`);
    console.log(`   Total documents with service: ${visitorCount + enquiryCount}\n`);

    await mongoose.disconnect();
    console.log('✅ Disconnected from MongoDB');
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

listServicesAndSubservices();
