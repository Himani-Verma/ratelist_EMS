# Admin Rate List Manager - Current Status

## ✅ COMPLETED

### 1. **Model Updates** ✅
**Files:**
- `cms/lib/models/RateList.ts`
- `scripts/seed-rate-lists.js`

**Changes:**
```typescript
// Added to RateList interface:
versions: IVersion[]              // Version history
currentVersion: number             // Current version number  
isActive: boolean                  // Soft delete flag

// Version structure:
interface IVersion {
  versionNumber: number;
  tests: ITest[];
  notes?: string;
  createdBy: string;
  createdAt: Date;
}
```

### 2. **Excel Upload Endpoint** ✅
**File:** `cms/app/api/ratelists/upload/route.ts`

**Features:**
- ✅ Accepts Excel files (.xlsx, .xls)
- ✅ Parses and validates data
- ✅ Maps Excel columns to database fields
- ✅ Links to service via `service_id`
- ✅ Creates/updates rate lists

**Ready to add versioning support:**
```typescript
// Add this inside upload/route.ts after parsing tests:
if (versioning) {
  const newVersion = {
    versionNumber: existingRateList.currentVersion + 1,
    tests: tests,
    notes: notes || 'Excel upload',
    createdBy: userName,
    createdAt: new Date()
  };
  
  await RateList.findOneAndUpdate(
    { _id: rateList._id },
    {
      $set: { 
        tests: tests,
        currentVersion: newVersion.versionNumber,
        lastUpdated: new Date()
      },
      $push: { versions: newVersion }
    }
  );
}
```

## 📋 TODO - What Needs Implementation

### 1. Admin API Routes (Backend)

**Priority:** HIGH

**Files to create:**
- `cms/app/api/admin/ratelists/route.ts`
- `cms/app/api/admin/ratelists/[id]/route.ts`
- `cms/app/api/admin/ratelists/[id]/versions/route.ts`

**Required Endpoints:**
```
GET    /api/admin/ratelists              # List all (paginated)
POST   /api/admin/ratelists              # Create new
GET    /api/admin/ratelists/:id          # Get one
PUT    /api/admin/ratelists/:id          # Update
DELETE /api/admin/ratelists/:id          # Soft delete
GET    /api/admin/ratelists/:id/versions # List versions
POST   /api/admin/ratelists/:id/versions # Create version
PUT    /api/admin/ratelists/:id/versions # Restore version
```

### 2. Frontend Components

**Priority:** HIGH

**Files to create:**
- `cms/components/admin/RateListEditor.tsx` - Form component
- `cms/components/admin/RateListUploader.tsx` - Upload with preview
- `cms/components/admin/RateListVersions.tsx` - Version history

**Dependencies:**
```bash
npm install xlsx
```

### 3. Admin Page

**Priority:** MEDIUM

**Files to create:**
- `cms/app/dashboard/admin/rate-lists/page.tsx`

**Required Features:**
- Table with rate lists
- Pagination
- Search/filter
- Action buttons (Edit, Upload, Delete, Versions)
- Modals for editor/uploader

### 4. Sidebar Navigation

**Priority:** LOW

**Update:** `cms/components/Sidebar.tsx`

Add "Rate Lists" link under Admin section.

### 5. Testing

**Priority:** LOW

- Unit tests for parsing
- Integration tests for upload
- E2E tests for admin flow

## 🚀 Quick Start Guide

### To Add Versioning Support (30 mins):

**Update `cms/app/api/ratelists/upload/route.ts`:**

```typescript
// Around line 150-180 (in POST handler, after parsing tests):

const versioning = formData.get('versioning') === 'true';
const notes = formData.get('notes') || 'Excel upload';
const createdBy = formData.get('createdBy') || 'System';

if (existingRateList) {
  const newVersionNumber = existingRateList.currentVersion + 1;
  
  const newVersion = {
    versionNumber: newVersionNumber,
    tests: tests,
    notes: notes,
    createdBy: createdBy,
    createdAt: new Date()
  };
  
  await RateList.findOneAndUpdate(
    { category: category.trim() },
    {
      $set: { 
        tests: tests,
        currentVersion: newVersionNumber,
        lastUpdated: new Date()
      },
      $push: { versions: newVersion }
    },
    { new: true }
  );
}
```

