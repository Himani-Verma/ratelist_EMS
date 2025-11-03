import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongo';
import RateList from '@/lib/models/RateList';
import { corsHeaders } from '@/lib/cors';

// Handle CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

// GET /api/ratelists/:id - Get single rate list
export async function GET(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    console.log(`🔄 GET /api/ratelists/${id} - Fetching rate list`);
    
    await connectMongo();
    console.log('✅ Connected to MongoDB');

    const rateList = await RateList.findById(id)
      .populate('service_id', 'name category')
      .lean();

    if (!rateList) {
      return NextResponse.json({
        success: false,
        message: 'Rate list not found'
      }, { status: 404, headers: corsHeaders });
    }

    return NextResponse.json({
      success: true,
      message: 'Rate list fetched successfully',
      data: {
        _id: rateList._id.toString(),
        category: rateList.category,
        service: {
          _id: rateList.service_id?.toString(),
          name: rateList.service_id?.name,
          category: rateList.service_id?.category
        },
        tests: rateList.tests,
        versionsCount: rateList.versions?.length || 0,
        currentVersion: rateList.currentVersion || 1,
        isActive: rateList.isActive,
        lastUpdated: rateList.lastUpdated,
        createdAt: rateList.createdAt
      }
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('❌ Get rate list error:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to fetch rate list',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500, headers: corsHeaders });
  }
}

// PUT /api/ratelists/:id - Update rate list metadata
export async function PUT(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    const body = await request.json();
    console.log(`🔄 PUT /api/ratelists/${id} - Updating rate list`);
    
    await connectMongo();
    console.log('✅ Connected to MongoDB');

    const { category, isActive } = body;
    
    const updateData: any = {
      lastUpdated: new Date()
    };

    if (category) updateData.category = category;
    if (isActive !== undefined) updateData.isActive = isActive;

    const rateList = await RateList.findByIdAndUpdate(
      id,
      { $set: updateData },
      { new: true, runValidators: true }
    );

    if (!rateList) {
      return NextResponse.json({
        success: false,
        message: 'Rate list not found'
      }, { status: 404, headers: corsHeaders });
    }

    console.log(`✅ Updated rate list: ${rateList.category}`);

    return NextResponse.json({
      success: true,
      message: 'Rate list updated successfully',
      data: {
        category: rateList.category,
        isActive: rateList.isActive,
        lastUpdated: rateList.lastUpdated
      }
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('❌ Update rate list error:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to update rate list',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500, headers: corsHeaders });
  }
}

// DELETE /api/ratelists/:id - Soft delete
export async function DELETE(
  request: NextRequest,
  { params }: { params: { id: string } }
) {
  try {
    const { id } = params;
    console.log(`🔄 DELETE /api/ratelists/${id} - Soft deleting rate list`);
    
    await connectMongo();
    console.log('✅ Connected to MongoDB');

    const rateList = await RateList.findByIdAndUpdate(
      id,
      { 
        $set: { 
          isActive: false,
          lastUpdated: new Date()
        }
      },
      { new: true }
    );

    if (!rateList) {
      return NextResponse.json({
        success: false,
        message: 'Rate list not found'
      }, { status: 404, headers: corsHeaders });
    }

    console.log(`✅ Soft deleted rate list: ${rateList.category}`);

    return NextResponse.json({
      success: true,
      message: 'Rate list deleted successfully',
      data: {
        category: rateList.category,
        deletedAt: rateList.lastUpdated,
        isActive: rateList.isActive
      }
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('❌ Delete rate list error:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to delete rate list',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500, headers: corsHeaders });
  }
}

