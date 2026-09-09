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
} from '../../frontend/types';
import { AuthUser, hashPassword } from '../auth/auth';
import { calculatePerformanceTier, generatePromotionRecommendation } from '../services/performanceEngine';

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

// Initialize database connection
async function initDb(): Promise<boolean> {
  const { DATABASE_URL, SUPABASE_URL, SUPABASE_KEY } = getEnvConfig();

  if (DATABASE_URL) {
    try {
      if (pgPool) {
        await pgPool.end().catch(() => {});
      }
      pgPool = new Pool({
        connectionString: DATABASE_URL,
        ssl: DATABASE_URL.includes('localhost') ? false : { rejectUnauthorized: false },
        connectionTimeoutMillis: 15000,
        idleTimeoutMillis: 30000,
      });

      const client = await pgPool.connect();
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

        UPDATE users SET full_name = name WHERE full_name IS NULL;
        UPDATE users SET hierarchy_level = 'state' WHERE role = 'government' AND hierarchy_level IS NULL;
        UPDATE users SET jurisdiction_scope = 'state' WHERE role = 'government' AND jurisdiction_scope IS NULL;

        CREATE INDEX IF NOT EXISTS idx_users_email ON users(email_or_phone);
        CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
        CREATE INDEX IF NOT EXISTS idx_users_state ON users(state);
        CREATE INDEX IF NOT EXISTS idx_users_district ON users(district);
        CREATE INDEX IF NOT EXISTS idx_users_hierarchy_level ON users(hierarchy_level);
        CREATE INDEX IF NOT EXISTS idx_users_subdivision ON users(subdivision);
        CREATE INDEX IF NOT EXISTS idx_users_scientist_status ON users(scientist_verification_status);
        CREATE INDEX IF NOT EXISTS idx_users_performance_points ON users(performance_points);
        CREATE INDEX IF NOT EXISTS idx_users_performance_tier ON users(performance_tier);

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
      `);

      // Seed default baseline accounts if not present
      const defaultPasswordHash = hashPassword('Password123!');
      const baselineUsers = [
        {
          id: 'usr_govt_official_state',
          name: 'Dr. Manoj Kumar',
          email_or_phone: 'govt@gmail.com',
          email: 'govt@gmail.com',
          phone: '9835144821',
          role: 'government',
          organization: 'Government of Jharkhand',
          department: 'Urban Development & Housing Department',
          designation: 'State Principal Secretary & Grievance Commissioner',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: 'state',
          jurisdiction_scope: 'state',
        },
        {
          id: 'usr_govt_official_civinova',
          name: 'Dr. Manoj Kumar',
          email_or_phone: 'govt@civinova.org',
          email: 'govt@civinova.org',
          phone: '9835144822',
          role: 'government',
          organization: 'Government of Jharkhand',
          department: 'Urban Development & Housing Department',
          designation: 'State Principal Secretary & Grievance Commissioner',
          state: 'Jharkhand',
          district: 'Ranchi',
          hierarchy_level: 'state',
          jurisdiction_scope: 'state',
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
            password_hash, created_at, updated_at
          ) VALUES ($1, $2, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, NOW(), NOW())
          ON CONFLICT (email_or_phone) DO UPDATE SET
            password_hash = EXCLUDED.password_hash,
            role = EXCLUDED.role,
            hierarchy_level = EXCLUDED.hierarchy_level,
            jurisdiction_scope = EXCLUDED.jurisdiction_scope,
            scientist_verification_status = EXCLUDED.scientist_verification_status`,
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
            defaultPasswordHash,
          ]
        );
      }

      client.release();
      return true;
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

// Initialize on startup
initDbPromise = initDb();

export class Database {
  static async initDb(): Promise<boolean> {
    return await initDb();
  }

