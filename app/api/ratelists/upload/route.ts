import { NextRequest, NextResponse } from 'next/server';
import { connectMongo } from '@/lib/mongo';
import RateList from '@/lib/models/RateList';
import Service from '@/lib/models/Service';
import User from '@/lib/models/User';
import { corsHeaders } from '@/lib/cors';
import * as XLSX from 'xlsx';
import { writeFile, mkdir } from 'fs/promises';
import { join } from 'path';
import { unlink, existsSync } from 'fs';
import { promisify } from 'util';
import jwt from 'jsonwebtoken';
import mongoose from 'mongoose';
import { ingestToCatalog } from '@/lib/rate-ingest/ingestToCatalog';
import { FOOD_MAPPING, ENV_MAPPING } from '@/lib/rate-ingest/mappings';

const unlinkAsync = promisify(unlink);

/**
 * Valid category enum values from Service schema
 */
const VALID_CATEGORIES = [
  'Water Testing',
  'Food Testing',
  'Environmental Testing',
  'Others'
] as const;

/**
 * Determine sheet name from service name
 */
function getSheetNameForService(serviceName: string): string {
  const normalized = serviceName.trim();
  
  if (normalized === 'Food Testing') {
    return 'Food';
  }
  
  if (normalized === 'Environment Testing' || normalized === 'Environmental Testing' || normalized === 'environmental testing') {
    return 'Environment Draft';
  }
  
  // TODO: Water Testing when available
  // if (normalized === 'Water Testing') {
  //   return 'Water';
  // }
  
  return 'Food'; // Default fallback
}

// Admin authentication helper
async function verifyAdmin(request: NextRequest): Promise<{ user: any } | { error: NextResponse }> {
  // Try to get token from Authorization header
  let token = request.headers.get('authorization')?.replace('Bearer ', '');
  
  // If not in header, try cookies
  if (!token) {
    const cookies = request.cookies;
    token = cookies.get('ems_token')?.value || cookies.get('token')?.value || null;
  }

  if (!token) {
    return { error: NextResponse.json({ 
      success: false, 
      message: 'Authentication required. Admin access only.' 
    }, { status: 401, headers: corsHeaders }) };
  }

  try {
    await connectMongo();
    const decoded = jwt.verify(token, process.env.JWT_SECRET || 'your-secret-key-here') as any;
    const user = await User.findById(decoded.userId).select('-password').lean();

    if (!user) {
      return { error: NextResponse.json({ 
        success: false, 
        message: 'User not found' 
      }, { status: 401, headers: corsHeaders }) };
    }

    if (user.role !== 'admin') {
      return { error: NextResponse.json({ 
        success: false, 
        message: 'Admin access required. Only admins can upload rate lists.' 
      }, { status: 403, headers: corsHeaders }) };
    }

    return { user };
  } catch (error) {
    return { error: NextResponse.json({ 
      success: false, 
      message: 'Invalid or expired token' 
    }, { status: 401, headers: corsHeaders }) };
  }
}

// Handle CORS preflight
export async function OPTIONS() {
  return NextResponse.json({}, { headers: corsHeaders });
}

