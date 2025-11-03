const mongoose = require('mongoose');

const MONGODB_URI = process.env.MONGODB_URI || 'mongodb+srv://himani:ems@ems.z3zxn2h.mongodb.net/?retryWrites=true&w=majority&appName=EMS';

// Service mapping: old service names -> new standardized service names
const SERVICE_MAPPING = {
  // Direct matches
  'Water Testing': 'Water Testing',
  'Food Testing': 'Food Testing',
  'Environmental Testing': 'Environmental Testing',
  'Environment Testing': 'Environmental Testing', // Variant spelling
  
  // Chemical Testing -> Food Testing (chemical analysis is often part of food testing)
  'Chemical Testing': 'Food Testing',
  
  // General Inquiry -> Others
  'General Inquiry': 'Others',
  'General Testing': 'Others',
  
  // Microbiology -> Food Testing (microbiological testing is often food-related)
  'Microbiology': 'Food Testing',
  
  // Shelf Life -> Food Testing (shelf life studies are food-related)
  'Shelf Life': 'Food Testing',
  'Shelf-Life Study': 'Food Testing'
};

const VisitorSchema = new mongoose.Schema({}, { 
  timestamps: true, 
  collection: "visitors",
  strict: false 
});

const EnquirySchema = new mongoose.Schema({}, { 
  timestamps: true, 
  collection: "enquiries",
  strict: false 
});

async function migrateServices() {
  try {
    console.log('🔄 Connecting to MongoDB...');
    await mongoose.connect(MONGODB_URI);
    console.log('✅ Connected to MongoDB\n');

    const Visitor = mongoose.models.Visitor || mongoose.model('Visitor', VisitorSchema);
    const Enquiry = mongoose.models.Enquiry || mongoose.model('Enquiry', EnquirySchema);

    console.log('═══════════════════════════════════════════════════════════');
    console.log('📊 MIGRATION: Normalizing Services to 4 Types');
    console.log('═══════════════════════════════════════════════════════════\n');

    // Process Visitors
    console.log('📝 Processing Visitors collection...');
    const visitors = await Visitor.find({ service: { $exists: true, $ne: null, $ne: '' } }).lean();
    
    let visitorUpdates = 0;
    let visitorUnmapped = [];
    
    for (const visitor of visitors) {
      const oldService = visitor.service;
      const newService = SERVICE_MAPPING[oldService] || 'Others';
      
      if (oldService !== newService) {
        await Visitor.updateOne(
          { _id: visitor._id },
          { $set: { service: newService } }
        );
        visitorUpdates++;
        console.log(`   ✓ Updated: "${oldService}" → "${newService}" (ID: ${visitor._id})`);
      }
      
      if (!SERVICE_MAPPING[oldService] && oldService !== 'Others') {
        visitorUnmapped.push(oldService);
      }
    }
    
    console.log(`\n✅ Visitors: Updated ${visitorUpdates} out of ${visitors.length} documents\n`);

    // Process Enquiries
    console.log('📝 Processing Enquiries collection...');
    const enquiries = await Enquiry.find({ service: { $exists: true, $ne: null, $ne: '' } }).lean();
    
    let enquiryUpdates = 0;
    let enquiryUnmapped = [];
    
    for (const enquiry of enquiries) {
      const oldService = enquiry.service;
      const newService = SERVICE_MAPPING[oldService] || 'Others';
      
      if (oldService !== newService) {
        await Enquiry.updateOne(
          { _id: enquiry._id },
          { $set: { service: newService } }
        );
        enquiryUpdates++;
        console.log(`   ✓ Updated: "${oldService}" → "${newService}" (ID: ${enquiry._id})`);
      }
      
      if (!SERVICE_MAPPING[oldService] && oldService !== 'Others') {
        enquiryUnmapped.push(oldService);
      }
    }
    
    console.log(`\n✅ Enquiries: Updated ${enquiryUpdates} out of ${enquiries.length} documents\n`);

    // Summary
    console.log('═══════════════════════════════════════════════════════════');
    console.log('📊 MIGRATION SUMMARY');
    console.log('═══════════════════════════════════════════════════════════\n');
    console.log(`   Visitors updated: ${visitorUpdates}`);
    console.log(`   Enquiries updated: ${enquiryUpdates}`);
    console.log(`   Total updated: ${visitorUpdates + enquiryUpdates}\n`);
    
    if (visitorUnmapped.length > 0 || enquiryUnmapped.length > 0) {
      const allUnmapped = [...new Set([...visitorUnmapped, ...enquiryUnmapped])];
      console.log('⚠️  Services not in mapping (were set to "Others"):');
      allUnmapped.forEach(svc => console.log(`      - ${svc}`));
      console.log('');
    }

    // Verify final state
    console.log('═══════════════════════════════════════════════════════════');
    console.log('✅ VERIFICATION: Services After Migration');
    console.log('═══════════════════════════════════════════════════════════\n');
    
    const finalVisitorServices = await Visitor.distinct('service', { service: { $exists: true, $ne: null, $ne: '' } });
    const finalEnquiryServices = await Enquiry.distinct('service', { service: { $exists: true, $ne: null, $ne: '' } });
    const allFinalServices = [...new Set([...finalVisitorServices, ...finalEnquiryServices])].sort();
    
    console.log('   Final services in database:');
    allFinalServices.forEach((svc, idx) => {
      console.log(`   ${idx + 1}. ${svc}`);
    });
    
    const validServices = ['Water Testing', 'Food Testing', 'Environmental Testing', 'Others'];
    const invalidServices = allFinalServices.filter(s => !validServices.includes(s));
    
    if (invalidServices.length > 0) {
      console.log(`\n   ⚠️  Warning: ${invalidServices.length} service(s) still not standardized:`);
      invalidServices.forEach(svc => console.log(`      - ${svc}`));
    } else {
      console.log('\n   ✅ All services are now standardized to the 4 main types!');
    }

    await mongoose.disconnect();
    console.log('\n✅ Disconnected from MongoDB');
    
  } catch (error) {
    console.error('❌ Error:', error);
    process.exit(1);
  }
}

migrateServices();
