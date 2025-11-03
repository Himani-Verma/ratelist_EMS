import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongo';
import RateList from '@/lib/models/RateList';
import Service from '@/lib/models/Service';
import { corsHeaders } from '@/lib/cors';

// Handle CORS preflight requests
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

// GET /api/ratelists - Get all rate lists or specific service
export async function GET(request: NextRequest) {
  try {
    console.log('🔄 GET /api/ratelists - Fetching rate lists');
    
    await connectMongo();
    console.log('✅ Connected to MongoDB');

    // Get query parameters
    const { searchParams } = new URL(request.url);
    const category = searchParams.get('category');
    const serviceId = searchParams.get('service_id');

    if (serviceId) {
      // Get rate lists for a specific service
      console.log(`📋 Fetching rate lists for service_id: ${serviceId}`);
      
      const rateList = await RateList.findOne({ 
        service_id: serviceId 
      }).lean();

      if (!rateList) {
        return NextResponse.json({
          success: false,
          message: `Rate list not found for service`
        }, { status: 404, headers: corsHeaders });
      }

      console.log(`✅ Found rate list with ${rateList.tests.length} tests`);

      return NextResponse.json({
        success: true,
        rateList: {
          _id: rateList._id.toString(),
          category: rateList.category,
          service_id: rateList.service_id.toString(),
          tests: rateList.tests,
          lastUpdated: rateList.lastUpdated
        }
      }, { headers: corsHeaders });

    } else if (category) {
      // Get specific rate list by category
      console.log(`📋 Fetching rate list for category: ${category}`);
      
      const rateList = await RateList.findOne({ 
        category: category 
      }).lean();

      if (!rateList) {
        return NextResponse.json({
          success: false,
          message: `Rate list not found for category: ${category}`
        }, { status: 404, headers: corsHeaders });
      }

      console.log(`✅ Found rate list with ${rateList.tests.length} tests`);

      return NextResponse.json({
        success: true,
        rateList: {
          _id: rateList._id.toString(),
          category: rateList.category,
          service_id: rateList.service_id.toString(),
          tests: rateList.tests,
          lastUpdated: rateList.lastUpdated
        }
      }, { headers: corsHeaders });

    } else {
      // Get all rate lists (minimal info)
      console.log('📋 Fetching all rate lists');
      
      const rateLists = await RateList.find({})
        .select('category lastUpdated tests')
        .sort({ category: 1 })
        .lean();

      console.log(`✅ Found ${rateLists.length} rate lists`);

      return NextResponse.json({
        success: true,
        rateLists: rateLists.map(list => ({
          _id: list._id.toString(),
          category: list.category,
          testCount: list.tests.length,
          lastUpdated: list.lastUpdated
        })),
        total: rateLists.length
      }, { headers: corsHeaders });
    }

  } catch (error) {
    console.error('❌ Rate lists API error:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to fetch rate lists',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500, headers: corsHeaders });
  }
}

// POST /api/ratelists - Create or update rate list
export async function POST(request: NextRequest) {
  try {
    console.log('🔄 POST /api/ratelists - Creating/updating rate list');
    
    await connectMongo();
    console.log('✅ Connected to MongoDB');

    const body = await request.json();
    const { category, service_id, tests } = body;

    // Validate required fields
    if (!category || !service_id || !Array.isArray(tests)) {
      return NextResponse.json({
        success: false,
        message: 'Category, service_id, and tests array are required'
      }, { status: 400, headers: corsHeaders });
    }

    // Validate that the service exists
    const service = await Service.findById(service_id);
    if (!service) {
      return NextResponse.json({
        success: false,
        message: 'Invalid service_id: Service not found'
      }, { status: 400, headers: corsHeaders });
    }

    // Validate tests
    if (tests.length === 0) {
      return NextResponse.json({
        success: false,
        message: 'At least one test is required'
      }, { status: 400, headers: corsHeaders });
    }

    // Validate each test
    for (const test of tests) {
      if (!test.name || typeof test.price !== 'number' || typeof test.tat_days !== 'number') {
        return NextResponse.json({
          success: false,
          message: 'Each test must have: name, price, and tat_days'
        }, { status: 400, headers: corsHeaders });
      }
      
      if (test.price < 0) {
        return NextResponse.json({
          success: false,
          message: 'Test price cannot be negative'
        }, { status: 400, headers: corsHeaders });
      }

      if (test.tat_days < 1) {
        return NextResponse.json({
          success: false,
          message: 'TAT days must be at least 1'
        }, { status: 400, headers: corsHeaders });
      }
    }

    // Check if rate list exists
    const existingRateList = await RateList.findOne({ category: category.trim() });

    let rateList;
    const updateData = {
      service_id: service_id,
      tests: tests,
      lastUpdated: new Date()
    };

    if (existingRateList) {
      // Update existing rate list
      console.log(`📝 Updating existing rate list: ${category}`);
      
      rateList = await RateList.findOneAndUpdate(
        { category: category.trim() },
        updateData,
        { new: true, runValidators: true }
      );
      
      console.log(`✅ Rate list updated successfully: ${rateList._id}`);
    } else {
      // Create new rate list
      console.log(`✨ Creating new rate list: ${category} for service: ${service.name}`);
      
      rateList = new RateList({
        category: category.trim(),
        service_id: service_id,
        tests: tests,
        lastUpdated: new Date()
      });

      await rateList.save();
      console.log(`✅ Rate list created successfully: ${rateList._id}`);
    }

    return NextResponse.json({
      success: true,
      message: existingRateList ? 'Rate list updated successfully' : 'Rate list created successfully',
      rateList: {
        _id: rateList._id.toString(),
        category: rateList.category,
        service_id: rateList.service_id.toString(),
        tests: rateList.tests,
        lastUpdated: rateList.lastUpdated
      }
    }, { headers: corsHeaders });

  } catch (error) {
    console.error('❌ Create/update rate list API error:', error);
    
    // Handle duplicate key error
    if (error instanceof Error && error.message.includes('duplicate key')) {
      return NextResponse.json({
        success: false,
        message: 'Rate list with this service name already exists'
      }, { status: 409, headers: corsHeaders });
    }

    return NextResponse.json({
      success: false,
      message: 'Failed to create/update rate list',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500, headers: corsHeaders });
  }
}

