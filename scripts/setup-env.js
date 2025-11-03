const fs = require('fs');
const path = require('path');

// Configuration
const ENV_FILE = path.join(__dirname, '..', '.env.local');
const ENV_EXAMPLE_FILE = path.join(__dirname, '..', '.env.example');

// MongoDB connection string
const MONGODB_URI = 'mongodb+srv://himani:ems@ems.z3zxn2h.mongodb.net/?retryWrites=true&w=majority&appName=EMS';

console.log('🔧 Setting up environment variables...\n');

// Check if .env.local already exists
if (fs.existsSync(ENV_FILE)) {
  console.log('⚠️  .env.local already exists');
  console.log('📝 Current .env.local contents:');
  console.log('─────────────────────────────────────────────────');
  const currentContent = fs.readFileSync(ENV_FILE, 'utf8');
  console.log(currentContent);
  console.log('─────────────────────────────────────────────────\n');
  console.log('✅ Environment already configured');
  process.exit(0);
}

// Create .env.local from example
if (!fs.existsSync(ENV_EXAMPLE_FILE)) {
  console.log('❌ .env.example not found. Creating it...');
  
  const exampleContent = `# MongoDB Connection String
# Replace with your actual MongoDB Atlas connection string
# Format: mongodb+srv://username:password@cluster.mongodb.net/?retryWrites=true&w=majority
MONGODB_URI=mongodb+srv://username:password@cluster.mongodb.net/database?retryWrites=true&w=majority

# JWT Secret for authentication
# Generate a strong random string for production
JWT_SECRET=your-secret-jwt-key-change-this-in-production

# Node Environment
NODE_ENV=development

# API Base URL (optional - will auto-detect in browser)
# NEXT_PUBLIC_API_BASE=http://localhost:3000
`;
  
  fs.writeFileSync(ENV_EXAMPLE_FILE, exampleContent);
  console.log('✅ Created .env.example');
}

// Create .env.local
const envContent = `# MongoDB Connection String
MONGODB_URI=${MONGODB_URI}

# JWT Secret for authentication
JWT_SECRET=your-secret-jwt-key-change-this-in-production

# Node Environment
NODE_ENV=development

# API Base URL (optional - will auto-detect)
# NEXT_PUBLIC_API_BASE=http://localhost:3000
`;

fs.writeFileSync(ENV_FILE, envContent);

console.log('✅ Created .env.local');
console.log('\n📋 Environment variables set:');
console.log('─────────────────────────────────────────────────');
console.log(envContent);
console.log('─────────────────────────────────────────────────\n');
console.log('✅ Environment setup complete!');
console.log('⚠️  Note: .env.local contains sensitive credentials and is git-ignored.');
console.log('📝 Remember to restart your development server after this change.\n');

