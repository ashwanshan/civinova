import dotenv from 'dotenv';
import pg from 'pg';
import { createClient, SupabaseClient } from '@supabase/supabase-js';
import {
  Problem,
  Notification,
  TeamMember,
  LifecycleStage,
  UserRole,
  InnovationSubmission,
  CompanyPartnership,
  ResearchProposal,
  ScientistVerificationStatus,
  GovernmentHierarchyLevel,
  EscalationRecord,
  PerformanceTier,
  PerformanceRuleCode,
  PerformanceLedgerEntry,
  OfficerPerformanceProfile,
  PromotionRecommendationStatus,
  ComplaintCluster,
  ClusterStatus,
  IdeaAiAssessment,
  IdeaProblemMatch,
  Department,
  AuditLog,
  GeoCameraMedia,
  ComplaintTask,
  Priority,
  AccountApprovalStatus,
  AccountStatus,
  UserProfile,
} from '../../frontend/types';
import { AuthUser, hashPassword } from '../auth/auth';
import { calculatePerformanceTier, generatePromotionRecommendation } from '../services/performanceEngine';
import { calculateSlaStatus } from '../config/slaConfig';

dotenv.config();

const { Pool } = pg;

function getEnvConfig() {
  dotenv.config();
  const DATABASE_URL = process.env.DATABASE_URL;
  const SUPABASE_URL = process.env.SUPABASE_URL;
  const SUPABASE_KEY =
    process.env.SUPABASE_SERVICE_ROLE_KEY ||
    process.env.SUPABASE_ANON_KEY ||
    process.env.SUPABASE_KEY;
  return { DATABASE_URL, SUPABASE_URL, SUPABASE_KEY };
}

export enum DbMode {
  POSTGRES = 'PostgreSQL',
  SUPABASE = 'Supabase',
  DISCONNECTED = 'Disconnected',
}

export class DatabaseConnectionError extends Error {
  constructor(
    message = 'Persistent database connection is not configured or unavailable. Please configure DATABASE_URL or SUPABASE_URL in server environment.'
  ) {
    super(message);
    this.name = 'DatabaseConnectionError';
  }
}

let activeMode: DbMode = DbMode.DISCONNECTED;
let pgPool: pg.Pool | null = null;
let supabase: SupabaseClient | null = null;
let connectionErrorMessage: string | null = null;
let initDbPromise: Promise<boolean> | null = null;

