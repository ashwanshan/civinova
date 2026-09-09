-- ==========================================================
-- CiviNova: Independent Societal Challenge & Innovation Platform
-- Production PostgreSQL Database Schema (Supabase Compatible)
-- ==========================================================

-- Enable UUID extension if needed
CREATE EXTENSION IF NOT EXISTS "uuid-ossp";

-- 1. CHALLENGES TABLE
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
  -- Dual-Track & Scientist R&D Resolution Columns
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
  -- Government Hierarchy & Automatic Escalation Columns
  current_authority_level VARCHAR(50) DEFAULT 'local',
  current_authority VARCHAR(250),
  assigned_department VARCHAR(250),
  assigned_district VARCHAR(100),
  assigned_subdivision VARCHAR(150),
  assigned_block VARCHAR(150),
  assigned_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  sla_deadline TIMESTAMP WITH TIME ZONE,
  sla_hours INTEGER DEFAULT 72,
  escalation_level INTEGER DEFAULT 0,
  escalation_history JSONB DEFAULT '[]',
  is_escalated BOOLEAN DEFAULT FALSE,
  withdrawn BOOLEAN DEFAULT FALSE,
  raw_record JSONB NOT NULL
);

-- Indexes for frequently queried fields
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

-- 2. NOTIFICATIONS TABLE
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

-- 3. USERS TABLE (For Server-Side Authentication & Role Authorization)
CREATE TABLE IF NOT EXISTS users (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(200) NOT NULL,
  email_or_phone VARCHAR(200) UNIQUE NOT NULL,
  role VARCHAR(50) NOT NULL DEFAULT 'citizen',
  organization VARCHAR(250),
  department VARCHAR(250),
  district VARCHAR(100),
  password_hash TEXT,
  full_name VARCHAR(200),
  email VARCHAR(200),
  phone VARCHAR(50),
  profile_photo_url TEXT,
  preferred_language VARCHAR(20) DEFAULT 'en',
  reset_token VARCHAR(200),
  reset_token_expires_at TIMESTAMP WITH TIME ZONE,
  course VARCHAR(150),
  branch VARCHAR(150),
  designation VARCHAR(150),
  country VARCHAR(100) DEFAULT 'India',
  state VARCHAR(100),
  city VARCHAR(150),
  village VARCHAR(150),
  academic_level VARCHAR(100),
  company_type VARCHAR(100),
  industry_domain VARCHAR(150),
  website VARCHAR(250),
  company_description TEXT,
  areas_of_expertise JSONB DEFAULT '[]',
  scientist_verification_status VARCHAR(50) DEFAULT 'PENDING_VERIFICATION',
  research_field VARCHAR(200),
  orcid_id VARCHAR(100),
  google_scholar_url VARCHAR(300),
  research_experience TEXT,
  supporting_document_url TEXT,
  -- Government Hierarchy & Administrative Scope
  hierarchy_level VARCHAR(50) DEFAULT 'state',
  subdivision VARCHAR(150),
  block VARCHAR(150),
  jurisdiction_scope VARCHAR(50) DEFAULT 'state',
  -- Government Officer Performance, Points & Promotion Fields
  performance_points INTEGER DEFAULT 0,
  performance_tier VARCHAR(50) DEFAULT 'Developing',
  total_assigned_complaints INTEGER DEFAULT 0,
  resolved_complaints INTEGER DEFAULT 0,
  pending_complaints INTEGER DEFAULT 0,
  escalated_complaints INTEGER DEFAULT 0,
  sla_compliant_count INTEGER DEFAULT 0,
  sla_compliance_rate NUMERIC(5,2) DEFAULT 0.0,
  avg_resolution_hours NUMERIC(6,2) DEFAULT 0.0,
  critical_cases_resolved INTEGER DEFAULT 0,
  citizen_satisfaction_score NUMERIC(4,2) DEFAULT 0.0,
  warnings_count INTEGER DEFAULT 0,
  promotion_recommendation VARCHAR(100) DEFAULT 'Standard Monitoring',
  promotion_recommendation_notes TEXT,
  last_evaluated_at TIMESTAMP WITH TIME ZONE,
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_users_email ON users(email_or_phone);
CREATE INDEX IF NOT EXISTS idx_users_role ON users(role);
CREATE INDEX IF NOT EXISTS idx_users_state ON users(state);
CREATE INDEX IF NOT EXISTS idx_users_district ON users(district);
CREATE INDEX IF NOT EXISTS idx_users_hierarchy_level ON users(hierarchy_level);
CREATE INDEX IF NOT EXISTS idx_users_subdivision ON users(subdivision);
CREATE INDEX IF NOT EXISTS idx_users_scientist_status ON users(scientist_verification_status);
CREATE INDEX IF NOT EXISTS idx_users_performance_points ON users(performance_points);
CREATE INDEX IF NOT EXISTS idx_users_performance_tier ON users(performance_tier);

-- 4. PARTNERSHIPS TABLE (Company / Industry CSR & Technology Partnerships)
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

CREATE INDEX IF NOT EXISTS idx_partnerships_company ON partnerships(company_id);
CREATE INDEX IF NOT EXISTS idx_partnerships_challenge ON partnerships(challenge_id);
CREATE INDEX IF NOT EXISTS idx_partnerships_innovation ON partnerships(innovation_id);
CREATE INDEX IF NOT EXISTS idx_partnerships_status ON partnerships(status);

-- 5. RESEARCH PROPOSALS TABLE (Verified Scientist / Research Lab Proposals)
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

-- 6. OFFICER PERFORMANCE LEDGER (Immutable Server-Side Audit Trail of Points, Penalties & Recognition)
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
-- Anti-gaming unique constraint: No duplicate points for the same rule on the same challenge for the same officer
CREATE UNIQUE INDEX IF NOT EXISTS idx_ledger_unique_event ON officer_performance_ledger(officer_id, challenge_id, rule_code);