### To Create Admin API Routes (2-3 hours):

**Template for `cms/app/api/admin/ratelists/route.ts`:**

```typescript
import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongo';
import RateList from '@/lib/models/RateList';
import Service from '@/lib/models/Service';
import { corsHeaders } from '@/lib/cors';

// Check admin authorization
async function verifyAdmin(request: NextRequest) {
  // Add your auth logic here
  return true; // Placeholder
}

export async function GET(request: NextRequest) {
  try {
    // Verify admin
    if (!(await verifyAdmin(request))) {
      return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
    }
    
    await connectMongo();
    
    // Get query params for pagination
    const { searchParams } = new URL(request.url);
    const page = parseInt(searchParams.get('page') || '1');
    const limit = parseInt(searchParams.get('limit') || '10');
    const category = searchParams.get('category');
    const serviceId = searchParams.get('service_id');
    
    // Build query
    const query: any = { isActive: true };
    if (category) query.category = category;
    if (serviceId) query.service_id = serviceId;
    
    // Fetch with pagination
    const skip = (page - 1) * limit;
    const rateLists = await RateList.find(query)
      .populate('service_id', 'name')
      .sort({ lastUpdated: -1 })
      .skip(skip)
      .limit(limit)
      .lean();
    
    const total = await RateList.countDocuments(query);
    
    return NextResponse.json({
      success: true,
      rateLists: rateLists.map(rl => ({
        _id: rl._id.toString(),
        category: rl.category,
        service_name: rl.service_id?.name,
        testsCount: rl.tests.length,
        versionsCount: rl.versions.length,
        currentVersion: rl.currentVersion,
        lastUpdated: rl.lastUpdated
      })),
      pagination: {
        page,
        limit,
        total,
        totalPages: Math.ceil(total / limit)
      }
    }, { headers: corsHeaders });
    
  } catch (error) {
    return NextResponse.json({
      success: false,
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500, headers: corsHeaders });
  }
}

export async function POST(request: NextRequest) {
  // Create new rate list with version 1
}

export async function PUT(request: NextRequest) {
  // Update rate list metadata
}
```

## 📊 Implementation Priority

**Phase 1 - Core Functionality (4-6 hours):**
1. ✅ Model versioning support
2. ⏳ Enhance upload with versioning
3. ⏳ Admin list endpoint (GET /api/admin/ratelists)
4. ⏳ Admin detail endpoint (GET /api/admin/ratelists/:id)

**Phase 2 - Frontend (6-8 hours):**
5. ⏳ Build RateListUploader component
6. ⏳ Build RateListEditor component  
7. ⏳ Create admin page with table

**Phase 3 - Advanced (4-6 hours):**
8. ⏳ Build RateListVersions component
9. ⏳ Version restore functionality
10. ⏳ Diff viewer
11. ⏳ Testing

**Total Estimated Time:** 14-20 hours

## 🎯 Current Status Summary

✅ **Backend Foundation:** Complete (model, upload API base)
⏳ **Admin APIs:** Not started (needs implementation)
⏳ **Frontend Components:** Not started (needs implementation)
⏳ **Admin Page:** Not started (needs implementation)

**Ready for:** Backend is ready, just need to add versioning to upload endpoint
**Blocking:** None - can proceed with frontend while adding backend features

## 📝 Next Steps

1. **Enhance upload endpoint** - Add versioning support (30 mins)
2. **Create admin API routes** - Start with GET /api/admin/ratelists (2 hours)
3. **Build uploader component** - Install xlsx, create component (3 hours)
4. **Create admin page** - Build UI layout (2 hours)
5. **Wire it all together** - Connect frontend to backend (2 hours)

**Estimated Time to MVP:** 9-10 hours