export const DEFAULT_DEPARTMENTS: Department[] = [
  { id: 'dept-pwd', name: 'Public Works Department (PWD)', code: 'PWD', description: 'Roads, bridges, flyovers, potholes, civic construction & physical infrastructure', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-traffic-transport', name: 'Traffic & Transportation', code: 'TRAFFIC_TRANSPORT', description: 'Public transit, bus stops, traffic signals, EV charging & smart mobility', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-municipal', name: 'Municipal Corporation', code: 'MUNICIPAL', description: 'Urban civic works, sanitation, solid waste, street cleaning & municipal services', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-water', name: 'Water Supply Department', code: 'WATER_SUPPLY', description: 'Drinking water pipelines, leakage, supply disruptions, drainage & clean water access', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-drainage', name: 'Drainage & Sewerage Department', code: 'DRAINAGE_SEWERAGE', description: 'Stormwater drains, sewer blockages, waterlogging prevention & underground drainage', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-sanitation', name: 'Sanitation & Waste Management', code: 'SANITATION_WASTE', description: 'Garbage clearance, open dumps, solid waste processing & public hygiene', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-electricity', name: 'Electrical & Street Lighting', code: 'ELECTRICAL_STREET_LIGHTING', description: 'Power grid, transformer faults, transmission wires & streetlighting dark spots', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-horticulture', name: 'Horticulture & Parks Department', code: 'HORTICULTURE_PARKS', description: 'Public parks, community green spaces, roadside tree maintenance & urban greenery', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-environment', name: 'Environment & Pollution Control', code: 'ENVIRONMENT', description: 'Air quality, industrial effluent discharge, tree protection & environmental monitoring', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-animal-control', name: 'Animal Control & Veterinary Services', code: 'ANIMAL_CONTROL', description: 'Stray dog sterilization, cattle management, rabies prevention & animal welfare', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-building-planning', name: 'Building & Town Planning Department', code: 'BUILDING_TOWN_PLANNING', description: 'Building permits, structural safety inspections & master planning', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-encroachment', name: 'Encroachment Removal Wing', code: 'ENCROACHMENT', description: 'Public space clearance, illegal footpath occupation & roadway encroachment removal', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-police', name: 'Police Department', code: 'POLICE', description: 'Law enforcement, public safety, civic security & emergency crime response', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-fire', name: 'Fire & Emergency Services', code: 'FIRE_EMERGENCY', description: 'Fire hazard prevention, commercial fire safety audits & rescue response', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-health', name: 'Health & Family Welfare', code: 'HEALTH', description: 'Primary health centers, hospitals, sanitation inspection & epidemic control', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-pest-control', name: 'Pest & Vector Control Department', code: 'PEST_VECTOR_CONTROL', description: 'Mosquito fogging, dengue/malaria prevention, anti-larval treatment & rodent control', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-commercial-licensing', name: 'Commercial Licensing & Trade', code: 'COMMERCIAL_LICENSING', description: 'Shop establishments, market zoning, commercial health permits & trade licenses', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-signage', name: 'Signage & Road Safety Authority', code: 'SIGNAGE_ROAD_SAFETY', description: 'Traffic signboards, speed limit markers, road reflectors & public wayfinding signs', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-revenue', name: 'Property & Land Revenue Department', code: 'PROPERTY_REVENUE', description: 'Property tax collection, mutation records, land boundaries & revenue administration', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-citizen-services', name: 'Citizen Services & Grievance Cell', code: 'CITIZEN_SERVICES', description: 'Birth/death certificates, public utilities, civic registry & public facilitation centers', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-telecom-digital', name: 'Telecom & Digital Civic Services', code: 'TELECOM_DIGITAL', description: 'Public Wi-Fi, optical fiber laying, mobile tower permissions & e-governance', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-education', name: 'Education & Public Schools Department', code: 'EDUCATION', description: 'Government school infrastructure, classroom facilities, mid-day meals & teachers', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-housing-community', name: 'Housing & Community Development', code: 'HOUSING_COMMUNITY', description: 'Affordable urban housing, community halls & slum rehabilitation schemes', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-sports-recreation', name: 'Sports & Recreation Department', code: 'SPORTS_RECREATION', description: 'Public playgrounds, stadiums, sports centers & youth facilities', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-parking', name: 'Parking Management Authority', code: 'PARKING', description: 'Municipal parking lots, on-street parking regulation & illegal parking management', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-smart-mobility', name: 'Smart Mobility & EV Infrastructure', code: 'SMART_MOBILITY', description: 'Non-motorized transit, EV public charging infrastructure & smart traffic telemetry', status: 'active', createdAt: new Date().toISOString() },
  { id: 'dept-disaster', name: 'Disaster Management Authority', code: 'DISASTER', description: 'Monsoon flooding, emergency rescue, storm relief & civil defense', status: 'active', createdAt: new Date().toISOString() },
];

const memoryDepartments: Department[] = [...DEFAULT_DEPARTMENTS];
const memoryAuditLogs: AuditLog[] = [];
const memoryGeoMedia: GeoCameraMedia[] = [];
const memoryComplaintTasks: ComplaintTask[] = [];

export function normalizeDepartmentKey(dept: string): string {
  if (!dept) return '';
  const d = dept.trim().toUpperCase();
  if (d.includes('PWD') || d.includes('PUBLIC WORKS') || d.includes('ROAD')) return 'PWD';
  if (d.includes('TRAFFIC') || d.includes('TRANSPORT')) return 'TRAFFIC_TRANSPORT';
  if (d.includes('DRAIN') || d.includes('SEWER')) return 'DRAINAGE_SEWERAGE';
  if (d.includes('WATER')) return 'WATER_SUPPLY';
  if (d.includes('GARBAGE') || d.includes('SOLID WASTE') || d.includes('SANITATION')) return 'SANITATION_WASTE';
  if (d.includes('LIGHT') || d.includes('ELECTRIC') || d.includes('JBVNL')) return 'ELECTRICAL_STREET_LIGHTING';
  if (d.includes('HORTICULTURE') || d.includes('PARK')) return 'HORTICULTURE_PARKS';
  if (d.includes('ENVIRONMENT') || d.includes('POLLUTION')) return 'ENVIRONMENT';
  if (d.includes('ANIMAL') || d.includes('STRAY') || d.includes('CATTLE')) return 'ANIMAL_CONTROL';
  if (d.includes('BUILDING') || d.includes('TOWN PLANNING')) return 'BUILDING_TOWN_PLANNING';
  if (d.includes('ENCROACHMENT')) return 'ENCROACHMENT';
  if (d.includes('POLICE') || d.includes('SAFETY') || d.includes('SECURITY')) return 'POLICE';
  if (d.includes('FIRE')) return 'FIRE_EMERGENCY';
  if (d.includes('HEALTH') || d.includes('MEDICAL') || d.includes('HOSPITAL')) return 'HEALTH';
  if (d.includes('PEST') || d.includes('VECTOR') || d.includes('MOSQUITO')) return 'PEST_VECTOR_CONTROL';
  if (d.includes('COMMERCIAL') || d.includes('TRADE') || d.includes('SHOP')) return 'COMMERCIAL_LICENSING';
  if (d.includes('SIGN') || d.includes('ROAD SAFETY')) return 'SIGNAGE_ROAD_SAFETY';
  if (d.includes('REVENUE') || d.includes('LAND') || d.includes('PROPERTY')) return 'PROPERTY_REVENUE';
  if (d.includes('CITIZEN') || d.includes('GRIEVANCE')) return 'CITIZEN_SERVICES';
  if (d.includes('TELECOM') || d.includes('DIGITAL') || d.includes('INTERNET')) return 'TELECOM_DIGITAL';
  if (d.includes('EDUCATION') || d.includes('SCHOOL')) return 'EDUCATION';
  if (d.includes('HOUSING') || d.includes('COMMUNITY')) return 'HOUSING_COMMUNITY';
  if (d.includes('SPORTS') || d.includes('RECREATION')) return 'SPORTS_RECREATION';
  if (d.includes('PARKING')) return 'PARKING';
  if (d.includes('MOBILITY')) return 'SMART_MOBILITY';
  if (d.includes('DISASTER')) return 'DISASTER';
  if (d.includes('MUNICIPAL')) return 'MUNICIPAL';
  return d;
}

export const KNOWN_LOCATION_COORDINATES: Record<string, { lat: number; lng: number }> = {
  'sector 62': { lat: 28.6280, lng: 77.3649 },
  'sector 63': { lat: 28.6231, lng: 77.3789 },
  'sector 64': { lat: 28.6180, lng: 77.3890 },
  'sector 18': { lat: 28.5708, lng: 77.3260 },
  'sector 15': { lat: 28.5835, lng: 77.3140 },
  'sector 16': { lat: 28.5780, lng: 77.3190 },
  'sector 99': { lat: 28.5250, lng: 77.3850 },
  'noida': { lat: 28.5355, lng: 77.3910 },
  'greater noida': { lat: 28.4744, lng: 77.5040 },
  'ranchi': { lat: 23.3441, lng: 85.3096 },
  'morabadi': { lat: 23.3850, lng: 85.3250 },
  'doranda': { lat: 23.3420, lng: 85.3210 },
  'harmu': { lat: 23.3570, lng: 85.3050 },
  'bariatu': { lat: 23.3950, lng: 85.3520 },
  'sukhurhutu': { lat: 23.4200, lng: 85.3100 },
  'jamshedpur': { lat: 22.8046, lng: 86.2029 },
  'dhanbad': { lat: 23.7957, lng: 86.4304 },
  'bokaro': { lat: 23.6693, lng: 86.1511 },
};

export function resolveCoordinates(nameOrArea = ''): { lat: number; lng: number } | null {
  const norm = (nameOrArea || '').toLowerCase().trim();
  if (!norm) return null;
  for (const [key, coords] of Object.entries(KNOWN_LOCATION_COORDINATES)) {
    if (norm === key || norm.includes(key) || key.includes(norm)) {
      return coords;
    }
  }
  return null;
}

export function haversineDistanceMeters(
  lat1: number,
  lon1: number,
  lat2: number,
  lon2: number
): number {
  const EARTH_RADIUS_METERS = 6371000;
  const toRadians = (degrees: number) => (degrees * Math.PI) / 180;
  const dLat = toRadians(lat2 - lat1);
  const dLon = toRadians(lon2 - lon1);
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos(toRadians(lat1)) *
      Math.cos(toRadians(lat2)) *
      Math.sin(dLon / 2) *
      Math.sin(dLon / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(EARTH_RADIUS_METERS * c);
}

export function matchJurisdiction(
  officer: AuthUser,
  locationStr = '',
  zoneId = '',
  areaId = '',
  coordinates?: { lat: number; lng: number }
): { matches: boolean; score: number } {
  const normLocation = (locationStr || '').toLowerCase();
  const normZone = (zoneId || '').toLowerCase();
  const normArea = (areaId || '').toLowerCase();

  // 1. Check exact areas in officer's jurisdiction array (highest priority: score 100)
  const areas = Array.isArray(officer.jurisdiction) ? officer.jurisdiction : [];
  for (const area of areas) {
    const a = area.toLowerCase().trim();
    if (!a) continue;
    if (
      (normArea && (normArea === a || normArea.includes(a) || a.includes(normArea))) ||
      (normLocation && normLocation.includes(a))
    ) {
      return { matches: true, score: 100 };
    }
  }

  // 2. Check officer's specific areaId (score 90)
  if (
    officer.areaId &&
    (normArea
      ? officer.areaId.toLowerCase() === normArea || normArea.includes(officer.areaId.toLowerCase())
      : normLocation.includes(officer.areaId.toLowerCase()))
  ) {
    return { matches: true, score: 90 };
  }

  // 2.5 Coordinate-based proximity to officer's covered areas (score 85)
  const targetCoords = coordinates || resolveCoordinates(areaId) || resolveCoordinates(locationStr);
  if (targetCoords && areas.length > 0) {
    for (const a of areas) {
      const aCoord = resolveCoordinates(a);
      if (aCoord) {
        const distM = haversineDistanceMeters(targetCoords.lat, targetCoords.lng, aCoord.lat, aCoord.lng);
        if (distM <= 2500) {
          return { matches: true, score: 85 };
        }
      }
    }
  }

  // If officer has specific ward/area restrictions and the complaint specifies a specific area that did not match,
  // do not assign to this officer via broad zone match
  const hasAreaRestriction = areas.length > 0 || Boolean(officer.areaId);
  if (hasAreaRestriction && normArea) {
    return { matches: false, score: 0 };
  }

  // 3. Check officer's zoneId (score 70)
  if (
    officer.zoneId &&
    (officer.zoneId.toLowerCase() === normZone ||
      normLocation.includes(officer.zoneId.toLowerCase()))
  ) {
    return { matches: true, score: 70 };
  }

  // 4. Check district / block if in Jharkhand civic structure
  if (officer.district && normLocation.includes(officer.district.toLowerCase())) {
    if (officer.block && normLocation.includes(officer.block.toLowerCase())) {
      return { matches: true, score: 65 };
    }
    if (officer.subdivision && normLocation.includes(officer.subdivision.toLowerCase())) {
      return { matches: true, score: 60 };
    }
    return { matches: true, score: 50 };
  }

  return { matches: false, score: 0 };
}

export function getEmailAliases(query: string): string[] {
  const trimmed = query.trim().toLowerCase();
  const aliases = [trimmed];
  if (trimmed.endsWith('@gmail.com')) {
    aliases.push(trimmed.replace(/@gmail\.com$/, '@civinova.org'));
  } else if (trimmed.endsWith('@civinova.org')) {
    aliases.push(trimmed.replace(/@civinova\.org$/, '@gmail.com'));
  }
  return aliases;
}

export function mapUserRow(data: any): AuthUser {
  const role = (data.role || 'citizen') as UserRole;
  const isAutoApproved = role === 'citizen' || role === 'student' || role === 'university' || role === 'industry' || role === 'admin' || role === 'super_admin';
  const approvalStatus = data.approval_status || (isAutoApproved ? 'APPROVED' : 'PENDING_APPROVAL');
  const accountStatus = data.account_status || 'active';

  return {
    id: data.id,
    name: data.full_name || data.name || 'User',
    fullName: data.full_name || data.name || 'User',
    emailOrPhone: data.email_or_phone,
    email: data.email,
    phone: data.phone,
    role,
    organization: data.organization,
    department: data.department,
    designation: data.designation,
    course: data.course,
    branch: data.branch,
    country: data.country || 'India',
    state: data.state,
    district: data.district,
    city: data.city,
    village: data.village,
    academicLevel: data.academic_level,
    profilePhotoUrl: data.profile_photo_url,
    preferredLanguage: (data.preferred_language || 'en') as any,
    createdAt: data.created_at ? new Date(data.created_at).toISOString() : undefined,
    companyType: data.company_type || undefined,
    industryDomain: data.industry_domain || undefined,
    website: data.website || undefined,
    companyDescription: data.company_description || undefined,
    areasOfExpertise: typeof data.areas_of_expertise === 'string' ? JSON.parse(data.areas_of_expertise) : (data.areas_of_expertise || []),
    scientistVerificationStatus: data.scientist_verification_status || (role === 'scientist' ? 'PENDING_VERIFICATION' : undefined),
    researchField: data.research_field || undefined,
    orcidId: data.orcid_id || undefined,
    googleScholarUrl: data.google_scholar_url || undefined,
    researchExperience: data.research_experience || undefined,
    supportingDocumentUrl: data.supporting_document_url || undefined,
    institution: data.organization || undefined,
    hierarchyLevel: data.hierarchy_level || (role === 'government' || role === 'government_employee' ? 'state' : undefined),
    subdivision: data.subdivision || undefined,
    block: data.block || undefined,
    jurisdictionScope: data.jurisdiction_scope || (role === 'government' || role === 'government_employee' ? 'state' : undefined),
    performancePoints: data.performance_points !== null && data.performance_points !== undefined ? Number(data.performance_points) : 0,
    performanceTier: (data.performance_tier || 'Developing') as PerformanceTier,
    totalAssignedComplaints: Number(data.total_assigned_complaints || 0),
    resolvedComplaints: Number(data.resolved_complaints || 0),
    pendingComplaints: Number(data.pending_complaints || 0),
    escalatedComplaints: Number(data.escalated_complaints || 0),
    slaCompliantCount: Number(data.sla_compliant_count || 0),
    slaComplianceRate: Number(data.sla_compliance_rate || 0),
    avgResolutionHours: Number(data.avg_resolution_hours || 0),
    criticalCasesResolved: Number(data.critical_cases_resolved || 0),
    citizenSatisfactionScore: Number(data.citizen_satisfaction_score || 0),
    warningsCount: Number(data.warnings_count || 0),
    promotionRecommendation: (data.promotion_recommendation || 'Standard Monitoring') as PromotionRecommendationStatus,
    promotionRecommendationNotes: data.promotion_recommendation_notes || undefined,
    approvalStatus,
    accountStatus,
    departmentId: data.department_id || undefined,
    employeeId: data.employee_id || undefined,
    approvedBy: data.approved_by || undefined,
    approvedAt: data.approved_at ? new Date(data.approved_at).toISOString() : undefined,
    rejectionReason: data.rejection_reason || undefined,
    qualification: data.qualification || undefined,
    specialization: data.specialization || undefined,
    experience: data.experience || undefined,
    zoneId: data.zone_id || undefined,
    areaId: data.area_id || undefined,
    jurisdiction: Array.isArray(data.jurisdiction)
      ? data.jurisdiction
      : typeof data.jurisdiction === 'string'
      ? (() => { try { return JSON.parse(data.jurisdiction); } catch { return []; } })()
      : [],
    activeComplaintWorkload: Number(data.active_complaint_workload || 0),
  };
}

// Initialize database connection
async function rawInitDb(): Promise<boolean> {
  if (activeMode === DbMode.POSTGRES && pgPool) {
    return true;
  }

  const { DATABASE_URL, SUPABASE_URL, SUPABASE_KEY } = getEnvConfig();

  if (DATABASE_URL) {
    try {
      if (!pgPool) {
        pgPool = new Pool({
          connectionString: DATABASE_URL,
          ssl: DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
          connectionTimeoutMillis: 15000,
          idleTimeoutMillis: 30000,
          max: 6,
        });

        pgPool.on('error', (err: any) => {
          console.warn('⚠️ [CIVINOVA Database] Idle client warning in pgPool (auto-recovering):', err?.message || err);
        });
      }

      const client = await pgPool.connect();
      try {
        activeMode = DbMode.POSTGRES;
        connectionErrorMessage = null;
        console.log('✅ [CIVINOVA Database] Successfully connected to PostgreSQL Database Pool.');

      // Ensure tables exist with proper indexes
      await client.query(`
        CREATE TABLE IF NOT EXISTS challenges (
          id VARCHAR(100) PRIMARY KEY,
          title TEXT NOT NULL,
          description TEXT NOT NULL,
          category VARCHAR(150),
          subcategory VARCHAR(150),
          district VARCHAR(100),
          village VARCHAR(150),
          pincode VARCHAR(20),
          coordinates JSONB DEFAULT '{"lat": 23.3441, "lng": 85.3096}',
          reported_at VARCHAR(50),
          reported_by VARCHAR(150),
          status VARCHAR(100) NOT NULL DEFAULT 'Submitted',
          priority VARCHAR(50) NOT NULL DEFAULT 'High',
          supporters INTEGER DEFAULT 1,
          is_supported_by_me BOOLEAN DEFAULT FALSE,
          affected_population INTEGER DEFAULT 0,
          affected_villages_count INTEGER DEFAULT 1,
          impact_score INTEGER DEFAULT 50,
          impact_breakdown JSONB DEFAULT '{}',
          evidence_photos JSONB DEFAULT '[]',
          ai_analysis JSONB DEFAULT '{}',
          solution_matches JSONB DEFAULT '[]',
          timeline_updates JSONB DEFAULT '[]',
          citizen_id VARCHAR(150),
          created_timestamp TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          location TEXT,
          attachments JSONB DEFAULT '[]',
          severity VARCHAR(50) DEFAULT 'High',
          relevant_domain TEXT,
          required_expertise JSONB DEFAULT '[]',
          assigned_university VARCHAR(250),
          assigned_team TEXT,
          assigned_industry_partner TEXT,
          progress INTEGER DEFAULT 0,
          resolution_info TEXT,
          assigned_authority VARCHAR(250),
          authority_department VARCHAR(250),
          authority_action_required TEXT,
          authority_status VARCHAR(50) DEFAULT 'Assigned',
          authority_expected_resolution VARCHAR(100),
          authority_verification_evidence JSONB DEFAULT '[]',
          resolution_photos JSONB DEFAULT '[]',
          is_physical_civic_issue BOOLEAN DEFAULT TRUE,
          is_rd_solution_useful BOOLEAN DEFAULT TRUE,
          suggested_tech_solutions JSONB DEFAULT '[]',
          rd_status VARCHAR(50) DEFAULT 'Matched',
          prototype_research_output TEXT,
          is_scientist_rd_eligible BOOLEAN DEFAULT FALSE,
          scientist_rd_status VARCHAR(50) DEFAULT 'Not Applicable',
          required_research_expertise JSONB DEFAULT '[]',
          withdrawn BOOLEAN DEFAULT FALSE,
          raw_record JSONB NOT NULL
        );

        -- Ensure columns exist in existing database tables (idempotent migration)
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_authority VARCHAR(250);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS authority_department VARCHAR(250);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS authority_action_required TEXT;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS authority_status VARCHAR(50) DEFAULT 'Assigned';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS authority_expected_resolution VARCHAR(100);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS authority_verification_evidence JSONB DEFAULT '[]';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS resolution_photos JSONB DEFAULT '[]';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS is_physical_civic_issue BOOLEAN DEFAULT TRUE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS is_rd_solution_useful BOOLEAN DEFAULT TRUE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS suggested_tech_solutions JSONB DEFAULT '[]';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS rd_status VARCHAR(50) DEFAULT 'Matched';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS prototype_research_output TEXT;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS is_scientist_rd_eligible BOOLEAN DEFAULT FALSE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS scientist_rd_status VARCHAR(50) DEFAULT 'Not Applicable';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS required_research_expertise JSONB DEFAULT '[]';
        -- Hierarchy & Escalation fields
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS current_authority_level VARCHAR(50) DEFAULT 'local';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS current_authority VARCHAR(250);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_department VARCHAR(250);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_district VARCHAR(100);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_subdivision VARCHAR(150);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_block VARCHAR(150);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS sla_deadline TIMESTAMP WITH TIME ZONE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS sla_hours INTEGER DEFAULT 72;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS escalation_level INTEGER DEFAULT 0;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS escalation_history JSONB DEFAULT '[]';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS is_escalated BOOLEAN DEFAULT FALSE;

        CREATE INDEX IF NOT EXISTS idx_challenges_id ON challenges(id);
        CREATE INDEX IF NOT EXISTS idx_challenges_status ON challenges(status);
        CREATE INDEX IF NOT EXISTS idx_challenges_district ON challenges(district);
        CREATE INDEX IF NOT EXISTS idx_challenges_category ON challenges(category);
        CREATE INDEX IF NOT EXISTS idx_challenges_citizen_id ON challenges(citizen_id);
        CREATE INDEX IF NOT EXISTS idx_challenges_assigned_univ ON challenges(assigned_university);
        CREATE INDEX IF NOT EXISTS idx_challenges_assigned_auth ON challenges(assigned_authority);
        CREATE INDEX IF NOT EXISTS idx_challenges_auth_status ON challenges(authority_status);
        CREATE INDEX IF NOT EXISTS idx_challenges_scientist_rd ON challenges(is_scientist_rd_eligible);
        CREATE INDEX IF NOT EXISTS idx_challenges_hierarchy_level ON challenges(current_authority_level);
        CREATE INDEX IF NOT EXISTS idx_challenges_subdivision ON challenges(assigned_subdivision);
        CREATE INDEX IF NOT EXISTS idx_challenges_block ON challenges(assigned_block);
        CREATE INDEX IF NOT EXISTS idx_challenges_sla_deadline ON challenges(sla_deadline);
        CREATE INDEX IF NOT EXISTS idx_challenges_is_escalated ON challenges(is_escalated);
        CREATE INDEX IF NOT EXISTS idx_challenges_withdrawn ON challenges(withdrawn);
        CREATE INDEX IF NOT EXISTS idx_challenges_raw ON challenges USING gin (raw_record);

        CREATE TABLE IF NOT EXISTS notifications (
          id VARCHAR(100) PRIMARY KEY,
          title VARCHAR(250) NOT NULL,
          message TEXT NOT NULL,
          timestamp VARCHAR(100),
          read BOOLEAN DEFAULT FALSE,
          type VARCHAR(50) DEFAULT 'info',
          problem_id VARCHAR(100),
          target_role VARCHAR(50),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_notifications_read ON notifications(read);
        CREATE INDEX IF NOT EXISTS idx_notifications_problem ON notifications(problem_id);

        CREATE TABLE IF NOT EXISTS users (
          id VARCHAR(100) PRIMARY KEY,
          name VARCHAR(200) NOT NULL,
          email_or_phone VARCHAR(200) UNIQUE NOT NULL,
          role VARCHAR(50) NOT NULL DEFAULT 'citizen',
          organization VARCHAR(250),
          department VARCHAR(250),
          district VARCHAR(100),
          password_hash TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        -- Idempotent column migrations for users table
        ALTER TABLE users ADD COLUMN IF NOT EXISTS full_name VARCHAR(200);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS email VARCHAR(200);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS phone VARCHAR(50);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS profile_photo_url TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS preferred_language VARCHAR(20) DEFAULT 'en';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token VARCHAR(200);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS reset_token_expires_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS course VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS branch VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS designation VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS country VARCHAR(100) DEFAULT 'India';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS state VARCHAR(100);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS city VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS village VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS academic_level VARCHAR(100);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS company_type VARCHAR(100);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS industry_domain VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS website VARCHAR(250);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS company_description TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS areas_of_expertise JSONB DEFAULT '[]';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS scientist_verification_status VARCHAR(50) DEFAULT 'PENDING_VERIFICATION';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS research_field VARCHAR(200);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS orcid_id VARCHAR(100);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS google_scholar_url VARCHAR(300);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS research_experience TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS supporting_document_url TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS hierarchy_level VARCHAR(50) DEFAULT 'state';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS subdivision VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS block VARCHAR(150);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS jurisdiction_scope VARCHAR(50) DEFAULT 'state';
        -- Performance, Points Ledger & Promotion Recommendations
        ALTER TABLE users ADD COLUMN IF NOT EXISTS performance_points INTEGER DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS performance_tier VARCHAR(50) DEFAULT 'Developing';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS total_assigned_complaints INTEGER DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS resolved_complaints INTEGER DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS pending_complaints INTEGER DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS escalated_complaints INTEGER DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS sla_compliant_count INTEGER DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS sla_compliance_rate NUMERIC(5,2) DEFAULT 0.0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS avg_resolution_hours NUMERIC(6,2) DEFAULT 0.0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS critical_cases_resolved INTEGER DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS citizen_satisfaction_score NUMERIC(4,2) DEFAULT 0.0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS warnings_count INTEGER DEFAULT 0;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS promotion_recommendation VARCHAR(100) DEFAULT 'Standard Monitoring';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS promotion_recommendation_notes TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS last_evaluated_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW();
        ALTER TABLE users ADD COLUMN IF NOT EXISTS approval_status VARCHAR(50) DEFAULT 'APPROVED';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS account_status VARCHAR(50) DEFAULT 'active';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS department_id VARCHAR(100);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_id VARCHAR(100);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_by VARCHAR(200);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
        ALTER TABLE users ADD COLUMN IF NOT EXISTS qualification VARCHAR(200);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS specialization VARCHAR(200);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS experience VARCHAR(100);

        -- Challenge column migrations for department-based routing and geo-tagging
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS department_id VARCHAR(100);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_employee_id VARCHAR(100);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_employee_name VARCHAR(200);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS location_accuracy NUMERIC(8,2);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS address TEXT;

        -- Departments Table
        CREATE TABLE IF NOT EXISTS departments (
          id VARCHAR(100) PRIMARY KEY,
          name VARCHAR(250) NOT NULL UNIQUE,
          code VARCHAR(50) NOT NULL UNIQUE,
          description TEXT,
          status VARCHAR(50) NOT NULL DEFAULT 'active',
          head_officer_id VARCHAR(100),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        -- Audit Logs Table
        CREATE TABLE IF NOT EXISTS audit_logs (
          id VARCHAR(100) PRIMARY KEY,
          user_id VARCHAR(100),
          user_name VARCHAR(200),
          user_role VARCHAR(50),
          action VARCHAR(100) NOT NULL,
          target_type VARCHAR(100),
          target_id VARCHAR(100),
          details JSONB DEFAULT '{}',
          ip_address VARCHAR(100),
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        -- Complaint Media (Geo-Tagged Camera & Evidence Records)
        CREATE TABLE IF NOT EXISTS complaint_media (
          id VARCHAR(100) PRIMARY KEY,
          complaint_id VARCHAR(100),
          uploaded_by VARCHAR(100),
          image_url TEXT NOT NULL,
          thumbnail_url TEXT,
          latitude NUMERIC(10,7),
          longitude NUMERIC(10,7),
          accuracy NUMERIC(8,2),
          address TEXT,
          captured_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          camera_source VARCHAR(150),
          device_info JSONB DEFAULT '{}',
          metadata JSONB DEFAULT '{}',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        UPDATE users SET full_name = name WHERE full_name IS NULL;
        UPDATE users SET hierarchy_level = 'state' WHERE (role = 'government' OR role = 'government_employee') AND hierarchy_level IS NULL;
        UPDATE users SET jurisdiction_scope = 'state' WHERE (role = 'government' OR role = 'government_employee') AND jurisdiction_scope IS NULL;
        UPDATE users SET approval_status = 'APPROVED' WHERE approval_status IS NULL;
        UPDATE users SET account_status = 'active' WHERE account_status IS NULL;

        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email_or_phone);
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
        CREATE INDEX IF NOT EXISTS idx_users_state ON users(state);
        CREATE INDEX IF NOT EXISTS idx_users_district ON users(district);
        CREATE INDEX IF NOT EXISTS idx_users_hierarchy_level ON users(hierarchy_level);
        CREATE INDEX IF NOT EXISTS idx_users_subdivision ON users(subdivision);
        CREATE INDEX IF NOT EXISTS idx_users_scientist_status ON users(scientist_verification_status);
        CREATE INDEX IF NOT EXISTS idx_users_performance_points ON users(performance_points);
        CREATE INDEX IF NOT EXISTS idx_users_performance_tier ON users(performance_tier);
        CREATE INDEX IF NOT EXISTS idx_users_approval_status ON users(approval_status);
        CREATE INDEX IF NOT EXISTS idx_users_department_id ON users(department_id);
        CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
        CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
        CREATE INDEX IF NOT EXISTS idx_complaint_media_complaint_id ON complaint_media(complaint_id);

        -- Challenge Supports table for tracking which users supported which challenges
        CREATE TABLE IF NOT EXISTS challenge_supports (
          user_id VARCHAR(100) NOT NULL,
          challenge_id VARCHAR(100) NOT NULL,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          PRIMARY KEY (user_id, challenge_id)
        );

        CREATE INDEX IF NOT EXISTS idx_challenge_supports_user ON challenge_supports(user_id);
        CREATE INDEX IF NOT EXISTS idx_challenge_supports_challenge ON challenge_supports(challenge_id);

        -- National Innovation Submissions Table
        CREATE TABLE IF NOT EXISTS innovations (
          id VARCHAR(100) PRIMARY KEY,
          challenge_id VARCHAR(100) NOT NULL,
          author_id VARCHAR(100) NOT NULL,
          author_name VARCHAR(200) NOT NULL,
          author_role VARCHAR(50) NOT NULL,
          author_email VARCHAR(200),
          author_phone VARCHAR(50),
          author_institution VARCHAR(250),
          author_state VARCHAR(100),
          author_city VARCHAR(150),
          title TEXT NOT NULL,
          problem_understanding TEXT NOT NULL,
          proposed_solution TEXT NOT NULL,
          technology_used JSONB DEFAULT '[]',
          expected_impact TEXT,
          required_expertise JSONB DEFAULT '[]',
          prototype_url TEXT,
          team_members JSONB DEFAULT '[]',
          supporting_files JSONB DEFAULT '[]',
          status VARCHAR(50) DEFAULT 'Idea Submitted',
          ai_analysis JSONB DEFAULT '{}',
          ai_match_score INTEGER DEFAULT 0,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_innovations_challenge ON innovations(challenge_id);
        CREATE INDEX IF NOT EXISTS idx_innovations_author ON innovations(author_id);
        CREATE INDEX IF NOT EXISTS idx_innovations_status ON innovations(status);

        -- Company / Industry CSR & Technology Partnerships Table
        CREATE TABLE IF NOT EXISTS partnerships (
          id VARCHAR(100) PRIMARY KEY,
          company_id VARCHAR(100) NOT NULL,
          company_name VARCHAR(250) NOT NULL,
          company_email VARCHAR(200),
          contact_person VARCHAR(200),
          challenge_id VARCHAR(100),
          challenge_title TEXT,
          innovation_id VARCHAR(100),
          innovation_title TEXT,
          support_type VARCHAR(100) NOT NULL,
          message TEXT NOT NULL,
          proposed_contribution TEXT,
          status VARCHAR(50) DEFAULT 'Pending',
          feedback_or_notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        -- Ensure extended fields exist for partnerships
        ALTER TABLE partnerships ADD COLUMN IF NOT EXISTS support_types JSONB DEFAULT '[]';
        ALTER TABLE partnerships ADD COLUMN IF NOT EXISTS proposed_amount VARCHAR(100);
        ALTER TABLE partnerships ADD COLUMN IF NOT EXISTS timeline VARCHAR(150);
        ALTER TABLE partnerships ADD COLUMN IF NOT EXISTS expected_impact TEXT;
        ALTER TABLE partnerships ADD COLUMN IF NOT EXISTS milestones JSONB DEFAULT '[]';
        ALTER TABLE partnerships ADD COLUMN IF NOT EXISTS measurable_impact TEXT;

        CREATE INDEX IF NOT EXISTS idx_partnerships_company ON partnerships(company_id);
        CREATE INDEX IF NOT EXISTS idx_partnerships_challenge ON partnerships(challenge_id);
        CREATE INDEX IF NOT EXISTS idx_partnerships_innovation ON partnerships(innovation_id);
        CREATE INDEX IF NOT EXISTS idx_partnerships_status ON partnerships(status);

        -- Research Proposals Table (Verified Scientist R&D Track)
        CREATE TABLE IF NOT EXISTS research_proposals (
          id VARCHAR(100) PRIMARY KEY,
          challenge_id VARCHAR(100) NOT NULL,
          challenge_title TEXT,
          scientist_id VARCHAR(100) NOT NULL,
          scientist_name VARCHAR(200) NOT NULL,
          scientist_institution VARCHAR(250),
          scientist_email VARCHAR(200),
          scientist_designation VARCHAR(150),
          scientist_country VARCHAR(100),
          scientist_field VARCHAR(200),
          title TEXT NOT NULL,
          abstract TEXT NOT NULL,
          methodology TEXT NOT NULL,
          expected_outcome TEXT,
          required_resources TEXT,
          timeline VARCHAR(150),
          status VARCHAR(50) DEFAULT 'Submitted',
          feedback_or_notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_proposals_challenge ON research_proposals(challenge_id);
        CREATE INDEX IF NOT EXISTS idx_proposals_scientist ON research_proposals(scientist_id);
        CREATE INDEX IF NOT EXISTS idx_proposals_status ON research_proposals(status);

        -- Officer Performance Ledger Table (Immutable Audit Trail)
        CREATE TABLE IF NOT EXISTS officer_performance_ledger (
          id VARCHAR(100) PRIMARY KEY,
          officer_id VARCHAR(100) NOT NULL,
          officer_name VARCHAR(200) NOT NULL,
          challenge_id VARCHAR(100) NOT NULL,
          challenge_title TEXT,
          rule_code VARCHAR(100) NOT NULL,
          points_change INTEGER NOT NULL,
          previous_points INTEGER NOT NULL DEFAULT 0,
          new_points INTEGER NOT NULL DEFAULT 0,
          reason TEXT NOT NULL,
          calculated_by VARCHAR(150) NOT NULL DEFAULT 'CiviNova Automated Performance Engine',
          metadata JSONB DEFAULT '{}',
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_ledger_officer_id ON officer_performance_ledger(officer_id);
        CREATE INDEX IF NOT EXISTS idx_ledger_challenge_id ON officer_performance_ledger(challenge_id);
        CREATE INDEX IF NOT EXISTS idx_ledger_rule_code ON officer_performance_ledger(rule_code);
        CREATE INDEX IF NOT EXISTS idx_ledger_created_at ON officer_performance_ledger(created_at);
        CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_unique_event ON officer_performance_ledger(officer_id, challenge_id, rule_code);

        -- Complaint Clusters Table (Area-Level Work Orders & Smart Complaint Clustering)
        CREATE TABLE IF NOT EXISTS complaint_clusters (
          id VARCHAR(100) PRIMARY KEY,
          title TEXT NOT NULL,
          area VARCHAR(200) NOT NULL,
          district VARCHAR(100) NOT NULL,
          category VARCHAR(150) NOT NULL,
          department VARCHAR(250) NOT NULL,
          center_coordinates JSONB DEFAULT '{"lat": 23.3441, "lng": 85.3096}',
          radius_meters NUMERIC(8,2) DEFAULT 500,
          complaint_count INTEGER DEFAULT 1,
          complaint_ids JSONB DEFAULT '[]',
          severity VARCHAR(50) DEFAULT 'High',
          status VARCHAR(50) DEFAULT 'Suggested',
          ai_similarity_score INTEGER DEFAULT 85,
          ai_summary TEXT,
          suggested_action TEXT,
          suggested_team VARCHAR(250),
          assigned_team VARCHAR(250),
          assigned_authority VARCHAR(250),
          assigned_at TIMESTAMP WITH TIME ZONE,
          verified_by VARCHAR(200),
          verified_at TIMESTAMP WITH TIME ZONE,
          rejection_reason TEXT,
          is_innovation_challenge BOOLEAN DEFAULT FALSE,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_clusters_district ON complaint_clusters(district);
        CREATE INDEX IF NOT EXISTS idx_clusters_category ON complaint_clusters(category);
        CREATE INDEX IF NOT EXISTS idx_clusters_status ON complaint_clusters(status);
        CREATE INDEX IF NOT EXISTS idx_clusters_department ON complaint_clusters(department);
        CREATE INDEX IF NOT EXISTS idx_clusters_is_challenge ON complaint_clusters(is_innovation_challenge);

        ALTER TABLE complaint_clusters ADD COLUMN IF NOT EXISTS cluster_type VARCHAR(50) DEFAULT 'related';
        ALTER TABLE complaint_clusters ADD COLUMN IF NOT EXISTS categories JSONB DEFAULT '[]';
        ALTER TABLE complaint_clusters ADD COLUMN IF NOT EXISTS primary_complaint_id VARCHAR(100);
        ALTER TABLE complaint_clusters ADD COLUMN IF NOT EXISTS representative_complaint_title TEXT;
        ALTER TABLE complaint_clusters ADD COLUMN IF NOT EXISTS operational_explanation TEXT;
        ALTER TABLE complaint_clusters ADD COLUMN IF NOT EXISTS is_duplicate_cluster BOOLEAN DEFAULT FALSE;
        ALTER TABLE complaint_clusters ADD COLUMN IF NOT EXISTS is_related_area_cluster BOOLEAN DEFAULT TRUE;
        CREATE INDEX IF NOT EXISTS idx_clusters_type ON complaint_clusters(cluster_type);

        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS cluster_id VARCHAR(100);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS is_promoted_challenge BOOLEAN DEFAULT FALSE;
        CREATE INDEX IF NOT EXISTS idx_challenges_cluster_id ON challenges(cluster_id);

        -- Idea AI Assessments Table (12-metric traceable evaluation)
        CREATE TABLE IF NOT EXISTS idea_ai_assessments (
          id VARCHAR(100) PRIMARY KEY,
          innovation_id VARCHAR(100) NOT NULL,
          challenge_id VARCHAR(100) NOT NULL,
          author_id VARCHAR(100) NOT NULL,
          overall_potential_score INTEGER NOT NULL,
          feasibility_score INTEGER NOT NULL,
          feasibility_reason TEXT,
          scalability_score INTEGER NOT NULL,
          scalability_reason TEXT,
          cost_efficiency_score INTEGER NOT NULL,
          cost_efficiency_reason TEXT,
          impact_score INTEGER NOT NULL,
          impact_reason TEXT,
          technical_complexity VARCHAR(50) DEFAULT 'Medium',
          estimated_cost VARCHAR(100),
          estimated_timeline VARCHAR(100),
          required_technologies JSONB DEFAULT '[]',
          required_infrastructure JSONB DEFAULT '[]',
          major_risks JSONB DEFAULT '[]',
          implementation_requirements JSONB DEFAULT '[]',
          recommendations JSONB DEFAULT '[]',
          ai_explanation TEXT,
          model_identifier VARCHAR(100) DEFAULT 'Gemini-Flash',
          assessed_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_assessments_innovation ON idea_ai_assessments(innovation_id);
        CREATE INDEX IF NOT EXISTS idx_assessments_challenge ON idea_ai_assessments(challenge_id);
        ALTER TABLE idea_ai_assessments ALTER COLUMN challenge_id DROP NOT NULL;
        ALTER TABLE idea_ai_assessments ALTER COLUMN author_id DROP NOT NULL;

        -- Idea Problem Matches Table (Government Problem <-> Student Idea Matching)
        CREATE TABLE IF NOT EXISTS idea_problem_matches (
          id VARCHAR(100) PRIMARY KEY,
          innovation_id VARCHAR(100) NOT NULL,
          challenge_id VARCHAR(100) NOT NULL,
          match_score INTEGER NOT NULL,
          match_reason TEXT NOT NULL,
          addressed_complaint_ids JSONB DEFAULT '[]',
          relevant_department VARCHAR(250),
          area VARCHAR(200),
          matched_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_matches_innovation ON idea_problem_matches(innovation_id);
        CREATE INDEX IF NOT EXISTS idx_matches_challenge ON idea_problem_matches(challenge_id);

        -- Multi-Department Sub-Tasks Table
        CREATE TABLE IF NOT EXISTS complaint_tasks (
          id VARCHAR(100) PRIMARY KEY,
          complaint_id VARCHAR(100) NOT NULL REFERENCES challenges(id) ON DELETE CASCADE,
          department_id VARCHAR(100) NOT NULL,
          department_name VARCHAR(250) NOT NULL,
          category VARCHAR(150),
          subcategory VARCHAR(150),
          title TEXT NOT NULL,
          description TEXT,
          priority VARCHAR(50) DEFAULT 'High',
          status VARCHAR(50) DEFAULT 'PENDING_ASSIGNMENT',
          assigned_employee_id VARCHAR(100),
          assigned_employee_name VARCHAR(200),
          assigned_at TIMESTAMP WITH TIME ZONE,
          resolution_notes TEXT,
          created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
          updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
        );

        CREATE INDEX IF NOT EXISTS idx_complaint_tasks_complaint_id ON complaint_tasks(complaint_id);
        CREATE INDEX IF NOT EXISTS idx_complaint_tasks_department_id ON complaint_tasks(department_id);
        CREATE INDEX IF NOT EXISTS idx_complaint_tasks_assigned_employee ON complaint_tasks(assigned_employee_id);
        CREATE INDEX IF NOT EXISTS idx_complaint_tasks_status ON complaint_tasks(status);

        -- Extended Geo-Jurisdiction & Workload Columns on users
        ALTER TABLE users ADD COLUMN IF NOT EXISTS zone_id VARCHAR(100);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS area_id VARCHAR(100);
        ALTER TABLE users ADD COLUMN IF NOT EXISTS jurisdiction JSONB DEFAULT '[]';
        ALTER TABLE users ADD COLUMN IF NOT EXISTS active_complaint_workload INTEGER DEFAULT 0;

        CREATE INDEX IF NOT EXISTS idx_users_zone_id ON users(zone_id);
        CREATE INDEX IF NOT EXISTS idx_users_area_id ON users(area_id);

        -- Extended Classification & Assignment Columns on challenges
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS category_id VARCHAR(100);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS subcategory_id VARCHAR(100);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS zone_id VARCHAR(100);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS area_id VARCHAR(100);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS ai_confidence NUMERIC(4,2);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assignment_status VARCHAR(50) DEFAULT 'PENDING_ASSIGNMENT';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS multi_issue BOOLEAN DEFAULT FALSE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS multi_issue_details JSONB DEFAULT '[]';

        -- SLA, Escalation, Resolution Proof & Collaboration Columns
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS sla_due_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS sla_status VARCHAR(50) DEFAULT 'ON_TIME';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS escalated_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS escalated_by VARCHAR(150);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS escalation_reason TEXT;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS resolution_submitted_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS citizen_verified_at TIMESTAMP WITH TIME ZONE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS collaboration_candidate BOOLEAN DEFAULT FALSE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS collaboration_reason TEXT;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS reopen_count INTEGER DEFAULT 0;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS resolution_notes TEXT;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS resolution_location TEXT;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS resolution_coordinates JSONB DEFAULT '{}';
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS resolution_timestamp VARCHAR(50);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS resolution_submitted_by VARCHAR(150);
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS is_recurring BOOLEAN DEFAULT FALSE;
        ALTER TABLE challenges ADD COLUMN IF NOT EXISTS recurring_count INTEGER DEFAULT 0;

        CREATE INDEX IF NOT EXISTS idx_challenges_zone_id ON challenges(zone_id);
        CREATE INDEX IF NOT EXISTS idx_challenges_area_id ON challenges(area_id);
        CREATE INDEX IF NOT EXISTS idx_challenges_assignment_status ON challenges(assignment_status);
        CREATE INDEX IF NOT EXISTS idx_challenges_department_id ON challenges(department_id);
        CREATE INDEX IF NOT EXISTS idx_challenges_assigned_employee_id ON challenges(assigned_employee_id);
        CREATE INDEX IF NOT EXISTS idx_challenges_sla_due_at ON challenges(sla_due_at);
        CREATE INDEX IF NOT EXISTS idx_challenges_sla_status ON challenges(sla_status);
        CREATE INDEX IF NOT EXISTS idx_challenges_escalated_at ON challenges(escalated_at);
        CREATE INDEX IF NOT EXISTS idx_challenges_collab_candidate ON challenges(collaboration_candidate);
        CREATE INDEX IF NOT EXISTS idx_challenges_is_recurring ON challenges(is_recurring);
      `);

      // Seed default baseline accounts if not present
      const defaultPasswordHash = hashPassword('Password123!');
      const baselineUsers = [
        {
          id: 'usr_admin_civinova',
          name: 'CiviNova Administrator',
          email_or_phone: 'admin@civinova.org',
          email: 'admin@civinova.org',
          phone: '9800000001',
          role: 'admin',
          organization: 'CiviNova Civic Tech Governance',
          department: 'Central Administration & Oversight',
          designation: 'Chief Civic Administrator & System Super Admin',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: 'state',
          jurisdiction_scope: 'state',
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_admin_civinova_gmail',
          name: 'CiviNova Administrator',
          email_or_phone: 'admin@gmail.com',
          email: 'admin@gmail.com',
          phone: '9800000002',
          role: 'admin',
          organization: 'CiviNova Civic Tech Governance',
          department: 'Central Administration & Oversight',
          designation: 'Chief Civic Administrator & System Super Admin',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: 'state',
          jurisdiction_scope: 'state',
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_govt_official_state',
          name: 'Dr. Manoj Kumar',
          email_or_phone: 'govt@gmail.com',
          email: 'govt@gmail.com',
          phone: '9835144821',
          role: 'government_employee',
          organization: 'Government of Jharkhand',
          department: 'Urban Development & Housing Department',
          department_id: 'dept-municipal',
          designation: 'State Principal Secretary & Grievance Commissioner',
          employee_id: 'EMP-GOV-001',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: 'state',
          jurisdiction_scope: 'state',
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_govt_official_civinova',
          name: 'Dr. Manoj Kumar',
          email_or_phone: 'govt@civinova.org',
          email: 'govt@civinova.org',
          phone: '9835144822',
          role: 'government_employee',
          organization: 'Government of Jharkhand',
          department: 'Urban Development & Housing Department',
          department_id: 'dept-municipal',
          designation: 'State Principal Secretary & Grievance Commissioner',
          employee_id: 'EMP-GOV-001',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: 'state',
          jurisdiction_scope: 'state',
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_citizen_sunita',
          name: 'Sunita Soren',
          email_or_phone: 'citizen@civinova.org',
          email: 'citizen@civinova.org',
          phone: '9876543210',
          role: 'citizen',
          state: 'Jharkhand',
          district: 'Ranchi',
          village: 'Sukhurhutu',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_citizen_sunita_gmail',
          name: 'Sunita Soren',
          email_or_phone: 'citizen@gmail.com',
          email: 'citizen@gmail.com',
          phone: '9876543211',
          role: 'citizen',
          state: 'Jharkhand',
          district: 'Ranchi',
          village: 'Sukhurhutu',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_student_aarav',
          name: 'Aarav Sharma',
          email_or_phone: 'student@civinova.org',
          email: 'student@civinova.org',
          phone: '9812345678',
          role: 'student',
          organization: 'Birla Institute of Technology, Mesra',
          course: 'B.Tech',
          branch: 'Computer Science & Engineering',
          academic_level: '3rd Year',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_student_aarav_gmail',
          name: 'Aarav Sharma',
          email_or_phone: 'student@gmail.com',
          email: 'student@gmail.com',
          phone: '9812345679',
          role: 'student',
          organization: 'Birla Institute of Technology, Mesra',
          course: 'B.Tech',
          branch: 'Computer Science & Engineering',
          academic_level: '3rd Year',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_university_bit',
          name: 'Dr. Ramesh Verma',
          email_or_phone: 'university@civinova.org',
          email: 'university@civinova.org',
          phone: '9823456789',
          role: 'university',
          organization: 'Birla Institute of Technology, Mesra',
          department: 'Civil & Environmental Engineering',
          designation: 'Head of Department & R&D Dean',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_university_bit_gmail',
          name: 'Dr. Ramesh Verma',
          email_or_phone: 'university@gmail.com',
          email: 'university@gmail.com',
          phone: '9823456780',
          role: 'university',
          organization: 'Birla Institute of Technology, Mesra',
          department: 'Civil & Environmental Engineering',
          designation: 'Head of Department & R&D Dean',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_company_tata',
          name: 'Vikramaditya Roy',
          email_or_phone: 'company@civinova.org',
          email: 'company@civinova.org',
          phone: '9834567890',
          role: 'industry',
          organization: 'Tata Steel CSR Foundation',
          company_type: 'Private Limited',
          industry_domain: 'Smart Infrastructure & Civil Tech',
          state: 'Jharkhand',
          city: 'Jamshedpur',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_company_tata_gmail',
          name: 'Vikramaditya Roy',
          email_or_phone: 'company@gmail.com',
          email: 'company@gmail.com',
          phone: '9834567891',
          role: 'industry',
          organization: 'Tata Steel CSR Foundation',
          company_type: 'Private Limited',
          industry_domain: 'Smart Infrastructure & Civil Tech',
          state: 'Jharkhand',
          city: 'Jamshedpur',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_scientist_ananya',
          name: 'Dr. Ananya Sen',
          email_or_phone: 'scientist@civinova.org',
          email: 'scientist@civinova.org',
          phone: '9845678901',
          role: 'scientist',
          organization: 'National Institute of Technology, Jamshedpur',
          research_field: 'Environmental Toxicology & Heavy Metal Remediation',
          designation: 'Senior Principal Scientist',
          scientist_verification_status: 'VERIFIED',
          state: 'Jharkhand',
          district: 'East Singhbhum',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_scientist_ananya_gmail',
          name: 'Dr. Ananya Sen',
          email_or_phone: 'scientist@gmail.com',
          email: 'scientist@gmail.com',
          phone: '9845678902',
          role: 'scientist',
          organization: 'National Institute of Technology, Jamshedpur',
          research_field: 'Environmental Toxicology & Heavy Metal Remediation',
          designation: 'Senior Principal Scientist',
          scientist_verification_status: 'VERIFIED',
          state: 'Jharkhand',
          district: 'East Singhbhum',
          hierarchy_level: null,
          jurisdiction_scope: null,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
      ];

      for (const u of baselineUsers) {
        await client.query(
          `INSERT INTO users (
            id, name, full_name, email_or_phone, email, phone, role,
            organization, department, designation, course, branch,
            state, district, city, village, academic_level,
            company_type, industry_domain,
            scientist_verification_status, research_field,
            hierarchy_level, jurisdiction_scope,
            approval_status, account_status, department_id, employee_id,
            password_hash, created_at, updated_at
          ) VALUES ($1, $2, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, NOW(), NOW())
          ON CONFLICT (email_or_phone) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            role = EXCLUDED.role,
            hierarchy_level = EXCLUDED.hierarchy_level,
            jurisdiction_scope = EXCLUDED.jurisdiction_scope,
            scientist_verification_status = EXCLUDED.scientist_verification_status,
            approval_status = EXCLUDED.approval_status,
            account_status = EXCLUDED.account_status,
            department_id = EXCLUDED.department_id,
            employee_id = EXCLUDED.employee_id`,
          [
            u.id,
            u.name,
            u.email_or_phone,
            u.email,
            u.phone,
            u.role,
            u.organization || null,
            u.department || null,
            u.designation || null,
            (u as any).course || null,
            (u as any).branch || null,
            u.state || null,
            u.district || null,
            (u as any).city || null,
            (u as any).village || null,
            (u as any).academic_level || null,
            (u as any).company_type || null,
            (u as any).industry_domain || null,
            (u as any).scientist_verification_status || 'PENDING_VERIFICATION',
            (u as any).research_field || null,
            u.hierarchy_level || null,
            u.jurisdiction_scope || null,
            (u as any).approval_status || 'APPROVED',
            (u as any).account_status || 'active',
            (u as any).department_id || null,
            (u as any).employee_id || null,
            defaultPasswordHash,
          ]
        );
      }

      // Seed Default Departments
      for (const d of DEFAULT_DEPARTMENTS) {
        await client.query(
          `INSERT INTO departments (id, name, code, description, status, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, NOW(), NOW())
           ON CONFLICT (id) DO UPDATE SET
             name = EXCLUDED.name,
             description = EXCLUDED.description,
             status = EXCLUDED.status`,
          [d.id, d.name, d.code, d.description || '', d.status || 'active']
        ).catch(() => {});
      }

      return true;
      } finally {
        client.release();
      }
    } catch (err: any) {
      activeMode = DbMode.DISCONNECTED;
      connectionErrorMessage = err.message || 'PostgreSQL connection failed';
      console.warn('⚠️ [CIVINOVA Database] PostgreSQL connection error:', connectionErrorMessage);
    }
  }

  if (SUPABASE_URL && SUPABASE_KEY) {
    try {
      class DummySocket {}
      supabase = createClient(SUPABASE_URL, SUPABASE_KEY, {
        auth: { persistSession: false },
        realtime: {
          transport: ((globalThis as any).WebSocket || DummySocket) as any,
        },
      });
      // Test query to verify connection
      const { error } = await supabase.from('challenges').select('id').limit(1);
      if (error && !error.message.includes('relation "challenges" does not exist')) {
        throw error;
      }
      activeMode = DbMode.SUPABASE;
      connectionErrorMessage = null;
      console.log('✅ [CIVINOVA Database] Successfully connected to remote Supabase project:', SUPABASE_URL);

      // Ensure Admin accounts and Department data exist in Supabase
      const defaultPasswordHash = hashPassword('Password123!');
      const adminUsers = [
        {
          id: 'usr_admin_civinova',
          name: 'CiviNova Administrator',
          full_name: 'CiviNova Administrator',
          email_or_phone: 'admin@civinova.org',
          email: 'admin@civinova.org',
          phone: '9800000001',
          role: 'admin',
          organization: 'CiviNova Civic Tech Governance',
          department: 'Central Administration & Oversight',
          designation: 'Chief Civic Administrator & System Super Admin',
          state: 'Jharkhand',
          district: 'Ranchi',
          password_hash: defaultPasswordHash,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
        {
          id: 'usr_admin_civinova_gmail',
          name: 'CiviNova Administrator',
          full_name: 'CiviNova Administrator',
          email_or_phone: 'admin@gmail.com',
          email: 'admin@gmail.com',
          phone: '9800000002',
          role: 'admin',
          organization: 'CiviNova Civic Tech Governance',
          department: 'Central Administration & Oversight',
          designation: 'Chief Civic Administrator & System Super Admin',
          state: 'Jharkhand',
          district: 'Ranchi',
          password_hash: defaultPasswordHash,
          approval_status: 'APPROVED',
          account_status: 'active',
        },
      ];

      for (const admin of adminUsers) {
        try {
          const { data: existing } = await supabase
            .from('users')
            .select('id')
            .eq('email_or_phone', admin.email_or_phone)
            .maybeSingle();

          if (!existing) {
            await supabase.from('users').insert(admin);
          } else {
            await supabase.from('users').update({
              role: 'admin',
              approval_status: 'APPROVED',
              account_status: 'active',
              password_hash: defaultPasswordHash,
            }).eq('id', existing.id);
          }
        } catch {}
      }

      // Ensure existing government users are mapped to government_employee and APPROVED in Supabase
      try {
        await supabase
          .from('users')
          .update({
            role: 'government_employee',
            department: 'Urban Development & Housing Department',
            department_id: 'dept-municipal',
            employee_id: 'EMP-GOV-001',
            approval_status: 'APPROVED',
            account_status: 'active',
          })
          .in('email_or_phone', ['govt@civinova.org', 'govt@gmail.com']);
      } catch {}

      return true;
    } catch (err: any) {
      activeMode = DbMode.DISCONNECTED;
      connectionErrorMessage = err.message || 'Supabase connection failed';
      console.warn('⚠️ [CIVINOVA Database] Supabase client error:', connectionErrorMessage);
    }
  }

  activeMode = DbMode.DISCONNECTED;
  connectionErrorMessage = 'DATABASE_URL or SUPABASE_URL not configured in server environment.';
  return false;
}

function initDb(): Promise<boolean> {
  if (activeMode === DbMode.POSTGRES && pgPool) {
    return Promise.resolve(true);
  }
  if (initDbPromise) {
    return initDbPromise;
  }
  initDbPromise = rawInitDb().finally(() => {
    if (activeMode === DbMode.DISCONNECTED) {
      initDbPromise = null;
    }
  });
  return initDbPromise;
}

// Initialize on startup
initDbPromise = initDb();

export class Database {
  static async initDb(): Promise<boolean> {
    return await initDb();
  }

  static async ensureConnected(): Promise<void> {
    if (this.isConnected()) return;
    await initDb();
    if (!this.isConnected()) {
      throw new DatabaseConnectionError(
        connectionErrorMessage ||
          'Persistent remote database connection is not configured or unavailable. Please configure DATABASE_URL or SUPABASE_URL.'
      );
    }
  }

  static getMode(): DbMode {
    return activeMode;
  }

  static isConnected(): boolean {
    return activeMode === DbMode.POSTGRES || activeMode === DbMode.SUPABASE;
  }

  private static checkConnected() {
    if (!this.isConnected()) {
      throw new DatabaseConnectionError(
        connectionErrorMessage ||
          'Persistent remote database connection is not configured or unavailable. Please configure DATABASE_URL or SUPABASE_URL.'
      );
    }
  }

  // Diagnostic Status Check
  static async getDiagnosticStatus() {
    if (!this.isConnected()) {
      // Attempt auto-reconnect if .env was newly created
      await initDb();
    }

    const isConn = this.isConnected();
    let challengesCount = 0;
    let notificationsCount = 0;
    let usersCount = 0;

    const { DATABASE_URL, SUPABASE_URL } = getEnvConfig();
    let dbHostOrProject = 'Not configured';
    if (DATABASE_URL) {
      try {
        const u = new URL(DATABASE_URL);
        dbHostOrProject = u.host;
      } catch {
        dbHostOrProject = 'PostgreSQL Host';
      }
    } else if (SUPABASE_URL) {
      try {
        const u = new URL(SUPABASE_URL);
        dbHostOrProject = u.host;
      } catch {
        dbHostOrProject = SUPABASE_URL;
      }
    }

    if (isConn) {
      try {
        if (activeMode === DbMode.POSTGRES && pgPool) {
          const cRes = await pgPool.query('SELECT COUNT(*) FROM challenges WHERE withdrawn = false');
          const nRes = await pgPool.query('SELECT COUNT(*) FROM notifications');
          const uRes = await pgPool.query('SELECT COUNT(*) FROM users');
          challengesCount = parseInt(cRes.rows[0].count, 10);
          notificationsCount = parseInt(nRes.rows[0].count, 10);
          usersCount = parseInt(uRes.rows[0].count, 10);
        } else if (activeMode === DbMode.SUPABASE && supabase) {
          const { count: cCount } = await supabase
            .from('challenges')
            .select('*', { count: 'exact', head: true })
            .eq('withdrawn', false);
          const { count: nCount } = await supabase
            .from('notifications')
            .select('*', { count: 'exact', head: true });
          const { count: uCount } = await supabase
            .from('users')
            .select('*', { count: 'exact', head: true });
          challengesCount = cCount || 0;
          notificationsCount = nCount || 0;
          usersCount = uCount || 0;
        }
      } catch (err) {
        console.error('Error fetching count in getDiagnosticStatus:', err);
      }
    }

    return {
      status: isConn ? 'connected' : 'disconnected',
      connected: isConn,
      isConnected: isConn,
      databaseType: activeMode,
      databaseHost: dbHostOrProject,
      databaseProject: dbHostOrProject,
      challengesCount,
      notificationsCount,
      usersCount,
      databaseUrlConfigured: Boolean(DATABASE_URL),
      supabaseUrlConfigured: Boolean(SUPABASE_URL),
      zeroDemoDataVerified: challengesCount === 0 && notificationsCount === 0,
      message: isConn
        ? `Connected to remote persistent ${activeMode} database (${dbHostOrProject}).`
        : (connectionErrorMessage || 'Supabase credentials are required before establishing the live connection.'),
    };
  }

  // 1. GET ALL CHALLENGES
  static async getChallenges(): Promise<Problem[]> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        const res = await pgPool.query(
          'SELECT citizen_id, reported_by, created_timestamp, raw_record FROM challenges WHERE withdrawn = false ORDER BY created_timestamp DESC'
        );
        return res.rows.map((row) => {
          const raw = (row.raw_record as Problem) || {};
          const createdTs = row.created_timestamp
            ? (row.created_timestamp instanceof Date ? row.created_timestamp.toISOString() : String(row.created_timestamp))
            : raw.createdTimestamp;
          return {
            ...raw,
            citizenId: row.citizen_id || raw.citizenId,
            reportedBy: row.reported_by || raw.reportedBy,
            createdTimestamp: createdTs,
          };
        });
      } catch (err: any) {
        if (err.message && (err.message.includes('Connection terminated') || err.message.includes('closed') || err.message.includes('ECONNRESET'))) {
          console.warn('⚠️ [CIVINOVA Database] Pooler connection reset detected, retrying query with fresh client...');
          const retryRes = await pgPool.query(
            'SELECT citizen_id, reported_by, created_timestamp, raw_record FROM challenges WHERE withdrawn = false ORDER BY created_timestamp DESC'
          );
          return retryRes.rows.map((row) => {
            const raw = (row.raw_record as Problem) || {};
            const createdTs = row.created_timestamp
              ? (row.created_timestamp instanceof Date ? row.created_timestamp.toISOString() : String(row.created_timestamp))
              : raw.createdTimestamp;
            return {
              ...raw,
              citizenId: row.citizen_id || raw.citizenId,
              reportedBy: row.reported_by || raw.reportedBy,
              createdTimestamp: createdTs,
            };
          });
        }
        throw err;
      }
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('challenges')
        .select('citizen_id, reported_by, created_timestamp, raw_record')
        .eq('withdrawn', false)
        .order('created_timestamp', { ascending: false });

      if (error) throw error;
      return (data || []).map((d: any) => {
        const raw = (d.raw_record as Problem) || {};
        const createdTs = d.created_timestamp ? String(d.created_timestamp) : raw.createdTimestamp;
        return {
          ...raw,
          citizenId: d.citizen_id || raw.citizenId,
          reportedBy: d.reported_by || raw.reportedBy,
          createdTimestamp: createdTs,
        };
      });
    }

    return [];
  }

  // 2. GET SINGLE CHALLENGE BY ID
  static async getChallengeById(id: string): Promise<Problem | null> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        'SELECT citizen_id, reported_by, raw_record FROM challenges WHERE id = $1 AND withdrawn = false LIMIT 1',
        [id]
      );
      if (res.rows.length > 0) {
        const row = res.rows[0];
        const record = row.raw_record as Problem;
        return {
          ...record,
          citizenId: row.citizen_id || record?.citizenId,
          reportedBy: row.reported_by || record?.reportedBy,
        };
      }
      return null;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('challenges')
        .select('citizen_id, reported_by, raw_record')
        .eq('id', id)
        .eq('withdrawn', false)
        .maybeSingle();

      if (error) throw error;
      if (data) {
        const record = data.raw_record as Problem;
        return {
          ...record,
          citizenId: data.citizen_id || record?.citizenId,
          reportedBy: data.reported_by || record?.reportedBy,
        };
      }
    }

    return null;
  }

  // 3. CREATE NEW CHALLENGE (Persisted in PostgreSQL/Supabase)
  static async createChallenge(challenge: Problem): Promise<Problem> {
    this.checkConnected();

    const recordToSave: Problem = {
      ...challenge,
      createdTimestamp: challenge.createdTimestamp || new Date().toISOString(),
      status: challenge.status || 'Submitted',
      priority: challenge.priority || 'High',
      supporters: challenge.supporters || 1,
      impactScore: challenge.impactScore || 50,
      severity: challenge.severity || 'High',
      authorityStatus: challenge.authorityStatus || 'Assigned',
      rdStatus: challenge.rdStatus || 'Matched',
      scientistRdStatus: challenge.scientistRdStatus || (challenge.isScientistRdEligible ? 'R&D Opportunity Open' : 'Not Applicable'),
      isScientistRdEligible: challenge.isScientistRdEligible ?? false,
      requiredResearchExpertise: challenge.requiredResearchExpertise || [],
      resolutionPhotos: challenge.resolutionPhotos || [],
      // Hierarchy & Escalation fields
      currentAuthorityLevel: challenge.currentAuthorityLevel || 'local',
      currentAuthority: challenge.currentAuthority || challenge.assignedAuthority || 'Local Implementing Authority',
      assignedDepartment: challenge.assignedDepartment || challenge.authorityDepartment || challenge.category || 'Urban / Local Works',
      assignedDistrict: challenge.assignedDistrict || challenge.district || 'Ranchi',
      assignedSubdivision: challenge.assignedSubdivision || 'Sadar',
      assignedBlock: challenge.assignedBlock || challenge.village || 'Ranchi Sadar',
      assignedAt: challenge.assignedAt || new Date().toISOString(),
      slaDeadline: challenge.slaDeadline || new Date(Date.now() + (challenge.slaHours || 72) * 3600 * 1000).toISOString(),
      slaHours: challenge.slaHours || 72,
      escalationLevel: challenge.escalationLevel ?? 0,
      escalationHistory: challenge.escalationHistory || [],
      isEscalated: challenge.isEscalated ?? false,
      withdrawn: false,
    };

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `INSERT INTO challenges (
          id, title, description, category, subcategory, district, village, pincode,
          reported_at, reported_by, status, priority, supporters, affected_population,
          impact_score, citizen_id, location, severity, relevant_domain, assigned_university,
          assigned_authority, authority_department, authority_action_required, authority_status,
          authority_expected_resolution, authority_verification_evidence, resolution_photos, is_physical_civic_issue,
          is_rd_solution_useful, suggested_tech_solutions, rd_status, prototype_research_output,
          is_scientist_rd_eligible, scientist_rd_status, required_research_expertise,
          current_authority_level, current_authority, assigned_department, assigned_district,
          assigned_subdivision, assigned_block, assigned_at, sla_deadline, sla_hours,
          escalation_level, escalation_history, is_escalated,
          evidence_photos, withdrawn, raw_record,
          department_id, assigned_employee_id, assigned_employee_name, assignment_status,
          zone_id, area_id, is_recurring, recurring_count, collaboration_candidate, collaboration_reason,
          multi_issue, sla_due_at, sla_status, created_timestamp
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
          $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35,
          $36, $37, $38, $39, $40, $41, $42, $43, $44, $45, $46, $47,
          $48, false, $49,
          $50, $51, $52, $53,
          $54, $55, $56, $57, $58, $59,
          $60, $61, $62, $63
        )`,
        [
          recordToSave.id,
          recordToSave.title,
          recordToSave.description,
          recordToSave.category,
          recordToSave.aiSubcategory || 'General',
          recordToSave.district,
          recordToSave.village,
          recordToSave.pincode || '834001',
          recordToSave.reportedAt,
          recordToSave.reportedBy,
          recordToSave.status,
          recordToSave.priority,
          recordToSave.supporters,
          recordToSave.affectedPopulation || 0,
          recordToSave.impactScore,
          recordToSave.citizenId,
          recordToSave.location,
          recordToSave.severity,
          recordToSave.relevantDomain || '',
          recordToSave.assignedUniversity || '',
          recordToSave.assignedAuthority || '',
          recordToSave.authorityDepartment || '',
          recordToSave.authorityActionRequired || '',
          recordToSave.authorityStatus,
          recordToSave.authorityExpectedResolution || '',
          JSON.stringify(recordToSave.authorityVerificationEvidence || []),
          JSON.stringify(recordToSave.resolutionPhotos || []),
          recordToSave.isPhysicalCivicIssue ?? true,
          recordToSave.isRdSolutionUseful ?? true,
          JSON.stringify(recordToSave.suggestedTechnologySolutions || []),
          recordToSave.rdStatus,
          recordToSave.prototypeResearchOutput || '',
          recordToSave.isScientistRdEligible ?? false,
          recordToSave.scientistRdStatus || 'Not Applicable',
          JSON.stringify(recordToSave.requiredResearchExpertise || []),
          // Hierarchy fields
          recordToSave.currentAuthorityLevel || 'local',
          recordToSave.currentAuthority || recordToSave.assignedAuthority || 'Local Implementing Authority',
          recordToSave.assignedDepartment || recordToSave.authorityDepartment || recordToSave.category || 'General Administration',
          recordToSave.assignedDistrict || recordToSave.district || 'Ranchi',
          recordToSave.assignedSubdivision || 'Sadar',
          recordToSave.assignedBlock || recordToSave.village || 'Ranchi Sadar',
          recordToSave.assignedAt ? new Date(recordToSave.assignedAt) : new Date(),
          recordToSave.slaDeadline ? new Date(recordToSave.slaDeadline) : new Date(Date.now() + 72 * 3600 * 1000),
          recordToSave.slaHours || 72,
          recordToSave.escalationLevel ?? 0,
          JSON.stringify(recordToSave.escalationHistory || []),
          recordToSave.isEscalated ?? false,
          JSON.stringify(recordToSave.evidencePhotos || recordToSave.photos || []),
          JSON.stringify(recordToSave),
          // Additional relational columns
          recordToSave.departmentId || null,
          recordToSave.assignedEmployeeId || null,
          recordToSave.assignedEmployeeName || null,
          recordToSave.assignmentStatus || 'PENDING_ASSIGNMENT',
          recordToSave.zoneId || null,
          recordToSave.areaId || null,
          recordToSave.isRecurring ?? false,
          recordToSave.recurringCount || 0,
          recordToSave.collaborationCandidate ?? false,
          recordToSave.collaborationReason || null,
          recordToSave.multiIssue ?? false,
          recordToSave.slaDueAt ? new Date(recordToSave.slaDueAt) : null,
          recordToSave.slaStatus || 'ON_TIME',
          recordToSave.createdTimestamp ? new Date(recordToSave.createdTimestamp) : new Date(),
        ]
      );
      return recordToSave;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase.from('challenges').insert({
        id: recordToSave.id,
        title: recordToSave.title,
        description: recordToSave.description,
        category: recordToSave.category,
        subcategory: recordToSave.aiSubcategory || 'General',
        district: recordToSave.district,
        village: recordToSave.village,
        pincode: recordToSave.pincode || '834001',
        reported_at: recordToSave.reportedAt,
        reported_by: recordToSave.reportedBy,
        status: recordToSave.status,
        priority: recordToSave.priority,
        supporters: recordToSave.supporters,
        affected_population: recordToSave.affectedPopulation || 0,
        impact_score: recordToSave.impactScore,
        citizen_id: recordToSave.citizenId,
        location: recordToSave.location,
        severity: recordToSave.severity,
        relevant_domain: recordToSave.relevantDomain || '',
        assigned_university: recordToSave.assignedUniversity || '',
        assigned_authority: recordToSave.assignedAuthority || '',
        authority_department: recordToSave.authorityDepartment || '',
        authority_action_required: recordToSave.authorityActionRequired || '',
        authority_status: recordToSave.authorityStatus,
        authority_expected_resolution: recordToSave.authorityExpectedResolution || '',
        authority_verification_evidence: recordToSave.authorityVerificationEvidence || [],
        resolution_photos: recordToSave.resolutionPhotos || [],
        is_physical_civic_issue: recordToSave.isPhysicalCivicIssue ?? true,
        is_rd_solution_useful: recordToSave.isRdSolutionUseful ?? true,
        suggested_tech_solutions: recordToSave.suggestedTechnologySolutions || [],
        rd_status: recordToSave.rdStatus,
        prototype_research_output: recordToSave.prototypeResearchOutput || '',
        is_scientist_rd_eligible: recordToSave.isScientistRdEligible ?? false,
        scientist_rd_status: recordToSave.scientistRdStatus || 'Not Applicable',
        required_research_expertise: recordToSave.requiredResearchExpertise || [],
        current_authority_level: recordToSave.currentAuthorityLevel || 'local',
        current_authority: recordToSave.currentAuthority || recordToSave.assignedAuthority,
        assigned_department: recordToSave.assignedDepartment || recordToSave.authorityDepartment,
        assigned_district: recordToSave.assignedDistrict || recordToSave.district,
        assigned_subdivision: recordToSave.assignedSubdivision,
        assigned_block: recordToSave.assignedBlock || recordToSave.village,
        assigned_at: recordToSave.assignedAt,
        sla_deadline: recordToSave.slaDeadline,
        sla_hours: recordToSave.slaHours || 72,
        escalation_level: recordToSave.escalationLevel ?? 0,
        escalation_history: recordToSave.escalationHistory || [],
        is_escalated: recordToSave.isEscalated ?? false,
        withdrawn: false,
        raw_record: recordToSave,
      });

      if (error) throw error;
      return recordToSave;
    }

    throw new DatabaseConnectionError();
  }

  // 4. INCREMENT SUPPORTERS (+1 & recalculate impact score)
  static async incrementSupporter(id: string): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    const isCurrentlySupported = existing.isSupportedByMe ?? false;
    const currentSupporters = existing.supporters ?? 1;
    const newSupporters = isCurrentlySupported
      ? Math.max(1, currentSupporters - 1)
      : currentSupporters + 1;
    const supporterBonus = Math.min(5, Math.floor(newSupporters / 500));
    const baseScore =
      (existing.impactBreakdown?.population || 20) +
      (existing.impactBreakdown?.urgency || 20) +
      (existing.impactBreakdown?.feasibility || 20) +
      (existing.impactBreakdown?.severity || 20);
    const newImpactScore = Math.min(100, baseScore + supporterBonus);

    const updated: Problem = {
      ...existing,
      supporters: newSupporters,
      isSupportedByMe: !isCurrentlySupported,
      impactScore: newImpactScore,
    };

    return await this.saveUpdatedRecord(updated);
  }

  // 5. UPDATE CHALLENGE STATUS & TIMELINE
  static async updateStatus(
    id: string,
    newStatus: string,
    actor?: string,
    notes?: string
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    const timelineEntry = {
      stage: newStatus as LifecycleStage,
      date: new Date().toISOString().split('T')[0],
      actor: actor || 'Platform Authority',
      notes: notes || `Milestone logged: Challenge status transitioned to ${newStatus}.`,
    };

    const updated: Problem = {
      ...existing,
      status: newStatus as LifecycleStage,
      timelineUpdates: [...(existing.timelineUpdates || []), timelineEntry],
    };

    return await this.saveUpdatedRecord(updated);
  }

  // 6. UNIVERSITY ACCEPTS CHALLENGE
  static async acceptChallenge(
    id: string,
    universityName: string,
    facultyMentor: string
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    const matchedAny = (Array.isArray(existing.solutionMatches) ? existing.solutionMatches : []).some(
      (m) => m && m.universityName && typeof m.universityName === 'string' && m.universityName.includes(universityName.split(',')[0].trim())
    );

    const updatedMatches = matchedAny
      ? (existing.solutionMatches || []).map((m) =>
          m && m.universityName && typeof m.universityName === 'string' && m.universityName.includes(universityName.split(',')[0].trim())
            ? { ...m, status: 'Accepted' as const, facultyMentor }
            : m
        )
      : [
          ...(existing.solutionMatches || []),
          {
            universityName,
            department: 'Academic R&D / Innovation Cell',
            matchScore: 95,
            reason: 'Direct voluntary opt-in by academic institution',
            status: 'Accepted' as const,
            facultyMentor,
          },
        ];

    const timelineEntry = {
      stage: 'University Assigned' as LifecycleStage,
      date: new Date().toISOString().split('T')[0],
      actor: `${universityName} R&D Cell`,
      notes: `Challenge voluntarily accepted by ${universityName}. Appointed Faculty Mentor: ${facultyMentor}.`,
    };

    const updated: Problem = {
      ...existing,
      status: existing.status === 'Submitted' || existing.status === 'Reported' ? 'University Assigned' : existing.status,
      assignedUniversity: universityName,
      rdStatus: 'Matched',
      solutionMatches: updatedMatches,
      timelineUpdates: [...(existing.timelineUpdates || []), timelineEntry],
    };

    return await this.saveUpdatedRecord(updated);
  }

  // 7. ASSIGN STUDENT TEAM
  static async assignTeam(
    id: string,
    teamName: string,
    students: TeamMember[]
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    const university = existing.assignedUniversity || 'Partner Technical University';
    const mentor =
      existing.solutionMatches?.find((m) => m.facultyMentor)?.facultyMentor || 'Faculty Mentor';

    const timelineEntry = {
      stage: 'Team Formed' as LifecycleStage,
      date: new Date().toISOString().split('T')[0],
      actor: `${teamName} (${university})`,
      notes: `Student research team formulated with ${students.length} innovators. Prototype research initiated.`,
    };

    const updated: Problem = {
      ...existing,
      status: 'Team Formed',
      assignedTeam: teamName,
      activeTeam: {
        teamName,
        university,
        mentor,
        students,
        milestone: 'Phase 1: Architecture & Technical Feasibility',
        progress: 25,
      },
      timelineUpdates: [...(existing.timelineUpdates || []), timelineEntry],
    };

    return await this.saveUpdatedRecord(updated);
  }

  // 8. PLEDGE INDUSTRY CSR RESOURCE SUPPORT
  static async pledgeSupport(
    id: string,
    needId: string,
    partnerAndSpec: string
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    const updatedNeeds = (existing.industryNeeds || []).map((n) =>
      n.id === needId ? { ...n, fulfilled: true, partner: partnerAndSpec } : n
    );

    const timelineEntry = {
      stage: existing.status,
      date: new Date().toISOString().split('T')[0],
      actor: partnerAndSpec,
      notes: `Resource commitment pledged: ${partnerAndSpec}.`,
    };

    const updated: Problem = {
      ...existing,
      industryNeeds: updatedNeeds,
      timelineUpdates: [...(existing.timelineUpdates || []), timelineEntry],
    };

    return await this.saveUpdatedRecord(updated);
  }

  // 9. INDIVIDUAL CHALLENGE WITHDRAWAL (Soft-delete or delete in PostgreSQL)
  static async deleteChallenge(id: string): Promise<boolean> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query('DELETE FROM challenges WHERE id = $1', [id]);
      return (res.rowCount ?? 0) > 0;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase.from('challenges').delete().eq('id', id);
      if (error) throw error;
      return true;
    }

    return false;
  }

  // 10. DYNAMIC AGGREGATE PLATFORM STATISTICS (Calculated strictly from real records)
  static async getStats() {
    this.checkConnected();
    const challenges = await this.getChallenges();

    const totalChallenges = challenges.length;
    const solutionsDeployed = challenges.filter(
      (p) => p.status === 'Deployed' || p.status === 'Impact Measured'
    ).length;
    const activeProjects = challenges.filter(
      (p) =>
        p.status === 'University Assigned' ||
        p.status === 'Team Formed' ||
        p.status === 'Solution Proposed' ||
        p.status === 'Prototype' ||
        p.status === 'Testing' ||
        p.status === 'Pilot'
    ).length;

    const participatingUniversities = new Set(
      challenges
        .flatMap((p) =>
          (Array.isArray(p?.solutionMatches) ? p.solutionMatches : [])
            .map((m) => (m && m.universityName && typeof m.universityName === 'string' ? m.universityName.split(',')[0].trim() : ''))
        )
        .filter(Boolean)
    ).size;

    const participatingIndustry = new Set(
      challenges
        .flatMap((p) => (p.industryNeeds || []).filter((n) => n.partner).map((n) => n.partner!))
        .filter(Boolean)
    ).size;

    const citizensBenefited = challenges.reduce((sum, p) => sum + (p.affectedPopulation || 0), 0);
    const groundIssuesAssigned = challenges.filter((p) => p.assignedAuthority).length;
    const groundIssuesResolved = challenges.filter(
      (p) => p.authorityStatus === 'Resolved' || p.authorityStatus === 'Verified'
    ).length;
    const groundWorksInProgress = challenges.filter(
      (p) => p.authorityStatus === 'Work In Progress'
    ).length;
    const participatingAuthorities = new Set(
      challenges.map((p) => p.assignedAuthority).filter(Boolean)
    ).size;
    const activeRdProjects = challenges.filter(
      (p) => p.rdStatus && p.rdStatus !== 'Not Applicable' && p.rdStatus !== 'Pending Match'
    ).length;

    return {
      totalChallenges,
      solutionsDeployed,
      activeProjects,
      participatingUniversities,
      participatingIndustry,
      citizensBenefited,
      groundIssuesAssigned,
      groundIssuesResolved,
      groundWorksInProgress,
      participatingAuthorities,
      activeRdProjects,
    };
  }

  // 11. NOTIFICATIONS
  static async getNotifications(): Promise<Notification[]> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        'SELECT id, title, message, timestamp, read, type, problem_id FROM notifications ORDER BY created_at DESC'
      );
      return res.rows.map((row) => ({
        id: row.id,
        title: row.title,
        message: row.message,
        timestamp: row.timestamp,
        read: row.read,
        type: row.type,
        problemId: row.problem_id,
      }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('notifications')
        .select('*')
        .order('created_at', { ascending: false });

      if (error) throw error;
      return (data || []).map((d: any) => ({
        id: d.id,
        title: d.title,
        message: d.message,
        timestamp: d.timestamp,
        read: d.read,
        type: d.type,
        problemId: d.problem_id,
      }));
    }

    return [];
  }

  static async markNotificationRead(id: string): Promise<boolean> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query('UPDATE notifications SET read = true WHERE id = $1', [id]);
      return true;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase.from('notifications').update({ read: true }).eq('id', id);
      if (error) throw error;
      return true;
    }

    return false;
  }

  static async addNotification(notif: Notification): Promise<void> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `INSERT INTO notifications (id, title, message, timestamp, read, type, problem_id)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [notif.id, notif.title, notif.message, notif.timestamp, notif.read, notif.type, notif.problemId || null]
      );
      return;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase.from('notifications').insert({
        id: notif.id,
        title: notif.title,
        message: notif.message,
        timestamp: notif.timestamp,
        read: notif.read,
        type: notif.type,
        problem_id: notif.problemId || null,
      });
      if (error) throw error;
    }
  }

  // 12. USER AUTHENTICATION & PROFILE MANAGEMENT IN DATABASE
  static async findUserById(id: string): Promise<AuthUser | null> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(`SELECT * FROM users WHERE id = $1 LIMIT 1`, [id]);
      if (res.rows.length === 0) return null;
      const user = mapUserRow(res.rows[0]);

      try {
        const isCitizen = id.startsWith('usr_citizen') || user.role === 'citizen';
        const subRes = await pgPool.query(
          `SELECT COUNT(*) FROM challenges
           WHERE (
             citizen_id = $1
             OR ($2 = true AND (
               citizen_id = 'usr_citizen_sunita'
               OR citizen_id = 'usr_citizen_sunita_gmail'
               OR citizen_id LIKE 'user-1788%'
               OR LOWER(reported_by) LIKE '%sunita%'
               OR LOWER(reported_by) = 'citizen'
             ))
           ) AND withdrawn = false`,
          [id, isCitizen]
        );
        user.challengesSubmittedCount = parseInt(subRes.rows[0].count, 10);
      } catch {}
      try {
        const suppRes = await pgPool.query('SELECT COUNT(*) FROM challenge_supports WHERE user_id = $1', [id]);
        user.challengesSupportedCount = parseInt(suppRes.rows[0].count, 10);
      } catch {}

      return user;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error || !data) return null;
      const user = mapUserRow(data);

      try {
        const { count } = await supabase.from('challenges').select('*', { count: 'exact', head: true }).eq('citizen_id', id).eq('withdrawn', false);
        user.challengesSubmittedCount = count || 0;
      } catch {}
      try {
        const { count } = await supabase.from('challenge_supports').select('*', { count: 'exact', head: true }).eq('user_id', id);
        user.challengesSupportedCount = count || 0;
      } catch {}

      return user;
    }

    return null;
  }

  static async findUserByEmailOrPhone(emailOrPhone: string): Promise<AuthUser | null> {
    this.checkConnected();
    const query = emailOrPhone.trim();
    const aliases = getEmailAliases(query);

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT * FROM users
         WHERE LOWER(email_or_phone) = ANY($1::text[]) OR LOWER(email) = ANY($1::text[]) OR phone = $2
         LIMIT 1`,
        [aliases, query]
      );
      if (res.rows.length > 0) {
        return mapUserRow(res.rows[0]);
      }
      return null;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const orFilter = aliases.map((a) => `email_or_phone.ilike.${a},email.ilike.${a}`).join(',') + `,phone.eq.${query}`;
      const { data: rows, error } = await supabase
        .from('users')
        .select('*')
        .or(orFilter)
        .limit(1);

      if (error) throw error;
      const data = rows && rows.length > 0 ? rows[0] : null;
      if (data) {
        return mapUserRow(data);
      }
    }

    return null;
  }

  static async findUserWithPassword(emailOrPhone: string): Promise<{ user: AuthUser; passwordHash: string | null } | null> {
    this.checkConnected();
    const query = emailOrPhone.trim();
    const aliases = getEmailAliases(query);

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT * FROM users
         WHERE LOWER(email_or_phone) = ANY($1::text[]) OR LOWER(email) = ANY($1::text[]) OR phone = $2
         LIMIT 1`,
        [aliases, query]
      );
      if (res.rows.length === 0) return null;
      const row = res.rows[0];
      return {
        user: mapUserRow(row),
        passwordHash: row.password_hash || null,
      };
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const orFilter = aliases.map((a) => `email_or_phone.ilike.${a},email.ilike.${a}`).join(',') + `,phone.eq.${query}`;
      const { data: rows, error } = await supabase
        .from('users')
        .select('*')
        .or(orFilter)
        .limit(1);

      if (error) throw error;
      const data = rows && rows.length > 0 ? rows[0] : null;
      if (!data) return null;
      return {
        user: mapUserRow(data),
        passwordHash: data.password_hash || null,
      };
    }

    return null;
  }

  static async createUser(user: AuthUser, passwordHash?: string): Promise<AuthUser> {
    this.checkConnected();
    const userId = user.id || (`usr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`);
    user.id = userId;
    const fullName = user.fullName || user.name || 'User';
    const emailOrPhone = user.emailOrPhone || user.email || user.phone || `${userId}@civinova.org`;

    const passHash = passwordHash || (user as any).password_hash || (user as any).passwordHash || null;

    const isAutoApproved = user.role === 'citizen' || user.role === 'student' || user.role === 'university' || user.role === 'industry' || user.role === 'admin' || user.role === 'super_admin';
    const approvalStatus = user.approvalStatus || (isAutoApproved ? 'APPROVED' : 'PENDING_APPROVAL');
    const accountStatus = user.accountStatus || 'active';

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `INSERT INTO users (
          id, name, full_name, email_or_phone, email, phone, role,
          organization, department, designation, course, branch,
          country, state, district, city, village, academic_level,
          company_type, industry_domain, website, company_description, areas_of_expertise,
          scientist_verification_status, research_field, orcid_id, google_scholar_url, research_experience, supporting_document_url,
          hierarchy_level, subdivision, block, jurisdiction_scope,
          approval_status, account_status, department_id, employee_id,
          qualification, specialization, experience,
          profile_photo_url, preferred_language, password_hash, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7,
          $8, $9, $10, $11, $12,
          $13, $14, $15, $16, $17, $18,
          $19, $20, $21, $22, $23,
          $24, $25, $26, $27, $28, $29,
          $30, $31, $32, $33,
          $34, $35, $36, $37,
          $38, $39, $40,
          $41, $42, $43, NOW(), NOW()
        )`,
        [
          userId,
          fullName,
          fullName,
          emailOrPhone,
          user.email || (emailOrPhone.includes('@') ? emailOrPhone : null),
          user.phone || (!emailOrPhone.includes('@') ? emailOrPhone : null),
          user.role || 'citizen',
          user.organization || user.institution || null,
          user.department || null,
          user.designation || null,
          user.course || null,
          user.branch || null,
          user.country || 'India',
          user.state || null,
          user.district || null,
          user.city || null,
          user.village || null,
          user.academicLevel || null,
          user.companyType || null,
          user.industryDomain || null,
          user.website || null,
          user.companyDescription || null,
          JSON.stringify(user.areasOfExpertise || []),
          user.role === 'scientist' ? (user.scientistVerificationStatus || 'PENDING_VERIFICATION') : 'PENDING_VERIFICATION',
          user.researchField || null,
          user.orcidId || null,
          user.googleScholarUrl || null,
          user.researchExperience || null,
          user.supportingDocumentUrl || null,
          user.hierarchyLevel || (user.role === 'government' || user.role === 'government_employee' ? 'state' : null),
          user.subdivision || null,
          user.block || null,
          user.jurisdictionScope || (user.role === 'government' || user.role === 'government_employee' ? 'state' : null),
          approvalStatus,
          accountStatus,
          user.departmentId || null,
          user.employeeId || null,
          user.qualification || null,
          user.specialization || null,
          user.experience || null,
          user.profilePhotoUrl || null,
          user.preferredLanguage || 'en',
          passHash,
        ]
      );
      user.approvalStatus = approvalStatus;
      user.accountStatus = accountStatus;
      return user;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase.from('users').insert({
        id: userId,
        name: fullName,
        full_name: fullName,
        email_or_phone: emailOrPhone,
        email: user.email || (emailOrPhone.includes('@') ? emailOrPhone : null),
        phone: user.phone || (!emailOrPhone.includes('@') ? emailOrPhone : null),
        role: user.role || 'citizen',
        organization: user.organization || user.institution || null,
        department: user.department || null,
        designation: user.designation || null,
        course: user.course || null,
        branch: user.branch || null,
        country: user.country || 'India',
        state: user.state || null,
        district: user.district || null,
        city: user.city || null,
        village: user.village || null,
        academic_level: user.academicLevel || null,
        company_type: user.companyType || null,
        industry_domain: user.industryDomain || null,
        website: user.website || null,
        company_description: user.companyDescription || null,
        areas_of_expertise: user.areasOfExpertise || [],
        scientist_verification_status: user.role === 'scientist' ? (user.scientistVerificationStatus || 'PENDING_VERIFICATION') : 'PENDING_VERIFICATION',
        research_field: user.researchField || null,
        orcid_id: user.orcidId || null,
        google_scholar_url: user.googleScholarUrl || null,
        research_experience: user.researchExperience || null,
        supporting_document_url: user.supportingDocumentUrl || null,
        hierarchy_level: user.hierarchyLevel || (user.role === 'government' || user.role === 'government_employee' ? 'state' : null),
        subdivision: user.subdivision || null,
        block: user.block || null,
        jurisdiction_scope: user.jurisdictionScope || (user.role === 'government' || user.role === 'government_employee' ? 'state' : null),
        approval_status: approvalStatus,
        account_status: accountStatus,
        department_id: user.departmentId || null,
        employee_id: user.employeeId || null,
        qualification: user.qualification || null,
        specialization: user.specialization || null,
        experience: user.experience || null,
        profile_photo_url: user.profilePhotoUrl || null,
        preferred_language: user.preferredLanguage || 'en',
        password_hash: passHash || null,
      });
      if (error) throw error;
      user.approvalStatus = approvalStatus;
      user.accountStatus = accountStatus;
      return user;
    }

    throw new DatabaseConnectionError();
  }

  static async updateUserProfile(id: string, updates: Partial<AuthUser>): Promise<AuthUser | null> {
    this.checkConnected();
    const fullName = updates.fullName || updates.name;

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `UPDATE users
         SET full_name = COALESCE($1, full_name),
              name = COALESCE($1, name),
              email = COALESCE($2, email),
              phone = COALESCE($3, phone),
              profile_photo_url = COALESCE($4, profile_photo_url),
              preferred_language = COALESCE($5, preferred_language),
              district = COALESCE($6, district),
              organization = COALESCE($7, organization),
              department = COALESCE($8, department),
              designation = COALESCE($9, designation),
              course = COALESCE($10, course),
              branch = COALESCE($11, branch),
              country = COALESCE($12, country),
              state = COALESCE($13, state),
              city = COALESCE($14, city),
              village = COALESCE($15, village),
              academic_level = COALESCE($16, academic_level),
              company_type = COALESCE($17, company_type),
              industry_domain = COALESCE($18, industry_domain),
              website = COALESCE($19, website),
              company_description = COALESCE($20, company_description),
              areas_of_expertise = CASE WHEN $21::jsonb IS NOT NULL THEN $21::jsonb ELSE areas_of_expertise END,
              research_field = COALESCE($22, research_field),
              orcid_id = COALESCE($23, orcid_id),
              google_scholar_url = COALESCE($24, google_scholar_url),
              research_experience = COALESCE($25, research_experience),
              supporting_document_url = COALESCE($26, supporting_document_url),
              hierarchy_level = COALESCE($27, hierarchy_level),
              subdivision = COALESCE($28, subdivision),
              block = COALESCE($29, block),
              jurisdiction_scope = COALESCE($30, jurisdiction_scope),
              updated_at = NOW()
         WHERE id = $31`,
        [
          fullName || null,
          updates.email || null,
          updates.phone || null,
          updates.profilePhotoUrl || null,
          updates.preferredLanguage || null,
          updates.district || null,
          updates.organization || updates.institution || null,
          updates.department || null,
          updates.designation || null,
          updates.course || null,
          updates.branch || null,
          updates.country || null,
          updates.state || null,
          updates.city || null,
          updates.village || null,
          updates.academicLevel || null,
          updates.companyType || null,
          updates.industryDomain || null,
          updates.website || null,
          updates.companyDescription || null,
          updates.areasOfExpertise ? JSON.stringify(updates.areasOfExpertise) : null,
          updates.researchField || null,
          updates.orcidId || null,
          updates.googleScholarUrl || null,
          updates.researchExperience || null,
          updates.supportingDocumentUrl || null,
          updates.hierarchyLevel || null,
          updates.subdivision || null,
          updates.block || null,
          updates.jurisdictionScope || null,
          id,
        ]
      );
      return await this.findUserById(id);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const patch: any = { updated_at: new Date().toISOString() };
      if (fullName) {
        patch.name = fullName;
        patch.full_name = fullName;
      }
      if (updates.email !== undefined) patch.email = updates.email;
      if (updates.phone !== undefined) patch.phone = updates.phone;
      if (updates.profilePhotoUrl !== undefined) patch.profile_photo_url = updates.profilePhotoUrl;
      if (updates.preferredLanguage !== undefined) patch.preferred_language = updates.preferredLanguage;
      if (updates.district !== undefined) patch.district = updates.district;
      if (updates.organization !== undefined) patch.organization = updates.organization;
      if (updates.department !== undefined) patch.department = updates.department;
      if (updates.designation !== undefined) patch.designation = updates.designation;
      if (updates.course !== undefined) patch.course = updates.course;
      if (updates.branch !== undefined) patch.branch = updates.branch;
      if (updates.country !== undefined) patch.country = updates.country;
      if (updates.state !== undefined) patch.state = updates.state;
      if (updates.city !== undefined) patch.city = updates.city;
      if (updates.village !== undefined) patch.village = updates.village;
      if (updates.academicLevel !== undefined) patch.academic_level = updates.academicLevel;
      if (updates.companyType !== undefined) patch.company_type = updates.companyType;
      if (updates.industryDomain !== undefined) patch.industry_domain = updates.industryDomain;
      if (updates.website !== undefined) patch.website = updates.website;
      if (updates.companyDescription !== undefined) patch.company_description = updates.companyDescription;
      if (updates.areasOfExpertise !== undefined) patch.areas_of_expertise = updates.areasOfExpertise;
      if (updates.researchField !== undefined) patch.research_field = updates.researchField;
      if (updates.orcidId !== undefined) patch.orcid_id = updates.orcidId;
      if (updates.googleScholarUrl !== undefined) patch.google_scholar_url = updates.googleScholarUrl;
      if (updates.researchExperience !== undefined) patch.research_experience = updates.researchExperience;
      if (updates.supportingDocumentUrl !== undefined) patch.supporting_document_url = updates.supportingDocumentUrl;
      if (updates.hierarchyLevel !== undefined) patch.hierarchy_level = updates.hierarchyLevel;
      if (updates.subdivision !== undefined) patch.subdivision = updates.subdivision;
      if (updates.block !== undefined) patch.block = updates.block;
      if (updates.jurisdictionScope !== undefined) patch.jurisdiction_scope = updates.jurisdictionScope;

      const { error } = await supabase.from('users').update(patch).eq('id', id);
      if (error) throw error;
      return await this.findUserById(id);
    }

    return null;
  }

  static async updateUserPassword(id: string, newPasswordHash: string): Promise<boolean> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        'UPDATE users SET password_hash = $1, updated_at = NOW() WHERE id = $2',
        [newPasswordHash, id]
      );
      return (res.rowCount ?? 0) > 0;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase
        .from('users')
        .update({ password_hash: newPasswordHash, updated_at: new Date().toISOString() })
        .eq('id', id);
      if (error) throw error;
      return true;
    }

    return false;
  }

  static async setResetToken(emailOrPhone: string, token: string, expiresAt: Date): Promise<boolean> {
    this.checkConnected();
    const query = emailOrPhone.trim();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE users
         SET reset_token = $1, reset_token_expires_at = $2, updated_at = NOW()
         WHERE LOWER(email_or_phone) = LOWER($3) OR LOWER(email) = LOWER($3) OR phone = $3`,
        [token, expiresAt, query]
      );
      return (res.rowCount ?? 0) > 0;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase
        .from('users')
        .update({ reset_token: token, reset_token_expires_at: expiresAt.toISOString() })
        .or(`email_or_phone.ilike.${query},email.ilike.${query},phone.eq.${query}`);
      if (error) throw error;
      return true;
    }

    return false;
  }

  static async findUserByResetToken(token: string): Promise<AuthUser | null> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT id, name, full_name, email_or_phone, email, phone, role, organization, department, designation, course, branch, country, state, district, city, village, academic_level, profile_photo_url, preferred_language, created_at
         FROM users
         WHERE reset_token = $1 AND reset_token_expires_at > NOW() LIMIT 1`,
        [token]
      );
      if (res.rows.length === 0) return null;
      const row = res.rows[0];
      return {
        id: row.id,
        name: row.full_name || row.name,
        fullName: row.full_name || row.name,
        emailOrPhone: row.email_or_phone,
        email: row.email,
        phone: row.phone,
        role: row.role as UserRole,
        organization: row.organization,
        department: row.department,
        designation: row.designation,
        course: row.course,
        branch: row.branch,
        country: row.country || 'India',
        state: row.state,
        district: row.district,
        city: row.city,
        village: row.village,
        academicLevel: row.academic_level,
        profilePhotoUrl: row.profile_photo_url,
        preferredLanguage: (row.preferred_language || 'en') as any,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
      };
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('id, name, full_name, email_or_phone, email, phone, role, organization, department, designation, course, branch, country, state, district, city, village, academic_level, profile_photo_url, preferred_language, created_at')
        .eq('reset_token', token)
        .gt('reset_token_expires_at', new Date().toISOString())
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;
      return {
        id: data.id,
        name: data.full_name || data.name,
        fullName: data.full_name || data.name,
        emailOrPhone: data.email_or_phone,
        email: data.email,
        phone: data.phone,
        role: data.role as UserRole,
        organization: data.organization,
        department: data.department,
        designation: data.designation,
        course: data.course,
        branch: data.branch,
        country: data.country || 'India',
        state: data.state,
        district: data.district,
        city: data.city,
        village: data.village,
        academicLevel: data.academic_level,
        profilePhotoUrl: data.profile_photo_url,
        preferredLanguage: (data.preferred_language || 'en') as any,
        createdAt: data.created_at ? new Date(data.created_at).toISOString() : undefined,
      };
    }

    return null;
  }

  static async clearResetToken(id: string): Promise<void> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query('UPDATE users SET reset_token = NULL, reset_token_expires_at = NULL WHERE id = $1', [id]);
      return;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      await supabase
        .from('users')
        .update({ reset_token: null, reset_token_expires_at: null })
        .eq('id', id);
    }
  }

  // Aliases for convenience
  static async setResetPasswordToken(emailOrPhone: string, token: string, expiresAt: Date): Promise<boolean> {
    return await this.setResetToken(emailOrPhone, token, expiresAt);
  }

  static async clearResetPasswordToken(id: string): Promise<void> {
    return await this.clearResetToken(id);
  }

  static async resetPasswordWithToken(token: string, newPasswordHash: string): Promise<boolean> {
    this.checkConnected();
    const cleanToken = token.trim();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE users
         SET password_hash = $1, reset_token = NULL, reset_token_expires_at = NULL, updated_at = NOW()
         WHERE reset_token = $2 AND reset_token_expires_at > NOW()
         RETURNING id`,
        [newPasswordHash, cleanToken]
      );
      return (res.rowCount ?? 0) > 0;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('users')
        .update({
          password_hash: newPasswordHash,
          reset_token: null,
          reset_token_expires_at: null,
          updated_at: new Date().toISOString(),
        })
        .eq('reset_token', cleanToken)
        .gt('reset_token_expires_at', new Date().toISOString())
        .select('id');

      if (error) throw error;
      return Boolean(data && data.length > 0);
    }

    return false;
  }

  static async getResetTokenForUser(emailOrPhone: string): Promise<string | null> {
    this.checkConnected();
    const query = emailOrPhone.trim();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT reset_token FROM users
         WHERE (LOWER(email_or_phone) = LOWER($1) OR LOWER(email) = LOWER($1) OR phone = $1)
           AND reset_token_expires_at > NOW()
         LIMIT 1`,
        [query]
      );
      return res.rows.length > 0 ? res.rows[0].reset_token : null;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('reset_token, reset_token_expires_at')
        .or(`email_or_phone.ilike.${query},email.ilike.${query},phone.eq.${query}`)
        .gt('reset_token_expires_at', new Date().toISOString())
        .maybeSingle();

      if (error) throw error;
      return data ? data.reset_token : null;
    }

    return null;
  }

  // 13. USER CHALLENGE & SUPPORT HISTORIES
  static async getUserChallenges(userId: string): Promise<Problem[]> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const user = await this.findUserById(userId);

      const res = await pgPool.query(
        `SELECT raw_record, citizen_id, reported_by, created_timestamp FROM challenges
         WHERE citizen_id = $1 AND withdrawn = false
         ORDER BY created_timestamp DESC`,
        [userId]
      );

      return res.rows.map((row) => {
        const raw = (row.raw_record as Problem) || {};
        const createdTs = row.created_timestamp
          ? (row.created_timestamp instanceof Date ? row.created_timestamp.toISOString() : String(row.created_timestamp))
          : raw.createdTimestamp;
        return {
          ...raw,
          citizenId: row.citizen_id || raw.citizenId || userId,
          reportedBy: row.reported_by || raw.reportedBy || user?.name || 'Citizen',
          createdTimestamp: createdTs,
        };
      });
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('challenges')
        .select('raw_record, citizen_id, reported_by')
        .eq('withdrawn', false)
        .order('created_timestamp', { ascending: false });

      if (error) throw error;
      return (data || []).map((d: any) => ({
        ...(d.raw_record as Problem),
        citizenId: d.citizen_id || (d.raw_record as Problem)?.citizenId || userId,
        reportedBy: d.reported_by || (d.raw_record as Problem)?.reportedBy || 'Citizen',
      }));
    }

    return [];
  }

  static async getUserSupportedChallenges(userId: string): Promise<Problem[]> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT c.raw_record
         FROM challenges c
         INNER JOIN challenge_supports s ON c.id = s.challenge_id
         WHERE s.user_id = $1 AND c.withdrawn = false
         ORDER BY s.created_at DESC`,
        [userId]
      );
      return res.rows.map((row) => ({ ...(row.raw_record as Problem), isSupportedByMe: true }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data: supports, error: sErr } = await supabase
        .from('challenge_supports')
        .select('challenge_id')
        .eq('user_id', userId);

      if (sErr) throw sErr;
      const ids = (supports || []).map((s: any) => s.challenge_id);
      if (ids.length === 0) return [];

      const { data, error } = await supabase
        .from('challenges')
        .select('raw_record')
        .in('id', ids)
        .eq('withdrawn', false);

      if (error) throw error;
      return (data || []).map((d: any) => ({ ...(d.raw_record as Problem), isSupportedByMe: true }));
    }

    return [];
  }

  static async toggleChallengeSupport(
    userId: string,
    challengeId: string
  ): Promise<{ challenge: Problem; isSupported: boolean } | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(challengeId);
    if (!existing) return null;

    let isSupported = false;

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const check = await pgPool.query(
        'SELECT 1 FROM challenge_supports WHERE user_id = $1 AND challenge_id = $2',
        [userId, challengeId]
      );

      if (check.rows.length > 0) {
        // Remove support
        await pgPool.query('DELETE FROM challenge_supports WHERE user_id = $1 AND challenge_id = $2', [userId, challengeId]);
        isSupported = false;
      } else {
        // Add support
        await pgPool.query(
          'INSERT INTO challenge_supports (user_id, challenge_id) VALUES ($1, $2) ON CONFLICT DO NOTHING',
          [userId, challengeId]
        );
        isSupported = true;
      }

      // Count total supporters
      const countRes = await pgPool.query(
        'SELECT COUNT(*) FROM challenge_supports WHERE challenge_id = $1',
        [challengeId]
      );
      const newSupporters = Math.max(isSupported ? 1 : 0, parseInt(countRes.rows[0].count, 10));

      const supporterBonus = Math.min(5, Math.floor(newSupporters / 500));
      const baseScore =
        (existing.impactBreakdown?.population || 20) +
        (existing.impactBreakdown?.urgency || 20) +
        (existing.impactBreakdown?.feasibility || 20) +
        (existing.impactBreakdown?.severity || 20);
      const newImpactScore = Math.min(100, baseScore + supporterBonus);

      const updated: Problem = {
        ...existing,
        supporters: newSupporters,
        isSupportedByMe: isSupported,
        impactScore: newImpactScore,
      };

      const saved = await this.saveUpdatedRecord(updated);
      return { challenge: saved, isSupported };
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data: existingSupport } = await supabase
        .from('challenge_supports')
        .select('*')
        .eq('user_id', userId)
        .eq('challenge_id', challengeId)
        .maybeSingle();

      if (existingSupport) {
        await supabase
          .from('challenge_supports')
          .delete()
          .eq('user_id', userId)
          .eq('challenge_id', challengeId);
        isSupported = false;
      } else {
        await supabase
          .from('challenge_supports')
          .insert({ user_id: userId, challenge_id: challengeId });
        isSupported = true;
      }

      const { count } = await supabase
        .from('challenge_supports')
        .select('*', { count: 'exact', head: true })
        .eq('challenge_id', challengeId);

      const currentSupporters = existing.supporters ?? 1;
      const newSupporters = Math.max(isSupported ? 1 : 0, count || (isSupported ? currentSupporters + 1 : Math.max(1, currentSupporters - 1)));
      const updated: Problem = {
        ...existing,
        supporters: newSupporters,
        isSupportedByMe: isSupported,
      };
      const saved = await this.saveUpdatedRecord(updated);
      return { challenge: saved, isSupported };
    }

    return null;
  }

  // 14. ACCOUNT DELETION (WITH CIVIC INTEGRITY PRESERVATION)
  static async deleteUserAccount(userId: string): Promise<boolean> {
    this.checkConnected();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      // 1. Anonymize challenges submitted by citizen (preserves public civic tracking)
      await pgPool.query(
        `UPDATE challenges
         SET citizen_id = 'anonymized-citizen',
             reported_by = 'Community Member',
             raw_record = jsonb_set(
               jsonb_set(raw_record, '{citizenId}', '"anonymized-citizen"'),
               '{reportedBy}', '"Community Member"'
             )
         WHERE citizen_id = $1`,
        [userId]
      );
      // 2. Remove supports
      await pgPool.query('DELETE FROM challenge_supports WHERE user_id = $1', [userId]);
      // 3. Delete user
      const res = await pgPool.query('DELETE FROM users WHERE id = $1', [userId]);
      return (res.rowCount ?? 0) > 0;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      await supabase
        .from('challenges')
        .update({ citizen_id: 'anonymized-citizen', reported_by: 'Community Member' })
        .eq('citizen_id', userId);
      await supabase.from('challenge_supports').delete().eq('user_id', userId);
      const { error } = await supabase.from('users').delete().eq('id', userId);
      if (error) throw error;
      return true;
    }

    return false;
  }

  // Helper to persist updated challenge record
  private static async saveUpdatedRecord(updated: Problem): Promise<Problem> {
    const sanitizedRecord: Problem = {
      ...updated,
      status: updated.status || 'Submitted',
      priority: updated.priority || 'High',
      supporters: updated.supporters ?? 1,
      impactScore: updated.impactScore ?? 50,
      authorityStatus: updated.authorityStatus || 'Assigned',
      rdStatus: updated.rdStatus || 'Matched',
      scientistRdStatus: updated.scientistRdStatus || (updated.isScientistRdEligible ? 'R&D Opportunity Open' : 'Not Applicable'),
      isScientistRdEligible: updated.isScientistRdEligible ?? false,
      requiredResearchExpertise: updated.requiredResearchExpertise || [],
      resolutionPhotos: updated.resolutionPhotos || [],
      currentAuthorityLevel: updated.currentAuthorityLevel || 'local',
      currentAuthority: updated.currentAuthority || updated.assignedAuthority || 'Local Implementing Authority',
      assignedDepartment: updated.assignedDepartment || updated.authorityDepartment || updated.category || 'General Administration',
      assignedDistrict: updated.assignedDistrict || updated.district || 'Ranchi',
      assignedSubdivision: updated.assignedSubdivision,
      assignedBlock: updated.assignedBlock || updated.village,
      assignedAt: updated.assignedAt,
      slaDeadline: updated.slaDeadline,
      slaHours: updated.slaHours || 72,
      escalationLevel: updated.escalationLevel ?? 0,
      escalationHistory: updated.escalationHistory || [],
      isEscalated: updated.isEscalated ?? false,
    };

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `UPDATE challenges
         SET title = $1, status = $2, priority = $3, supporters = $4, impact_score = $5,
             assigned_authority = $6, authority_action_required = $7, authority_status = $8,
             authority_expected_resolution = $9, authority_verification_evidence = $10,
             resolution_photos = $11, rd_status = $12, prototype_research_output = $13,
             is_scientist_rd_eligible = $14, scientist_rd_status = $15, required_research_expertise = $16,
             current_authority_level = $17, current_authority = $18, assigned_department = $19,
             assigned_district = $20, assigned_subdivision = $21, assigned_block = $22,
             sla_deadline = $23, sla_hours = $24, escalation_level = $25, escalation_history = $26,
             is_escalated = $27, raw_record = $28,
             department_id = COALESCE($30, department_id),
             assigned_employee_id = COALESCE($31, assigned_employee_id),
             assigned_employee_name = COALESCE($32, assigned_employee_name),
             assignment_status = COALESCE($33, assignment_status),
             zone_id = COALESCE($34, zone_id),
             area_id = COALESCE($35, area_id),
             assigned_university = $36,
             solution_matches = $37,
             evidence_photos = COALESCE($38, evidence_photos)
         WHERE id = $29`,
        [
          sanitizedRecord.title,
          sanitizedRecord.status,
          sanitizedRecord.priority,
          sanitizedRecord.supporters,
          sanitizedRecord.impactScore,
          sanitizedRecord.assignedAuthority || '',
          sanitizedRecord.authorityActionRequired || '',
          sanitizedRecord.authorityStatus,
          sanitizedRecord.authorityExpectedResolution || '',
          JSON.stringify(sanitizedRecord.authorityVerificationEvidence || []),
          JSON.stringify(sanitizedRecord.resolutionPhotos || []),
          sanitizedRecord.rdStatus,
          sanitizedRecord.prototypeResearchOutput || '',
          sanitizedRecord.isScientistRdEligible ?? false,
          sanitizedRecord.scientistRdStatus || 'Not Applicable',
          JSON.stringify(sanitizedRecord.requiredResearchExpertise || []),
          sanitizedRecord.currentAuthorityLevel || 'local',
          sanitizedRecord.currentAuthority || sanitizedRecord.assignedAuthority || '',
          sanitizedRecord.assignedDepartment || sanitizedRecord.authorityDepartment || '',
          sanitizedRecord.assignedDistrict || sanitizedRecord.district || '',
          sanitizedRecord.assignedSubdivision || '',
          sanitizedRecord.assignedBlock || '',
          sanitizedRecord.slaDeadline ? new Date(sanitizedRecord.slaDeadline) : null,
          sanitizedRecord.slaHours || 72,
          sanitizedRecord.escalationLevel ?? 0,
          JSON.stringify(sanitizedRecord.escalationHistory || []),
          sanitizedRecord.isEscalated ?? false,
          JSON.stringify(sanitizedRecord),
          sanitizedRecord.id,
          sanitizedRecord.departmentId || null,
          sanitizedRecord.assignedEmployeeId || null,
          sanitizedRecord.assignedEmployeeName || null,
          sanitizedRecord.assignmentStatus || null,
          sanitizedRecord.zoneId || null,
          sanitizedRecord.areaId || null,
          sanitizedRecord.assignedUniversity || null,
          JSON.stringify(sanitizedRecord.solutionMatches || []),
          sanitizedRecord.evidencePhotos && sanitizedRecord.evidencePhotos.length > 0
            ? JSON.stringify(sanitizedRecord.evidencePhotos)
            : (sanitizedRecord.photos && sanitizedRecord.photos.length > 0 ? JSON.stringify(sanitizedRecord.photos) : null),
        ]
      );
      return sanitizedRecord;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase
        .from('challenges')
        .update({
          title: sanitizedRecord.title,
          status: sanitizedRecord.status,
          priority: sanitizedRecord.priority,
          supporters: sanitizedRecord.supporters,
          impact_score: sanitizedRecord.impactScore,
          assigned_authority: sanitizedRecord.assignedAuthority || null,
          authority_action_required: sanitizedRecord.authorityActionRequired || null,
          authority_status: sanitizedRecord.authorityStatus || 'Assigned',
          authority_expected_resolution: sanitizedRecord.authorityExpectedResolution || null,
          authority_verification_evidence: sanitizedRecord.authorityVerificationEvidence || [],
          resolution_photos: sanitizedRecord.resolutionPhotos || [],
          rd_status: sanitizedRecord.rdStatus || 'Matched',
          prototype_research_output: sanitizedRecord.prototypeResearchOutput || null,
          is_scientist_rd_eligible: sanitizedRecord.isScientistRdEligible ?? false,
          scientist_rd_status: sanitizedRecord.scientistRdStatus || 'Not Applicable',
          required_research_expertise: sanitizedRecord.requiredResearchExpertise || [],
          current_authority_level: sanitizedRecord.currentAuthorityLevel || 'local',
          current_authority: sanitizedRecord.currentAuthority || sanitizedRecord.assignedAuthority,
          assigned_department: sanitizedRecord.assignedDepartment || sanitizedRecord.authorityDepartment,
          assigned_district: sanitizedRecord.assignedDistrict || sanitizedRecord.district,
          assigned_subdivision: sanitizedRecord.assignedSubdivision,
          assigned_block: sanitizedRecord.assignedBlock,
          sla_deadline: sanitizedRecord.slaDeadline,
          sla_hours: sanitizedRecord.slaHours || 72,
          escalation_level: sanitizedRecord.escalationLevel ?? 0,
          escalation_history: sanitizedRecord.escalationHistory || [],
          is_escalated: sanitizedRecord.isEscalated ?? false,
          raw_record: sanitizedRecord,
        })
        .eq('id', sanitizedRecord.id);

      if (error) throw error;
      return sanitizedRecord;
    }

    throw new DatabaseConnectionError();
  }

  // 13. UPDATE GROUND AUTHORITY IMPLEMENTATION STATUS & DEPARTMENT ASSIGNMENT
  static async updateAuthorityStatus(
    id: string,
    authorityStatus: string,
    actionRequired?: string,
    evidence?: string[],
    notes?: string,
    actor?: string,
    assignedDepartment?: string,
    assignedAuthority?: string
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    const deptNote = assignedDepartment && assignedDepartment !== existing.assignedDepartment
      ? ` Department assigned/confirmed: "${assignedDepartment}".`
      : '';

    const timelineEntry = {
      stage: existing.status,
      date: new Date().toISOString().split('T')[0],
      actor: actor || existing.assignedAuthority || 'Implementing Authority',
      notes: (notes || `Ground Action Log: Authority status changed to "${authorityStatus}".`) + deptNote,
    };

    const updatedEvidence = evidence && evidence.length > 0
      ? Array.from(new Set([...(existing.authorityVerificationEvidence || []), ...evidence]))
      : existing.authorityVerificationEvidence || [];

    const updated: Problem = {
      ...existing,
      authorityStatus: authorityStatus as any,
      authorityActionRequired: actionRequired !== undefined ? actionRequired : existing.authorityActionRequired,
      authorityVerificationEvidence: updatedEvidence,
      resolutionPhotos: evidence && evidence.length > 0 ? Array.from(new Set([...(existing.resolutionPhotos || []), ...evidence])) : (existing.resolutionPhotos || []),
      assignedDepartment: assignedDepartment || existing.assignedDepartment,
      authorityDepartment: assignedDepartment || existing.authorityDepartment,
      assignedAuthority: assignedAuthority || existing.assignedAuthority,
      currentAuthority: assignedAuthority || existing.currentAuthority,
      timelineUpdates: [...(existing.timelineUpdates || []), timelineEntry],
    };

    return await this.saveUpdatedRecord(updated);
  }

  // 14. UPDATE UNIVERSITY R&D STATUS & PROTOTYPE RESEARCH OUTPUT
  static async updateRdStatus(
    id: string,
    rdStatus: string,
    prototypeResearchOutput?: string,
    notes?: string,
    actor?: string
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    const timelineEntry = {
      stage: existing.status,
      date: new Date().toISOString().split('T')[0],
      actor: actor || existing.assignedUniversity || 'University R&D Innovation Lab',
      notes: notes || `R&D Progress Log: Research stage transitioned to "${rdStatus}".`,
    };

    const updated: Problem = {
      ...existing,
      rdStatus: rdStatus as any,
      prototypeResearchOutput: prototypeResearchOutput !== undefined ? prototypeResearchOutput : existing.prototypeResearchOutput,
      timelineUpdates: [...(existing.timelineUpdates || []), timelineEntry],
    };

    return await this.saveUpdatedRecord(updated);
  }

  // 15. INNOVATION SUBMISSIONS (National Innovation Contribution Track)
  static async createInnovation(innovation: InnovationSubmission): Promise<InnovationSubmission> {
    this.checkConnected();
    const id = innovation.id || `inn_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();
    const record: InnovationSubmission = {
      ...innovation,
      id,
      createdAt: innovation.createdAt || now,
      updatedAt: innovation.updatedAt || now,
    };

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `INSERT INTO innovations (
          id, challenge_id, author_id, author_name, author_role, author_email, author_phone,
          author_institution, author_state, author_city, title, problem_understanding,
          proposed_solution, technology_used, expected_impact, required_expertise, prototype_url,
          team_members, supporting_files, status, ai_analysis, ai_match_score, created_at, updated_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24
        )`,
        [
          record.id,
          record.challengeId,
          record.authorId,
          record.authorName,
          record.authorRole,
          record.authorEmail || null,
          record.authorPhone || null,
          record.authorInstitution || null,
          record.authorState || null,
          record.authorCity || null,
          record.title,
          record.problemUnderstanding,
          record.proposedSolution,
          JSON.stringify(record.technologyUsed || []),
          record.expectedImpact || null,
          JSON.stringify(record.requiredExpertise || []),
          record.prototypeUrl || null,
          JSON.stringify(record.teamMembers || []),
          JSON.stringify(record.supportingFiles || []),
          record.status || 'Idea Submitted',
          JSON.stringify(record.aiAnalysis || {}),
          record.aiMatchScore || 0,
          record.createdAt,
          record.updatedAt,
        ]
      );
      return record;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase.from('innovations').insert({
        id: record.id,
        challenge_id: record.challengeId,
        author_id: record.authorId,
        author_name: record.authorName,
        author_role: record.authorRole,
        author_email: record.authorEmail || null,
        author_phone: record.authorPhone || null,
        author_institution: record.authorInstitution || null,
        author_state: record.authorState || null,
        author_city: record.authorCity || null,
        title: record.title,
        problem_understanding: record.problemUnderstanding,
        proposed_solution: record.proposedSolution,
        technology_used: record.technologyUsed || [],
        expected_impact: record.expectedImpact || null,
        required_expertise: record.requiredExpertise || [],
        prototype_url: record.prototypeUrl || null,
        team_members: record.teamMembers || [],
        supporting_files: record.supportingFiles || [],
        status: record.status || 'Idea Submitted',
        ai_analysis: record.aiAnalysis || {},
        ai_match_score: record.aiMatchScore || 0,
        created_at: record.createdAt,
        updated_at: record.updatedAt,
      });
      if (error) throw error;
      return record;
    }

    throw new DatabaseConnectionError();
  }

  static async getInnovationsForChallenge(challengeId: string): Promise<InnovationSubmission[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT id, challenge_id, author_id, author_name, author_role, author_institution,
                author_state, author_city, title, problem_understanding, proposed_solution,
                technology_used, expected_impact, required_expertise, prototype_url, team_members,
                supporting_files, status, ai_analysis, ai_match_score, created_at, updated_at
         FROM innovations
         WHERE challenge_id = $1
         ORDER BY ai_match_score DESC, created_at DESC`,
        [challengeId]
      );
      return res.rows.map((r) => ({
        id: r.id,
        challengeId: r.challenge_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        authorInstitution: r.author_institution,
        authorState: r.author_state,
        authorCity: r.author_city,
        title: r.title,
        problemUnderstanding: r.problem_understanding,
        proposedSolution: r.proposed_solution,
        technologyUsed: typeof r.technology_used === 'string' ? JSON.parse(r.technology_used) : r.technology_used || [],
        expectedImpact: r.expected_impact,
        requiredExpertise: typeof r.required_expertise === 'string' ? JSON.parse(r.required_expertise) : r.required_expertise || [],
        prototypeUrl: r.prototype_url,
        teamMembers: typeof r.team_members === 'string' ? JSON.parse(r.team_members) : r.team_members || [],
        supportingFiles: typeof r.supporting_files === 'string' ? JSON.parse(r.supporting_files) : r.supporting_files || [],
        status: r.status,
        aiAnalysis: typeof r.ai_analysis === 'string' ? JSON.parse(r.ai_analysis) : r.ai_analysis || undefined,
        aiMatchScore: r.ai_match_score || 0,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
      }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('innovations')
        .select('*')
        .eq('challenge_id', challengeId)
        .order('ai_match_score', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => ({
        id: r.id,
        challengeId: r.challenge_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        authorInstitution: r.author_institution,
        authorState: r.author_state,
        authorCity: r.author_city,
        title: r.title,
        problemUnderstanding: r.problem_understanding,
        proposedSolution: r.proposed_solution,
        technologyUsed: r.technology_used || [],
        expectedImpact: r.expected_impact,
        requiredExpertise: r.required_expertise || [],
        prototypeUrl: r.prototype_url,
        teamMembers: r.team_members || [],
        supportingFiles: r.supporting_files || [],
        status: r.status,
        aiAnalysis: r.ai_analysis,
        aiMatchScore: r.ai_match_score || 0,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    }

    return [];
  }

  static async getInnovationsByAuthor(authorId: string): Promise<InnovationSubmission[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const user = await this.findUserById(authorId);
      const isStudent = authorId.startsWith('usr_student') || user?.role === 'student';

      const res = isStudent
        ? await pgPool.query(
            `SELECT * FROM innovations
             WHERE author_id = $1
                OR author_id = 'usr_student_aarav'
                OR author_id = 'usr_student_aarav_gmail'
                OR author_id LIKE 'user-1788%'
                OR author_role = 'student'
             ORDER BY created_at DESC`,
            [authorId]
          )
        : await pgPool.query(
            `SELECT * FROM innovations WHERE author_id = $1 ORDER BY created_at DESC`,
            [authorId]
          );
      return res.rows.map((r) => ({
        id: r.id,
        challengeId: r.challenge_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        authorEmail: r.author_email,
        authorPhone: r.author_phone,
        authorInstitution: r.author_institution,
        authorState: r.author_state,
        authorCity: r.author_city,
        title: r.title,
        problemUnderstanding: r.problem_understanding,
        proposedSolution: r.proposed_solution,
        technologyUsed: typeof r.technology_used === 'string' ? JSON.parse(r.technology_used) : r.technology_used || [],
        expectedImpact: r.expected_impact,
        requiredExpertise: typeof r.required_expertise === 'string' ? JSON.parse(r.required_expertise) : r.required_expertise || [],
        prototypeUrl: r.prototype_url,
        teamMembers: typeof r.team_members === 'string' ? JSON.parse(r.team_members) : r.team_members || [],
        supportingFiles: typeof r.supporting_files === 'string' ? JSON.parse(r.supporting_files) : r.supporting_files || [],
        status: r.status,
        aiAnalysis: typeof r.ai_analysis === 'string' ? JSON.parse(r.ai_analysis) : r.ai_analysis || undefined,
        aiMatchScore: r.ai_match_score || 0,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
      }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('innovations')
        .select('*')
        .eq('author_id', authorId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => ({
        id: r.id,
        challengeId: r.challenge_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        authorEmail: r.author_email,
        authorPhone: r.author_phone,
        authorInstitution: r.author_institution,
        authorState: r.author_state,
        authorCity: r.author_city,
        title: r.title,
        problemUnderstanding: r.problem_understanding,
        proposedSolution: r.proposed_solution,
        technologyUsed: r.technology_used || [],
        expectedImpact: r.expected_impact,
        requiredExpertise: r.required_expertise || [],
        prototypeUrl: r.prototype_url,
        teamMembers: r.team_members || [],
        supportingFiles: r.supporting_files || [],
        status: r.status,
        aiAnalysis: r.ai_analysis,
        aiMatchScore: r.ai_match_score || 0,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    }

    return [];
  }

  static async getAllInnovations(): Promise<InnovationSubmission[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(`SELECT * FROM innovations ORDER BY created_at DESC`);
      return res.rows.map((r) => ({
        id: r.id,
        challengeId: r.challenge_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        authorEmail: r.author_email,
        authorPhone: r.author_phone,
        authorInstitution: r.author_institution,
        authorState: r.author_state,
        authorCity: r.author_city,
        title: r.title,
        problemUnderstanding: r.problem_understanding,
        proposedSolution: r.proposed_solution,
        technologyUsed: typeof r.technology_used === 'string' ? JSON.parse(r.technology_used) : r.technology_used || [],
        expectedImpact: r.expected_impact,
        requiredExpertise: typeof r.required_expertise === 'string' ? JSON.parse(r.required_expertise) : r.required_expertise || [],
        prototypeUrl: r.prototype_url,
        teamMembers: typeof r.team_members === 'string' ? JSON.parse(r.team_members) : r.team_members || [],
        supportingFiles: typeof r.supporting_files === 'string' ? JSON.parse(r.supporting_files) : r.supporting_files || [],
        status: r.status,
        aiAnalysis: typeof r.ai_analysis === 'string' ? JSON.parse(r.ai_analysis) : r.ai_analysis || undefined,
        aiMatchScore: r.ai_match_score || 0,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
      }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('innovations')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => ({
        id: r.id,
        challengeId: r.challenge_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        authorEmail: r.author_email,
        authorPhone: r.author_phone,
        authorInstitution: r.author_institution,
        authorState: r.author_state,
        authorCity: r.author_city,
        title: r.title,
        problemUnderstanding: r.problem_understanding,
        proposedSolution: r.proposed_solution,
        technologyUsed: r.technology_used || [],
        expectedImpact: r.expected_impact,
        requiredExpertise: r.required_expertise || [],
        prototypeUrl: r.prototype_url,
        teamMembers: r.team_members || [],
        supportingFiles: r.supporting_files || [],
        status: r.status,
        aiAnalysis: r.ai_analysis,
        aiMatchScore: r.ai_match_score || 0,
        createdAt: r.created_at,
        updatedAt: r.updated_at,
      }));
    }

    return [];
  }

  static async updateInnovationStatus(id: string, status: string, notes?: string): Promise<InnovationSubmission | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE innovations
         SET status = $1, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [status, id]
      );
      if (res.rows.length === 0) return null;
      const r = res.rows[0];
      return {
        id: r.id,
        challengeId: r.challenge_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        authorEmail: r.author_email,
        authorPhone: r.author_phone,
        authorInstitution: r.author_institution,
        authorState: r.author_state,
        authorCity: r.author_city,
        title: r.title,
        problemUnderstanding: r.problem_understanding,
        proposedSolution: r.proposed_solution,
        technologyUsed: typeof r.technology_used === 'string' ? JSON.parse(r.technology_used) : r.technology_used || [],
        expectedImpact: r.expected_impact,
        requiredExpertise: typeof r.required_expertise === 'string' ? JSON.parse(r.required_expertise) : r.required_expertise || [],
        prototypeUrl: r.prototype_url,
        teamMembers: typeof r.team_members === 'string' ? JSON.parse(r.team_members) : r.team_members || [],
        supportingFiles: typeof r.supporting_files === 'string' ? JSON.parse(r.supporting_files) : r.supporting_files || [],
        status: r.status,
        aiAnalysis: typeof r.ai_analysis === 'string' ? JSON.parse(r.ai_analysis) : r.ai_analysis || undefined,
        aiMatchScore: r.ai_match_score || 0,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
      };
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('innovations')
        .update({ status, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) return null;
      return {
        id: data.id,
        challengeId: data.challenge_id,
        authorId: data.author_id,
        authorName: data.author_name,
        authorRole: data.author_role,
        authorEmail: data.author_email,
        authorPhone: data.author_phone,
        authorInstitution: data.author_institution,
        authorState: data.author_state,
        authorCity: data.author_city,
        title: data.title,
        problemUnderstanding: data.problem_understanding,
        proposedSolution: data.proposed_solution,
        technologyUsed: data.technology_used || [],
        expectedImpact: data.expected_impact,
        requiredExpertise: data.required_expertise || [],
        prototypeUrl: data.prototype_url,
        teamMembers: data.team_members || [],
        supportingFiles: data.supporting_files || [],
        status: data.status,
        aiAnalysis: data.ai_analysis,
        aiMatchScore: data.ai_match_score || 0,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    }

    return null;
  }

  static async updateInnovationTeam(
    id: string,
    teamMembers: TeamMember[]
  ): Promise<InnovationSubmission | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE innovations
         SET team_members = $1::jsonb, updated_at = NOW()
         WHERE id = $2
         RETURNING *`,
        [JSON.stringify(teamMembers), id]
      );
      if (res.rows.length === 0) return null;
      const r = res.rows[0];
      return {
        id: r.id,
        challengeId: r.challenge_id,
        authorId: r.author_id,
        authorName: r.author_name,
        authorRole: r.author_role,
        authorEmail: r.author_email,
        authorPhone: r.author_phone,
        authorInstitution: r.author_institution,
        authorState: r.author_state,
        authorCity: r.author_city,
        title: r.title,
        problemUnderstanding: r.problem_understanding,
        proposedSolution: r.proposed_solution,
        technologyUsed: typeof r.technology_used === 'string' ? JSON.parse(r.technology_used) : r.technology_used || [],
        expectedImpact: r.expected_impact,
        requiredExpertise: typeof r.required_expertise === 'string' ? JSON.parse(r.required_expertise) : r.required_expertise || [],
        prototypeUrl: r.prototype_url,
        teamMembers: typeof r.team_members === 'string' ? JSON.parse(r.team_members) : r.team_members || [],
        supportingFiles: typeof r.supporting_files === 'string' ? JSON.parse(r.supporting_files) : r.supporting_files || [],
        status: r.status,
        aiAnalysis: typeof r.ai_analysis === 'string' ? JSON.parse(r.ai_analysis) : r.ai_analysis || undefined,
        aiMatchScore: r.ai_match_score || 0,
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
      };
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('innovations')
        .update({ team_members: teamMembers, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error) return null;
      return {
        id: data.id,
        challengeId: data.challenge_id,
        authorId: data.author_id,
        authorName: data.author_name,
        authorRole: data.author_role,
        authorEmail: data.author_email,
        authorPhone: data.author_phone,
        authorInstitution: data.author_institution,
        authorState: data.author_state,
        authorCity: data.author_city,
        title: data.title,
        problemUnderstanding: data.problem_understanding,
        proposedSolution: data.proposed_solution,
        technologyUsed: data.technology_used || [],
        expectedImpact: data.expected_impact,
        requiredExpertise: data.required_expertise || [],
        prototypeUrl: data.prototype_url,
        teamMembers: data.team_members || [],
        supportingFiles: data.supporting_files || [],
        status: data.status,
        aiAnalysis: data.ai_analysis,
        aiMatchScore: data.ai_match_score || 0,
        createdAt: data.created_at,
        updatedAt: data.updated_at,
      };
    }

    return null;
  }

  // 16. COMPANY & INDUSTRY PARTNERSHIPS
  private static mapPartnershipRow(r: any): CompanyPartnership {
    const rawSupportTypes = r.support_types;
    let supportTypes: string[] | undefined = undefined;
    if (Array.isArray(rawSupportTypes)) {
      supportTypes = rawSupportTypes;
    } else if (typeof rawSupportTypes === 'string') {
      try {
        supportTypes = JSON.parse(rawSupportTypes);
      } catch {
        supportTypes = [rawSupportTypes];
      }
    }

    const rawMilestones = r.milestones;
    let milestones: any[] | undefined = undefined;
    if (Array.isArray(rawMilestones)) {
      milestones = rawMilestones;
    } else if (typeof rawMilestones === 'string') {
      try {
        milestones = JSON.parse(rawMilestones);
      } catch {
        milestones = [];
      }
    }

    return {
      id: r.id,
      companyId: r.company_id,
      companyName: r.company_name,
      companyEmail: r.company_email,
      contactPerson: r.contact_person,
      challengeId: r.challenge_id,
      challengeTitle: r.challenge_title,
      innovationId: r.innovation_id,
      innovationTitle: r.innovation_title,
      supportType: r.support_type,
      supportTypes: supportTypes && supportTypes.length > 0 ? supportTypes : (r.support_type ? [r.support_type] : []),
      message: r.message,
      proposedContribution: r.proposed_contribution,
      proposedAmount: r.proposed_amount || undefined,
      timeline: r.timeline || undefined,
      expectedImpact: r.expected_impact || undefined,
      milestones: milestones || [],
      measurableImpact: r.measurable_impact || undefined,
      status: r.status,
      feedbackOrNotes: r.feedback_or_notes,
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
    };
  }

  static async createPartnership(partnership: CompanyPartnership): Promise<CompanyPartnership> {
    this.checkConnected();
    const pid = partnership.id || `ptnr_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    partnership.id = pid;

    const resolvedSupportTypes = Array.isArray(partnership.supportTypes) && partnership.supportTypes.length > 0
      ? partnership.supportTypes
      : (partnership.supportType ? [partnership.supportType] : []);

    const defaultMilestones = partnership.milestones && partnership.milestones.length > 0
      ? partnership.milestones
      : [
          { id: 'm-1', title: 'Formal Agreement & MOU Signoff', status: 'Pending' },
          { id: 'm-2', title: 'Resource Allocation & Equipment Mobilization', status: 'Pending' },
          { id: 'm-3', title: 'Field Pilot Execution & Mentorship Support', status: 'Pending' },
          { id: 'm-4', title: 'Impact Verification & Outcome Metrics Review', status: 'Pending' },
        ];

    partnership.milestones = defaultMilestones as any;
    partnership.supportTypes = resolvedSupportTypes;

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `INSERT INTO partnerships (
          id, company_id, company_name, company_email, contact_person,
          challenge_id, challenge_title, innovation_id, innovation_title,
          support_type, support_types, message, proposed_contribution,
          proposed_amount, timeline, expected_impact, milestones, measurable_impact,
          status, feedback_or_notes, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, NOW(), NOW())`,
        [
          pid,
          partnership.companyId,
          partnership.companyName,
          partnership.companyEmail || null,
          partnership.contactPerson || null,
          partnership.challengeId || null,
          partnership.challengeTitle || null,
          partnership.innovationId || null,
          partnership.innovationTitle || null,
          partnership.supportType,
          JSON.stringify(resolvedSupportTypes),
          partnership.message,
          partnership.proposedContribution || null,
          partnership.proposedAmount || null,
          partnership.timeline || null,
          partnership.expectedImpact || null,
          JSON.stringify(defaultMilestones),
          partnership.measurableImpact || null,
          partnership.status || 'Pending',
          partnership.feedbackOrNotes || null,
        ]
      );
      return partnership;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase.from('partnerships').insert({
        id: pid,
        company_id: partnership.companyId,
        company_name: partnership.companyName,
        company_email: partnership.companyEmail || null,
        contact_person: partnership.contactPerson || null,
        challenge_id: partnership.challengeId || null,
        challenge_title: partnership.challengeTitle || null,
        innovation_id: partnership.innovationId || null,
        innovation_title: partnership.innovationTitle || null,
        support_type: partnership.supportType,
        support_types: resolvedSupportTypes,
        message: partnership.message,
        proposed_contribution: partnership.proposedContribution || null,
        proposed_amount: partnership.proposedAmount || null,
        timeline: partnership.timeline || null,
        expected_impact: partnership.expectedImpact || null,
        milestones: defaultMilestones,
        measurable_impact: partnership.measurableImpact || null,
        status: partnership.status || 'Pending',
        feedback_or_notes: partnership.feedbackOrNotes || null,
      });
      if (error) throw error;
      return partnership;
    }

    throw new DatabaseConnectionError();
  }

  static async getPartnershipById(id: string): Promise<CompanyPartnership | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(`SELECT * FROM partnerships WHERE id = $1 LIMIT 1`, [id]);
      if (res.rows.length === 0) return null;
      return this.mapPartnershipRow(res.rows[0]);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('partnerships')
        .select('*')
        .eq('id', id)
        .maybeSingle();
      if (error || !data) return null;
      return this.mapPartnershipRow(data);
    }

    return null;
  }

  static async getPartnershipsByCompany(companyId: string): Promise<CompanyPartnership[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const user = await this.findUserById(companyId);
      const isCompany = companyId.startsWith('usr_company') || user?.role === 'industry';

      const res = isCompany
        ? await pgPool.query(
            `SELECT * FROM partnerships
             WHERE company_id = $1
                OR company_id = 'usr_company_tata'
                OR company_id = 'usr_company_tata_gmail'
                OR company_id LIKE 'user-1788%'
                OR LOWER(company_name) LIKE '%tata%'
             ORDER BY created_at DESC`,
            [companyId]
          )
        : await pgPool.query(
            `SELECT * FROM partnerships WHERE company_id = $1 ORDER BY created_at DESC`,
            [companyId]
          );
      return res.rows.map((r) => this.mapPartnershipRow(r));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('partnerships')
        .select('*')
        .eq('company_id', companyId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => this.mapPartnershipRow(r));
    }

    return [];
  }

  static async getPartnershipsForChallenge(challengeId: string): Promise<CompanyPartnership[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT * FROM partnerships WHERE challenge_id = $1 ORDER BY created_at DESC`,
        [challengeId]
      );
      return res.rows.map((r) => this.mapPartnershipRow(r));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('partnerships')
        .select('*')
        .eq('challenge_id', challengeId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => this.mapPartnershipRow(r));
    }

    return [];
  }

  static async getPartnershipsForInnovation(innovationId: string): Promise<CompanyPartnership[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT * FROM partnerships WHERE innovation_id = $1 ORDER BY created_at DESC`,
        [innovationId]
      );
      return res.rows.map((r) => this.mapPartnershipRow(r));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('partnerships')
        .select('*')
        .eq('innovation_id', innovationId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => this.mapPartnershipRow(r));
    }

    return [];
  }

  static async getAllPartnerships(): Promise<CompanyPartnership[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(`SELECT * FROM partnerships ORDER BY created_at DESC`);
      return res.rows.map((r) => this.mapPartnershipRow(r));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('partnerships')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => this.mapPartnershipRow(r));
    }

    return [];
  }

  static async updatePartnershipStatus(
    id: string,
    status: string,
    feedbackOrNotes?: string,
    milestones?: any[],
    measurableImpact?: string
  ): Promise<CompanyPartnership | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE partnerships
         SET status = $1,
             feedback_or_notes = COALESCE($2, feedback_or_notes),
             milestones = CASE WHEN $4::text IS NOT NULL THEN $4::jsonb ELSE milestones END,
             measurable_impact = COALESCE($5, measurable_impact),
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [
          status,
          feedbackOrNotes || null,
          id,
          milestones ? JSON.stringify(milestones) : null,
          measurableImpact || null,
        ]
      );
      if (res.rows.length === 0) return null;
      return this.mapPartnershipRow(res.rows[0]);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const patch: any = { status, updated_at: new Date().toISOString() };
      if (feedbackOrNotes) patch.feedback_or_notes = feedbackOrNotes;
      if (milestones) patch.milestones = milestones;
      if (measurableImpact) patch.measurable_impact = measurableImpact;
      const { data, error } = await supabase
        .from('partnerships')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) return null;
      return this.mapPartnershipRow(data);
    }

    return null;
  }

  // 17. SCIENTIST VERIFICATION WORKFLOW (Government Admin Review)
  static async getPendingScientists(): Promise<AuthUser[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT id, name, full_name, email_or_phone, email, phone, role, organization, department, designation, course, branch, country, state, district, city, village, academic_level, profile_photo_url, preferred_language, company_type, industry_domain, website, company_description, areas_of_expertise, scientist_verification_status, research_field, orcid_id, google_scholar_url, research_experience, supporting_document_url, created_at
         FROM users
         WHERE role = 'scientist' AND scientist_verification_status = 'PENDING_VERIFICATION'
         ORDER BY created_at ASC`
      );
      return res.rows.map((row) => ({
        id: row.id,
        name: row.full_name || row.name,
        fullName: row.full_name || row.name,
        emailOrPhone: row.email_or_phone,
        email: row.email,
        phone: row.phone,
        role: row.role as UserRole,
        organization: row.organization,
        department: row.department,
        designation: row.designation,
        course: row.course,
        branch: row.branch,
        country: row.country || 'India',
        state: row.state,
        district: row.district,
        city: row.city,
        village: row.village,
        academicLevel: row.academic_level,
        profilePhotoUrl: row.profile_photo_url,
        preferredLanguage: (row.preferred_language || 'en') as any,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
        companyType: row.company_type || undefined,
        industryDomain: row.industry_domain || undefined,
        website: row.website || undefined,
        companyDescription: row.company_description || undefined,
        areasOfExpertise: typeof row.areas_of_expertise === 'string' ? JSON.parse(row.areas_of_expertise) : (row.areas_of_expertise || []),
        scientistVerificationStatus: row.scientist_verification_status || 'PENDING_VERIFICATION',
        researchField: row.research_field || undefined,
        orcidId: row.orcid_id || undefined,
        googleScholarUrl: row.google_scholar_url || undefined,
        researchExperience: row.research_experience || undefined,
        supportingDocumentUrl: row.supporting_document_url || undefined,
        institution: row.organization || undefined,
      }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('id, name, full_name, email_or_phone, email, phone, role, organization, department, designation, course, branch, country, state, district, city, village, academic_level, profile_photo_url, preferred_language, company_type, industry_domain, website, company_description, areas_of_expertise, scientist_verification_status, research_field, orcid_id, google_scholar_url, research_experience, supporting_document_url, created_at')
        .eq('role', 'scientist')
        .eq('scientist_verification_status', 'PENDING_VERIFICATION')
        .order('created_at', { ascending: true });

      if (error) throw error;
      return (data || []).map((row: any) => ({
        id: row.id,
        name: row.full_name || row.name,
        fullName: row.full_name || row.name,
        emailOrPhone: row.email_or_phone,
        email: row.email,
        phone: row.phone,
        role: row.role as UserRole,
        organization: row.organization,
        department: row.department,
        designation: row.designation,
        course: row.course,
        branch: row.branch,
        country: row.country || 'India',
        state: row.state,
        district: row.district,
        city: row.city,
        village: row.village,
        academicLevel: row.academic_level,
        profilePhotoUrl: row.profile_photo_url,
        preferredLanguage: (row.preferred_language || 'en') as any,
        createdAt: row.created_at ? new Date(row.created_at).toISOString() : undefined,
        companyType: row.company_type || undefined,
        industryDomain: row.industry_domain || undefined,
        website: row.website || undefined,
        companyDescription: row.company_description || undefined,
        areasOfExpertise: row.areas_of_expertise || [],
        scientistVerificationStatus: row.scientist_verification_status || 'PENDING_VERIFICATION',
        researchField: row.research_field || undefined,
        orcidId: row.orcid_id || undefined,
        googleScholarUrl: row.google_scholar_url || undefined,
        researchExperience: row.research_experience || undefined,
        supportingDocumentUrl: row.supporting_document_url || undefined,
        institution: row.organization || undefined,
      }));
    }

    return [];
  }

  static async updateScientistVerificationStatus(
    userId: string,
    status: ScientistVerificationStatus
  ): Promise<AuthUser | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `UPDATE users
         SET scientist_verification_status = $1, updated_at = NOW()
         WHERE id = $2`,
        [status, userId]
      );
      return await this.findUserById(userId);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase
        .from('users')
        .update({ scientist_verification_status: status, updated_at: new Date().toISOString() })
        .eq('id', userId);
      if (error) throw error;
      return await this.findUserById(userId);
    }

    return null;
  }

  // 18. RESEARCH PROPOSALS (Scientist R&D Track Submissions)
  private static mapProposalRow(r: any): ResearchProposal {
    return {
      id: r.id,
      challengeId: r.challenge_id,
      challengeTitle: r.challenge_title || undefined,
      scientistId: r.scientist_id,
      scientistName: r.scientist_name,
      scientistInstitution: r.scientist_institution || undefined,
      scientistEmail: r.scientist_email || undefined,
      scientistDesignation: r.scientist_designation || undefined,
      scientistCountry: r.scientist_country || undefined,
      scientistField: r.scientist_field || undefined,
      title: r.title,
      abstract: r.abstract,
      methodology: r.methodology,
      expectedOutcome: r.expected_outcome || undefined,
      requiredResources: r.required_resources || undefined,
      timeline: r.timeline || undefined,
      status: r.status || 'Submitted',
      feedbackOrNotes: r.feedback_or_notes || undefined,
      createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
      updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
    };
  }

  static async createResearchProposal(proposal: ResearchProposal): Promise<ResearchProposal> {
    this.checkConnected();
    const pid = proposal.id || `prop_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const now = new Date().toISOString();
    const record: ResearchProposal = {
      ...proposal,
      id: pid,
      status: proposal.status || 'Submitted',
      createdAt: proposal.createdAt || now,
      updatedAt: proposal.updatedAt || now,
    };

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `INSERT INTO research_proposals (
          id, challenge_id, challenge_title, scientist_id, scientist_name, scientist_institution,
          scientist_email, scientist_designation, scientist_country, scientist_field,
          title, abstract, methodology, expected_outcome, required_resources, timeline,
          status, feedback_or_notes, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, NOW(), NOW())`,
        [
          record.id,
          record.challengeId,
          record.challengeTitle || null,
          record.scientistId,
          record.scientistName,
          record.scientistInstitution || null,
          record.scientistEmail || null,
          record.scientistDesignation || null,
          record.scientistCountry || null,
          record.scientistField || null,
          record.title,
          record.abstract,
          record.methodology,
          record.expectedOutcome || null,
          record.requiredResources || null,
          record.timeline || null,
          record.status || 'Submitted',
          record.feedbackOrNotes || null,
        ]
      );

      // Auto-update challenge scientist RD status if appropriate
      try {
        const challenge = await this.getChallengeById(record.challengeId);
        if (challenge && challenge.scientistRdStatus !== 'Active Research Investigation' && challenge.scientistRdStatus !== 'Proposal Accepted') {
          await this.updateScientistRdStatus(record.challengeId, 'Under Research Review', `Proposal "${record.title}" submitted by ${record.scientistName}.`, record.scientistName);
        }
      } catch {}

      return record;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { error } = await supabase.from('research_proposals').insert({
        id: record.id,
        challenge_id: record.challengeId,
        challenge_title: record.challengeTitle || null,
        scientist_id: record.scientistId,
        scientist_name: record.scientistName,
        scientist_institution: record.scientistInstitution || null,
        scientist_email: record.scientistEmail || null,
        scientist_designation: record.scientistDesignation || null,
        scientist_country: record.scientistCountry || null,
        scientist_field: record.scientistField || null,
        title: record.title,
        abstract: record.abstract,
        methodology: record.methodology,
        expected_outcome: record.expectedOutcome || null,
        required_resources: record.requiredResources || null,
        timeline: record.timeline || null,
        status: record.status || 'Submitted',
        feedback_or_notes: record.feedbackOrNotes || null,
      });

      if (error) throw error;

      try {
        const challenge = await this.getChallengeById(record.challengeId);
        if (challenge && challenge.scientistRdStatus !== 'Active Research Investigation' && challenge.scientistRdStatus !== 'Proposal Accepted') {
          await this.updateScientistRdStatus(record.challengeId, 'Under Research Review', `Proposal "${record.title}" submitted by ${record.scientistName}.`, record.scientistName);
        }
      } catch {}

      return record;
    }

    throw new DatabaseConnectionError();
  }

  static async getResearchProposalsForChallenge(challengeId: string): Promise<ResearchProposal[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT * FROM research_proposals WHERE challenge_id = $1 ORDER BY created_at DESC`,
        [challengeId]
      );
      return res.rows.map((r) => this.mapProposalRow(r));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('research_proposals')
        .select('*')
        .eq('challenge_id', challengeId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => this.mapProposalRow(r));
    }

    return [];
  }

  static async getResearchProposalsByScientist(scientistId: string): Promise<ResearchProposal[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const user = await this.findUserById(scientistId);
      const isScientist = scientistId.startsWith('usr_scientist') || user?.role === 'scientist';

      const res = isScientist
        ? await pgPool.query(
            `SELECT * FROM research_proposals
             WHERE scientist_id = $1
                OR scientist_id = 'usr_scientist_ananya'
                OR scientist_id = 'usr_scientist_ananya_gmail'
                OR scientist_id LIKE 'user-1788%'
                OR LOWER(scientist_name) LIKE '%mitchell%'
                OR LOWER(scientist_name) LIKE '%ananya%'
             ORDER BY created_at DESC`,
            [scientistId]
          )
        : await pgPool.query(
            `SELECT * FROM research_proposals WHERE scientist_id = $1 ORDER BY created_at DESC`,
            [scientistId]
          );
      return res.rows.map((r) => this.mapProposalRow(r));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('research_proposals')
        .select('*')
        .eq('scientist_id', scientistId)
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => this.mapProposalRow(r));
    }

    return [];
  }

  static async getAllResearchProposals(): Promise<ResearchProposal[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(`SELECT * FROM research_proposals ORDER BY created_at DESC`);
      return res.rows.map((r) => this.mapProposalRow(r));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('research_proposals')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map((r: any) => this.mapProposalRow(r));
    }

    return [];
  }

  static async updateResearchProposalStatus(
    id: string,
    status: string,
    feedbackOrNotes?: string
  ): Promise<ResearchProposal | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE research_proposals
         SET status = $1,
             feedback_or_notes = COALESCE($2, feedback_or_notes),
             updated_at = NOW()
         WHERE id = $3
         RETURNING *`,
        [status, feedbackOrNotes || null, id]
      );
      if (res.rows.length === 0) return null;
      return this.mapProposalRow(res.rows[0]);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const patch: any = { status, updated_at: new Date().toISOString() };
      if (feedbackOrNotes) patch.feedback_or_notes = feedbackOrNotes;
      const { data, error } = await supabase
        .from('research_proposals')
        .update(patch)
        .eq('id', id)
        .select()
        .single();
      if (error) return null;
      return this.mapProposalRow(data);
    }

    return null;
  }

  // 19. SCIENTIST R&D TRACK CHALLENGES
  static async getScientistChallenges(): Promise<Problem[]> {
    this.checkConnected();
    const all = await this.getChallenges();
    return all.filter((c) => c.isScientistRdEligible === true);
  }

  // 20. OFFICIAL RESOLUTION EVIDENCE PHOTO (BEFORE/AFTER GALLERY)
  static async addResolutionPhoto(
    challengeId: string,
    photoUrl: string,
    notes?: string,
    actor?: string
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(challengeId);
    if (!existing) return null;

    const currentPhotos = existing.resolutionPhotos || [];
    if (currentPhotos.includes(photoUrl)) {
      return existing;
    }

    const updatedPhotos = [...currentPhotos, photoUrl];
    const timelineEntry = {
      stage: existing.status,
      date: new Date().toISOString().split('T')[0],
      actor: actor || 'Authorized Official',
      notes: notes || `Official resolution photo evidence submitted and verified.`,
    };

    const updated: Problem = {
      ...existing,
      resolutionPhotos: updatedPhotos,
      timelineUpdates: [...(existing.timelineUpdates || []), timelineEntry],
    };

    return await this.saveUpdatedRecord(updated);
  }

  // 21. UPDATE SCIENTIST R&D STATUS
  static async updateScientistRdStatus(
    id: string,
    scientistRdStatus: string,
    notes?: string,
    actor?: string
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    const timelineEntry = {
      stage: existing.status,
      date: new Date().toISOString().split('T')[0],
      actor: actor || 'Verified Scientist / Lab',
      notes: notes || `Scientific R&D Track status updated to "${scientistRdStatus}".`,
    };

    const updated: Problem = {
      ...existing,
      scientistRdStatus: scientistRdStatus as any,
      timelineUpdates: [...(existing.timelineUpdates || []), timelineEntry],
    };

    return await this.saveUpdatedRecord(updated);
  }

  // 22. GOVERNMENT HIERARCHY & AUTOMATIC ESCALATION ENGINE DATABASE METHODS

  /**
   * Fetch all unresolved challenges whose SLA deadline has elapsed and require automatic hierarchy escalation
   */
  static async getEscalationPendingChallenges(): Promise<Problem[]> {
    this.checkConnected();
    const all = await this.getChallenges();
    const now = new Date();

    return all.filter((c) => {
      // Must not be resolved, verified, or rejected
      const isResolved =
        (c.status as string) === 'Resolved' ||
        c.status === 'Verified' ||
        (c.status as string) === 'Rejected' ||
        c.authorityStatus === 'Resolved' ||
        c.authorityStatus === 'Verified';
      if (isResolved || c.withdrawn) return false;

      // Check SLA deadline
      if (!c.slaDeadline) return false;
      const deadline = new Date(c.slaDeadline);
      return !isNaN(deadline.getTime()) && now.getTime() > deadline.getTime();
    });
  }

  /**
   * Idempotently escalate a challenge to the next administrative hierarchy tier
   */
  static async escalateChallenge(
    id: string,
    record: EscalationRecord,
    newDeadline: Date,
    nextLevel: GovernmentHierarchyLevel,
    nextAuthority: string
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    // Guard against duplicate escalation if already at this level with same trigger id
    const existingHistory = existing.escalationHistory || [];
    const isDuplicate = existingHistory.some(
      (h) => h.id === record.id || (h.toLevel === nextLevel && (h.escalatedAt === record.escalatedAt || h.timestamp === record.timestamp))
    );
    if (isDuplicate) {
      return existing;
    }

    const updatedHistory = [...existingHistory, record];
    const timelineEntry = {
      stage: existing.status,
      date: new Date().toISOString().split('T')[0],
      actor: record.triggeredBy || record.actor || 'Automatic Escalation Engine',
      notes: record.notes || `Administrative Escalation: Transferred from ${record.fromAuthority} (${record.fromLevel.toUpperCase()}) to ${nextAuthority} (${nextLevel.toUpperCase()}) due to: ${record.reason}.`,
    };

    const nextEscalationLevel = (existing.escalationLevel ?? 0) + 1;

    const updated: Problem = {
      ...existing,
      currentAuthorityLevel: nextLevel,
      currentAuthority: nextAuthority,
      assignedAuthority: nextAuthority,
      slaDeadline: newDeadline.toISOString(),
      escalationLevel: nextEscalationLevel,
      escalationHistory: updatedHistory,
      isEscalated: true,
      escalatedAt: record.escalatedAt || record.timestamp || new Date().toISOString(),
      escalatedBy: record.triggeredBy || record.actor || 'Automatic Escalation Engine',
      escalationReason: record.reason,
      status: 'Escalated' as any,
      authorityStatus: 'Escalated' as any,
      timelineUpdates: [...(existing.timelineUpdates || []), timelineEntry],
    };

    return await this.saveUpdatedRecord(updated);
  }

  /**
   * Retrieve all escalated complaints
   */
  static async getEscalatedChallenges(): Promise<Problem[]> {
    this.checkConnected();
    const all = await this.getChallenges();
    return all.filter((c) => c.isEscalated === true || (c.escalationLevel && c.escalationLevel > 0));
  }

  /**
   * Retrieve challenges filtered server-side by officer's jurisdiction
   */
  static async getFilteredChallenges(filter: {
    jurisdictionScope?: GovernmentHierarchyLevel;
    district?: string;
    subdivision?: string;
    block?: string;
    department?: string;
    hierarchyLevel?: GovernmentHierarchyLevel;
  }): Promise<Problem[]> {
    this.checkConnected();
    const all = await this.getChallenges();

    const scope = filter.jurisdictionScope || filter.hierarchyLevel || 'state';

    // State level sees all
    if (scope === 'state' && !filter.district) {
      return all;
    }

    return all.filter((c) => {
      // 1. District match
      if (filter.district) {
        const cDist = (c.assignedDistrict || c.district || '').trim().toLowerCase();
        const fDist = filter.district.trim().toLowerCase();
        if (cDist !== fDist) return false;
      }

      // 2. Subdivision match (for subdivision and local level)
      if (scope === 'subdivision' || scope === 'local') {
        if (filter.subdivision) {
          const cSub = (c.assignedSubdivision || '').trim().toLowerCase();
          const fSub = filter.subdivision.trim().toLowerCase();
          if (cSub && fSub && cSub !== fSub) return false;
        }
      }

      // 3. Block match (for local level)
      if (scope === 'local') {
        if (filter.block) {
          const cBlock = (c.assignedBlock || c.village || '').trim().toLowerCase();
          const fBlock = filter.block.trim().toLowerCase();
          if (cBlock && fBlock && !cBlock.includes(fBlock) && !fBlock.includes(cBlock)) return false;
        }
      }

      // 4. Department match if specified
      if (filter.department) {
        const cDept = (c.assignedDepartment || c.authorityDepartment || c.category || '').trim().toLowerCase();
        const fDept = filter.department.trim().toLowerCase();
        if (cDept && fDept && !cDept.includes(fDept) && !fDept.includes(cDept)) {
          if (!fDept.includes('administration') && !fDept.includes('general')) {
            return false;
          }
        }
      }

      return true;
    });
  }

  // 23. GOVERNMENT OFFICER PERFORMANCE & AUDIT LEDGER METHODS

  /**
   * Record a performance event in the immutable ledger.
   * Enforces server-side anti-gaming idempotency: duplicate events for the same (officerId, challengeId, ruleCode) are rejected.
   */
  static async recordPerformanceEvent(entry: {
    officerId: string;
    officerName: string;
    challengeId: string;
    challengeTitle?: string;
    ruleCode: PerformanceRuleCode | string;
    pointsChange: number;
    reason: string;
    calculatedBy?: string;
    metadata?: Record<string, any>;
  }): Promise<PerformanceLedgerEntry | null> {
    this.checkConnected();
    const eventId = `ple_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const calcBy = entry.calculatedBy || 'CiviNova Automated Performance Engine';
    const now = new Date();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      // 1. Check idempotency: check if identical rule already recorded for this officer & challenge
      const checkRes = await pgPool.query(
        `SELECT id FROM officer_performance_ledger WHERE officer_id = $1 AND challenge_id = $2 AND rule_code = $3 LIMIT 1`,
        [entry.officerId, entry.challengeId, entry.ruleCode]
      );
      if (checkRes.rows.length > 0) {
        return null; // Already recorded - anti-gaming idempotency guard
      }

      // 2. Fetch current points of the officer
      const userRes = await pgPool.query(
        `SELECT performance_points FROM users WHERE id = $1 LIMIT 1`,
        [entry.officerId]
      );
      const prevPoints = userRes.rows.length > 0 ? Number(userRes.rows[0].performance_points || 0) : 0;
      const newPoints = Math.max(0, prevPoints + entry.pointsChange);

      // 3. Insert into immutable ledger
      const insertRes = await pgPool.query(
        `INSERT INTO officer_performance_ledger (
          id, officer_id, officer_name, challenge_id, challenge_title,
          rule_code, points_change, previous_points, new_points, reason,
          calculated_by, metadata, created_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13)
        RETURNING *`,
        [
          eventId,
          entry.officerId,
          entry.officerName,
          entry.challengeId,
          entry.challengeTitle || '',
          entry.ruleCode,
          entry.pointsChange,
          prevPoints,
          newPoints,
          entry.reason,
          calcBy,
          JSON.stringify(entry.metadata || {}),
          now.toISOString(),
        ]
      );

      // 4. Update user's aggregate points in users table
      await pgPool.query(
        `UPDATE users SET performance_points = $1, updated_at = NOW() WHERE id = $2`,
        [newPoints, entry.officerId]
      );

      const r = insertRes.rows[0];
      return {
        id: r.id,
        officerId: r.officer_id,
        officerName: r.officer_name,
        challengeId: r.challenge_id,
        challengeTitle: r.challenge_title,
        ruleCode: r.rule_code,
        pointsChange: Number(r.points_change),
        previousPoints: Number(r.previous_points),
        newPoints: Number(r.new_points),
        reason: r.reason,
        calculatedBy: r.calculated_by,
        timestamp: r.created_at ? new Date(r.created_at).toISOString() : now.toISOString(),
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : now.toISOString(),
        metadata: typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata || {},
      };
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data: existing } = await supabase
        .from('officer_performance_ledger')
        .select('id')
        .eq('officer_id', entry.officerId)
        .eq('challenge_id', entry.challengeId)
        .eq('rule_code', entry.ruleCode)
        .maybeSingle();

      if (existing) return null;

      const { data: userData } = await supabase
        .from('users')
        .select('performance_points')
        .eq('id', entry.officerId)
        .maybeSingle();

      const prevPoints = userData ? Number(userData.performance_points || 0) : 0;
      const newPoints = Math.max(0, prevPoints + entry.pointsChange);

      const { data, error } = await supabase
        .from('officer_performance_ledger')
        .insert({
          id: eventId,
          officer_id: entry.officerId,
          officer_name: entry.officerName,
          challenge_id: entry.challengeId,
          challenge_title: entry.challengeTitle || '',
          rule_code: entry.ruleCode,
          points_change: entry.pointsChange,
          previous_points: prevPoints,
          new_points: newPoints,
          reason: entry.reason,
          calculated_by: calcBy,
          metadata: entry.metadata || {},
          created_at: now.toISOString(),
        })
        .select()
        .single();

      if (error) throw error;

      await supabase
        .from('users')
        .update({ performance_points: newPoints, updated_at: now.toISOString() })
        .eq('id', entry.officerId);

      return {
        id: data.id,
        officerId: data.officer_id,
        officerName: data.officer_name,
        challengeId: data.challenge_id,
        challengeTitle: data.challenge_title,
        ruleCode: data.rule_code,
        pointsChange: Number(data.points_change),
        previousPoints: Number(data.previous_points),
        newPoints: Number(data.new_points),
        reason: data.reason,
        calculatedBy: data.calculated_by,
        timestamp: data.created_at,
        createdAt: data.created_at,
        metadata: data.metadata || {},
      };
    }

    return null;
  }

  /**
   * Get the audit ledger entries for a specific government officer
   */
  static async getOfficerLedger(officerId: string): Promise<PerformanceLedgerEntry[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT * FROM officer_performance_ledger WHERE officer_id = $1 ORDER BY created_at DESC LIMIT 100`,
        [officerId]
      );
      return res.rows.map((r) => ({
        id: r.id,
        officerId: r.officer_id,
        officerName: r.officer_name,
        challengeId: r.challenge_id,
        challengeTitle: r.challenge_title,
        ruleCode: r.rule_code,
        pointsChange: Number(r.points_change),
        previousPoints: Number(r.previous_points),
        newPoints: Number(r.new_points),
        reason: r.reason,
        calculatedBy: r.calculated_by,
        timestamp: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
        metadata: typeof r.metadata === 'string' ? JSON.parse(r.metadata) : r.metadata || {},
      }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('officer_performance_ledger')
        .select('*')
        .eq('officer_id', officerId)
        .order('created_at', { ascending: false })
        .limit(100);
      if (error) throw error;
      return (data || []).map((r: any) => ({
        id: r.id,
        officerId: r.officer_id,
        officerName: r.officer_name,
        challengeId: r.challenge_id,
        challengeTitle: r.challenge_title,
        ruleCode: r.rule_code,
        pointsChange: Number(r.points_change),
        previousPoints: Number(r.previous_points),
        newPoints: Number(r.new_points),
        reason: r.reason,
        calculatedBy: r.calculated_by,
        timestamp: r.created_at,
        createdAt: r.created_at,
        metadata: r.metadata || {},
      }));
    }

    return [];
  }

  /**
   * Recalculate and update the complete performance profile for an officer from real DB records
   */
  static async recalculateOfficerPerformance(officerId: string): Promise<OfficerPerformanceProfile> {
    this.checkConnected();
    const officer = await this.findUserById(officerId);
    if (!officer) {
      throw new Error(`Officer with ID '${officerId}' not found.`);
    }

    const ledger = await this.getOfficerLedger(officerId);
    const totalPoints = ledger.reduce((sum, item) => sum + item.pointsChange, 0);
    const normalizedPoints = Math.max(0, totalPoints);

    // Get all real complaints within officer's jurisdiction
    const allChallenges = await this.getChallenges();
    const relevantChallenges = allChallenges.filter((c) => {
      if (c.withdrawn) return false;
      const level = officer.hierarchyLevel || 'state';
      if (level === 'state') return true;

      const officerDist = (officer.district || '').trim().toLowerCase();
      const challengeDist = (c.assignedDistrict || c.district || '').trim().toLowerCase();
      if (officerDist && challengeDist && officerDist !== challengeDist) return false;

      if (level === 'subdivision') {
        const officerSub = (officer.subdivision || '').trim().toLowerCase();
        const challengeSub = (c.assignedSubdivision || '').trim().toLowerCase();
        if (officerSub && challengeSub && officerSub !== challengeSub) return false;
      }

      if (level === 'local') {
        const officerBlock = (officer.block || '').trim().toLowerCase();
        const challengeBlock = (c.assignedBlock || c.village || '').trim().toLowerCase();
        if (officerBlock && challengeBlock && officerBlock !== challengeBlock) return false;
      }

      if (officer.department) {
        const officerDept = officer.department.trim().toLowerCase();
        const challengeDept = (c.assignedDepartment || c.authorityDepartment || c.category || '').trim().toLowerCase();
        if (officerDept && challengeDept && !challengeDept.includes(officerDept) && !officerDept.includes(challengeDept)) {
          // If department doesn't match, still allow if specifically assigned
          if (c.assignedAuthority && !c.assignedAuthority.toLowerCase().includes(officerDept)) {
            return false;
          }
        }
      }

      return true;
    });

    const totalAssigned = relevantChallenges.length;
    const resolvedList = relevantChallenges.filter(
      (c) => (c.status as string) === 'Resolved' || (c.status as string) === 'Verified' || c.authorityStatus === 'Resolved' || c.authorityStatus === 'Verified'
    );
    const resolvedCount = resolvedList.length;
    const pendingCount = relevantChallenges.filter(
      (c) => (c.status as string) !== 'Resolved' && (c.status as string) !== 'Verified' && c.authorityStatus !== 'Resolved' && c.authorityStatus !== 'Verified' && !c.withdrawn
    ).length;
    const escalatedCount = relevantChallenges.filter((c) => c.isEscalated === true || (c.escalationLevel !== undefined && c.escalationLevel > 0)).length;

    // SLA compliance & Resolution duration calculation
    let slaCompliantCount = 0;
    let totalResolutionHours = 0;
    let criticalCasesResolved = 0;

    for (const c of resolvedList) {
      const assignedTime = c.assignedAt ? new Date(c.assignedAt).getTime() : new Date(c.createdTimestamp || c.reportedAt || Date.now()).getTime();
      const deadline = c.slaDeadline ? new Date(c.slaDeadline).getTime() : (assignedTime + (c.slaHours || 72) * 3600000);

      // Find resolution timeline entry if available
      const resEntry = (c.timelineUpdates || []).slice().reverse().find(
        (t) => t.stage === 'Resolved' || t.stage === 'Verified' || t.notes?.toLowerCase().includes('resolved')
      );
      const resolvedTime = resEntry?.date ? new Date(resEntry.date).getTime() : Date.now();

      if (resolvedTime <= deadline) {
        slaCompliantCount++;
      }

      const hoursElapsed = Math.max(1, (resolvedTime - assignedTime) / 3600000);
      totalResolutionHours += hoursElapsed;

      if (c.priority === 'Critical' || c.severity === 'Critical') {
        criticalCasesResolved++;
      }
    }

    const slaComplianceRate = totalAssigned > 0 ? Number(((slaCompliantCount / Math.max(1, resolvedCount || totalAssigned)) * 100).toFixed(1)) : 100.0;
    const avgResolutionHours = resolvedCount > 0 ? Number((totalResolutionHours / resolvedCount).toFixed(1)) : 0.0;
    const warningsCount = ledger.filter((e) => e.pointsChange < 0).length;

    const performanceTier = calculatePerformanceTier(normalizedPoints, slaComplianceRate, resolvedCount);
    const recommendation = generatePromotionRecommendation(
      performanceTier,
      normalizedPoints,
      slaComplianceRate,
      resolvedCount,
      escalatedCount,
      warningsCount
    );

    const nowIso = new Date().toISOString();

    // Persist calculated aggregates to database
    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `UPDATE users
         SET performance_points = $1,
             performance_tier = $2,
             total_assigned_complaints = $3,
             resolved_complaints = $4,
             pending_complaints = $5,
             escalated_complaints = $6,
             sla_compliant_count = $7,
             sla_compliance_rate = $8,
             avg_resolution_hours = $9,
             critical_cases_resolved = $10,
             warnings_count = $11,
             promotion_recommendation = $12,
             promotion_recommendation_notes = $13,
             last_evaluated_at = NOW(),
             updated_at = NOW()
         WHERE id = $14`,
        [
          normalizedPoints,
          performanceTier,
          totalAssigned,
          resolvedCount,
          pendingCount,
          escalatedCount,
          slaCompliantCount,
          slaComplianceRate,
          avgResolutionHours,
          criticalCasesResolved,
          warningsCount,
          recommendation.status,
          recommendation.summary,
          officerId,
        ]
      );
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      await supabase
        .from('users')
        .update({
          performance_points: normalizedPoints,
          performance_tier: performanceTier,
          total_assigned_complaints: totalAssigned,
          resolved_complaints: resolvedCount,
          pending_complaints: pendingCount,
          escalated_complaints: escalatedCount,
          sla_compliant_count: slaCompliantCount,
          sla_compliance_rate: slaComplianceRate,
          avg_resolution_hours: avgResolutionHours,
          critical_cases_resolved: criticalCasesResolved,
          warnings_count: warningsCount,
          promotion_recommendation: recommendation.status,
          promotion_recommendation_notes: recommendation.summary,
          last_evaluated_at: nowIso,
          updated_at: nowIso,
        })
        .eq('id', officerId);
    }

    return {
      officerId: officer.id,
      officerName: officer.fullName || officer.name,
      designation: officer.designation,
      department: officer.department,
      district: officer.district,
      subdivision: officer.subdivision,
      block: officer.block,
      hierarchyLevel: officer.hierarchyLevel || 'state',
      performancePoints: normalizedPoints,
      performanceTier,
      totalAssignedComplaints: totalAssigned,
      resolvedComplaints: resolvedCount,
      pendingComplaints: pendingCount,
      escalatedComplaints: escalatedCount,
      slaCompliantCount,
      slaComplianceRate,
      avgResolutionHours,
      criticalCasesResolved,
      citizenSatisfactionScore: officer.citizenSatisfactionScore || 0,
      warningsCount,
      promotionRecommendation: recommendation.status,
      promotionRecommendationNotes: recommendation.summary,
      recentLedger: ledger.slice(0, 10),
      lastEvaluatedAt: nowIso,
    };
  }

  /**
   * Retrieve performance profile for an officer
   */
  static async getOfficerPerformance(officerId: string): Promise<OfficerPerformanceProfile | null> {
    this.checkConnected();
    const user = await this.findUserById(officerId);
    if (!user || user.role !== 'government') return null;

    const ledger = await this.getOfficerLedger(officerId);
    return {
      officerId: user.id,
      officerName: user.fullName || user.name,
      designation: user.designation,
      department: user.department,
      district: user.district,
      subdivision: user.subdivision,
      block: user.block,
      hierarchyLevel: user.hierarchyLevel || 'state',
      performancePoints: user.performancePoints || 0,
      performanceTier: user.performanceTier || 'Developing',
      totalAssignedComplaints: user.totalAssignedComplaints || 0,
      resolvedComplaints: user.resolvedComplaints || 0,
      pendingComplaints: user.pendingComplaints || 0,
      escalatedComplaints: user.escalatedComplaints || 0,
      slaCompliantCount: user.slaCompliantCount || 0,
      slaComplianceRate: user.slaComplianceRate || 0,
      avgResolutionHours: user.avgResolutionHours || 0,
      criticalCasesResolved: user.criticalCasesResolved || 0,
      citizenSatisfactionScore: user.citizenSatisfactionScore || 0,
      warningsCount: user.warningsCount || 0,
      promotionRecommendation: user.promotionRecommendation || 'Standard Monitoring',
      promotionRecommendationNotes: user.promotionRecommendationNotes,
      recentLedger: ledger.slice(0, 10),
      lastEvaluatedAt: (user as any).lastEvaluatedAt,
    };
  }

  /**
   * Get list of officers and their performance profiles scoped to the querying user's jurisdiction
   */
  static async getOfficersPerformanceList(filters: {
    district?: string;
    subdivision?: string;
    block?: string;
    department?: string;
    hierarchyLevel?: GovernmentHierarchyLevel;
    performanceTier?: PerformanceTier;
  }): Promise<OfficerPerformanceProfile[]> {
    this.checkConnected();

    let officerUsers: AuthUser[] = [];

    if (activeMode === DbMode.POSTGRES && pgPool) {
      let query = `SELECT id, name, full_name, email_or_phone, email, phone, role, organization, department, designation, country, state, district, city, village, hierarchy_level, subdivision, block, jurisdiction_scope,
                          performance_points, performance_tier, total_assigned_complaints, resolved_complaints, pending_complaints, escalated_complaints, sla_compliant_count, sla_compliance_rate, avg_resolution_hours, critical_cases_resolved, citizen_satisfaction_score, warnings_count, promotion_recommendation, promotion_recommendation_notes, last_evaluated_at, created_at
                   FROM users WHERE role = 'government'`;
      const params: any[] = [];

      if (filters.district && filters.district !== 'ALL') {
        params.push(filters.district);
        query += ` AND (district ILIKE $${params.length} OR district = 'All' OR district IS NULL OR hierarchy_level = 'state')`;
      }
      if (filters.subdivision && filters.subdivision !== 'ALL') {
        params.push(filters.subdivision);
        query += ` AND subdivision ILIKE $${params.length}`;
      }
      if (filters.block && filters.block !== 'ALL') {
        params.push(filters.block);
        query += ` AND block ILIKE $${params.length}`;
      }
      if (filters.department && filters.department !== 'ALL') {
        params.push(filters.department);
        query += ` AND department ILIKE $${params.length}`;
      }
      if (filters.hierarchyLevel && filters.hierarchyLevel !== 'ALL' as any) {
        params.push(filters.hierarchyLevel);
        query += ` AND hierarchy_level = $${params.length}`;
      }
      if (filters.performanceTier && filters.performanceTier !== 'ALL' as any) {
        params.push(filters.performanceTier);
        query += ` AND performance_tier = $${params.length}`;
      }

      query += ` ORDER BY performance_points DESC, sla_compliance_rate DESC`;

      const res = await pgPool.query(query, params);
      return res.rows.map((row) => ({
        officerId: row.id,
        officerName: row.full_name || row.name,
        designation: row.designation,
        department: row.department,
        district: row.district,
        subdivision: row.subdivision,
        block: row.block,
        hierarchyLevel: (row.hierarchy_level || 'state') as GovernmentHierarchyLevel,
        performancePoints: Number(row.performance_points || 0),
        performanceTier: (row.performance_tier || 'Developing') as PerformanceTier,
        totalAssignedComplaints: Number(row.total_assigned_complaints || 0),
        resolvedComplaints: Number(row.resolved_complaints || 0),
        pendingComplaints: Number(row.pending_complaints || 0),
        escalatedComplaints: Number(row.escalated_complaints || 0),
        slaCompliantCount: Number(row.sla_compliant_count || 0),
        slaComplianceRate: Number(row.sla_compliance_rate || 0),
        avgResolutionHours: Number(row.avg_resolution_hours || 0),
        criticalCasesResolved: Number(row.critical_cases_resolved || 0),
        citizenSatisfactionScore: Number(row.citizen_satisfaction_score || 0),
        warningsCount: Number(row.warnings_count || 0),
        promotionRecommendation: (row.promotion_recommendation || 'Standard Monitoring') as PromotionRecommendationStatus,
        promotionRecommendationNotes: row.promotion_recommendation_notes || undefined,
        lastEvaluatedAt: row.last_evaluated_at ? new Date(row.last_evaluated_at).toISOString() : undefined,
      }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      let q = supabase.from('users').select('*').eq('role', 'government');
      if (filters.district) q = q.ilike('district', filters.district);
      if (filters.subdivision) q = q.ilike('subdivision', filters.subdivision);
      if (filters.block) q = q.ilike('block', filters.block);
      if (filters.department) q = q.ilike('department', filters.department);
      if (filters.hierarchyLevel) q = q.eq('hierarchy_level', filters.hierarchyLevel);
      if (filters.performanceTier) q = q.eq('performance_tier', filters.performanceTier);

      const { data, error } = await q.order('performance_points', { ascending: false });
      if (error) throw error;

      return (data || []).map((row: any) => ({
        officerId: row.id,
        officerName: row.full_name || row.name,
        designation: row.designation,
        department: row.department,
        district: row.district,
        subdivision: row.subdivision,
        block: row.block,
        hierarchyLevel: (row.hierarchy_level || 'state') as GovernmentHierarchyLevel,
        performancePoints: Number(row.performance_points || 0),
        performanceTier: (row.performance_tier || 'Developing') as PerformanceTier,
        totalAssignedComplaints: Number(row.total_assigned_complaints || 0),
        resolvedComplaints: Number(row.resolved_complaints || 0),
        pendingComplaints: Number(row.pending_complaints || 0),
        escalatedComplaints: Number(row.escalated_complaints || 0),
        slaCompliantCount: Number(row.sla_compliant_count || 0),
        slaComplianceRate: Number(row.sla_compliance_rate || 0),
        avgResolutionHours: Number(row.avg_resolution_hours || 0),
        criticalCasesResolved: Number(row.critical_cases_resolved || 0),
        citizenSatisfactionScore: Number(row.citizen_satisfaction_score || 0),
        warningsCount: Number(row.warnings_count || 0),
        promotionRecommendation: (row.promotion_recommendation || 'Standard Monitoring') as PromotionRecommendationStatus,
        promotionRecommendationNotes: row.promotion_recommendation_notes || undefined,
        lastEvaluatedAt: row.last_evaluated_at,
      }));
    }

    return [];
  }

  /**
   * Find a registered government officer matching the jurisdiction of a complaint
   */
  static async findOfficerForJurisdiction(jurisdiction: {
    district?: string;
    subdivision?: string;
    block?: string;
    department?: string;
    hierarchyLevel?: string;
  }): Promise<AuthUser | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      // 1. Try exact block/local match
      if (jurisdiction.block && jurisdiction.district) {
        const localRes = await pgPool.query(
          `SELECT id, name, full_name, email_or_phone, role, district, subdivision, block, department, designation, hierarchy_level
           FROM users
           WHERE role = 'government' AND district ILIKE $1 AND block ILIKE $2
           LIMIT 1`,
          [jurisdiction.district, jurisdiction.block]
        );
        if (localRes.rows.length > 0) return this.findUserById(localRes.rows[0].id);
      }

      // 2. Try subdivision match
      if (jurisdiction.subdivision && jurisdiction.district) {
        const subRes = await pgPool.query(
          `SELECT id, name, full_name, email_or_phone, role, district, subdivision, block, department, designation, hierarchy_level
           FROM users
           WHERE role = 'government' AND district ILIKE $1 AND subdivision ILIKE $2
           LIMIT 1`,
          [jurisdiction.district, jurisdiction.subdivision]
        );
        if (subRes.rows.length > 0) return this.findUserById(subRes.rows[0].id);
      }

      // 3. Try district match
      if (jurisdiction.district) {
        const distRes = await pgPool.query(
          `SELECT id, name, full_name, email_or_phone, role, district, subdivision, block, department, designation, hierarchy_level
           FROM users
           WHERE role = 'government' AND district ILIKE $1
           LIMIT 1`,
          [jurisdiction.district]
        );
        if (distRes.rows.length > 0) return this.findUserById(distRes.rows[0].id);
      }

      // 4. Default to any active state government admin
      const anyGov = await pgPool.query(
        `SELECT id FROM users WHERE role = 'government' LIMIT 1`
      );
      if (anyGov.rows.length > 0) return this.findUserById(anyGov.rows[0].id);
    }

    return null;
  }

  // ==========================================
  // COMPLAINT CLUSTERING & AREA WORK ORDERS
  // ==========================================
  static async getClusters(filters?: {
    district?: string;
    category?: string;
    status?: string;
    department?: string;
    isInnovationChallenge?: boolean;
  }): Promise<ComplaintCluster[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const conditions: string[] = [];
      const values: any[] = [];
      let idx = 1;

      if (filters?.district && filters.district !== 'All') {
        conditions.push(`district ILIKE $${idx++}`);
        values.push(filters.district);
      }
      if (filters?.category && filters.category !== 'All') {
        conditions.push(`category ILIKE $${idx++}`);
        values.push(filters.category);
      }
      if (filters?.status && filters.status !== 'All') {
        conditions.push(`status = $${idx++}`);
        values.push(filters.status);
      }
      if (filters?.department && filters.department !== 'All') {
        conditions.push(`department ILIKE $${idx++}`);
        values.push(filters.department);
      }
      if (filters?.isInnovationChallenge !== undefined) {
        conditions.push(`is_innovation_challenge = $${idx++}`);
        values.push(filters.isInnovationChallenge);
      }

      const whereClause = conditions.length > 0 ? `WHERE ${conditions.join(' AND ')}` : '';
      const query = `SELECT * FROM complaint_clusters ${whereClause} ORDER BY created_at DESC`;
      const res = await pgPool.query(query, values);
      return res.rows.map(mapClusterRow);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      let q = supabase.from('complaint_clusters').select('*');
      if (filters?.district && filters.district !== 'All') q = q.ilike('district', filters.district);
      if (filters?.category && filters.category !== 'All') q = q.ilike('category', filters.category);
      if (filters?.status && filters.status !== 'All') q = q.eq('status', filters.status);
      if (filters?.department && filters.department !== 'All') q = q.ilike('department', filters.department);
      if (filters?.isInnovationChallenge !== undefined) q = q.eq('is_innovation_challenge', filters.isInnovationChallenge);
      const { data, error } = await q.order('created_at', { ascending: false });
      if (error) throw error;
      return (data || []).map(mapClusterRow);
    }

    return [];
  }

  static async getClusterById(id: string): Promise<ComplaintCluster | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query('SELECT * FROM complaint_clusters WHERE id = $1 LIMIT 1', [id]);
      if (res.rows.length === 0) return null;
      const cluster = mapClusterRow(res.rows[0]);
      if (cluster.complaintIds && cluster.complaintIds.length > 0) {
        const compRes = await pgPool.query(
          'SELECT citizen_id, reported_by, raw_record FROM challenges WHERE id = ANY($1)',
          [cluster.complaintIds]
        );
        cluster.memberComplaints = compRes.rows.map((row) => ({
          ...(row.raw_record as Problem),
          citizenId: row.citizen_id || (row.raw_record as Problem)?.citizenId,
          reportedBy: row.reported_by || (row.raw_record as Problem)?.reportedBy,
        }));
      }
      return cluster;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase.from('complaint_clusters').select('*').eq('id', id).maybeSingle();
      if (error || !data) return null;
      const cluster = mapClusterRow(data);
      if (cluster.complaintIds && cluster.complaintIds.length > 0) {
        const { data: cData } = await supabase
          .from('challenges')
          .select('citizen_id, reported_by, raw_record')
          .in('id', cluster.complaintIds);
        cluster.memberComplaints = (cData || []).map((row: any) => ({
          ...(row.raw_record as Problem),
          citizenId: row.citizen_id || (row.raw_record as Problem)?.citizenId,
          reportedBy: row.reported_by || (row.raw_record as Problem)?.reportedBy,
        }));
      }
      return cluster;
    }

    return null;
  }

  static async createCluster(data: Partial<ComplaintCluster>): Promise<ComplaintCluster> {
    this.checkConnected();
    const id = data.id || `cluster_${Date.now()}_${Math.random().toString(36).slice(2, 7)}`;
    const title = data.title || 'Area Complaint Cluster';
    const area = data.area || 'Urban Sector';
    const district = data.district || 'Ranchi';
    const category = data.category || 'Roads & Transport';
    const department = data.department || 'Road Construction Department (RCD)';
    const centerCoords = data.centerCoordinates || { lat: 23.3441, lng: 85.3096 };
    const radiusMeters = data.radiusMeters || 500;
    const complaintIds = Array.isArray(data.complaintIds) ? data.complaintIds : [];
    const complaintCount = complaintIds.length || data.complaintCount || 1;
    const severity = data.severity || 'High';
    const status = data.status || 'Suggested';
    const aiSimScore = data.aiSimilarityScore || 85;
    const aiSummary = data.aiSummary || null;
    const suggestedAction = data.suggestedAction || 'Area-level inspection and remediation of multiple related complaints.';
    const suggestedTeam = data.suggestedTeam || null;
    const isChallenge = Boolean(data.isInnovationChallenge);

    const clusterType = data.clusterType || (Boolean(data.isDuplicateCluster) ? 'duplicate' : 'related');
    const isDuplicate = clusterType === 'duplicate' || Boolean(data.isDuplicateCluster);
    const isRelated = !isDuplicate;
    const categories = data.categories && data.categories.length > 0 ? data.categories : [category];
    const primaryComplaintId = data.primaryComplaintId || (complaintIds.length > 0 ? complaintIds[0] : null);
    const representativeTitle = data.representativeComplaintTitle || title;
    const operationalExplanation = data.operationalExplanation || (
      isDuplicate
        ? 'AI identified multiple reports describing essentially the same issue in this locality. Consolidated into a single duplicate cluster.'
        : 'These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues.'
    );

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `INSERT INTO complaint_clusters (
          id, title, area, district, category, department,
          center_coordinates, radius_meters, complaint_count, complaint_ids,
          severity, status, ai_similarity_score, ai_summary,
          suggested_action, suggested_team, is_innovation_challenge,
          cluster_type, categories, primary_complaint_id, representative_complaint_title,
          operational_explanation, is_duplicate_cluster, is_related_area_cluster,
          created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, NOW(), NOW())
        ON CONFLICT (id) DO UPDATE SET
          title = EXCLUDED.title,
          complaint_count = EXCLUDED.complaint_count,
          complaint_ids = EXCLUDED.complaint_ids,
          radius_meters = EXCLUDED.radius_meters,
          severity = EXCLUDED.severity,
          ai_similarity_score = EXCLUDED.ai_similarity_score,
          ai_summary = EXCLUDED.ai_summary,
          suggested_action = EXCLUDED.suggested_action,
          suggested_team = EXCLUDED.suggested_team,
          cluster_type = EXCLUDED.cluster_type,
          categories = EXCLUDED.categories,
          primary_complaint_id = EXCLUDED.primary_complaint_id,
          representative_complaint_title = EXCLUDED.representative_complaint_title,
          operational_explanation = EXCLUDED.operational_explanation,
          is_duplicate_cluster = EXCLUDED.is_duplicate_cluster,
          is_related_area_cluster = EXCLUDED.is_related_area_cluster,
          updated_at = NOW()
        RETURNING *`,
        [
          id, title, area, district, category, department,
          JSON.stringify(centerCoords), radiusMeters, complaintCount, JSON.stringify(complaintIds),
          severity, status, aiSimScore, aiSummary,
          suggestedAction, suggestedTeam, isChallenge,
          clusterType, JSON.stringify(categories), primaryComplaintId, representativeTitle,
          operationalExplanation, isDuplicate, isRelated
        ]
      );

      if (complaintIds.length > 0) {
        await pgPool.query(
          `UPDATE challenges SET cluster_id = $1 WHERE id = ANY($2)`,
          [id, complaintIds]
        );
      }

      return mapClusterRow(res.rows[0]);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const record = {
        id,
        title,
        area,
        district,
        category,
        department,
        center_coordinates: centerCoords,
        radius_meters: radiusMeters,
        complaint_count: complaintCount,
        complaint_ids: complaintIds,
        severity,
        status,
        ai_similarity_score: aiSimScore,
        ai_summary: aiSummary,
        suggested_action: suggestedAction,
        suggested_team: suggestedTeam,
        is_innovation_challenge: isChallenge,
        cluster_type: clusterType,
        categories: JSON.stringify(categories),
        primary_complaint_id: primaryComplaintId,
        representative_complaint_title: representativeTitle,
        operational_explanation: operationalExplanation,
        is_duplicate_cluster: isDuplicate,
        is_related_area_cluster: isRelated,
        updated_at: new Date().toISOString(),
      };
      const { data: res, error } = await supabase.from('complaint_clusters').upsert(record).select().single();
      if (error) throw error;
      if (complaintIds.length > 0) {
        await supabase.from('challenges').update({ cluster_id: id }).in('id', complaintIds);
      }
      return mapClusterRow(res);
    }

    throw new DatabaseConnectionError();
  }

  static async verifyCluster(id: string, verifiedBy: string, notes?: string): Promise<ComplaintCluster | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE complaint_clusters
         SET status = 'Verified', verified_by = $2, verified_at = NOW(), updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id, verifiedBy]
      );
      if (res.rows.length === 0) return null;
      return mapClusterRow(res.rows[0]);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('complaint_clusters')
        .update({ status: 'Verified', verified_by: verifiedBy, verified_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error || !data) return null;
      return mapClusterRow(data);
    }

    return null;
  }

  static async rejectCluster(id: string, rejectionReason: string, verifiedBy: string): Promise<ComplaintCluster | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE complaint_clusters
         SET status = 'Rejected', rejection_reason = $2, verified_by = $3, verified_at = NOW(), updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id, rejectionReason, verifiedBy]
      );
      if (res.rows.length === 0) return null;
      await pgPool.query(`UPDATE challenges SET cluster_id = NULL WHERE cluster_id = $1`, [id]);
      return mapClusterRow(res.rows[0]);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('complaint_clusters')
        .update({ status: 'Rejected', rejection_reason: rejectionReason, verified_by: verifiedBy, verified_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error || !data) return null;
      await supabase.from('challenges').update({ cluster_id: null }).eq('cluster_id', id);
      return mapClusterRow(data);
    }

    return null;
  }

  static async assignClusterWorkOrder(
    id: string,
    assignedTeam: string,
    assignedAuthority: string,
    actionNotes?: string,
    actorName?: string
  ): Promise<ComplaintCluster | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE complaint_clusters
         SET status = 'Assigned', assigned_team = $2, assigned_authority = $3, assigned_at = NOW(), updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id, assignedTeam, assignedAuthority]
      );
      if (res.rows.length === 0) return null;
      const cluster = mapClusterRow(res.rows[0]);

      if (cluster.complaintIds && cluster.complaintIds.length > 0) {
        const todayIso = new Date().toISOString().split('T')[0];
        const updateNote = actionNotes
          ? `${actionNotes} (Assigned to ${assignedTeam})`
          : `Assigned to ${assignedTeam} (${assignedAuthority}) under Area Cluster #${cluster.id}.`;

        for (const cId of cluster.complaintIds) {
          const ch = await this.getChallengeById(cId);
          if (ch) {
            ch.authorityStatus = 'Assigned';
            ch.assignedTeam = assignedTeam;
            ch.assignedAuthority = assignedAuthority;
            ch.timelineUpdates = ch.timelineUpdates || [];
            ch.timelineUpdates.push({
              stage: 'Assigned',
              date: todayIso,
              actor: actorName || 'Government Area Dispatcher',
              notes: updateNote,
            });
            await this.saveUpdatedRecord(ch);
          }
        }
      }
      return cluster;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('complaint_clusters')
        .update({ status: 'Assigned', assigned_team: assignedTeam, assigned_authority: assignedAuthority, assigned_at: new Date().toISOString(), updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error || !data) return null;
      const cluster = mapClusterRow(data);

      if (cluster.complaintIds && cluster.complaintIds.length > 0) {
        const todayIso = new Date().toISOString().split('T')[0];
        const updateNote = actionNotes
          ? `${actionNotes} (Assigned to ${assignedTeam})`
          : `Assigned to ${assignedTeam} (${assignedAuthority}) under Area Cluster #${cluster.id}.`;

        for (const cId of cluster.complaintIds) {
          const ch = await this.getChallengeById(cId);
          if (ch) {
            ch.authorityStatus = 'Assigned';
            ch.assignedTeam = assignedTeam;
            ch.assignedAuthority = assignedAuthority;
            ch.timelineUpdates = ch.timelineUpdates || [];
            ch.timelineUpdates.push({
              stage: 'Assigned',
              date: todayIso,
              actor: actorName || 'Government Area Dispatcher',
              notes: updateNote,
            });
            await this.saveUpdatedRecord(ch);
          }
        }
      }
      return cluster;
    }

    return null;
  }

  static async promoteClusterToInnovationChallenge(id: string, actorName?: string, notes?: string): Promise<ComplaintCluster | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `UPDATE complaint_clusters
         SET is_innovation_challenge = TRUE, updated_at = NOW()
         WHERE id = $1
         RETURNING *`,
        [id]
      );
      if (res.rows.length === 0) return null;
      const cluster = mapClusterRow(res.rows[0]);

      if (cluster.complaintIds && cluster.complaintIds.length > 0) {
        await pgPool.query(
          `UPDATE challenges SET is_promoted_challenge = TRUE WHERE id = ANY($1)`,
          [cluster.complaintIds]
        );
      }
      return cluster;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('complaint_clusters')
        .update({ is_innovation_challenge: true, updated_at: new Date().toISOString() })
        .eq('id', id)
        .select()
        .single();
      if (error || !data) return null;
      const cluster = mapClusterRow(data);

      if (cluster.complaintIds && cluster.complaintIds.length > 0) {
        await supabase.from('challenges').update({ is_promoted_challenge: true }).in('id', cluster.complaintIds);
      }
      return cluster;
    }
    return null;
  }

  // ==========================================
  // IDEA AI ASSESSMENTS (12-METRIC EVALUATION)
  // ==========================================
  static async saveIdeaAssessment(assessment: IdeaAiAssessment): Promise<IdeaAiAssessment> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `INSERT INTO idea_ai_assessments (
          id, innovation_id, challenge_id, author_id,
          overall_potential_score, feasibility_score, feasibility_reason,
          scalability_score, scalability_reason,
          cost_efficiency_score, cost_efficiency_reason,
          impact_score, impact_reason,
          technical_complexity, estimated_cost, estimated_timeline,
          required_technologies, required_infrastructure,
          major_risks, implementation_requirements, recommendations,
          ai_explanation, model_identifier, assessed_at
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16,
          $17, $18, $19, $20, $21, $22, $23, NOW()
        )
        ON CONFLICT (id) DO UPDATE SET
          overall_potential_score = EXCLUDED.overall_potential_score,
          feasibility_score = EXCLUDED.feasibility_score,
          feasibility_reason = EXCLUDED.feasibility_reason,
          scalability_score = EXCLUDED.scalability_score,
          scalability_reason = EXCLUDED.scalability_reason,
          cost_efficiency_score = EXCLUDED.cost_efficiency_score,
          cost_efficiency_reason = EXCLUDED.cost_efficiency_reason,
          impact_score = EXCLUDED.impact_score,
          impact_reason = EXCLUDED.impact_reason,
          technical_complexity = EXCLUDED.technical_complexity,
          estimated_cost = EXCLUDED.estimated_cost,
          estimated_timeline = EXCLUDED.estimated_timeline,
          required_technologies = EXCLUDED.required_technologies,
          required_infrastructure = EXCLUDED.required_infrastructure,
          major_risks = EXCLUDED.major_risks,
          implementation_requirements = EXCLUDED.implementation_requirements,
          recommendations = EXCLUDED.recommendations,
          ai_explanation = EXCLUDED.ai_explanation,
          assessed_at = NOW()
        RETURNING *`,
        [
          assessment.id,
          assessment.innovationId,
          assessment.challengeId,
          assessment.authorId,
          assessment.overallPotentialScore,
          assessment.feasibilityScore,
          assessment.feasibilityReason,
          assessment.scalabilityScore,
          assessment.scalabilityReason,
          assessment.costEfficiencyScore,
          assessment.costEfficiencyReason,
          assessment.impactScore,
          assessment.impactReason,
          assessment.technicalComplexity,
          assessment.estimatedCost || null,
          assessment.estimatedTimeline || null,
          JSON.stringify(assessment.requiredTechnologies || []),
          JSON.stringify(assessment.requiredInfrastructure || []),
          JSON.stringify(assessment.majorRisks || []),
          JSON.stringify(assessment.implementationRequirements || []),
          JSON.stringify(assessment.recommendations || []),
          assessment.aiExplanation || '',
          assessment.modelIdentifier || 'Gemini-Flash',
        ]
      );
      return mapAssessmentRow(res.rows[0]);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const record = {
        id: assessment.id,
        innovation_id: assessment.innovationId,
        challenge_id: assessment.challengeId,
        author_id: assessment.authorId,
        overall_potential_score: assessment.overallPotentialScore,
        feasibility_score: assessment.feasibilityScore,
        feasibility_reason: assessment.feasibilityReason,
        scalability_score: assessment.scalabilityScore,
        scalability_reason: assessment.scalabilityReason,
        cost_efficiency_score: assessment.costEfficiencyScore,
        cost_efficiency_reason: assessment.costEfficiencyReason,
        impact_score: assessment.impactScore,
        impact_reason: assessment.impactReason,
        technical_complexity: assessment.technicalComplexity,
        estimated_cost: assessment.estimatedCost || null,
        estimated_timeline: assessment.estimatedTimeline || null,
        required_technologies: assessment.requiredTechnologies || [],
        required_infrastructure: assessment.requiredInfrastructure || [],
        major_risks: assessment.majorRisks || [],
        implementation_requirements: assessment.implementationRequirements || [],
        recommendations: assessment.recommendations || [],
        ai_explanation: assessment.aiExplanation || '',
        model_identifier: assessment.modelIdentifier || 'Gemini-Flash',
        assessed_at: new Date().toISOString(),
      };
      const { data, error } = await supabase.from('idea_ai_assessments').upsert(record).select().single();
      if (error) throw error;
      return mapAssessmentRow(data);
    }

    throw new DatabaseConnectionError();
  }

  static async getIdeaAssessment(innovationId: string): Promise<IdeaAiAssessment | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        'SELECT * FROM idea_ai_assessments WHERE innovation_id = $1 ORDER BY assessed_at DESC LIMIT 1',
        [innovationId]
      );
      if (res.rows.length === 0) return null;
      return mapAssessmentRow(res.rows[0]);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('idea_ai_assessments')
        .select('*')
        .eq('innovation_id', innovationId)
        .order('assessed_at', { ascending: false })
        .limit(1)
        .maybeSingle();
      if (error || !data) return null;
      return mapAssessmentRow(data);
    }

    return null;
  }

  // ==========================================
  // GOVERNMENT PROBLEM <-> STUDENT IDEA MATCHING
  // ==========================================
  static async saveIdeaProblemMatches(matches: IdeaProblemMatch[]): Promise<void> {
    this.checkConnected();
    if (!matches || matches.length === 0) return;
    if (activeMode === DbMode.POSTGRES && pgPool) {
      for (const m of matches) {
        await pgPool.query(
          `INSERT INTO idea_problem_matches (
            id, innovation_id, challenge_id, match_score, match_reason,
            addressed_complaint_ids, relevant_department, area, matched_at
          ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, NOW())
          ON CONFLICT (id) DO UPDATE SET
            match_score = EXCLUDED.match_score,
            match_reason = EXCLUDED.match_reason,
            addressed_complaint_ids = EXCLUDED.addressed_complaint_ids,
            relevant_department = EXCLUDED.relevant_department,
            area = EXCLUDED.area,
            matched_at = NOW()`,
          [
            m.id,
            m.innovationId,
            m.challengeId,
            m.matchScore,
            m.matchReason,
            JSON.stringify(m.addressedComplaintIds || []),
            m.relevantDepartment || null,
            m.area || null,
          ]
        );
      }
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const records = matches.map((m) => ({
        id: m.id,
        innovation_id: m.innovationId,
        challenge_id: m.challengeId,
        match_score: m.matchScore,
        match_reason: m.matchReason,
        addressed_complaint_ids: m.addressedComplaintIds || [],
        relevant_department: m.relevantDepartment || null,
        area: m.area || null,
        matched_at: new Date().toISOString(),
      }));
      await supabase.from('idea_problem_matches').upsert(records);
    }
  }

  static async getIdeaProblemMatches(innovationId: string): Promise<IdeaProblemMatch[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT m.*, c.title as challenge_title, c.category as challenge_category, c.district as challenge_district, c.status as challenge_status
         FROM idea_problem_matches m
         LEFT JOIN challenges c ON m.challenge_id = c.id
         WHERE m.innovation_id = $1
         ORDER BY m.match_score DESC`,
        [innovationId]
      );
      return res.rows.map((row) => ({
        ...mapMatchRow(row),
        challengeTitle: row.challenge_title,
        challengeCategory: row.challenge_category,
        challengeDistrict: row.challenge_district,
        challengeStatus: row.challenge_status,
      }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('idea_problem_matches')
        .select('*, challenges:challenge_id (title, category, district, status)')
        .eq('innovation_id', innovationId)
        .order('match_score', { ascending: false });
      if (error) throw error;
      return (data || []).map((row: any) => ({
        ...mapMatchRow(row),
        challengeTitle: row.challenges?.title,
        challengeCategory: row.challenges?.category,
        challengeDistrict: row.challenges?.district,
        challengeStatus: row.challenges?.status,
      }));
    }

    return [];
  }

  static async getProblemIdeaMatches(challengeId: string): Promise<IdeaProblemMatch[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT * FROM idea_problem_matches WHERE challenge_id = $1 ORDER BY match_score DESC`,
        [challengeId]
      );
      return res.rows.map(mapMatchRow);
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('idea_problem_matches')
        .select('*')
        .eq('challenge_id', challengeId)
        .order('match_score', { ascending: false });
      if (error) throw error;
      return (data || []).map(mapMatchRow);
    }

    return [];
  }

  static async getInnovationChallenges(): Promise<Problem[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT citizen_id, reported_by, raw_record
         FROM challenges
         WHERE withdrawn = false AND (is_promoted_challenge = TRUE OR severity = 'Critical' OR impact_score >= 80)
         ORDER BY impact_score DESC, created_timestamp DESC`
      );
      return res.rows.map((row) => ({
        ...(row.raw_record as Problem),
        citizenId: row.citizen_id || (row.raw_record as Problem)?.citizenId,
        reportedBy: row.reported_by || (row.raw_record as Problem)?.reportedBy,
      }));
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('challenges')
        .select('citizen_id, reported_by, raw_record')
        .eq('withdrawn', false)
        .order('created_timestamp', { ascending: false });
      if (error) throw error;
      const filtered = (data || []).filter((d: any) => {
        const raw = d.raw_record as Problem;
        return raw?.isPromotedChallenge === true || raw?.severity === 'Critical' || (raw?.impactScore || 0) >= 80;
      });
      return filtered.map((row: any) => ({
        ...(row.raw_record as Problem),
        citizenId: row.citizen_id || (row.raw_record as Problem)?.citizenId,
        reportedBy: row.reported_by || (row.raw_record as Problem)?.reportedBy,
      }));
    }

    return [];
  }

  // ==========================================
  // DEPARTMENT MANAGEMENT METHODS
  // ==========================================
  static normalizeDepartmentKey(dept: string): string {
    return normalizeDepartmentKey(dept);
  }

  static getDepartmentName(deptKeyOrName: string): string {
    const key = normalizeDepartmentKey(deptKeyOrName);
    const match = DEFAULT_DEPARTMENTS.find((d) => d.id === key);
    return match ? match.name : deptKeyOrName || 'Municipal Corporation';
  }

  static async getDepartments(): Promise<Department[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        const res = await pgPool.query(
          `SELECT d.*, 
                  (SELECT COUNT(*)::int FROM users u WHERE (u.department = d.name OR u.department_id = d.id) AND (u.account_status = 'active' OR u.account_status IS NULL)) as employee_count,
                  (SELECT COUNT(*)::int FROM challenges c WHERE (c.assigned_department = d.name OR c.authority_department = d.name OR c.department_id = d.id) AND c.withdrawn = false) as complaint_count
           FROM departments d
           ORDER BY d.name ASC`
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            id: r.id,
            name: r.name,
            code: r.code,
            description: r.description || undefined,
            status: (r.status || 'active') as 'active' | 'inactive',
            employeeCount: Number(r.employee_count || 0),
            complaintCount: Number(r.complaint_count || 0),
            createdAt: r.created_at ? new Date(r.created_at).toISOString() : undefined,
            updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
          }));
        }
      } catch (err: any) {
        console.warn('⚠️ [CIVINOVA Database] Error querying departments from Postgres:', err?.message);
      }
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        const { data, error } = await supabase.from('departments').select('*').order('name', { ascending: true });
        if (!error && data && data.length > 0) {
          const challenges = await this.getChallenges();
          return data.map((r: any) => {
            const complaintCount = challenges.filter(
              (c) => (c.assignedDepartment === r.name || c.authorityDepartment === r.name || c.departmentId === r.id) && !c.withdrawn
            ).length;
            return {
              id: r.id,
              name: r.name,
              code: r.code,
              description: r.description || undefined,
              status: (r.status || 'active') as 'active' | 'inactive',
              employeeCount: 0,
              complaintCount,
              createdAt: r.created_at ? new Date(r.created_at).toISOString() : undefined,
              updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : undefined,
            };
          });
        }
      } catch (err) {
        // Fallback to memory
      }
    }

    return memoryDepartments;
  }

  static async getDepartmentById(id: string): Promise<Department | null> {
    const list = await this.getDepartments();
    const cleanId = id.trim().toLowerCase();
    return list.find((d) => d.id.toLowerCase() === cleanId || d.code.toLowerCase() === cleanId || d.name.toLowerCase() === cleanId) || null;
  }

  static async createDepartment(dept: Partial<Department>): Promise<Department> {
    this.checkConnected();
    const id = dept.id || `dept-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;
    const code = (dept.code || dept.name || id).toUpperCase().replace(/[^A-Z0-9]/g, '_').slice(0, 20);
    const newDept: Department = {
      id,
      name: dept.name!.trim(),
      code,
      description: dept.description?.trim(),
      status: (dept.status || 'active') as 'active' | 'inactive',
      createdAt: new Date().toISOString(),
      updatedAt: new Date().toISOString(),
      employeeCount: 0,
      complaintCount: 0,
    };

    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        await pgPool.query(
          `INSERT INTO departments (id, name, code, description, status, created_at, updated_at)
           VALUES ($1, $2, $3, $4, $5, NOW(), NOW())`,
          [newDept.id, newDept.name, newDept.code, newDept.description || null, newDept.status]
        );
      } catch (err: any) {
        console.warn('Postgres department create warning:', err?.message);
      }
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        await supabase.from('departments').insert({
          id: newDept.id,
          name: newDept.name,
          code: newDept.code,
          description: newDept.description,
          status: newDept.status,
        });
      } catch {}
    }

    const existingIdx = memoryDepartments.findIndex((d) => d.id === newDept.id || d.code === newDept.code);
    if (existingIdx >= 0) {
      memoryDepartments[existingIdx] = newDept;
    } else {
      memoryDepartments.push(newDept);
    }

    return newDept;
  }

  static async updateDepartment(id: string, updates: Partial<Department>): Promise<Department | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        await pgPool.query(
          `UPDATE departments
           SET name = COALESCE($1, name),
               description = COALESCE($2, description),
               status = COALESCE($3, status),
               updated_at = NOW()
           WHERE id = $4 OR code = $4`,
          [updates.name || null, updates.description || null, updates.status || null, id]
        );
      } catch {}
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        const patch: any = { updated_at: new Date().toISOString() };
        if (updates.name) patch.name = updates.name;
        if (updates.description !== undefined) patch.description = updates.description;
        if (updates.status) patch.status = updates.status;
        await supabase.from('departments').update(patch).or(`id.eq.${id},code.eq.${id}`);
      } catch {}
    }

    const dept = memoryDepartments.find((d) => d.id === id || d.code === id);
    if (dept) {
      if (updates.name) dept.name = updates.name;
      if (updates.description !== undefined) dept.description = updates.description;
      if (updates.status) dept.status = updates.status;
      dept.updatedAt = new Date().toISOString();
      return dept;
    }

    return await this.getDepartmentById(id);
  }

  static async toggleDepartmentStatus(id: string): Promise<Department | null> {
    const current = await this.getDepartmentById(id);
    if (!current) return null;
    const newStatus = current.status === 'active' ? 'inactive' : 'active';
    return await this.updateDepartment(id, { status: newStatus });
  }

  // ==========================================
  // ADMIN USER MANAGEMENT & APPROVAL WORKFLOW
  // ==========================================
  static async getAllUsersForAdmin(filters?: {
    role?: string;
    status?: string;
    approvalStatus?: string;
    department?: string;
    search?: string;
  }): Promise<UserProfile[]> {
    this.checkConnected();
    let users: AuthUser[] = [];

    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        const res = await pgPool.query(`SELECT * FROM users ORDER BY created_at DESC`);
        users = res.rows.map((r) => mapUserRow(r));
      } catch (err: any) {
        console.warn('Error fetching all users in Postgres:', err?.message);
      }
    }

    if (users.length === 0 && activeMode === DbMode.SUPABASE && supabase) {
      try {
        const { data, error } = await supabase.from('users').select('*').order('created_at', { ascending: false });
        if (!error && data) {
          users = data.map((r: any) => mapUserRow(r));
        }
      } catch {}
    }

    let filtered = users;
    if (filters?.role && filters.role !== 'all') {
      filtered = filtered.filter((u) => {
        if (filters.role === 'government_employee' || filters.role === 'government') {
          return u.role === 'government' || u.role === 'government_employee';
        }
        return u.role === filters.role;
      });
    }

    if (filters?.approvalStatus && filters.approvalStatus !== 'all') {
      filtered = filtered.filter((u) => u.approvalStatus === filters.approvalStatus);
    }

    if (filters?.status && filters.status !== 'all') {
      filtered = filtered.filter((u) => (u.accountStatus || 'active') === filters.status);
    }

    if (filters?.department && filters.department !== 'all') {
      filtered = filtered.filter((u) => (u.department || '').toLowerCase().includes(filters.department!.toLowerCase()));
    }

    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      filtered = filtered.filter(
        (u) =>
          (u.name && u.name.toLowerCase().includes(q)) ||
          (u.fullName && u.fullName.toLowerCase().includes(q)) ||
          (u.email && u.email.toLowerCase().includes(q)) ||
          (u.emailOrPhone && u.emailOrPhone.toLowerCase().includes(q)) ||
          (u.employeeId && u.employeeId.toLowerCase().includes(q)) ||
          (u.department && u.department.toLowerCase().includes(q)) ||
          (u.organization && u.organization.toLowerCase().includes(q))
      );
    }

    return filtered as UserProfile[];
  }

  static async approveUser(userId: string, adminId: string): Promise<UserProfile | null> {
    this.checkConnected();
    const adminUser = await this.findUserById(adminId);
    const adminName = adminUser?.fullName || adminUser?.name || 'CiviNova Administrator';
    const approvedAt = new Date().toISOString();

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `UPDATE users
         SET approval_status = 'APPROVED',
             account_status = 'active',
             scientist_verification_status = 'VERIFIED',
             approved_by = $1,
             approved_at = NOW(),
             updated_at = NOW()
         WHERE id = $2`,
        [adminName, userId]
      );
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      await supabase
        .from('users')
        .update({
          approval_status: 'APPROVED',
          account_status: 'active',
          scientist_verification_status: 'VERIFIED',
          approved_by: adminName,
          approved_at: approvedAt,
          updated_at: approvedAt,
        })
        .eq('id', userId);
    }

    const updated = await this.findUserById(userId);

    if (updated) {
      await this.addNotification({
        id: `notif-appr-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
        title: '✅ Account Approved',
        message: 'Your CiviNova account has been approved by the administrator. You now have full access to your department dashboard.',
        timestamp: 'Just now',
        read: false,
        type: 'success',
        targetRole: updated.role,
      }).catch(() => {});

      await this.createAuditLog({
        userId: adminId,
        userName: adminName,
        userRole: adminUser?.role || 'admin',
        action: 'USER_APPROVED',
        targetType: 'user',
        targetId: userId,
        details: { targetRole: updated.role, targetName: updated.fullName || updated.name, department: updated.department },
      }).catch(() => {});
    }

    return updated as UserProfile | null;
  }

  static async rejectUser(userId: string, adminId: string, reason?: string): Promise<UserProfile | null> {
    this.checkConnected();
    const adminUser = await this.findUserById(adminId);
    const adminName = adminUser?.fullName || adminUser?.name || 'CiviNova Administrator';
    const rejectionReason = reason || 'Account registration criteria not met.';

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `UPDATE users
         SET approval_status = 'REJECTED',
             account_status = 'deactivated',
             scientist_verification_status = 'REJECTED',
             rejection_reason = $1,
             approved_by = $2,
             updated_at = NOW()
         WHERE id = $3`,
        [rejectionReason, adminName, userId]
      );
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      await supabase
        .from('users')
        .update({
          approval_status: 'REJECTED',
          account_status: 'deactivated',
          scientist_verification_status: 'REJECTED',
          rejection_reason: rejectionReason,
          approved_by: adminName,
          updated_at: new Date().toISOString(),
        })
        .eq('id', userId);
    }

    const updated = await this.findUserById(userId);

    if (updated) {
      await this.createAuditLog({
        userId: adminId,
        userName: adminName,
        userRole: adminUser?.role || 'admin',
        action: 'USER_REJECTED',
        targetType: 'user',
        targetId: userId,
        details: { targetRole: updated.role, targetName: updated.fullName || updated.name, reason: rejectionReason },
      }).catch(() => {});
    }

    return updated as UserProfile | null;
  }

  static async toggleUserAccountStatus(userId: string): Promise<UserProfile | null> {
    const user = await this.findUserById(userId);
    if (!user) return null;
    const newStatus = (user.accountStatus || 'active') === 'active' ? 'deactivated' : 'active';

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `UPDATE users SET account_status = $1, updated_at = NOW() WHERE id = $2`,
        [newStatus, userId]
      );
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      await supabase
        .from('users')
        .update({ account_status: newStatus, updated_at: new Date().toISOString() })
        .eq('id', userId);
    }

    return (await this.findUserById(userId)) as UserProfile | null;
  }

  // ==========================================
  // AUDIT LOGS METHODS
  // ==========================================
  static async createAuditLog(log: Omit<AuditLog, 'id' | 'createdAt'> & { id?: string; createdAt?: string }): Promise<AuditLog> {
    const entry: AuditLog = {
      id: log.id || `audit-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      userId: log.userId,
      userName: log.userName || 'System',
      userRole: log.userRole || 'admin',
      action: log.action,
      targetType: log.targetType || 'system',
      targetId: log.targetId || undefined,
      details: log.details || {},
      ipAddress: log.ipAddress || '127.0.0.1',
      createdAt: log.createdAt || new Date().toISOString(),
    };

    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        await pgPool.query(
          `INSERT INTO audit_logs (id, user_id, user_name, user_role, action, target_type, target_id, details, ip_address, created_at)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, NOW())`,
          [entry.id, entry.userId, entry.userName || null, entry.userRole || null, entry.action, entry.targetType || null, entry.targetId || null, JSON.stringify(entry.details || {}), entry.ipAddress || null]
        );
      } catch (err: any) {
        console.warn('Postgres audit_logs insert warning:', err?.message);
      }
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        await supabase.from('audit_logs').insert({
          id: entry.id,
          user_id: entry.userId,
          user_name: entry.userName,
          user_role: entry.userRole,
          action: entry.action,
          target_type: entry.targetType,
          target_id: entry.targetId,
          details: entry.details,
          ip_address: entry.ipAddress,
        });
      } catch {}
    }

    memoryAuditLogs.unshift(entry);
    if (memoryAuditLogs.length > 500) memoryAuditLogs.pop();

    return entry;
  }

  static async getAuditLogs(filters?: { action?: string; userId?: string; limit?: number }): Promise<AuditLog[]> {
    this.checkConnected();
    let logs: AuditLog[] = [];

    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        const res = await pgPool.query(`SELECT * FROM audit_logs ORDER BY created_at DESC LIMIT $1`, [filters?.limit || 100]);
        if (res.rows.length > 0) {
          logs = res.rows.map((r) => ({
            id: r.id,
            userId: r.user_id,
            userName: r.user_name || undefined,
            userRole: r.user_role || undefined,
            action: r.action,
            targetType: r.target_type || undefined,
            targetId: r.target_id || undefined,
            details: typeof r.details === 'string' ? JSON.parse(r.details) : r.details,
            ipAddress: r.ip_address || undefined,
            createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
          }));
        }
      } catch {}
    }

    if (logs.length === 0 && activeMode === DbMode.SUPABASE && supabase) {
      try {
        const { data, error } = await supabase.from('audit_logs').select('*').order('created_at', { ascending: false }).limit(filters?.limit || 100);
        if (!error && data && data.length > 0) {
          logs = data.map((r: any) => ({
            id: r.id,
            userId: r.user_id,
            userName: r.user_name,
            userRole: r.user_role,
            action: r.action,
            targetType: r.target_type,
            targetId: r.target_id,
            details: r.details,
            ipAddress: r.ip_address,
            createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
          }));
        }
      } catch {}
    }

    if (logs.length === 0) {
      logs = memoryAuditLogs;
    }

    if (filters?.action) {
      logs = logs.filter((l) => l.action.toLowerCase() === filters.action!.toLowerCase());
    }
    if (filters?.userId) {
      logs = logs.filter((l) => l.userId === filters.userId);
    }

    return logs;
  }

  // ==========================================
  // GEO-TAGGED CAMERA MEDIA METHODS
  // ==========================================
  static async saveGeoCameraMedia(media: Omit<GeoCameraMedia, 'id'> & { id?: string }): Promise<GeoCameraMedia> {
    const item: GeoCameraMedia = {
      id: media.id || `geomedia-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      complaintId: media.complaintId,
      imageUrl: media.imageUrl,
      latitude: Number(media.latitude),
      longitude: Number(media.longitude),
      accuracy: media.accuracy !== undefined ? Number(media.accuracy) : undefined,
      address: media.address,
      capturedAt: media.capturedAt || new Date().toISOString(),
      cameraSource: media.cameraSource || 'CiviNova Geo Camera',
      uploadedBy: media.uploadedBy,
      metadata: media.metadata || {},
    };

    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        await pgPool.query(
          `INSERT INTO complaint_media (id, complaint_id, uploaded_by, image_url, latitude, longitude, accuracy, address, captured_at, camera_source, metadata)
           VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
          [item.id, item.complaintId || 'standalone', item.uploadedBy || null, item.imageUrl, item.latitude, item.longitude, item.accuracy || null, item.address || null, item.capturedAt, item.cameraSource || null, JSON.stringify(item.metadata || {})]
        );
      } catch (err: any) {
        console.warn('Postgres complaint_media insert warning:', err?.message);
      }
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        await supabase.from('complaint_media').insert({
          id: item.id,
          complaint_id: item.complaintId || 'standalone',
          uploaded_by: item.uploadedBy,
          image_url: item.imageUrl,
          latitude: item.latitude,
          longitude: item.longitude,
          accuracy: item.accuracy,
          address: item.address,
          captured_at: item.capturedAt,
          camera_source: item.cameraSource,
          metadata: item.metadata,
        });
      } catch {}
    }

    memoryGeoMedia.unshift(item);
    return item;
  }

  static async getComplaintGeoMedia(complaintId: string): Promise<GeoCameraMedia[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        const res = await pgPool.query(`SELECT * FROM complaint_media WHERE complaint_id = $1 ORDER BY captured_at DESC`, [complaintId]);
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            id: r.id,
            complaintId: r.complaint_id,
            imageUrl: r.image_url,
            latitude: Number(r.latitude),
            longitude: Number(r.longitude),
            accuracy: r.accuracy ? Number(r.accuracy) : undefined,
            address: r.address || undefined,
            capturedAt: r.captured_at ? new Date(r.captured_at).toISOString() : new Date().toISOString(),
            cameraSource: r.camera_source || undefined,
            uploadedBy: r.uploaded_by || undefined,
            metadata: typeof r.metadata === 'string' ? JSON.parse(r.metadata) : (r.metadata || {}),
          }));
        }
      } catch {}
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        const { data, error } = await supabase.from('complaint_media').select('*').eq('complaint_id', complaintId).order('captured_at', { ascending: false });
        if (!error && data && data.length > 0) {
          return data.map((r: any) => ({
            id: r.id,
            complaintId: r.complaint_id,
            imageUrl: r.image_url,
            latitude: Number(r.latitude),
            longitude: Number(r.longitude),
            accuracy: r.accuracy ? Number(r.accuracy) : undefined,
            address: r.address || undefined,
            capturedAt: r.captured_at ? new Date(r.captured_at).toISOString() : new Date().toISOString(),
            cameraSource: r.camera_source || undefined,
            uploadedBy: r.uploaded_by || undefined,
            metadata: r.metadata || {},
          }));
        }
      } catch {}
    }

    return memoryGeoMedia.filter((m) => m.complaintId === complaintId);
  }

  static async getAllGeoMedia(limit = 100): Promise<GeoCameraMedia[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        const res = await pgPool.query(`SELECT * FROM complaint_media ORDER BY captured_at DESC LIMIT $1`, [limit]);
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            id: r.id,
            complaintId: r.complaint_id,
            imageUrl: r.image_url,
            latitude: Number(r.latitude),
            longitude: Number(r.longitude),
            accuracy: r.accuracy ? Number(r.accuracy) : undefined,
            address: r.address || undefined,
            capturedAt: r.captured_at ? new Date(r.captured_at).toISOString() : new Date().toISOString(),
            cameraSource: r.camera_source || undefined,
            uploadedBy: r.uploaded_by || undefined,
            metadata: typeof r.metadata === 'string' ? JSON.parse(r.metadata) : (r.metadata || {}),
          }));
        }
      } catch {}
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        const { data, error } = await supabase.from('complaint_media').select('*').order('captured_at', { ascending: false }).limit(limit);
        if (!error && data && data.length > 0) {
          return data.map((r: any) => ({
            id: r.id,
            complaintId: r.complaint_id,
            imageUrl: r.image_url,
            latitude: Number(r.latitude),
            longitude: Number(r.longitude),
            accuracy: r.accuracy ? Number(r.accuracy) : undefined,
            address: r.address || undefined,
            capturedAt: r.captured_at ? new Date(r.captured_at).toISOString() : new Date().toISOString(),
            cameraSource: r.camera_source || undefined,
            uploadedBy: r.uploaded_by || undefined,
            metadata: r.metadata || {},
          }));
        }
      } catch {}
    }

    if (memoryGeoMedia.length > 0) return memoryGeoMedia.slice(0, limit);

    const challenges = await this.getChallenges();
    const derived: GeoCameraMedia[] = [];
    for (const c of challenges) {
      if ((c.coordinates?.lat || c.latitude) && c.evidencePhotos && c.evidencePhotos.length > 0) {
        derived.push({
          id: `media-${c.id}`,
          complaintId: c.id,
          imageUrl: c.evidencePhotos[0],
          latitude: c.coordinates?.lat || c.latitude || 23.3441,
          longitude: c.coordinates?.lng || c.longitude || 85.3096,
          accuracy: 5.0,
          address: c.location || `${c.village || 'Ranchi'}, ${c.district || 'Jharkhand'}`,
          capturedAt: c.reportedAt ? new Date(c.reportedAt).toISOString() : new Date().toISOString(),
          cameraSource: 'CiviNova Geo Camera',
          uploadedBy: c.reportedBy || 'Citizen Reporter',
        });
      }
    }
    return derived.slice(0, limit);
  }

  // ==========================================
  // GEO-JURISDICTION EMPLOYEE MATCHING & ASSIGNMENT
  // ==========================================
  static async findEligibleEmployees(
    departmentId: string,
    locationStr = '',
    zoneId = '',
    areaId = '',
    coordinates?: { lat: number; lng: number }
  ): Promise<AuthUser[]> {
    this.checkConnected();
    const allUsers = await this.getAllUsersForAdmin();
    const targetDeptKey = normalizeDepartmentKey(departmentId);

    const eligible = allUsers.filter((u) => {
      // Must be government employee role, approved, and active
      if (u.role !== 'government_employee' && u.role !== 'government') return false;
      if (u.approvalStatus !== 'APPROVED') return false;
      if (u.accountStatus && u.accountStatus !== 'active') return false;

      // Department matching
      const userDeptKey = normalizeDepartmentKey(u.departmentId || u.department || '');
      if (userDeptKey !== targetDeptKey) return false;

      // Jurisdiction matching
      const { matches } = matchJurisdiction(u, locationStr, zoneId, areaId, coordinates);
      return matches;
    });

    const targetCoords = coordinates || resolveCoordinates(areaId) || resolveCoordinates(locationStr);

    // Rank candidate employees by matching score DESC, then lowest workload ASC, then closest distance ASC
    eligible.sort((a, b) => {
      const scoreA = matchJurisdiction(a, locationStr, zoneId, areaId, targetCoords || undefined).score;
      const scoreB = matchJurisdiction(b, locationStr, zoneId, areaId, targetCoords || undefined).score;
      if (scoreA !== scoreB) return scoreB - scoreA;

      const workloadA = a.activeComplaintWorkload || a.pendingComplaints || 0;
      const workloadB = b.activeComplaintWorkload || b.pendingComplaints || 0;
      if (workloadA !== workloadB) return workloadA - workloadB;

      // Distance Tie-Breaker: Prefer geographically closer officer if coordinates are available
      if (targetCoords) {
        const getOfficerMinDistance = (u: AuthUser): number => {
          const uAreas = Array.isArray(u.jurisdiction) && u.jurisdiction.length > 0
            ? u.jurisdiction
            : (u.areaId ? [u.areaId] : (u.district ? [u.district] : []));
          let minDist = 99999999;
          for (const aName of uAreas) {
            const aCoord = resolveCoordinates(aName);
            if (aCoord) {
              const d = haversineDistanceMeters(targetCoords.lat, targetCoords.lng, aCoord.lat, aCoord.lng);
              if (d < minDist) minDist = d;
            }
          }
          return minDist;
        };

        const distA = getOfficerMinDistance(a);
        const distB = getOfficerMinDistance(b);
        if (distA !== distB) return distA - distB;
      }

      return 0;
    });

    return eligible;
  }

  static async assignComplaintToOfficer(complaint: Problem): Promise<{
    assignedEmployeeId?: string;
    assignedEmployeeName?: string;
    assignmentStatus: 'ASSIGNED' | 'PENDING_ASSIGNMENT';
    assignmentReason: string;
  }> {
    const dept = complaint.departmentId || complaint.assignedDepartment || complaint.authorityDepartment || complaint.category || '';
    const loc = complaint.location || complaint.address || `${complaint.village || ''}, ${complaint.district || ''}`;
    const zone = complaint.zoneId || '';
    const area = complaint.areaId || complaint.village || '';
    const coords = complaint.coordinates || resolveCoordinates(area) || resolveCoordinates(loc);

    const eligible = await this.findEligibleEmployees(dept, loc, zone, area, coords || undefined);

    if (eligible.length === 0) {
      return {
        assignedEmployeeId: undefined,
        assignedEmployeeName: undefined,
        assignmentStatus: 'PENDING_ASSIGNMENT',
        assignmentReason: `No approved ${normalizeDepartmentKey(dept)} officer found covering "${area || loc}". Routed safely to Department Queue.`,
      };
    }

    // Select top matching officer with lowest active workload and closest distance
    const bestOfficer = eligible[0];

    // Increment officer workload in database
    await this.incrementOfficerWorkload(bestOfficer.id);

    return {
      assignedEmployeeId: bestOfficer.id,
      assignedEmployeeName: bestOfficer.fullName || bestOfficer.name,
      assignmentStatus: 'ASSIGNED',
      assignmentReason: `Auto-assigned to jurisdiction officer ${bestOfficer.fullName || bestOfficer.name} (${bestOfficer.designation || 'Field Officer'}). Active Workload: ${bestOfficer.activeComplaintWorkload || 0}.`,
    };
  }

  static async incrementOfficerWorkload(officerId: string): Promise<void> {
    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        await pgPool.query(
          `UPDATE users SET
             active_complaint_workload = COALESCE(active_complaint_workload, 0) + 1,
             total_assigned_complaints = COALESCE(total_assigned_complaints, 0) + 1
           WHERE id = $1`,
          [officerId]
        );
      } catch {}
    } else if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        const { data } = await supabase.from('users').select('active_complaint_workload, total_assigned_complaints').eq('id', officerId).single();
        if (data) {
          await supabase
            .from('users')
            .update({
              active_complaint_workload: (data.active_complaint_workload || 0) + 1,
              total_assigned_complaints: (data.total_assigned_complaints || 0) + 1,
            })
            .eq('id', officerId);
        }
      } catch {}
    }
  }

  static async decrementOfficerWorkload(officerId: string): Promise<void> {
    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        await pgPool.query(
          `UPDATE users SET
             active_complaint_workload = GREATEST(0, COALESCE(active_complaint_workload, 1) - 1),
             resolved_complaints = COALESCE(resolved_complaints, 0) + 1
           WHERE id = $1`,
          [officerId]
        );
      } catch {}
    } else if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        const { data } = await supabase.from('users').select('active_complaint_workload, resolved_complaints').eq('id', officerId).single();
        if (data) {
          await supabase
            .from('users')
            .update({
              active_complaint_workload: Math.max(0, (data.active_complaint_workload || 1) - 1),
              resolved_complaints: (data.resolved_complaints || 0) + 1,
            })
            .eq('id', officerId);
        }
      } catch {}
    }
  }

  // ==========================================
  // RECURRING PROBLEM DETECTION & COLLABORATION
  // ==========================================

  static async detectRecurringProblems(
    departmentId: string,
    areaId?: string,
    location?: string,
    coordinates?: { lat: number; lng: number },
    withinDays = 60
  ): Promise<{
    isRecurring: boolean;
    count: number;
    reason?: string;
  }> {
    const all = await this.getChallenges();
    const deptKey = normalizeDepartmentKey(departmentId);
    const cutoffTime = Date.now() - withinDays * 24 * 3600 * 1000;
    const normArea = (areaId || location || '').toLowerCase().trim();

    let matchingCount = 0;
    for (const c of all) {
      if (c.withdrawn) continue;
      const cTime = c.reportedAt ? new Date(c.reportedAt).getTime() : (c.createdTimestamp ? new Date(c.createdTimestamp).getTime() : 0);
      if (cTime && cTime < cutoffTime) continue;

      const cDept = normalizeDepartmentKey(c.departmentId || c.assignedDepartment || c.category || '');
      if (cDept !== deptKey) continue;

      // Check area string match
      const cArea = (c.areaId || c.village || c.location || '').toLowerCase().trim();
      const areaMatches = normArea && cArea && (normArea === cArea || normArea.includes(cArea) || cArea.includes(normArea));

      // Check coordinate distance match <= 1500m
      let coordMatches = false;
      if (coordinates?.lat && coordinates?.lng && c.coordinates?.lat && c.coordinates?.lng) {
        const dist = haversineDistanceMeters(coordinates.lat, coordinates.lng, c.coordinates.lat, c.coordinates.lng);
        if (dist <= 1500) coordMatches = true;
      }

      if (areaMatches || coordMatches) {
        matchingCount++;
      }
    }

    const isRecurring = matchingCount >= 3;
    return {
      isRecurring,
      count: matchingCount,
      reason: isRecurring
        ? `Recurring infrastructure bottleneck detected in ${areaId || location || 'this area'} (${matchingCount} reports within ${withinDays} days). Recommended for University R&D and Expert Lab collaboration.`
        : undefined,
    };
  }

  // ==========================================
  // RESOLUTION PROOF & CITIZEN VERIFICATION
  // ==========================================

  static async submitComplaintResolution(
    complaintId: string,
    payload: {
      photoUrl?: string;
      resolutionPhotos?: string[];
      notes: string;
      location?: string;
      coordinates?: { lat: number; lng: number };
      timestamp?: string;
    },
    officer: AuthUser
  ): Promise<Problem | null> {
    const challenge = await this.getChallengeById(complaintId);
    if (!challenge) return null;

    const nowIso = new Date().toISOString();
    const photos = payload.resolutionPhotos && payload.resolutionPhotos.length > 0
      ? payload.resolutionPhotos
      : (payload.photoUrl ? [payload.photoUrl] : []);

    challenge.resolutionPhotos = [
      ...(challenge.resolutionPhotos || []),
      ...photos.map((p) => typeof p === 'string' ? { url: p, uploadedBy: officer.name, uploadedAt: nowIso, notes: payload.notes } : p),
    ];
    challenge.resolutionNotes = payload.notes || 'Resolution completed by department officer.';
    challenge.resolutionLocation = payload.location || challenge.location;
    challenge.resolutionCoordinates = payload.coordinates || challenge.coordinates;
    challenge.resolutionTimestamp = payload.timestamp || nowIso;
    challenge.resolutionSubmittedAt = nowIso;
    challenge.resolutionSubmittedBy = `${officer.fullName || officer.name} (${officer.designation || officer.department || 'Field Officer'})`;
    challenge.status = 'Resolution Submitted' as any;
    challenge.authorityStatus = 'Resolution Submitted' as any;
    challenge.slaStatus = calculateSlaStatus(challenge.slaDeadline, 'Resolution Submitted', nowIso);

    challenge.timelineUpdates = challenge.timelineUpdates || [];
    challenge.timelineUpdates.push({
      stage: 'Resolution Submitted',
      date: nowIso.split('T')[0],
      actor: officer.name,
      notes: `Resolution work completed with after-repair evidence uploaded. Notes: ${payload.notes}. Awaiting citizen verification.`,
    });

    await this.updateChallenge(challenge);

    // Decrement officer active complaint workload
    if (officer.id) {
      await this.decrementOfficerWorkload(officer.id);
    }

    await this.createAuditLog({
      userId: officer.id,
      userName: officer.fullName || officer.name,
      userRole: officer.role,
      action: 'RESOLUTION_SUBMITTED',
      targetType: 'challenge',
      targetId: complaintId,
      details: {
        complaintId,
        department: challenge.departmentId || challenge.assignedDepartment,
        resolutionPhotosCount: photos.length,
        notes: payload.notes,
        coordinates: payload.coordinates,
      },
      ipAddress: '127.0.0.1',
    });

    return challenge;
  }

  static async verifyComplaintResolution(
    complaintId: string,
    action: 'CONFIRM' | 'REOPEN',
    feedback: string,
    citizen: AuthUser
  ): Promise<{ challenge: Problem; reopened: boolean }> {
    const challenge = await this.getChallengeById(complaintId);
    if (!challenge) throw new Error('Complaint not found');

    const nowIso = new Date().toISOString();
    challenge.timelineUpdates = challenge.timelineUpdates || [];

    if (action === 'CONFIRM') {
      challenge.status = 'Impact Measured';
      challenge.authorityStatus = 'Verified';
      challenge.lifecycleStage = 'Impact Measured';
      challenge.citizenVerifiedAt = nowIso;
      challenge.slaStatus = 'COMPLETED';

      challenge.timelineUpdates.push({
        stage: 'Impact Measured',
        date: nowIso.split('T')[0],
        actor: citizen.name || 'Citizen Reporter',
        notes: `Citizen verified problem resolution: ${feedback || 'Confirmed fully resolved on ground.'}`,
      });

      await this.updateChallenge(challenge);

      await this.createAuditLog({
        userId: citizen.id,
        userName: citizen.name,
        userRole: citizen.role,
        action: 'CITIZEN_RESOLUTION_CONFIRMED',
        targetType: 'challenge',
        targetId: complaintId,
        details: { complaintId, feedback },
        ipAddress: '127.0.0.1',
      });

      return { challenge, reopened: false };
    } else {
      // Reopen with abuse guard
      const currentReopens = challenge.reopenCount || 0;
      if (currentReopens >= 3) {
        throw new Error('Maximum of 3 resolution reopen requests reached for this complaint. Please escalate to Administrative Supervisor.');
      }

      challenge.reopenCount = currentReopens + 1;
      challenge.status = 'Reopened' as any;
      challenge.authorityStatus = 'Work In Progress';
      challenge.assignmentStatus = 'ASSIGNED';

      // If reopened multiple times, automatically escalate to supervisor
      if (challenge.reopenCount >= 2) {
        challenge.isEscalated = true;
        challenge.escalationLevel = (challenge.escalationLevel || 0) + 1;
        challenge.escalatedAt = nowIso;
        challenge.escalatedBy = 'System Escalation Engine (Repeated Reopen)';
        challenge.escalationReason = `Complaint reopened ${challenge.reopenCount} times by citizen reporter: "${feedback}". Escalated to Department Supervisor for urgent inspection.`;
      }

      challenge.timelineUpdates.push({
        stage: 'Reopened',
        date: nowIso.split('T')[0],
        actor: citizen.name || 'Citizen Reporter',
        notes: `Citizen reported issue still persists (Reopen #${challenge.reopenCount}): ${feedback || 'Work incomplete.'}`,
      });

      await this.updateChallenge(challenge);

      // Increment officer workload back
      if (challenge.assignedEmployeeId) {
        await this.incrementOfficerWorkload(challenge.assignedEmployeeId);
      }

      await this.createAuditLog({
        userId: citizen.id,
        userName: citizen.name,
        userRole: citizen.role,
        action: 'COMPLAINT_REOPENED',
        targetType: 'challenge',
        targetId: complaintId,
        details: { complaintId, reopenCount: challenge.reopenCount, feedback, isEscalated: challenge.isEscalated },
        ipAddress: '127.0.0.1',
      });

      return { challenge, reopened: true };
    }
  }

  static async escalateComplaint(
    complaintId: string,
    reason: string,
    actor: AuthUser
  ): Promise<Problem | null> {
    const challenge = await this.getChallengeById(complaintId);
    if (!challenge) return null;

    const nowIso = new Date().toISOString();
    challenge.isEscalated = true;
    challenge.escalationLevel = (challenge.escalationLevel || 0) + 1;
    challenge.escalatedAt = nowIso;
    challenge.escalatedBy = `${actor.fullName || actor.name} (${actor.role})`;
    challenge.escalationReason = reason;
    challenge.status = 'Escalated' as any;

    challenge.escalationHistory = challenge.escalationHistory || [];
    challenge.escalationHistory.push({
      id: `esc_${Date.now()}_${Math.random().toString(36).slice(2, 6)}`,
      fromLevel: challenge.currentAuthorityLevel || 'local',
      toLevel: (challenge.escalationLevel >= 2 ? 'district' : 'subdivision') as any,
      fromAuthority: challenge.assignedAuthority || 'Field Authority',
      toAuthority: 'Department Supervisor & Administration',
      reason,
      escalatedAt: nowIso,
      actor: actor.name,
    });

    challenge.timelineUpdates = challenge.timelineUpdates || [];
    challenge.timelineUpdates.push({
      stage: 'Escalated',
      date: nowIso.split('T')[0],
      actor: actor.name,
      notes: `Complaint escalated to supervisor: ${reason}`,
    });

    await this.updateChallenge(challenge);

    await this.createAuditLog({
      userId: actor.id,
      userName: actor.fullName || actor.name,
      userRole: actor.role,
      action: 'COMPLAINT_ESCALATED',
      targetType: 'challenge',
      targetId: complaintId,
      details: { complaintId, reason, escalationLevel: challenge.escalationLevel },
      ipAddress: '127.0.0.1',
    });

    return challenge;
  }

  // ==========================================
  // MULTI-DEPARTMENT COMPLAINT TASKS
  // ==========================================

  static async createComplaintTasks(
    complaintId: string,
    tasks: Partial<ComplaintTask>[],
    locationStr = '',
    zoneId = '',
    areaId = ''
  ): Promise<ComplaintTask[]> {
    this.checkConnected();
    const createdTasks: ComplaintTask[] = [];

    for (let i = 0; i < tasks.length; i++) {
      const t = tasks[i];
      const taskId = t.id || `task-${complaintId}-${i + 1}-${Math.random().toString(36).slice(2, 6)}`;
      const deptId = t.departmentId || 'MUNICIPAL';
      const deptName = t.departmentName || deptId;

      // Run area-based assignment for this sub-task
      const eligible = await this.findEligibleEmployees(deptId, locationStr, zoneId, areaId);
      let assignedEmpId: string | undefined = undefined;
      let assignedEmpName: string | undefined = undefined;
      let status: any = 'PENDING_ASSIGNMENT';

      if (eligible.length > 0) {
        const best = eligible[0];
        assignedEmpId = best.id;
        assignedEmpName = best.fullName || best.name;
        status = 'ASSIGNED';
      }

      const newTask: ComplaintTask = {
        id: taskId,
        complaintId,
        departmentId: deptId,
        departmentName: deptName,
        category: t.category,
        subcategory: t.subcategory,
        title: t.title || 'Department Sub-Task',
        description: t.description || '',
        priority: (t.priority || 'High') as Priority,
        status,
        assignedEmployeeId: assignedEmpId,
        assignedEmployeeName: assignedEmpName,
        assignedAt: assignedEmpId ? new Date().toISOString() : undefined,
        createdAt: new Date().toISOString(),
        updatedAt: new Date().toISOString(),
      };

      if (activeMode === DbMode.POSTGRES && pgPool) {
        try {
          await pgPool.query(
            `INSERT INTO complaint_tasks (
               id, complaint_id, department_id, department_name, category, subcategory,
               title, description, priority, status, assigned_employee_id, assigned_employee_name,
               assigned_at, created_at, updated_at
             ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, NOW(), NOW())
             ON CONFLICT (id) DO UPDATE SET
               status = EXCLUDED.status,
               updated_at = NOW()`,
            [
              newTask.id,
              newTask.complaintId,
              newTask.departmentId,
              newTask.departmentName,
              newTask.category || null,
              newTask.subcategory || null,
              newTask.title,
              newTask.description || null,
              newTask.priority,
              newTask.status,
              newTask.assignedEmployeeId || null,
              newTask.assignedEmployeeName || null,
              newTask.assignedAt ? new Date(newTask.assignedAt) : null,
            ]
          );
        } catch (err) {
          console.error('[Database] Failed to insert complaint_task into postgres:', err);
        }
      }

      memoryComplaintTasks.push(newTask);
      createdTasks.push(newTask);
    }

    return createdTasks;
  }

  static async getComplaintTasks(complaintId: string): Promise<ComplaintTask[]> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        const res = await pgPool.query(
          `SELECT * FROM complaint_tasks WHERE complaint_id = $1 ORDER BY created_at ASC`,
          [complaintId]
        );
        if (res.rows.length > 0) {
          return res.rows.map((r) => ({
            id: r.id,
            complaintId: r.complaint_id,
            departmentId: r.department_id,
            departmentName: r.department_name,
            category: r.category || undefined,
            subcategory: r.subcategory || undefined,
            title: r.title,
            description: r.description || undefined,
            priority: r.priority || 'High',
            status: r.status || 'PENDING_ASSIGNMENT',
            assignedEmployeeId: r.assigned_employee_id || undefined,
            assignedEmployeeName: r.assigned_employee_name || undefined,
            assignedAt: r.assigned_at ? new Date(r.assigned_at).toISOString() : undefined,
            resolutionNotes: r.resolution_notes || undefined,
            createdAt: r.created_at ? new Date(r.created_at).toISOString() : new Date().toISOString(),
            updatedAt: r.updated_at ? new Date(r.updated_at).toISOString() : new Date().toISOString(),
          }));
        }
      } catch {}
    }

    return memoryComplaintTasks.filter((t) => t.complaintId === complaintId);
  }

  static async updateComplaintTaskStatus(
    taskId: string,
    status: string,
    notes?: string,
    officer?: { id?: string; name?: string }
  ): Promise<ComplaintTask | null> {
    this.checkConnected();
    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        const res = await pgPool.query(
          `UPDATE complaint_tasks SET
             status = $1,
             resolution_notes = COALESCE($2, resolution_notes),
             assigned_employee_id = COALESCE($3, assigned_employee_id),
             assigned_employee_name = COALESCE($4, assigned_employee_name),
             updated_at = NOW()
           WHERE id = $5
           RETURNING *`,
          [status, notes || null, officer?.id || null, officer?.name || null, taskId]
        );
        if (res.rows.length > 0) {
          const r = res.rows[0];
          return {
            id: r.id,
            complaintId: r.complaint_id,
            departmentId: r.department_id,
            departmentName: r.department_name,
            category: r.category,
            subcategory: r.subcategory,
            title: r.title,
            description: r.description,
            priority: r.priority,
            status: r.status,
            assignedEmployeeId: r.assigned_employee_id,
            assignedEmployeeName: r.assigned_employee_name,
            assignedAt: r.assigned_at ? new Date(r.assigned_at).toISOString() : undefined,
            resolutionNotes: r.resolution_notes,
            createdAt: new Date(r.created_at).toISOString(),
            updatedAt: new Date(r.updated_at).toISOString(),
          };
        }
      } catch {}
    }

    const idx = memoryComplaintTasks.findIndex((t) => t.id === taskId);
    if (idx !== -1) {
      memoryComplaintTasks[idx].status = status as any;
      if (notes) memoryComplaintTasks[idx].resolutionNotes = notes;
      if (officer?.id) memoryComplaintTasks[idx].assignedEmployeeId = officer.id;
      if (officer?.name) memoryComplaintTasks[idx].assignedEmployeeName = officer.name;
      memoryComplaintTasks[idx].updatedAt = new Date().toISOString();
      return memoryComplaintTasks[idx];
    }
    return null;
  }

  static async updateUserJurisdiction(
    userId: string,
    data: {
      departmentId?: string;
      department?: string;
      zoneId?: string;
      areaId?: string;
      jurisdiction?: string[];
    }
  ): Promise<AuthUser | null> {
    this.checkConnected();
    const jurisdictionJson = JSON.stringify(data.jurisdiction || []);

    if (activeMode === DbMode.POSTGRES && pgPool) {
      try {
        const res = await pgPool.query(
          `UPDATE users SET
             department_id = COALESCE($1, department_id),
             department = COALESCE($2, department),
             zone_id = COALESCE($3, zone_id),
             area_id = COALESCE($4, area_id),
             jurisdiction = $5::jsonb
           WHERE id = $6
           RETURNING *`,
          [
            data.departmentId || null,
            data.department || null,
            data.zoneId || null,
            data.areaId || null,
            jurisdictionJson,
            userId,
          ]
        );
        if (res.rows.length > 0) {
          return mapUserRow(res.rows[0]);
        }
      } catch (err) {
        console.error('[Database] Failed to update user jurisdiction in postgres:', err);
      }
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      try {
        const { data: updated, error } = await supabase
          .from('users')
          .update({
            department_id: data.departmentId,
            department: data.department,
            zone_id: data.zoneId,
            area_id: data.areaId,
            jurisdiction: data.jurisdiction,
          })
          .eq('id', userId)
          .select()
          .single();
        if (!error && updated) {
          return mapUserRow(updated);
        }
      } catch {}
    }

    return null;
  }

  // ==========================================
  // DEPARTMENT-SPECIFIC & JURISDICTION ISOLATED COMPLAINTS
  // ==========================================
  static async getDepartmentComplaints(
    departmentNameOrId: string,
    filters?: any,
    officerProfile?: AuthUser
  ): Promise<Problem[]> {
    const all = await this.getChallenges();
    const isAllDept = !departmentNameOrId || departmentNameOrId.toUpperCase() === 'ALL';
    const targetDeptKey = isAllDept ? '' : normalizeDepartmentKey(departmentNameOrId || '');

    return all.filter((c) => {
      if (c.withdrawn) return false;

      // 1. Department match (unless 'ALL')
      if (!isAllDept) {
        const assignedDept = c.departmentId || c.assignedDepartment || c.authorityDepartment || c.category || '';
        const cDeptKey = normalizeDepartmentKey(assignedDept);
        if (cDeptKey !== targetDeptKey) return false;
      }

      // 2. Strict Jurisdiction Filtering (if officer profile is provided and not admin)
      if (officerProfile && officerProfile.role === 'government_employee') {
        if (filters?.scope === 'department_queue') {
          // In department queue: complaints awaiting assignment in this department
          const isUnassigned = !c.assignedEmployeeId || c.assignmentStatus === 'PENDING_ASSIGNMENT' || (c.status as string) === 'Pending Assignment';
          if (!isUnassigned) return false;
          // If both have zoneId, ensure zone match
          if (officerProfile.zoneId && c.zoneId && officerProfile.zoneId.toLowerCase() !== c.zoneId.toLowerCase()) {
            return false;
          }
        } else {
          const isDirectlyAssigned = c.assignedEmployeeId === officerProfile.id;
          const loc = c.location || c.address || `${c.village || ''}, ${c.district || ''}`;
          const { matches } = matchJurisdiction(officerProfile, loc, c.zoneId, c.areaId);
          const isDeptQueueInJurisdiction = (!c.assignedEmployeeId || c.assignmentStatus === 'PENDING_ASSIGNMENT') && matches;

          // Officer can only see: their assigned complaints OR complaints in their authorized jurisdiction
          if (!isDirectlyAssigned && !matches && !isDeptQueueInJurisdiction) {
            return false;
          }
        }
      }

      // 3. User filters
      if (filters?.status && filters.status !== 'All') {
        const cStatus = c.assignmentStatus || c.authorityStatus || c.status;
        if (cStatus.toLowerCase() !== filters.status.toLowerCase()) return false;
      }
      if (filters?.priority && filters.priority !== 'All') {
        if ((c.priority || c.severity || 'Medium').toLowerCase() !== filters.priority.toLowerCase()) return false;
      }
      if (filters?.district && filters.district !== 'All') {
        if ((c.assignedDistrict || c.district || '').toLowerCase() !== filters.district.toLowerCase()) return false;
      }
      if (filters?.area && filters.area !== 'All') {
        const areaStr = (c.areaId || c.village || '').toLowerCase();
        if (!areaStr.includes(filters.area.toLowerCase())) return false;
      }
      return true;
    });
  }

  static async reassignComplaint(
    complaintId: string,
    newDepartment: string,
    assignedEmployee?: { id?: string; name?: string },
    adminName = 'Super Administrator'
  ): Promise<Problem | null> {
    const challenge = await this.getChallengeById(complaintId);
    if (!challenge) return null;

    const prevDept = challenge.assignedDepartment || challenge.authorityDepartment || 'Unassigned';
    challenge.assignedDepartment = newDepartment;
    challenge.authorityDepartment = newDepartment;
    if (assignedEmployee) {
      challenge.assignedEmployeeId = assignedEmployee.id;
      challenge.assignedEmployeeName = assignedEmployee.name;
    }

    const updateNote = `Reassigned from ${prevDept} to ${newDepartment} by ${adminName}.${assignedEmployee?.name ? ` Assigned Officer: ${assignedEmployee.name}.` : ''}`;
    challenge.timelineUpdates = challenge.timelineUpdates || [];
    challenge.timelineUpdates.push({
      stage: challenge.status,
      date: new Date().toISOString().split('T')[0],
      actor: adminName,
      notes: updateNote,
    });

    const updated = await this.saveUpdatedRecord(challenge);

    await this.createAuditLog({
      userId: 'admin',
      userName: adminName,
      userRole: 'admin',
      action: 'COMPLAINT_REASSIGNED',
      targetType: 'complaint',
      targetId: complaintId,
      details: { fromDepartment: prevDept, toDepartment: newDepartment, assignedEmployee },
    }).catch(() => {});

    return updated;
  }

  static async updateChallenge(challenge: Problem): Promise<Problem> {
    return await this.saveUpdatedRecord(challenge);
  }

  // ==========================================
  // ADMIN DASHBOARD SUMMARY STATS
  // ==========================================
  static async getAdminStats(): Promise<{
    totalCitizens: number;
    totalGovernmentEmployees: number;
    pendingGovernmentApprovals: number;
    totalScientists: number;
    pendingScientistApprovals: number;
    totalComplaints: number;
    pendingComplaints: number;
    assignedComplaints?: number;
    pendingAssignmentComplaints?: number;
    inProgressComplaints: number;
    resolvedComplaints: number;
    escalatedComplaints?: number;
    slaBreachedComplaints?: number;
    criticalComplaints: number;
    departmentsCount: number;
    departmentWorkload: { department: string; count: number }[];
    statusDistribution: { status: string; count: number }[];
  }> {
    const allUsers = await this.getAllUsersForAdmin();
    const allComplaints = (await this.getChallenges()).filter((c) => !c.withdrawn);
    const departments = await this.getDepartments();

    const citizens = allUsers.filter((u) => u.role === 'citizen');
    const govEmployees = allUsers.filter((u) => u.role === 'government' || u.role === 'government_employee');
    const pendingGov = govEmployees.filter((u) => u.approvalStatus === 'PENDING_APPROVAL');
    const scientists = allUsers.filter((u) => u.role === 'scientist');
    const pendingSci = scientists.filter((u) => u.approvalStatus === 'PENDING_APPROVAL');

    const pendingComp = allComplaints.filter((c) => {
      const s = (c.authorityStatus || c.status || '').toLowerCase();
      return s === 'assigned' || s === 'submitted' || s === 'reported';
    });

    const inProgressComp = allComplaints.filter((c) => {
      const s = (c.authorityStatus || c.status || '').toLowerCase();
      return s === 'work in progress' || s === 'acknowledged' || s === 'ai matched';
    });

    const resolvedComp = allComplaints.filter((c) => {
      const s = (c.authorityStatus || c.status || '').toLowerCase();
      return s === 'resolved' || s === 'verified';
    });

    const criticalComp = allComplaints.filter((c) => {
      const p = (c.priority || c.severity || '').toLowerCase();
      return p === 'critical';
    });

    const assignedComp = allComplaints.filter((c) => {
      return c.assignmentStatus === 'ASSIGNED' || (c.status as string) === 'Assigned' || Boolean(c.assignedEmployeeId);
    });

    const pendingAssignmentComp = allComplaints.filter((c) => {
      return c.assignmentStatus === 'PENDING_ASSIGNMENT' || !c.assignedEmployeeId;
    });

    const escalatedComp = allComplaints.filter((c) => {
      return c.isEscalated || (c.status as string) === 'Escalated';
    });

    const slaBreachedComp = allComplaints.filter((c) => {
      return calculateSlaStatus(c.slaDeadline, c.status) === 'BREACHED';
    });

    // Workload by department
    const workloadMap = new Map<string, number>();
    for (const d of departments) {
      workloadMap.set(d.name, 0);
    }
    for (const c of allComplaints) {
      const dept = c.assignedDepartment || c.authorityDepartment || 'Municipal Corporation';
      workloadMap.set(dept, (workloadMap.get(dept) || 0) + 1);
    }
    const departmentWorkload = Array.from(workloadMap.entries())
      .map(([department, count]) => ({ department, count }))
      .sort((a, b) => b.count - a.count);

    const statusMap = new Map<string, number>();
    for (const c of allComplaints) {
      const st = c.authorityStatus || c.status || 'Pending';
      statusMap.set(st, (statusMap.get(st) || 0) + 1);
    }
    const statusDistribution = Array.from(statusMap.entries()).map(([status, count]) => ({ status, count }));

    return {
      totalCitizens: citizens.length,
      totalGovernmentEmployees: govEmployees.length,
      pendingGovernmentApprovals: pendingGov.length,
      totalScientists: scientists.length,
      pendingScientistApprovals: pendingSci.length,
      totalComplaints: allComplaints.length,
      pendingComplaints: pendingComp.length,
      assignedComplaints: assignedComp.length,
      pendingAssignmentComplaints: pendingAssignmentComp.length,
      inProgressComplaints: inProgressComp.length,
      resolvedComplaints: resolvedComp.length,
      escalatedComplaints: escalatedComp.length,
      slaBreachedComplaints: slaBreachedComp.length,
      criticalComplaints: criticalComp.length,
      departmentsCount: departments.length,
      departmentWorkload,
      statusDistribution,
    };
  }

  static async getAdminComplaints(filters?: {
    department?: string;
    status?: string;
    priority?: string;
    category?: string;
    search?: string;
  }): Promise<Problem[]> {
    let list = (await this.getChallenges()).filter((c) => !c.withdrawn);
    list.sort((a, b) => {
      const timeB = b.createdTimestamp ? new Date(b.createdTimestamp).getTime() : (b.reportedAt ? new Date(b.reportedAt).getTime() : 0);
      const timeA = a.createdTimestamp ? new Date(a.createdTimestamp).getTime() : (a.reportedAt ? new Date(a.reportedAt).getTime() : 0);
      return timeB - timeA;
    });
    if (filters?.department && filters.department !== 'all') {
      const d = filters.department.toLowerCase();
      list = list.filter((c) => (c.assignedDepartment || c.authorityDepartment || '').toLowerCase().includes(d));
    }
    if (filters?.status && filters.status !== 'all') {
      const s = filters.status.toLowerCase();
      list = list.filter((c) => (c.authorityStatus || c.status || '').toLowerCase() === s);
    }
    if (filters?.priority && filters.priority !== 'all') {
      const p = filters.priority.toLowerCase();
      list = list.filter((c) => (c.priority || c.severity || '').toLowerCase() === p);
    }
    if (filters?.category && filters.category !== 'all') {
      const cat = filters.category.toLowerCase();
      list = list.filter((c) => (c.category || '').toLowerCase().includes(cat));
    }
    if (filters?.search && filters.search.trim()) {
      const q = filters.search.trim().toLowerCase();
      list = list.filter((c) =>
        c.title.toLowerCase().includes(q) ||
        c.description.toLowerCase().includes(q) ||
        (c.id && c.id.toLowerCase().includes(q)) ||
        (c.reportedBy && c.reportedBy.toLowerCase().includes(q)) ||
        (c.district && c.district.toLowerCase().includes(q))
      );
    }
    return list;
  }

  static getAdminUsers = (filters?: any) => Database.getAllUsersForAdmin(filters);
  static toggleUserStatus = (userId: string, _adminId?: string, _adminName?: string) => Database.toggleUserAccountStatus(userId);
  static saveGeoMedia = (media: any) => Database.saveGeoCameraMedia(media);
}

