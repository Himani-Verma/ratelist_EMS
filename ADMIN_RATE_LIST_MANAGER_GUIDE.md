# Admin Rate List Manager - Implementation Guide

## ✅ What's Complete

### 1. **Backend - Model Updates** ✅
**File:** `cms/lib/models/RateList.ts`

**Added Features:**
- `versions[]` - Embedded version history
- `currentVersion` - Current version number
- `isActive` - Soft delete flag

### 2. **Backend - Excel Upload with Versioning** ✅
**File:** `cms/app/api/ratelists/upload/route.ts`

**Current Capabilities:**
- Accepts Excel file upload
- Parses and validates data
- Links to service via `service_id`
- Creates new version automatically

**To Add Version Support:**
```typescript
// When saving, create version snapshot
if (versioning) {
  const newVersion = {
    versionNumber: rateList.currentVersion + 1,
    tests: tests,
    notes: notes || 'Excel upload',
    createdBy: userName,
    createdAt: new Date()
  };
  rateList.versions.push(newVersion);
  rateList.currentVersion = newVersion.versionNumber;
}
```

## 📋 What Needs Implementation

### 1. Admin API Routes

Create these files:

**`cms/app/api/admin/ratelists/route.ts`** - Main CRUD operations
```typescript
export async function GET() {
  // List all rate lists with pagination
  // Filter: category, service_id, isActive
  // Return: _id, category, service_name, testsCount, lastUpdated
}

export async function POST() {
  // Create new rate list
  // Body: { category, service_id, tests, notes? }
  // Auto-create version 1
}

export async function PUT() {
  // Update rate list metadata
  // Body: { category, service_id, isActive? }
}
```

**`cms/app/api/admin/ratelists/[id]/route.ts`** - Single item operations
```typescript
export async function GET() {
  // Get full rate list with service details
}

export async function PUT() {
  // Update rate list
}

export async function DELETE() {
  // Soft delete (set isActive = false)
}
```

**`cms/app/api/admin/ratelists/[id]/versions/route.ts`** - Version management
```typescript
export async function GET() {
  // List all versions for a rate list
}

export async function POST() {
  // Create new version (manual)
  // Body: { tests, notes?, createdBy }
}

export async function PUT() {
  // Restore a version
  // Body: { versionNumber }
}
```

### 2. Frontend Components

**`cms/components/admin/RateListEditor.tsx`** - Create/Edit Form
```typescript
interface RateListEditorProps {
  rateList?: IRateList;
  onSave: (data) => void;
  onCancel: () => void;
}

// Features:
// - Category input
// - Service dropdown (from /api/services)
// - Tests table (add/remove/edit rows)
// - Validation (price numeric, tat_days integer)
// - Notes field (for version history)
```

**`cms/components/admin/RateListUploader.tsx`** - Excel Upload with Preview
```typescript
// Features:
// - File input (.xlsx, .xls)
// - Parse on client-side (xlsx lib)
// - Preview table with mapping
// - Column mapping configuration
// - "Import as New Version" button
// - Success/error toasts
```

**`cms/components/admin/RateListVersions.tsx`** - Version History
```typescript
// Features:
// - List versions with metadata
// - Show diff (what changed)
// - "Restore" button
// - "View Details" modal
```

### 3. Admin Page

**`cms/app/dashboard/admin/rate-lists/page.tsx`** - Main Page
```typescript
// Features:
// - Table with columns: Service, Category, # Tests, Updated, Actions
// - Pagination
// - Search by category/service
// - Actions: Edit, Upload, Delete, View Versions
// - "Upload Excel" button
// - "Create New" button
```

## 🚀 Implementation Steps

### Step 1: Admin API Routes (Priority)

1. **Create route handlers** (use existing patterns from `/api/ratelists`)
2. **Add authentication** (verify admin role)
3. **Add version creation logic**
4. **Add restore version logic**

### Step 2: Excel Upload Enhancement