  static async ensureConnected(): Promise<void> {
    if (this.isConnected()) return;
    if (initDbPromise) {
      await initDbPromise;
    } else {
      await initDb();
    }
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
      const res = await pgPool.query(
        'SELECT citizen_id, reported_by, raw_record FROM challenges WHERE withdrawn = false ORDER BY created_timestamp DESC'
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
      return (data || []).map((d: any) => ({
        ...(d.raw_record as Problem),
        citizenId: d.citizen_id || (d.raw_record as Problem)?.citizenId,
        reportedBy: d.reported_by || (d.raw_record as Problem)?.reportedBy,
      }));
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
          withdrawn, raw_record
        ) VALUES (
          $1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20,
          $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35,
          $36, $37, $38, $39, $40, $41, $42, $43, $44, $45, $46, $47, false, $48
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
          JSON.stringify(recordToSave),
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

    const updatedMatches = (Array.isArray(existing.solutionMatches) ? existing.solutionMatches : []).map((m) =>
      m && m.universityName && typeof m.universityName === 'string' && typeof universityName === 'string' && m.universityName.includes(universityName.split(',')[0].trim())
        ? { ...m, status: 'Accepted' as const, facultyMentor }
        : m
    );

    const timelineEntry = {
      stage: 'University Assigned' as LifecycleStage,
      date: new Date().toISOString().split('T')[0],
      actor: `${universityName} R&D Cell`,
      notes: `Challenge accepted by ${universityName}. Appointed Faculty Mentor: ${facultyMentor}.`,
    };

    const updated: Problem = {
      ...existing,
      status: 'University Assigned',
      assignedUniversity: universityName,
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
      const res = await pgPool.query(
        `SELECT id, name, full_name, email_or_phone, email, phone, role, organization, department, designation, course, branch, country, state, district, city, village, academic_level, profile_photo_url, preferred_language, company_type, industry_domain, website, company_description, areas_of_expertise, scientist_verification_status, research_field, orcid_id, google_scholar_url, research_experience, supporting_document_url, hierarchy_level, subdivision, block, jurisdiction_scope,
                performance_points, performance_tier, total_assigned_complaints, resolved_complaints, pending_complaints, escalated_complaints, sla_compliant_count, sla_compliance_rate, avg_resolution_hours, critical_cases_resolved, citizen_satisfaction_score, warnings_count, promotion_recommendation, promotion_recommendation_notes, last_evaluated_at, created_at
         FROM users WHERE id = $1 LIMIT 1`,
        [id]
      );
      if (res.rows.length === 0) return null;
      const row = res.rows[0];

      let challengesSubmittedCount = 0;
      let challengesSupportedCount = 0;
      try {
        const isCitizen = id.startsWith('usr_citizen') || row.role === 'citizen';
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
        challengesSubmittedCount = parseInt(subRes.rows[0].count, 10);
      } catch {}
      try {
        const suppRes = await pgPool.query('SELECT COUNT(*) FROM challenge_supports WHERE user_id = $1', [id]);
        challengesSupportedCount = parseInt(suppRes.rows[0].count, 10);
      } catch {}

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
        challengesSubmittedCount,
        challengesSupportedCount,
        companyType: row.company_type || undefined,
        industryDomain: row.industry_domain || undefined,
        website: row.website || undefined,
        companyDescription: row.company_description || undefined,
        areasOfExpertise: typeof row.areas_of_expertise === 'string' ? JSON.parse(row.areas_of_expertise) : (row.areas_of_expertise || []),
        scientistVerificationStatus: row.scientist_verification_status || (row.role === 'scientist' ? 'PENDING_VERIFICATION' : undefined),
        researchField: row.research_field || undefined,
        orcidId: row.orcid_id || undefined,
        googleScholarUrl: row.google_scholar_url || undefined,
        researchExperience: row.research_experience || undefined,
        supportingDocumentUrl: row.supporting_document_url || undefined,
        institution: row.organization || undefined,
        hierarchyLevel: row.hierarchy_level || (row.role === 'government' ? 'state' : undefined),
        subdivision: row.subdivision || undefined,
        block: row.block || undefined,
        jurisdictionScope: row.jurisdiction_scope || (row.role === 'government' ? 'state' : undefined),
        performancePoints: row.performance_points !== null && row.performance_points !== undefined ? Number(row.performance_points) : 0,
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
      };
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .eq('id', id)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;

      let cCount = 0;
      let sCount = 0;
      try {
        const { count } = await supabase.from('challenges').select('*', { count: 'exact', head: true }).eq('citizen_id', id).eq('withdrawn', false);
        cCount = count || 0;
      } catch {}
      try {
        const { count } = await supabase.from('challenge_supports').select('*', { count: 'exact', head: true }).eq('user_id', id);
        sCount = count || 0;
      } catch {}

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
        challengesSubmittedCount: cCount,
        challengesSupportedCount: sCount,
        companyType: data.company_type || undefined,
        industryDomain: data.industry_domain || undefined,
        website: data.website || undefined,
        companyDescription: data.company_description || undefined,
        areasOfExpertise: data.areas_of_expertise || [],
        scientistVerificationStatus: data.scientist_verification_status || (data.role === 'scientist' ? 'PENDING_VERIFICATION' : undefined),
        researchField: data.research_field || undefined,
        orcidId: data.orcid_id || undefined,
        googleScholarUrl: data.google_scholar_url || undefined,
        researchExperience: data.research_experience || undefined,
        supportingDocumentUrl: data.supporting_document_url || undefined,
        institution: data.organization || undefined,
        hierarchyLevel: data.hierarchy_level || (data.role === 'government' ? 'state' : undefined),
        subdivision: data.subdivision || undefined,
        block: data.block || undefined,
        jurisdictionScope: data.jurisdiction_scope || (data.role === 'government' ? 'state' : undefined),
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
      };
    }

