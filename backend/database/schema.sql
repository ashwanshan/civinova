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

-- 7. COMPLAINT CLUSTERS TABLE (AI/GIS Area-Level Work Orders & Problem Clusters)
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
  status VARCHAR(50) DEFAULT 'Suggested', -- 'Suggested' | 'Verified' | 'Assigned' | 'In Progress' | 'Resolved' | 'Rejected'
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

-- Extended columns on challenges
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS cluster_id VARCHAR(100);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS is_promoted_challenge BOOLEAN DEFAULT FALSE;
CREATE INDEX IF NOT EXISTS idx_challenges_cluster_id ON challenges(cluster_id);

-- 8. IDEA AI ASSESSMENTS TABLE (Audit-traceable 12-metric evaluation)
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

-- 9. IDEA PROBLEM MATCHES TABLE (Government Problem <-> Student Idea Matching)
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

-- 10. DEPARTMENTS TABLE (Configurable Civic & Government Departments)
CREATE TABLE IF NOT EXISTS departments (
  id VARCHAR(100) PRIMARY KEY,
  name VARCHAR(250) UNIQUE NOT NULL,
  code VARCHAR(50) UNIQUE NOT NULL,
  description TEXT,
  status VARCHAR(50) DEFAULT 'active',
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  updated_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_departments_status ON departments(status);
CREATE INDEX IF NOT EXISTS idx_departments_code ON departments(code);

-- 11. AUDIT LOGS TABLE (Comprehensive Administrative & Security Trail)
CREATE TABLE IF NOT EXISTS audit_logs (
  id VARCHAR(100) PRIMARY KEY,
  user_id VARCHAR(100) NOT NULL,
  user_name VARCHAR(200),
  user_role VARCHAR(50),
  action VARCHAR(100) NOT NULL,
  target_type VARCHAR(100),
  target_id VARCHAR(100),
  details JSONB DEFAULT '{}',
  ip_address VARCHAR(100),
  created_at TIMESTAMP WITH TIME ZONE DEFAULT NOW()
);

CREATE INDEX IF NOT EXISTS idx_audit_logs_action ON audit_logs(action);
CREATE INDEX IF NOT EXISTS idx_audit_logs_user_id ON audit_logs(user_id);
CREATE INDEX IF NOT EXISTS idx_audit_logs_created_at ON audit_logs(created_at);
CREATE INDEX IF NOT EXISTS idx_audit_logs_target ON audit_logs(target_type, target_id);

-- 12. COMPLAINT MEDIA TABLE (Geo-Tagged Camera Evidential Records)
CREATE TABLE IF NOT EXISTS complaint_media (
  id VARCHAR(100) PRIMARY KEY,
  complaint_id VARCHAR(100) NOT NULL,
  uploaded_by VARCHAR(100),
  image_url TEXT NOT NULL,
  latitude NUMERIC(10,6),
  longitude NUMERIC(10,6),
  accuracy NUMERIC(8,2),
  address TEXT,
  captured_at TIMESTAMP WITH TIME ZONE DEFAULT NOW(),
  camera_source VARCHAR(150),
  metadata JSONB DEFAULT '{}'
);

CREATE INDEX IF NOT EXISTS idx_complaint_media_complaint ON complaint_media(complaint_id);
CREATE INDEX IF NOT EXISTS idx_complaint_media_uploaded_by ON complaint_media(uploaded_by);
CREATE INDEX IF NOT EXISTS idx_complaint_media_captured_at ON complaint_media(captured_at);

-- Add Extended Columns to users and challenges
ALTER TABLE users ADD COLUMN IF NOT EXISTS approval_status VARCHAR(50) DEFAULT 'APPROVED';
ALTER TABLE users ADD COLUMN IF NOT EXISTS account_status VARCHAR(50) DEFAULT 'active';
ALTER TABLE users ADD COLUMN IF NOT EXISTS department_id VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS employee_id VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_by VARCHAR(100);
ALTER TABLE users ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP WITH TIME ZONE;
ALTER TABLE users ADD COLUMN IF NOT EXISTS rejection_reason TEXT;
ALTER TABLE users ADD COLUMN IF NOT EXISTS qualification VARCHAR(200);
ALTER TABLE users ADD COLUMN IF NOT EXISTS specialization VARCHAR(250);
ALTER TABLE users ADD COLUMN IF NOT EXISTS experience VARCHAR(100);

CREATE INDEX IF NOT EXISTS idx_users_approval_status ON users(approval_status);
CREATE INDEX IF NOT EXISTS idx_users_account_status ON users(account_status);
CREATE INDEX IF NOT EXISTS idx_users_department_id ON users(department_id);
CREATE INDEX IF NOT EXISTS idx_users_employee_id ON users(employee_id);

ALTER TABLE challenges ADD COLUMN IF NOT EXISTS department_id VARCHAR(100);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_employee_id VARCHAR(100);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assigned_employee_name VARCHAR(200);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS location_accuracy NUMERIC(8,2);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS geo_camera_media JSONB DEFAULT '[]';

-- 13. COMPLAINT TASKS TABLE (Multi-Department Sub-Tasks under a Unified Complaint)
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
CREATE INDEX IF NOT EXISTS idx_users_jurisdiction ON users USING gin (jurisdiction);

-- Extended Classification & Assignment Columns on challenges
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS category_id VARCHAR(100);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS subcategory_id VARCHAR(100);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS zone_id VARCHAR(100);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS area_id VARCHAR(100);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS ai_confidence NUMERIC(4,2);
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS assignment_status VARCHAR(50) DEFAULT 'PENDING_ASSIGNMENT';
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS multi_issue BOOLEAN DEFAULT FALSE;
ALTER TABLE challenges ADD COLUMN IF NOT EXISTS multi_issue_details JSONB DEFAULT '[]';

CREATE INDEX IF NOT EXISTS idx_challenges_zone_id ON challenges(zone_id);
CREATE INDEX IF NOT EXISTS idx_challenges_area_id ON challenges(area_id);
CREATE INDEX IF NOT EXISTS idx_challenges_assignment_status ON challenges(assignment_status);
CREATE INDEX IF NOT EXISTS idx_challenges_department_id ON challenges(department_id);
CREATE INDEX IF NOT EXISTS idx_challenges_assigned_employee_id ON challenges(assigned_employee_id);

-- 14. SLA, ESCALATION, RESOLUTION PROOF & COLLABORATION COLUMNS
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

CREATE INDEX IF NOT EXISTS idx_challenges_sla_due_at ON challenges(sla_due_at);
CREATE INDEX IF NOT EXISTS idx_challenges_sla_status ON challenges(sla_status);
CREATE INDEX IF NOT EXISTS idx_challenges_escalated_at ON challenges(escalated_at);
CREATE INDEX IF NOT EXISTS idx_challenges_collab_candidate ON challenges(collaboration_candidate);
CREATE INDEX IF NOT EXISTS idx_challenges_is_recurring ON challenges(is_recurring);