export async function POST(request: NextRequest) {
  try {
    // Check for debug flag
    const { searchParams } = new URL(request.url);
    const ingestDebug = searchParams.get('ingestDebug') === '1';
    console.log('🔄 POST /api/ratelists/upload - Uploading Excel rate list');
    
    // Check for dry run mode
    const url = new URL(request.url);
    const dryRun = url.searchParams.get('dryRun') === '1';
    
    // Verify admin access (UPLOAD RESTRICTED TO ADMIN ONLY)
    const authResult = await verifyAdmin(request);
    if ('error' in authResult) {
      return authResult.error;
    }
    const adminUser = authResult.user;
    
    await connectMongo();
    console.log('✅ Connected to MongoDB');
    console.log(`👤 Admin user: ${adminUser.name} (${adminUser.role})`);
    if (dryRun) {
      console.log('🧪 DRY RUN MODE: No database writes will occur');
    }

    // Get form data
    const formData = await request.formData();
    const file = formData.get('file') as File;
    let serviceId = formData.get('service_id') as string;
    
    // Read explicit category from form data or query params
    const categoryOverride = (formData.get('category') as string | null)?.trim();
    const categoryQuery = url.searchParams.get('category')?.trim() || '';
    const explicitCategory = categoryOverride || categoryQuery || null;
    
    let category = explicitCategory || (formData.get('category') as string);
    const versioning = formData.get('versioning') !== 'false'; // Default true
    const notes = formData.get('notes') as string || 'Excel upload';
    const createdBy = adminUser.name || 'Admin'; // Use authenticated admin's name

    // Validation
    if (!file) {
      return NextResponse.json({
        success: false,
        message: 'No file uploaded'
      }, { status: 400, headers: corsHeaders });
    }

    // Validate explicit category if provided
    if (explicitCategory) {
      const isValidCategory = VALID_CATEGORIES.some(
        valid => valid.toLowerCase() === explicitCategory.toLowerCase()
      );
      
      if (!isValidCategory) {
        const validList = VALID_CATEGORIES.join(' | ');
        return NextResponse.json({
          success: false,
          message: `category must be one of: ${validList}`
        }, { status: 400, headers: corsHeaders });
      }
      
      // Normalize category to match enum values (handle Environment vs Environmental)
      if (explicitCategory.toLowerCase() === 'environment testing') {
        category = 'Environmental Testing';
      } else {
        // Find exact match from valid categories
        const exactMatch = VALID_CATEGORIES.find(
          valid => valid.toLowerCase() === explicitCategory.toLowerCase()
        );
        category = exactMatch || explicitCategory;
      }
      
      console.log(`📋 Using explicit category: "${category}"`);
    }

    // Service Auto-Detection Logic
    let detectedService: any = null;
    let serviceCreated = false;
    let usedExplicitCategory = false;
    
    // If explicit category is provided, use it to find/create service
    if (explicitCategory && category) {
      usedExplicitCategory = true;
      // Normalize for service lookup
      const normalizedCategory = category === 'Environmental Testing' ? 'Environment Testing' : category;
      
      // Search for service by category or name
      detectedService = await Service.findOne({
        $or: [
          { category: { $regex: new RegExp(`^${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } },
          { name: { $regex: new RegExp(`^${category.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') } }
        ]
      });
      
      if (detectedService) {
        serviceId = detectedService._id.toString();
        console.log(`✅ Found service for explicit category "${category}": ${detectedService.name}`);
      } else {
        // Create new service if not found
        detectedService = new Service({
          name: category,
          category: category,
          isActive: true,
          description: `Service for ${category}`,
          subServices: [],
          requirements: [],
          estimatedDuration: '3-5 business days'
        });
        await detectedService.save();
        serviceId = detectedService._id.toString();
        serviceCreated = true;
        console.log(`✨ Created new service for explicit category "${category}"`);
      }
    } else if (!serviceId) {
      // Fall back to filename detection if no explicit category
      const filename = file.name;
      
      // Extract service name from filename
      // Examples: "Water Testing Rate List.xlsx" → "Water Testing"
      //          "Drinking Water Testing.xlsx" → "Drinking Water Testing"
      const serviceNameMatch = filename.match(/^(.+?)\s*(?:Rate\s*List|RateList|Rates|Testing)?\.xlsx?$/i);
      const potentialServiceName = serviceNameMatch ? serviceNameMatch[1].trim() : null;
      
      if (potentialServiceName) {
        // Search for service by name (case-insensitive)
        detectedService = await Service.findOne({ 
          name: { $regex: new RegExp(`^${potentialServiceName.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}$`, 'i') }
        });
        
        if (detectedService) {
          serviceId = detectedService._id.toString();
          // Auto-set category if not provided
          if (!category) {
            category = detectedService.name;
          }
          console.log(`✅ Auto-detected service from filename: ${detectedService.name}`);
        } else {
          // Create new service if not found
          detectedService = new Service({
            name: potentialServiceName,
            category: potentialServiceName,
            isActive: true,
            description: `Service for ${potentialServiceName}`,
            subServices: [],
            requirements: [],
            estimatedDuration: '3-5 business days'
          });
          await detectedService.save();
          serviceId = detectedService._id.toString();
          serviceCreated = true;
          if (!category) {
            category = potentialServiceName;
          }
          console.log(`✨ Created new service from filename: ${potentialServiceName}`);
        }
      }
    }

    // Final validation
    if (!serviceId) {
      return NextResponse.json({
        success: false,
        message: 'Service ID is required. Could not auto-detect service from filename.'
      }, { status: 400, headers: corsHeaders });
    }

    if (!category) {
      return NextResponse.json({
        success: false,
        message: 'Category is required'
      }, { status: 400, headers: corsHeaders });
    }

    // Validate service exists
    const service = await Service.findById(serviceId);
    if (!service) {
      return NextResponse.json({
        success: false,
        message: 'Invalid service ID: Service not found'
      }, { status: 400, headers: corsHeaders });
    }
    
      // Use detected service name if available
      detectedService = detectedService || service;

    // Ensure category is set (use service name if category still not set)
    if (!category && (detectedService || service)) {
      category = (detectedService || service).name || category;
    }
    
    // Debug logging: show which path was taken
    if (usedExplicitCategory) {
      console.log(`🔍 Category source: EXPLICIT (override) → "${category}"`);
    } else if (detectedService && !serviceId) {
      console.log(`🔍 Category source: FILENAME DETECTION → "${category}"`);
    } else if (serviceId && !detectedService) {
      console.log(`🔍 Category source: SERVICE_ID PROVIDED → "${category || service.name}"`);
    }

    // Validate service name for catalog ingestion
    // Use the explicit category or detected service name
    const serviceNameForCatalog = category || (detectedService?.name || service.name);
    const sheetName = getSheetNameForService(serviceNameForCatalog);
    
    // Check if service has a mapping (for catalog ingestion)
    const hasMapping = serviceNameForCatalog === 'Food Testing' || 
                       serviceNameForCatalog === 'Environment Testing' || 
                       serviceNameForCatalog === 'Environmental Testing';
    
    if (!hasMapping && !dryRun) {
      // Only warn, don't block - allow upload to continue
      console.warn(`⚠️  No mapping configuration for service: "${serviceNameForCatalog}". Catalog ingestion will be skipped.`);
    }

    // Save file temporarily
    const bytes = await file.arrayBuffer();
    const buffer = Buffer.from(bytes);
    const filename = `upload_${Date.now()}_${file.name}`;
    const filepath = join(process.cwd(), 'temp', filename);
    
    // Ensure temp directory exists
    const fs = require('fs');
    if (!fs.existsSync(join(process.cwd(), 'temp'))) {
      fs.mkdirSync(join(process.cwd(), 'temp'), { recursive: true });
    }
    
    await writeFile(filepath, buffer);

    try {
      // Parse Excel file
      const workbook = XLSX.read(buffer, { type: 'buffer' });
      const sheetName = workbook.SheetNames[0];
      const worksheet = workbook.Sheets[sheetName];
      
      // Convert to JSON
      const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);

      if (!jsonData || jsonData.length === 0) {
        return NextResponse.json({
          success: false,
          message: 'Excel file is empty'
        }, { status: 400, headers: corsHeaders });
      }

      console.log(`📊 Found ${jsonData.length} rows in Excel`);

      // Map Excel columns to RateList tests
      const tests = jsonData.map((row: any) => {
        // Handle different possible column names (case-insensitive)
        const testName = row['Test Name'] || row['test name'] || row['TestName'] || row['Test'] || '';
        const parameters = row['Parameters/Method'] || row['Parameters'] || row['method'] || '';
        const unit = row['Unit'] || row['unit'] || '';
        const price = parseFloat(row['Price'] || row['price'] || row['Cost'] || 0);
        const tatDays = parseInt(row['TAT Days'] || row['TAT'] || row['tat_days'] || row['Days'] || 0);

        return {
          name: String(testName).trim(),
          parameters: parameters ? [String(parameters).trim()] : [],
          unit: String(unit).trim() || 'per test',
          price: isNaN(price) ? 0 : Math.max(0, price),
          tat_days: isNaN(tatDays) || tatDays < 1 ? 1 : tatDays
        };
      }).filter(test => test.name); // Filter out empty test names

      if (tests.length === 0) {
        return NextResponse.json({
          success: false,
          message: 'No valid tests found in Excel file. Please check the column headers.'
        }, { status: 400, headers: corsHeaders });
      }

      console.log(`✅ Parsed ${tests.length} tests from Excel`);

      // Find existing rate list (check DB even in dry run to determine version number)
      const existingRateList = await RateList.findOne({ category: category.trim() });

      let rateList: any = null;
      let newVersionNumber = 1;
      let storedFilePath = '';
      
      if (existingRateList) {
        // Update existing rate list with versioning
        newVersionNumber = versioning ? existingRateList.currentVersion + 1 : existingRateList.currentVersion;
        
        // Save new version snapshot (catalogIds will be added later if catalog ingestion succeeds)
        const newVersion: any = {
          versionNumber: newVersionNumber,
          tests: tests,
          notes: notes,
          createdBy: createdBy,
          createdAt: new Date()
        };

        // Store original Excel file
        const uploadDir = join(process.cwd(), 'uploads', 'ratelists', category.trim().toLowerCase().replace(/\s+/g, '-'));
        if (!existsSync(uploadDir)) {
          await mkdir(uploadDir, { recursive: true });
        }
        storedFilePath = join(uploadDir, `ratelist-v${newVersionNumber}.xlsx`);
        if (!dryRun) {
          await writeFile(storedFilePath, buffer);
        }

        // Update rate list (skip in dry run)
        if (dryRun) {
          // For dry run, we still need to check if a rate list would exist
          const dryRunExistingRateList = await RateList.findOne({ category: category.trim() });
          rateList = {
            _id: dryRunExistingRateList?._id || { toString: () => 'dry-run-id' },
            category: category.trim(),
            service_id: { toString: () => serviceId },
            tests: tests,
            versions: dryRunExistingRateList 
              ? [...(dryRunExistingRateList.versions || []).map((v: any) => v.toObject ? v.toObject() : v), newVersion]
              : [newVersion],
            currentVersion: newVersionNumber,
            lastUpdated: new Date()
          };
          console.log(`🧪 DRY RUN: Would update rate list: ${category} (Version ${newVersionNumber})`);
        } else {
          rateList = await RateList.findOneAndUpdate(
            { category: category.trim() },
            {
              $set: { 
                service_id: serviceId,
                tests: tests,
                currentVersion: newVersionNumber,
                lastUpdated: new Date()
              },
              $push: { versions: newVersion }
            },
            { new: true, runValidators: true }
          );
          console.log(`📝 Updated rate list: ${category} (Version ${newVersionNumber})`);
        }
      } else {
        // Create new rate list
        newVersionNumber = 1;
        
        // Store original Excel file
        const uploadDir = join(process.cwd(), 'uploads', 'ratelists', category.trim().toLowerCase().replace(/\s+/g, '-'));
        if (!existsSync(uploadDir)) {
          await mkdir(uploadDir, { recursive: true });
        }
        storedFilePath = join(uploadDir, 'ratelist-v1.xlsx');
        if (!dryRun) {
          await writeFile(storedFilePath, buffer);
        }

        // Save initial version (catalogIds will be added later if catalog ingestion succeeds)
        const initialVersion: any = {
          versionNumber: 1,
          tests: tests,
          notes: notes,
          createdBy: createdBy,
          createdAt: new Date()
        };

        if (dryRun) {
          rateList = {
            _id: { toString: () => 'dry-run-id' },
            category: category.trim(),
            service_id: { toString: () => serviceId },
            tests: tests,
            versions: [initialVersion],
            currentVersion: 1,
            lastUpdated: new Date()
          };
          console.log(`🧪 DRY RUN: Would create rate list: ${category} (Version 1)`);
        } else {
          rateList = new RateList({
            category: category.trim(),
            service_id: serviceId,
            tests: tests,
            versions: [initialVersion],
            currentVersion: 1,
            isActive: true,
            lastUpdated: new Date()
          });
          await rateList.save();
          console.log(`✨ Created rate list: ${category} (Version 1)`);
        }
      }

      // Ingest to TestCatalog (if service has mapping)
      let catalogResult: any = null;
      let catalogIds: any[] = [];
      let catalogCount = 0;
      
      if (hasMapping) {
        try {
          const versionStamp = dryRun ? 'dry-run' : String(newVersionNumber);
          const sourceFilePath = storedFilePath.replace(process.cwd(), '');
          
          console.log(`📚 Ingesting to TestCatalog (service: ${serviceNameForCatalog}, sheet: ${sheetName})...`);
          
          catalogResult = await ingestToCatalog({
            fileBuffer: buffer,
            serviceName: serviceNameForCatalog,
            sheetName: sheetName,
            versionStamp: versionStamp,
            sourceFilePath: sourceFilePath,
            dryRun: dryRun
          });
          
          catalogIds = catalogResult.insertedOrUpdated || [];
          catalogCount = dryRun ? (catalogResult.wouldIngestCount || 0) : catalogIds.length;
          
          console.log(`✅ Catalog ingestion complete: ${catalogCount} items ${dryRun ? 'would be' : ''} ${dryRun ? 'inserted/updated' : 'inserted or updated'}`);
          
          // Update version with catalogIds (only if not dry run)
          if (!dryRun && catalogIds.length > 0) {
            // Convert string IDs to ObjectIds if needed
            const insertedIds = catalogIds.map((id: any) => {
              if (typeof id === 'string') {
                return new mongoose.Types.ObjectId(id);
              }
              return id;
            });
            
            // Reload rate list to get fresh version array
            const updatedRateList = await RateList.findById(rateList._id);
            if (updatedRateList) {
              const versionIndex = updatedRateList.versions.findIndex((v: any) => v.versionNumber === newVersionNumber);
              if (versionIndex !== -1) {
                updatedRateList.versions[versionIndex].catalogIds = insertedIds;
                await updatedRateList.save();
                rateList = updatedRateList; // Update local reference
                console.log(`📝 Updated version ${newVersionNumber} with ${insertedIds.length} catalog IDs`);
              } else {
                // If version not found, try adding to the last version
                if (updatedRateList.versions.length > 0) {
                  const lastVersion = updatedRateList.versions[updatedRateList.versions.length - 1];
                  lastVersion.catalogIds = insertedIds;
                  await updatedRateList.save();
                  rateList = updatedRateList;
                  console.log(`📝 Updated last version with ${insertedIds.length} catalog IDs`);
                }
              }
            }
          }
        } catch (catalogError: any) {
          console.error(`❌ Catalog ingestion error: ${catalogError.message}`);
          // Don't fail the upload if catalog ingestion fails
          // Log error but continue
        }
      }

      // Build response
      const responseData: any = {
        category: rateList.category,
        service: service.name,
        version: newVersionNumber,
        testsCount: tests.length,
        parametersAdded: tests.length,
        parametersUpdated: existingRateList && versioning ? tests.length : 0,
        filePath: storedFilePath.replace(process.cwd(), ''),
        detectedService: detectedService?.name,
        serviceCreated: serviceCreated,
        catalogCount: catalogCount
      };
      
      // Add dry run preview if applicable
      if (dryRun && catalogResult) {
        responseData.dryRun = true;
        responseData.wouldIngestCount = catalogResult.wouldIngestCount;
        if (catalogResult.sampleRows) {
          responseData.sampleRows = catalogResult.sampleRows;
        }
        if (catalogResult.errors && catalogResult.errors.length > 0) {
          responseData.catalogErrors = catalogResult.errors;
        }
      }
      
      // Add ingest debug report if requested
      if (ingestDebug && catalogResult?.ingestReport) {
        const report = catalogResult.ingestReport;
        responseData.ingestReport = {
          projected: report.projected,
          processed: report.processed,
          insertedOrUpdated: report.insertedOrUpdated.length, // Count for cleaner response
          insertedOrUpdatedIds: report.insertedOrUpdated.slice(0, 20), // First 20 IDs for verification
          skipped: report.skipped,
          errors: report.errors.slice(0, 10), // Truncate to first 10
          sheetNameUsed: report.sheetNameUsed,
          mappingUsed: report.mappingUsed
        };
        // Include sample rows with printableText for verification
        if (catalogResult.sampleRows && catalogResult.sampleRows.length > 0) {
          responseData.sampleRows = catalogResult.sampleRows.map((row: any) => ({
            testName: row.testName,
            printableText: (row as any).printableTextRaw || row.testName,
            printableSource: (row as any).printableTextRaw ? 'sheet' : 'generated',
            method: row.method,
            group: row.group,
            unit: row.unit,
            tatDays: row.tatDays
          }));
        }
      }

      return NextResponse.json({
        success: true,
        message: dryRun 
          ? `Dry run completed. Would ingest ${catalogCount || 0} catalog items.` 
          : (existingRateList 
            ? `Version ${newVersionNumber} uploaded successfully${catalogCount > 0 ? ` (${catalogCount} catalog items)` : ''}` 
            : `Rate list created successfully with version 1${catalogCount > 0 ? ` (${catalogCount} catalog items)` : ''}`),
        data: responseData,
        rateList: {
          _id: rateList._id.toString(),
          category: rateList.category,
          service_id: rateList.service_id.toString(),
          testsCount: rateList.tests.length,
          versionsCount: rateList.versions.length,
          currentVersion: rateList.currentVersion,
          tests: rateList.tests,
          lastUpdated: rateList.lastUpdated,
          catalogIds: dryRun ? [] : (rateList.versions.find(v => v.versionNumber === newVersionNumber)?.catalogIds || [])
        }
      }, { headers: corsHeaders });

    } finally {
      // Clean up temp file
      try {
        await unlinkAsync(filepath);
      } catch (err) {
        console.error('Failed to delete temp file:', err);
      }
    }

  } catch (error) {
    console.error('❌ Excel upload error:', error);
    return NextResponse.json({
      success: false,
      message: 'Failed to upload Excel file',
      error: error instanceof Error ? error.message : 'Unknown error'
    }, { status: 500, headers: corsHeaders });
  }
}