    return null;
  }

  static async findUserByEmailOrPhone(emailOrPhone: string): Promise<AuthUser | null> {
    this.checkConnected();
    const query = emailOrPhone.trim();
    const aliases = getEmailAliases(query);

    if (activeMode === DbMode.POSTGRES && pgPool) {
      const res = await pgPool.query(
        `SELECT id, name, full_name, email_or_phone, email, phone, role, organization, department, designation, course, branch, country, state, district, city, village, academic_level, profile_photo_url, preferred_language, company_type, industry_domain, website, company_description, areas_of_expertise, scientist_verification_status, research_field, orcid_id, google_scholar_url, research_experience, supporting_document_url, hierarchy_level, subdivision, block, jurisdiction_scope,
                performance_points, performance_tier, total_assigned_complaints, resolved_complaints, pending_complaints, escalated_complaints, sla_compliant_count, sla_compliance_rate, avg_resolution_hours, critical_cases_resolved, citizen_satisfaction_score, warnings_count, promotion_recommendation, promotion_recommendation_notes, last_evaluated_at, created_at
         FROM users
         WHERE LOWER(email_or_phone) = ANY($1::text[]) OR LOWER(email) = ANY($1::text[]) OR phone = $2
         LIMIT 1`,
        [aliases, query]
      );
      if (res.rows.length > 0) {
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
          companyType: row.company_type || undefined,
          industryDomain: row.industry_domain || undefined,
          website: row.website || undefined,
          companyDescription: row.company_description || undefined,
          areasOfExpertise: typeof row.areas_of_expertise === 'string' ? JSON.parse(row.areas_of_expertise) : (row.areas_of_expertise || []),
          scientistVerificationStatus: row.scientist_verification_status || (row.role === 'scientist' ? 'PENDING_VERIFICATION' : undefined),
          researchField: row.research_field || undefined,
          orcidId: row.orcid_id || undefined,
          googleScholarUrl: row.google_scholar_url || undefined,
          researchExperience: row.research_experience || undefined,
          supportingDocumentUrl: row.supporting_document_url || undefined,
          institution: row.organization || undefined,
          hierarchyLevel: row.hierarchy_level || (row.role === 'government' ? 'state' : undefined),
          subdivision: row.subdivision || undefined,
          block: row.block || undefined,
          jurisdictionScope: row.jurisdiction_scope || (row.role === 'government' ? 'state' : undefined),
          performancePoints: row.performance_points !== null && row.performance_points !== undefined ? Number(row.performance_points) : 0,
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
        };
      }
      return null;
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const orFilter = aliases.map((a) => `email_or_phone.ilike.${a},email.ilike.${a}`).join(',') + `,phone.eq.${query}`;
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .or(orFilter)
        .maybeSingle();

      if (error) throw error;
      if (data) {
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
          companyType: data.company_type || undefined,
          industryDomain: data.industry_domain || undefined,
          website: data.website || undefined,
          companyDescription: data.company_description || undefined,
          areasOfExpertise: data.areas_of_expertise || [],
          scientistVerificationStatus: data.scientist_verification_status || (data.role === 'scientist' ? 'PENDING_VERIFICATION' : undefined),
          researchField: data.research_field || undefined,
          orcidId: data.orcid_id || undefined,
          googleScholarUrl: data.google_scholar_url || undefined,
          researchExperience: data.research_experience || undefined,
          supportingDocumentUrl: data.supporting_document_url || undefined,
          institution: data.organization || undefined,
          hierarchyLevel: data.hierarchy_level || (data.role === 'government' ? 'state' : undefined),
          subdivision: data.subdivision || undefined,
          block: data.block || undefined,
          jurisdictionScope: data.jurisdiction_scope || (data.role === 'government' ? 'state' : undefined),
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
        };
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
        `SELECT id, name, full_name, email_or_phone, email, phone, role, organization, department, designation, course, branch, country, state, district, city, village, academic_level, profile_photo_url, preferred_language, company_type, industry_domain, website, company_description, areas_of_expertise, scientist_verification_status, research_field, orcid_id, google_scholar_url, research_experience, supporting_document_url, hierarchy_level, subdivision, block, jurisdiction_scope,
                performance_points, performance_tier, total_assigned_complaints, resolved_complaints, pending_complaints, escalated_complaints, sla_compliant_count, sla_compliance_rate, avg_resolution_hours, critical_cases_resolved, citizen_satisfaction_score, warnings_count, promotion_recommendation, promotion_recommendation_notes, last_evaluated_at, password_hash, created_at
         FROM users
         WHERE LOWER(email_or_phone) = ANY($1::text[]) OR LOWER(email) = ANY($1::text[]) OR phone = $2
         LIMIT 1`,
        [aliases, query]
      );
      if (res.rows.length === 0) return null;
      const row = res.rows[0];
      return {
        user: {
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
          scientistVerificationStatus: row.scientist_verification_status || (row.role === 'scientist' ? 'PENDING_VERIFICATION' : undefined),
          researchField: row.research_field || undefined,
          orcidId: row.orcid_id || undefined,
          googleScholarUrl: row.google_scholar_url || undefined,
          researchExperience: row.research_experience || undefined,
          supportingDocumentUrl: row.supporting_document_url || undefined,
          institution: row.organization || undefined,
          hierarchyLevel: row.hierarchy_level || (row.role === 'government' ? 'state' : undefined),
          subdivision: row.subdivision || undefined,
          block: row.block || undefined,
          jurisdictionScope: row.jurisdiction_scope || (row.role === 'government' ? 'state' : undefined),
          performancePoints: row.performance_points !== null && row.performance_points !== undefined ? Number(row.performance_points) : 0,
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
        },
        passwordHash: row.password_hash,
      };
    }

    if (activeMode === DbMode.SUPABASE && supabase) {
      const orFilter = aliases.map((a) => `email_or_phone.ilike.${a},email.ilike.${a}`).join(',') + `,phone.eq.${query}`;
      const { data, error } = await supabase
        .from('users')
        .select('*')
        .or(orFilter)
        .maybeSingle();

      if (error) throw error;
      if (!data) return null;
      return {
        user: {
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
          companyType: data.company_type || undefined,
          industryDomain: data.industry_domain || undefined,
          website: data.website || undefined,
          companyDescription: data.company_description || undefined,
          areasOfExpertise: data.areas_of_expertise || [],
          scientistVerificationStatus: data.scientist_verification_status || (data.role === 'scientist' ? 'PENDING_VERIFICATION' : undefined),
          researchField: data.research_field || undefined,
          orcidId: data.orcid_id || undefined,
          googleScholarUrl: data.google_scholar_url || undefined,
          researchExperience: data.research_experience || undefined,
          supportingDocumentUrl: data.supporting_document_url || undefined,
          institution: data.organization || undefined,
          hierarchyLevel: data.hierarchy_level || (data.role === 'government' ? 'state' : undefined),
          subdivision: data.subdivision || undefined,
          block: data.block || undefined,
          jurisdictionScope: data.jurisdiction_scope || (data.role === 'government' ? 'state' : undefined),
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
        },
        passwordHash: data.password_hash,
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

    if (activeMode === DbMode.POSTGRES && pgPool) {
      await pgPool.query(
        `INSERT INTO users (
          id, name, full_name, email_or_phone, email, phone, role,
          organization, department, designation, course, branch,
          country, state, district, city, village, academic_level,
          company_type, industry_domain, website, company_description, areas_of_expertise,
          scientist_verification_status, research_field, orcid_id, google_scholar_url, research_experience, supporting_document_url,
          hierarchy_level, subdivision, block, jurisdiction_scope,
          profile_photo_url, preferred_language, password_hash, created_at, updated_at
        ) VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11, $12, $13, $14, $15, $16, $17, $18, $19, $20, $21, $22, $23, $24, $25, $26, $27, $28, $29, $30, $31, $32, $33, $34, $35, $36, NOW(), NOW())`,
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
          user.hierarchyLevel || (user.role === 'government' ? 'state' : null),
          user.subdivision || null,
          user.block || null,
          user.jurisdictionScope || (user.role === 'government' ? 'state' : null),
          user.profilePhotoUrl || null,
          user.preferredLanguage || 'en',
          passHash,
        ]
      );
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
        hierarchy_level: user.hierarchyLevel || (user.role === 'government' ? 'state' : null),
        subdivision: user.subdivision || null,
        block: user.block || null,
        jurisdiction_scope: user.jurisdictionScope || (user.role === 'government' ? 'state' : null),
        profile_photo_url: user.profilePhotoUrl || null,
        preferred_language: user.preferredLanguage || 'en',
        password_hash: passwordHash || null,
      });
      if (error) throw error;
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
      const isCitizen = userId.startsWith('usr_citizen') || user?.role === 'citizen';

      const res = isCitizen
        ? await pgPool.query(
            `SELECT raw_record, citizen_id, reported_by FROM challenges
             WHERE (
               citizen_id = $1
               OR citizen_id = 'usr_citizen_sunita'
               OR citizen_id = 'usr_citizen_sunita_gmail'
               OR citizen_id LIKE 'user-1788%'
               OR LOWER(reported_by) LIKE '%sunita%'
               OR LOWER(reported_by) = 'citizen'
             ) AND withdrawn = false
             ORDER BY created_timestamp DESC`,
            [userId]
          )
        : await pgPool.query(
            `SELECT raw_record, citizen_id, reported_by FROM challenges
             WHERE (
               citizen_id = $1
               OR LOWER(reported_by) = LOWER($2)
             ) AND withdrawn = false
             ORDER BY created_timestamp DESC`,
            [userId, user?.name || '']
          );

      return res.rows.map((row) => ({
        ...(row.raw_record as Problem),
        citizenId: row.citizen_id || (row.raw_record as Problem)?.citizenId || userId,
        reportedBy: row.reported_by || (row.raw_record as Problem)?.reportedBy || user?.name || 'Citizen',
      }));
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
             is_escalated = $27, raw_record = $28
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

  // 13. UPDATE GROUND AUTHORITY IMPLEMENTATION STATUS
  static async updateAuthorityStatus(
    id: string,
    authorityStatus: string,
    actionRequired?: string,
    evidence?: string[],
    notes?: string,
    actor?: string
  ): Promise<Problem | null> {
    this.checkConnected();
    const existing = await this.getChallengeById(id);
    if (!existing) return null;

    const timelineEntry = {
      stage: existing.status,
      date: new Date().toISOString().split('T')[0],
      actor: actor || existing.assignedAuthority || 'Implementing Authority',
      notes: notes || `Ground Action Log: Authority status changed to "${authorityStatus}".`,
    };

    const updatedEvidence = evidence && evidence.length > 0
      ? Array.from(new Set([...(existing.authorityVerificationEvidence || []), ...evidence]))
      : existing.authorityVerificationEvidence || [];

    const updated: Problem = {
      ...existing,
      authorityStatus: authorityStatus as any,
      authorityActionRequired: actionRequired !== undefined ? actionRequired : existing.authorityActionRequired,
      authorityVerificationEvidence: updatedEvidence,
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
}




