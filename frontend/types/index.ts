export type UserRole =
  | 'citizen'
  | 'university'
  | 'student'
  | 'industry'
  | 'government'
  | 'government_employee'
  | 'scientist'
  | 'admin'
  | 'super_admin';

export type AccountApprovalStatus = 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
export type AccountStatus = 'active' | 'pending' | 'deactivated';

export interface Department {
  id: string;
  name: string;
  code: string;
  description?: string;
  status: 'active' | 'inactive';
  isActive?: boolean;
  contactEmail?: string;
  contactPhone?: string;
  jurisdictionState?: string;
  employeeCount?: number;
  complaintCount?: number;
  headOfficerId?: string;
  createdAt?: string;
  updatedAt?: string;
}

export interface AuditLog {
  id: string;
  userId: string;
  userName?: string;
  userRole?: string;
  action: string;
  targetType?: string;
  targetId?: string;
  details?: Record<string, any> | string;
  ipAddress?: string;
  createdAt: string;
  timestamp?: string;
}

export interface GeoCameraMedia {
  id: string;
  complaintId?: string;
  imageUrl: string;
  latitude: number;
  longitude: number;
  accuracy?: number;
  address?: string;
  capturedAt: string;
  cameraSource?: string;
  uploadedBy?: string;
  deviceInfo?: Record<string, any>;
  metadata?: Record<string, any>;
}