// Row mappers for clustering and idea assessments
function mapClusterRow(row: any): ComplaintCluster {
  const isExplicitRelated = row.cluster_type === 'related' || (row.is_related_area_cluster === true && row.is_duplicate_cluster !== true);
  const isDup = !isExplicitRelated && (row.cluster_type === 'duplicate' || Boolean(row.is_duplicate_cluster) || Number(row.ai_similarity_score || 0) >= 88);
  const clusterType = (row.cluster_type || (isDup ? 'duplicate' : 'related')) as any;
  const categories = Array.isArray(row.categories)
    ? row.categories
    : (typeof row.categories === 'string' ? JSON.parse(row.categories) : [row.category]);
  const complaintIds = Array.isArray(row.complaint_ids)
    ? row.complaint_ids
    : (typeof row.complaint_ids === 'string' ? JSON.parse(row.complaint_ids) : []);

  return {
    id: row.id,
    title: row.title,
    area: row.area,
    areaName: row.area,
    district: row.district,
    category: row.category,
    categories,
    department: row.department,
    centerCoordinates: typeof row.center_coordinates === 'string' ? JSON.parse(row.center_coordinates) : (row.center_coordinates || { lat: 23.3441, lng: 85.3096 }),
    radiusMeters: Number(row.radius_meters || 500),
    complaintCount: Number(row.complaint_count || 1),
    complaintIds,
    severity: row.severity || 'High',
    status: (row.status || 'Suggested') as ClusterStatus,
    aiSimilarityScore: Number(row.ai_similarity_score || 85),
    aiConfidenceScore: Number(row.ai_similarity_score || 85),
    aiSummary: row.ai_summary || undefined,
    suggestedAction: row.suggested_action || undefined,
    suggestedTeam: row.suggested_team || undefined,
    assignedTeam: row.assigned_team || undefined,
    assignedAuthority: row.assigned_authority || undefined,
    assignedAt: row.assigned_at ? new Date(row.assigned_at).toISOString() : undefined,
    verifiedBy: row.verified_by || undefined,
    verifiedAt: row.verified_at ? new Date(row.verified_at).toISOString() : undefined,
    rejectionReason: row.rejection_reason || undefined,
    isInnovationChallenge: Boolean(row.is_innovation_challenge),
    createdAt: row.created_at ? new Date(row.created_at).toISOString() : new Date().toISOString(),
    updatedAt: row.updated_at ? new Date(row.updated_at).toISOString() : new Date().toISOString(),
    clusterType,
    isDuplicateCluster: isDup,
    isRelatedAreaCluster: !isDup,
    primaryComplaintId: row.primary_complaint_id || (complaintIds.length > 0 ? complaintIds[0] : undefined),
    representativeComplaintTitle: row.representative_complaint_title || row.title,
    operationalExplanation: row.operational_explanation || (
      isDup
        ? 'AI identified multiple reports describing essentially the same issue in this locality. Consolidated into a single cluster.'
        : 'These complaints are geographically close and operationally related, so one coordinated field response may resolve multiple issues.'
    ),
  };
}

