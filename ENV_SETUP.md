# 🔐 Environment Variables Setup

This project uses environment variables for sensitive configuration like database credentials.

## 📋 Setup Instructions

### **Step 1: Create `.env.local` file**

Run the setup script:
```bash
cd cms
node scripts/setup-env.js
```

This will create `.env.local` with the necessary environment variables.

**Or manually create `.env.local` in the `cms` folder:**

```env
# MongoDB Connection String
MONGODB_URI=mongodb+srv://himani:ems@ems.z3zxn2h.mongodb.net/?retryWrites=true&w=majority&appName=EMS

# JWT Secret for authentication
JWT_SECRET=your-secret-jwt-key-change-this-in-production

# Node Environment
NODE_ENV=development

# API Base URL (optional)
# NEXT_PUBLIC_API_BASE=http://localhost:3000
```

### **Step 2: Restart Development Server**

After creating `.env.local`:
```bash
npm run dev
```

---

## 🔒 Security Notes

### **Why `.env.local`?**
- `.env.local` is git-ignored (sensitive data)
- `.env.example` is committed (template only)
- No credentials in source code

### **What's Configured:**

1. **MONGODB_URI** (Required)
   - MongoDB Atlas connection string
   - Used by all API routes

2. **JWT_SECRET** (Required for auth)
   - Secret key for JWT token signing
   - Change in production!

3. **NODE_ENV** (Optional)
   - Set to `development` or `production`
   - Auto-detected if not set

---

## 🚫 No More Hardcoded Credentials!

### **Before (❌ Bad):**
```javascript
// Hardcoded in code!
const MONGODB_URI = 'mongodb+srv://himani:ems@...';
```

### **After (✅ Good):**
```javascript
// From environment variable
const MONGODB_URI = process.env.MONGODB_URI;

if (!MONGODB_URI) {
  throw new Error('MONGODB_URI is required');
}
```

---

## 📝 Files Updated

The following files now use environment variables:

- ✅ `lib/config.ts` - Reads from `process.env.MONGODB_URI`
- ✅ `lib/mongo.ts` - Validates and uses environment variable
- ✅ `scripts/test-connection.js` - Uses dotenv
- ✅ `scripts/initialize-services.js` - Uses dotenv
- ✅ All API routes use `connectMongo()` which reads from env

---

## ⚠️ Error Messages

If you see this error:
```
❌ MONGODB_URI environment variable is not set. Please configure it in .env.local file.
```

**Solution:**
1. Run: `node scripts/setup-env.js`
2. Or manually create `.env.local`
3. Restart your dev server

---

## 🔄 Production Deployment

For production (Netlify/Vercel):
1. Go to your deployment dashboard
2. Add environment variables:
   - `MONGODB_URI` - Your MongoDB connection string
   - `JWT_SECRET` - A strong random secret
   - `NODE_ENV` - Set to `production`

---

## ✅ Validation

The system now validates environment variables:
- ✅ Checks if `MONGODB_URI` is set
- ✅ Validates URI format
- ✅ Shows helpful error messages
- ✅ Provides setup instructions

---

**Security Benefits:**
- 🔒 No credentials in source code
- 🔒 `.env.local` is git-ignored
- 🔒 Easy to update credentials
- 🔒 Safe for team collaboration
- 🔒 Production-ready configuration