export interface ComplaintTask {
  id: string;
  complaintId: string;
  departmentId: string;
  departmentName: string;
  category?: string;
  subcategory?: string;
  title: string;
  description?: string;
  priority: Priority;
  status: 'PENDING_ASSIGNMENT' | 'ASSIGNED' | 'IN_PROGRESS' | 'RESOLVED' | 'REJECTED';
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  assignedAt?: string;
  resolutionNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface AiComplaintClassification {
  category: string;
  subcategory: string;
  departmentId: string;
  departmentName: string;
  priority: Priority;
  location: {
    latitude?: number;
    longitude?: number;
    address?: string;
    zoneId?: string;
    areaId?: string;
  };
  confidence: number;
  reason: string;
  multiIssue: boolean;
  secondaryTasks?: {
    category: string;
    subcategory: string;
    departmentId: string;
    departmentName: string;
    priority: Priority;
    title: string;
    description: string;
  }[];
}

export type ScientistVerificationStatus = 'PENDING_VERIFICATION' | 'VERIFIED' | 'REJECTED';

export type Language = 'en' | 'hi' | 'hinglish';

export type Priority = 'Critical' | 'High' | 'Medium' | 'Low';

export type AuthorityStatus =
  | 'Assigned'
  | 'Acknowledged'
  | 'Work In Progress'
  | 'Resolution Submitted'
  | 'Resolved'
  | 'Verified'
  | string;

export type RdStatus =
  | 'Pending Match'
  | 'Matched'
  | 'Team Formed'
  | 'Prototype'
  | 'Testing'
  | 'Pilot'
  | 'Deployed'
  | 'Not Applicable';

export type ScientistRdStatus =
  | 'R&D Opportunity Open'
  | 'Under Research Review'
  | 'Proposal Accepted'
  | 'Active Research Investigation'
  | 'Findings Published'
  | 'Field Collaboration'
  | 'Not Applicable';

export type LifecycleStage =
  | 'Submitted'
  | 'Reported'
  | 'Verified'
  | 'AI Matched'
  | 'University Assigned'
  | 'Team Formed'
  | 'Solution Proposed'
  | 'Prototype'
  | 'Testing'
  | 'Pilot'
  | 'Deployed'
  | 'Impact Measured'
  | 'In Progress'
  | 'Resolution Submitted'
  | 'Resolved'
  | 'Closed'
  | 'Reopened'
  | string;

export type ProblemCategory =
  | 'Education'
  | 'Healthcare'
  | 'Agriculture'
  | 'Water & Sanitation'
  | 'Environment'
  | 'Roads & Transport'
  | 'Energy'
  | 'Digital/Public Services'
  | 'Livelihood'
  | 'Accessibility'
  | 'Women & Child Welfare'
  | 'Rural Development'
  | 'Smart Classrooms & Digital EdTech'
  | 'Vernacular & Multilingual AI Tutoring'
  | 'STEM, Robotics & Virtual Science Labs'
  | 'Dropout Prevention & Student Retention'
  | 'Special Needs & Inclusive Education'
  | 'Vocational & Skill-Based Training (NEP 2020)'
  | 'Teacher Enablement & Adaptive Pedagogy'
  | 'School Infrastructure & Student Nutrition'
  | 'Other'
  | string;


export interface ImpactBreakdown {
  population: number; // 0-25
  urgency: number; // 0-25
  feasibility: number; // 0-25
  severity: number; // 0-25
}

export interface RootCause {
  cause: string;
  probability: number;
}

export interface SolutionMatch {
  universityName: string;
  matchScore: number;
  department: string;
  reason: string;
  facultyMentor?: string;
  status: 'Matched' | 'Accepted' | 'In Progress' | 'Completed';
}

export type TeamMemberRole =
  | 'Team Lead'
  | 'Student Researcher'
  | 'Technical / Developer'
  | 'Faculty Mentor'
  | 'Domain Expert'
  | string;

export interface TeamMember {
  name: string;
  role: TeamMemberRole;
  department?: string;
  email?: string;
  institution?: string;
}

export interface ActiveTeam {
  teamName: string;
  university: string;
  mentor: string;
  students: TeamMember[];
  milestone: string;
  progress: number;
}

export interface IndustryNeed {
  id: string;
  type: 'Funding' | 'Mentorship' | 'Hardware' | 'Manufacturing' | 'Testing' | 'Deployment';
  title: string;
  description: string;
  targetAmount?: string;
  partner?: string;
  status: 'Open' | 'Pledged' | 'Delivered';
}

export interface TimelineUpdate {
  stage: LifecycleStage | string;
  date: string;
  actor: string;
  notes: string;
}

export interface AIAnalysis {
  summary: string;
  summaryHi?: string;
  rootCauses: RootCause[];
  similarProblemsCount: number;
  similarProblemIds: string[];
  suggestedSolutionAreas: string[];
  recommendedDepartments: string[];
}

export type ProposalStatus =
  | 'Submitted'
  | 'Under Review'
  | 'Approved'
  | 'Accepted'
  | 'Revision Requested'
  | 'Collaborating'
  | 'Completed'
  | 'Declined';

export interface ResearchProposal {
  id: string;
  challengeId: string;
  challengeTitle?: string;
  scientistId: string;
  scientistName: string;
  scientistInstitution?: string;
  scientistEmail?: string;
  scientistDesignation?: string;
  scientistCountry?: string;
  scientistField?: string;
  scientistResearchField?: string;
  title: string;
  abstract: string;
  methodology: string;
  expectedOutcome?: string;
  requiredResources?: string;
  timeline?: string;
  status: ProposalStatus;
  feedbackOrNotes?: string;
  reviewNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export type GovernmentHierarchyLevel = 'local' | 'subdivision' | 'district' | 'state';

export type PerformanceTier = 'Developing' | 'Reliable' | 'High Performer' | 'Outstanding';

export type PerformanceRuleCode =
  | 'SLA_RESOLVED_ON_TIME'
  | 'SLA_RESOLVED_EARLY'
  | 'CRITICAL_CASE_RESOLVED'
  | 'ESCALATED_CASE_RESOLVED'
  | 'EVIDENCE_AFTER_VERIFIED'
  | 'CITIZEN_SATISFACTION_CONFIRMED'
  | 'SLA_BREACH_PENALTY'
  | 'INACTION_ESCALATION_PENALTY'
  | 'INVALID_EVIDENCE_PENALTY';

export interface PerformanceLedgerEntry {
  id: string;
  officerId: string;
  officerName?: string;
  challengeId?: string;
  challengeTitle?: string;
  ruleCode: PerformanceRuleCode | string;
  pointsChange: number;
  pointsDelta?: number;
  previousPoints: number;
  newPoints: number;
  reason: string;
  calculatedBy: string;
  calculationNotes?: string;
  timestamp?: string;
  createdAt: string;
  metadata?: Record<string, any>;
}

export type PromotionRecommendationStatus =
  | 'Eligible for Performance Recognition'
  | 'Recommended for Departmental Review'
  | 'Needs Performance Improvement'
  | 'Standard Monitoring'
  | 'ELIGIBLE_RECOGNITION'
  | 'RECOMMENDED_REVIEW'
  | 'NEEDS_IMPROVEMENT'
  | 'NOT_ELIGIBLE';

export interface PromotionRecommendation {
  status: PromotionRecommendationStatus;
  summary: string;
  disclaimer: string;
  title?: string;
  reason?: string;
  metricsSummary?: {
    totalAssigned?: number;
    resolvedCount?: number;
    slaComplianceRate?: number;
    points?: number;
    tier?: PerformanceTier;
  };
}

export interface OfficerPerformanceProfile {
  officerId: string;
  officerName: string;
  userId?: string;
  fullName?: string;
  email?: string;
  phone?: string;
  designation?: string;
  department?: string;
  district?: string;
  subdivision?: string;
  block?: string;
  hierarchyLevel: GovernmentHierarchyLevel;
  performancePoints: number;
  performanceTier: PerformanceTier;
  totalAssignedComplaints: number;
  resolvedComplaints: number;
  pendingComplaints: number;
  escalatedComplaints: number;
  slaCompliantCount: number;
  slaComplianceRate: number; // percentage 0 - 100
  avgResolutionHours: number;
  criticalCasesResolved: number;
  citizenSatisfactionScore?: number;
  warningsCount: number;
  promotionRecommendation: PromotionRecommendationStatus;
  promotionRecommendationNotes?: string;
  recentLedger?: PerformanceLedgerEntry[];
  lastEvaluatedAt?: string;
}

export interface EscalationRecord {
  id: string;
  fromLevel: GovernmentHierarchyLevel;
  toLevel: GovernmentHierarchyLevel;
  fromAuthority: string;
  toAuthority: string;
  reason: string;
  escalatedAt: string;
  timestamp?: string;
  autoEscalated?: boolean;
  triggeredBy?: string;
  actor?: string;
  notes?: string;
  slaExceededHours?: number;
}

export interface Problem {
  id: string;
  title: string;
  titleHi?: string;
  description: string;
  descriptionHi?: string;
  category: ProblemCategory;
  district: string;
  village: string;
  subdivision?: string;
  block?: string;
  imageUrl?: string;
  pincode?: string;
  coordinates?: { lat: number; lng: number };
  latitude?: number;
  longitude?: number;
  department?: string;
  reportedAt?: string;
  reportedBy?: string;
  status: LifecycleStage;
  lifecycleStage?: LifecycleStage;
  priority?: Priority;
  supporters?: number;
  isSupportedByMe?: boolean;
  affectedPopulation?: number;
  populationImpacted?: number;
  affectedVillagesCount?: number;
  impactScore?: number; // 0-100
  impactBreakdown?: ImpactBreakdown;
  photos?: string[];
  evidencePhotos?: string[];
  aiAnalysis?: AIAnalysis;
  solutionMatches?: SolutionMatch[];
  activeTeam?: ActiveTeam;
  industryNeeds?: IndustryNeed[];
  timelineUpdates?: TimelineUpdate[];
  // Extended Real Challenge Model Fields
  originalComplaintText?: string;
  citizenId?: string;
  createdTimestamp?: string;
  location?: string;
  attachments?: string[];
  aiCategory?: string;
  aiSubcategory?: string;
  severity?: Priority;
  relevantDomain?: string;
  requiredExpertise?: string[];
  assignedUniversity?: string;
  assignedTeam?: string;
  assignedIndustryPartner?: string;
  progress?: number;
  resolutionInfo?: string;
  // Dual-Track Resolution Workflow Fields
  // 1. Ground Implementation / Authority Track
  isPhysicalCivicIssue?: boolean;
  assignedAuthority?: string;
  authorityDepartment?: string;
  authorityActionRequired?: string;
  authorityStatus?: AuthorityStatus;
  authorityExpectedResolution?: string;
  authorityVerificationEvidence?: string[];
  resolutionPhotos?: (string | ResolutionPhoto)[]; // Verified resolution AFTER photos
  // 2. University / R&D Track
  isRdSolutionUseful?: boolean;
  suggestedUniversity?: string;
  requiredLabExpertise?: string;
  suggestedTechnologySolutions?: string[];
  rdStatus?: RdStatus;
  prototypeResearchOutput?: string;
  // 3. Verified Scientist R&D Track
  isScientistRdEligible?: boolean;
  scientistRdStatus?: ScientistRdStatus;
  requiredResearchExpertise?: string[];
  scientistRdRecommendation?: string;
  researchProposalsCount?: number;
  withdrawn?: boolean;
  // 4. Government Administrative Hierarchy & Automatic Escalation Fields
  currentAuthorityLevel?: GovernmentHierarchyLevel;
  currentAuthority?: string;
  assignedDistrict?: string;
  assignedSubdivision?: string;
  assignedBlock?: string;
  assignedDepartment?: string;
  assignedAt?: string;
  slaDeadline?: string;
  slaHours?: number;
  escalationLevel?: number; // 0=Local, 1=Subdivision (SDO), 2=District (DC), 3=State
  escalationHistory?: EscalationRecord[];
  isEscalated?: boolean;
  clusterId?: string;
  isPromotedChallenge?: boolean;
  // Department, Employee Assignment & Geo-Tagged Camera Metadata
  departmentId?: string;
  assignedEmployeeId?: string;
  assignedEmployeeName?: string;
  locationAccuracy?: number;
  address?: string;
  geoCameraMedia?: GeoCameraMedia[];
  // AI Classification & Geo-Jurisdiction Fields
  categoryId?: string;
  subcategoryId?: string;
  zoneId?: string;
  areaId?: string;
  aiConfidence?: number;
  assignmentStatus?: 'PENDING_ASSIGNMENT' | 'ASSIGNED' | 'UNASSIGNED';
  multiIssue?: boolean;
  multiIssueDetails?: any[];
  secondaryTasks?: any[];
  tasks?: ComplaintTask[];
  // SLA, Escalation, Resolution Proof & Collaboration Fields
  slaDueAt?: string;
  slaStatus?: 'ON_TIME' | 'DUE_SOON' | 'BREACHED' | 'COMPLETED';
  escalatedAt?: string;
  escalatedBy?: string;
  escalationReason?: string;
  resolutionSubmittedAt?: string;
  citizenVerifiedAt?: string;
  collaborationCandidate?: boolean;
  collaborationReason?: string;
  reopenCount?: number;
  resolutionNotes?: string;
  resolutionLocation?: string;
  resolutionCoordinates?: string | { lat: number; lng: number };
  resolutionTimestamp?: string;
  resolutionSubmittedBy?: string;
  isRecurring?: boolean;
  recurringCount?: number;
  createdAt?: string;
  resolvedAt?: string;
  area?: string;
  assignedOfficerTitle?: string;
  assignedToName?: string;
}


export interface ResolutionPhoto {
  url: string;
  uploadedBy: string;
  uploadedAt: string;
  notes?: string;
}

export interface DistrictData {
  name: string;
  hindiName: string;
  zone: 'North Chotanagpur' | 'South Chotanagpur' | 'Santhal Pargana' | 'Kolhan' | 'Palamu';
  activeProblems: number;
  resolvedProblems: number;
  activeProjects: number;
  topUniversity: string;
  populationImpacted: number;
  pathD?: string;
  x?: number;
  y?: number;
}

export interface Notification {
  id: string;
  title: string;
  message: string;
  timestamp: string;
  read: boolean;
  type: 'info' | 'success' | 'alert' | 'match';
  targetRole?: UserRole;
  problemId?: string;
}

export interface ImpactStory {
  id: string;
  problemId: string;
  title: string;
  district: string;
  village: string;
  beforeProblem: string;
  affectedPopulation: number;
  leadUniversity: string;
  studentTeam: string;
  industryPartner: string;
  solutionDeployed: string;
  measurableResult: string;
  image: string;
  publishedDate: string;
}

export type ProfileTab =
  | 'profile'
  | 'performance'
  | 'edit-profile'
  | 'my-challenges'
  | 'supported-challenges'
  | 'my-innovations'
  | 'my-proposals'
  | 'settings';

export interface UserProfile {
  id: string;
  name: string;
  fullName?: string;
  role: UserRole;
  emailOrPhone: string;
  email?: string;
  phone?: string;
  organization?: string;
  department?: string;
  designation?: string;
  course?: string;
  branch?: string;
  avatar?: string;
  profilePhotoUrl?: string;
  country?: string;
  state?: string;
  district?: string;
  city?: string;
  village?: string;
  academicLevel?: string;
  universityCollege?: string;
  token?: string;
  preferredLanguage?: Language;
  createdAt?: string;
  challengesSubmittedCount?: number;
  challengesSupportedCount?: number;
  // Company / Industry Partner Fields
  companyType?: string;
  industryDomain?: string;
  website?: string;
  companyDescription?: string;
  areasOfExpertise?: string[];
  // Scientist / Researcher Fields
  scientistVerificationStatus?: ScientistVerificationStatus;
  researchField?: string;
  orcidId?: string;
  googleScholarUrl?: string;
  researchExperience?: string;
  supportingDocumentUrl?: string;
  institution?: string;
  // Government Administrative Hierarchy & Performance Fields
  hierarchyLevel?: GovernmentHierarchyLevel;
  subdivision?: string;
  block?: string;
  jurisdictionScope?: 'state' | 'district' | 'subdivision' | 'local';
  performancePoints?: number;
  performanceTier?: PerformanceTier;
  totalAssignedComplaints?: number;
  resolvedComplaints?: number;
  pendingComplaints?: number;
  escalatedComplaints?: number;
  slaCompliantCount?: number;
  slaComplianceRate?: number;
  avgResolutionHours?: number;
  criticalCasesResolved?: number;
  citizenSatisfactionScore?: number;
  warningsCount?: number;
  promotionRecommendation?: PromotionRecommendationStatus;
  promotionRecommendationNotes?: string;
  // Government Employee, Scientist & Admin Approval Fields
  approvalStatus?: AccountApprovalStatus;
  accountStatus?: AccountStatus;
  status?: AccountStatus | string;
  departmentId?: string;
  employeeId?: string;
  approvedBy?: string;
  approvedDate?: string;
  rejectionReason?: string;
  specialization?: string;
  qualification?: string;
  experience?: string;
  // Geo-Jurisdiction & Workload Fields
  zoneId?: string;
  areaId?: string;
  jurisdiction?: string[];
  activeComplaintWorkload?: number;
}


export type PartnershipSupportType =
  | 'CSR Funding / Financial Support'
  | 'Technology / Equipment'
  | 'Technical Team / Engineers'
  | 'Student/University Project Sponsorship'
  | 'Implementation Support'
  | 'Expert Mentorship'
  | 'Technology'
  | 'Mentorship'
  | 'CSR Funding'
  | 'Pilot Support'
  | 'Infrastructure'
  | 'Implementation Partnership';

export type PartnershipStatus =
  | 'Pending'
  | 'Under Review'
  | 'Accepted'
  | 'Active'
  | 'Declined'
  | 'Completed';

export interface PartnershipMilestone {
  id: string;
  title: string;
  targetDate?: string;
  status: 'Pending' | 'In Progress' | 'Completed';
  completedAt?: string;
  notes?: string;
}

export interface CompanyPartnership {
  id: string;
  companyId: string;
  companyName: string;
  companyEmail?: string;
  contactPerson?: string;
  challengeId?: string;
  challengeTitle?: string;
  innovationId?: string;
  innovationTitle?: string;
  supportType: PartnershipSupportType;
  supportTypes?: string[];
  message: string;
  proposedContribution?: string;
  proposedAmount?: string;
  timeline?: string;
  expectedImpact?: string;
  milestones?: PartnershipMilestone[];
  measurableImpact?: string;
  status: PartnershipStatus;
  feedbackOrNotes?: string;
  createdAt: string;
  updatedAt: string;
}

export interface InnovationAiAnalysis {
  problemRelevance?: number | string;
  technicalFeasibility?: number | string;
  potentialImpact?: number | string;
  feasibility?: string;
  impact?: string;
  requiredExpertise?: string[];
  suggestedTechnologies?: string[];
  possibleUniversityMatches?: string[];
  possibleAcademicMatches?: string[];
  similarSolutionAwareness?: string;
  prototypeScope?: string;
  aiMatchScore: number;
  matchScore?: number;
  matchExplanation?: string;
  explanation?: string;
}

export interface InnovationSubmission {
  id: string;
  challengeId: string;
  authorId: string;
  authorName: string;
  authorRole: UserRole;
  authorEmail?: string;
  authorPhone?: string;
  authorInstitution?: string;
  authorState?: string;
  authorCity?: string;
  title: string;
  problemUnderstanding: string;
  proposedSolution: string;
  technologyUsed: string[] | string;
  expectedImpact?: string;
  requiredExpertise: string[] | string;
  prototypeUrl?: string;
  teamMembers?: { name: string; role: string; email?: string }[] | string;
  supportingFiles?: string[];
  status: 'Idea Submitted' | 'AI Review' | 'Matched' | 'Team Formed' | 'Prototype' | 'Testing' | 'Pilot' | 'Deployed';
  aiAnalysis?: InnovationAiAnalysis;
  aiMatchScore: number;
  createdAt: string;
  updatedAt: string;
}

export interface Innovation {
  id: string;
  title: string;
  description: string;
  category?: string;
  domain?: string;
  stage?: string;
  creator?: {
    id?: string;
    name?: string;
    role?: UserRole;
    university?: string;
    state?: string;
  };
  institution?: string;
  metrics?: {
    feasibility?: number;
    scalability?: number;
    costEfficiency?: number;
    readinessScore?: number;
  };
  createdAt?: string;
}

// ==========================================
// AI / GIS COMPLAINT CLUSTERING & WORK ORDERS
// ==========================================
export type ClusterStatus =
  | 'Suggested'
  | 'Verified'
  | 'Assigned'
  | 'In Progress'
  | 'Resolved'
  | 'Rejected'
  | 'Pending Assignment'
  | 'Work Order Generated'
  | 'Dispatched'
  | 'detected'
  | 'verified'
  | 'assigned'
  | 'in_progress'
  | 'resolved'
  | 'rejected';

export type ClusterClassificationType = 'duplicate' | 'related' | 'standard';

export interface ComplaintCluster {
  id: string;
  clusterId?: string;
  title: string;
  clusterName?: string;
  description?: string;
  area: string;
  areaName?: string;
  district: string;
  category: string;
  categories?: string[];
  department: string;
  centerCoordinates: { lat: number; lng: number };
  centroid?: { lat: number; lng: number };
  centerLatitude?: number;
  centerLongitude?: number;
  radiusMeters: number;
  workZoneRadiusMeters?: number;
  complaintCount: number;
  complaintIds: string[];
  complaints?: any[];
  severity: Priority | string;
  status: ClusterStatus;
  aiSimilarityScore: number;
  aiConfidenceScore?: number;
  aiSummary?: string;
  suggestedAction?: string;
  suggestedTeam?: string;
  assignedTeam?: string;
  assignedWorkerId?: string;
  assignedWorkerName?: string;
  assignedAuthority?: string;
  assignedAt?: string;
  verifiedBy?: string;
  verifiedByOfficerId?: string;
  verifiedByOfficerName?: string;
  verifiedAt?: string;
  rejectionReason?: string;
  workOrderNotes?: string;
  isInnovationChallenge?: boolean;
  estimatedTripSavings?: number;
  estimatedCostSavingsInr?: number;
  estimatedTurnaroundReductionHrs?: number;
  createdAt: string;
  updatedAt: string;
  memberComplaints?: Problem[];
  // Classification: Exact/Semantic Duplicate vs Related Area Problem
  clusterType?: ClusterClassificationType;
  isDuplicateCluster?: boolean;
  isRelatedAreaCluster?: boolean;
  primaryComplaintId?: string;
  representativeComplaintTitle?: string;
  operationalExplanation?: string;
  responseTeamName?: string;
  slaHours?: number;
  slaDeadline?: string;
}

export interface ClusteredComplaintItem {
  complaint: Problem;
  distanceFromCentroidMeters: number;
  similarityToPrimary: number;
  isPrimaryCentroid: boolean;
}

export interface AreaWorkOrder {
  id: string;
  clusterId: string;
  title: string;
  assignedDepartment: string;
  assignedTeam?: string;
  assignedOfficer?: string;
  complaintCount: number;
  complaintIds: string[];
  status: string;
  priority: string;
  createdDate: string;
}

export interface ClusteringConfig {
  defaultRadiusMeters: number;
  similarityThreshold: number;
  minComplaintsForCluster: number;
}

// ==========================================
// STUDENT / UNIVERSITY IDEA AI ASSESSMENT (12-METRIC)
// ==========================================
export interface IdeaAiAssessment {
  id: string;
  innovationId: string;
  challengeId?: string;
  authorId?: string;
  overallScore?: number;
  overallPotentialScore?: number; // 0-100
  overallReason?: string;
  feasibilityScore: number; // 0-100
  feasibilityReason: string;
  scalabilityScore: number; // 0-100
  scalabilityReason: string;
  costEfficiencyScore: number; // 0-100
  costEfficiencyReason: string;
  impactScore: number; // 0-100
  impactReason: string;
  technicalComplexity: 'Low' | 'Medium' | 'High' | 'low' | 'medium' | 'high';
  technicalComplexityReason?: string;
  estimatedCost?: string;
  estimatedCostRange?: string;
  estimatedTimeline?: string;
  requiredTechnologies: string[];
  infrastructureRequirements: string[];
  requiredInfrastructure?: string[];
  majorRisks: string[];
  implementationRequirements: string[];
  recommendations: string[];
  aiExplanation?: string;
  aiModel?: string;
  modelIdentifier?: string;
  status?: string;
  disclaimer?: string;
  evaluatedAt: string;
  assessedAt?: string;
}

// ==========================================
// GOVERNMENT PROBLEM <-> STUDENT IDEA MATCHING
// ==========================================
export interface IdeaProblemMatch {
  id: string;
  innovationId: string;
  problemId?: string;
  clusterId?: string;
  challengeId?: string;
  problemTitle?: string;
  challengeTitle?: string;
  problemCategory?: string;
  challengeCategory?: string;
  department?: string;
  relevantDepartment?: string;
  district?: string;
  challengeDistrict?: string;
  area?: string;
  matchScore: number; // 0-100
  matchReason: string;
  potentialImpactSummary?: string;
  relevantComplaintsCount?: number;
  addressedComplaintIds?: string[];
  challengeStatus?: string;
  matchedAt?: string;
  createdAt?: string;
}