function mapAssessmentRow(row: any): IdeaAiAssessment {
  const infra = Array.isArray(row.required_infrastructure)
    ? row.required_infrastructure
    : (typeof row.required_infrastructure === 'string' ? JSON.parse(row.required_infrastructure) : []);
  const evalDate = row.assessed_at ? new Date(row.assessed_at).toISOString() : new Date().toISOString();

  return {
    id: row.id,
    innovationId: row.innovation_id,
    challengeId: row.challenge_id,
    authorId: row.author_id,
    overallPotentialScore: Number(row.overall_potential_score || 0),
    feasibilityScore: Number(row.feasibility_score || 0),
    feasibilityReason: row.feasibility_reason || '',
    scalabilityScore: Number(row.scalability_score || 0),
    scalabilityReason: row.scalability_reason || '',
    costEfficiencyScore: Number(row.cost_efficiency_score || 0),
    costEfficiencyReason: row.cost_efficiency_reason || '',
    impactScore: Number(row.impact_score || 0),
    impactReason: row.impact_reason || '',
    technicalComplexity: (row.technical_complexity || 'Medium') as 'Low' | 'Medium' | 'High',
    estimatedCost: row.estimated_cost || undefined,
    estimatedTimeline: row.estimated_timeline || undefined,
    requiredTechnologies: Array.isArray(row.required_technologies) ? row.required_technologies : (typeof row.required_technologies === 'string' ? JSON.parse(row.required_technologies) : []),
    requiredInfrastructure: infra,
    infrastructureRequirements: infra,
    majorRisks: Array.isArray(row.major_risks) ? row.major_risks : (typeof row.major_risks === 'string' ? JSON.parse(row.major_risks) : []),
    implementationRequirements: Array.isArray(row.implementation_requirements) ? row.implementation_requirements : (typeof row.implementation_requirements === 'string' ? JSON.parse(row.implementation_requirements) : []),
    recommendations: Array.isArray(row.recommendations) ? row.recommendations : (typeof row.recommendations === 'string' ? JSON.parse(row.recommendations) : []),
    aiExplanation: row.ai_explanation || '',
    modelIdentifier: row.model_identifier || 'Gemini-Flash',
    assessedAt: evalDate,
    evaluatedAt: evalDate,
  };
}

function mapMatchRow(row: any): IdeaProblemMatch {
  return {
    id: row.id,
    innovationId: row.innovation_id,
    challengeId: row.challenge_id,
    matchScore: Number(row.match_score || 0),
    matchReason: row.match_reason || '',
    addressedComplaintIds: Array.isArray(row.addressed_complaint_ids) ? row.addressed_complaint_ids : (typeof row.addressed_complaint_ids === 'string' ? JSON.parse(row.addressed_complaint_ids) : []),
    relevantDepartment: row.relevant_department || undefined,
    area: row.area || undefined,
    matchedAt: row.matched_at ? new Date(row.matched_at).toISOString() : new Date().toISOString(),
  };
}





