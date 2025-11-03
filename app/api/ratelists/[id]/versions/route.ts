import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongo';
import RateList from '@/lib/models/RateList';
import { corsHeaders } from '@/lib/cors';

// Handle CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

// GET /api/ratelists/:id/versions - List all versions
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    console.log(`🔄 GET /api/ratelists/${id}/versions - Listing versions`);
    
    await connectMongo();
    console.log('✅ Connected to MongoDB');

    const rateList = await RateList.findById(id).lean();

    if (!rateList) {
      return NextResponse.json({
        success: false,
        message: 'Rate list not found'
      }, { status: 404, headers: corsHeaders });
    }

    // Sort versions by createdAt descending
    const versions = rateList.versions?.sort((a, b) => 
      new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    ) || [];

    return NextResponse.json({
      success: true,
      message: `Found ${versions.length} versions`,
      data: {
        category: rateList.category,
        currentVersion: rateList.currentVersion,
        versions: versions.map(v => ({
          versionNumber: v.versionNumber,
          testsCount: v.tests?.length || 0,
          notes: v.notes,
          createdBy: v.createdBy,
          createdAt: v.createdAt,
          isActive: v.versionNumber === rateList.currentVersion
        }))
      }
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('❌ Get versions error:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to fetch versions',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500, headers: corsHeaders });
  }
}

// PUT /api/ratelists/:id/activate/:version - Activate a specific version
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    const versionNumber = parseInt(body.version);
    const activationNotes = body.notes || 'Version restored';
    const activatedBy = body.activatedBy || 'Admin';

    console.log(`🔄 PUT /api/ratelists/${id}/activate - Activating version ${versionNumber}`);
    
    await connectMongo();
    console.log('✅ Connected to MongoDB');

    const rateList = await RateList.findById(id);

    if (!rateList) {
      return NextResponse.json({
        success: false,
        message: 'Rate list not found'
      }, { status: 404, headers: corsHeaders });
    }

    // Find the version to activate
    const versionToActivate = rateList.versions?.find(v => v.versionNumber === versionNumber);

    if (!versionToActivate) {
      return NextResponse.json({
        success: false,
        message: `Version ${versionNumber} not found`
      }, { status: 404, headers: corsHeaders });
    }

    if (versionToActivate.versionNumber === rateList.currentVersion) {
      return NextResponse.json({
        success: false,
        message: `Version ${versionNumber} is already active`
      }, { status: 400, headers: corsHeaders });
    }

    // Create a new version snapshot of current state before switching
    const prevVersionSnapshot = {
      versionNumber: rateList.currentVersion,
      tests: rateList.tests,
      notes: `Backed up before activating v${versionNumber}`,
      createdBy: 'System',
      createdAt: new Date()
    };

    // Activate the version by updating tests and currentVersion
    rateList.tests = versionToActivate.tests;
    rateList.currentVersion = versionNumber;
    rateList.lastUpdated = new Date();
    
    // Add snapshot of old version to versions array if it doesn't exist
    if (!rateList.versions?.some(v => v.versionNumber === prevVersionSnapshot.versionNumber && 
        v.versionNumber !== versionNumber)) {
      rateList.versions?.push(prevVersionSnapshot);
    }

    await rateList.save();

    console.log(`✅ Activated version ${versionNumber} for rate list ${rateList.category}`);

    return NextResponse.json({
      success: true,
      message: `Version ${versionNumber} activated successfully`,
      data: {
        category: rateList.category,
        previousVersion: prevVersionSnapshot.versionNumber,
        newVersion: versionNumber,
        testsCount: rateList.tests.length,
        activatedBy: activatedBy,
        activatedAt: new Date()
      }
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('❌ Activate version error:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to activate version',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500, headers: corsHeaders });
  }
}