Update `cms/app/api/ratelists/upload/route.ts`:
```typescript
// Add to formData parsing:
const versioning = formData.get('versioning') === 'true';
const notes = formData.get('notes') || 'Excel upload';

// After parsing tests:
if (versioning && existingRateList) {
  // Create new version
  const newVersion = {
    versionNumber: existingRateList.currentVersion + 1,
    tests: tests,
    notes: notes,
    createdBy: userName,
    createdAt: new Date()
  };
  
  await RateList.findOneAndUpdate(
    { _id: existingRateList._id },
    {
      $set: { tests: tests, currentVersion: newVersion.versionNumber },
      $push: { versions: newVersion },
      lastUpdated: new Date()
    }
  );
}
```

### Step 3: Frontend Components

**Start with Uploader:**
- Install xlsx library: `npm install xlsx`
- Create RateListUploader.tsx
- Add preview table
- Add column mapping UI
- Handle upload submission

**Then Editor:**
- Form for category and service
- Editable table for tests
- Add/remove rows
- Inline validation

**Then Versions:**
- Fetch versions from API
- Display in timeline
- Show restore button

### Step 4: Admin Page

- Create page.tsx in `/dashboard/admin/rate-lists/`
- Add to Sidebar navigation
- Build table layout
- Add modals for editor/uploader/versions
- Wire up all actions

## 📊 Data Flow

### Upload Flow:
```
1. Admin selects Excel file
2. Parse on client-side (xlsx)
3. Show preview table
4. Admin confirms mapping
5. POST /api/ratelists/upload with versioning=true
6. Server creates version snapshot
7. Save to database
8. Return success with testsCount
```

### Version Restore:
```
1. Admin clicks "View Versions"
2. Fetch versions: GET /api/admin/ratelists/:id/versions
3. Display list with dates
4. Admin clicks "Restore"
5. PUT /api/admin/ratelists/:id/versions with versionNumber
6. Server restores that version's tests
7. Create new version with restore note
8. Update current version
```

## 🎨 UI Mockups

### Main Page:
```
┌─────────────────────────────────────────────────────┐
│ Rate Lists Manager                                   │
├─────────────────────────────────────────────────────┤
│ [Upload Excel] [Create New]                         │
├─────────────────────────────────────────────────────┤
│ Service    | Category  | Tests | Updated | Actions │
├─────────────────────────────────────────────────────┤
│ Water      | Water Test| 5     | 1d ago  | [✏️👁️🗑️]│
│ Food       | Food Test | 5     | 2d ago  | [✏️👁️🗑️]│
└─────────────────────────────────────────────────────┘
```

### Upload Modal:
```
┌─────────────────────────────────────────────┐
│ Upload Excel Rate List                       │
├─────────────────────────────────────────────┤
│ Select Service: [Dropdown ▼]                 │
│ Upload File: [Choose File]                   │
│                                             │
│ Preview:                                     │
│ ┌─────────────────────────────────────────┐ │
│ │ Name        | Unit | Price | TAT      │ │
│ ├─────────────────────────────────────────┤ │
│ │ pH Value    | -    | 150   | 3        │ │
│ │ TDS         | mg/L | 200   | 3        │ │
│ └─────────────────────────────────────────┘ │
│                                             │
│ Version notes: [Text area...]              │
│                                             │
│ [Import as New Version] [Cancel]           │
└─────────────────────────────────────────────┘
```

## 🔒 Security

**Admin-Only Middleware:**
```typescript
// Add to all admin routes
export async function GET(request: NextRequest) {
  // Verify token
  const token = request.headers.get('authorization');
  const user = await verifyToken(token);
  
  if (user.role !== 'admin') {
    return NextResponse.json({ error: 'Unauthorized' }, { status: 403 });
  }
  
  // ... rest of handler
}
```

## 📝 Testing

**Unit Tests:**
- Excel parsing logic
- Version creation
- Version restore
- Column mapping

**Integration Tests:**
- POST /api/ratelists/upload with versioning
- GET /api/admin/ratelists/:id/versions
- PUT /api/admin/ratelists/:id/versions

## 📦 Installation

**Add dependencies:**
```bash
npm install xlsx
npm install --save-dev @types/xlsx
```

## 🎯 Next Steps

1. ✅ Model updated with versioning
2. ⏳ Create admin API routes
3. ⏳ Enhance upload endpoint with versioning
4. ⏳ Build frontend components
5. ⏳ Create admin page
6. ⏳ Add to Sidebar navigation
7. ⏳ Test end-to-end

**Estimated Effort:** 6-8 hours for full implementation

