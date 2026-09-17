import crypto from 'crypto';
import dotenv from 'dotenv';
import { Request, Response, NextFunction } from 'express';
import { UserRole, UserProfile, ScientistVerificationStatus, PerformanceTier, PromotionRecommendationStatus } from '../../frontend/types';

dotenv.config();

const SECRET: string = (() => {
  const secret = process.env.JWT_SECRET || process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!secret) {
    throw new Error(
      'FATAL SECURITY CONFIGURATION: JWT_SECRET (or SUPABASE_SERVICE_ROLE_KEY) environment variable is required to start the server. Fallback secrets are prohibited.'
    );
  }
  return secret;
})();

export interface AuthUser {
  id: string;
  name: string;
  fullName?: string;
  emailOrPhone: string;
  email?: string;
  phone?: string;
  role: UserRole;
  organization?: string;
  department?: string;
  designation?: string;
  course?: string;
  branch?: string;
  country?: string;
  state?: string;
  district?: string;
  city?: string;
  village?: string;
  academicLevel?: string;
  profilePhotoUrl?: string;
  preferredLanguage?: 'en' | 'hi' | 'hinglish';
  createdAt?: string;
  challengesSubmittedCount?: number;
  challengesSupportedCount?: number;
  companyType?: string;
  industryDomain?: string;
  website?: string;
  companyDescription?: string;
  areasOfExpertise?: string[];
  // Government Hierarchy & Administrative Scope
  hierarchyLevel?: 'local' | 'subdivision' | 'district' | 'state';
  subdivision?: string;
  block?: string;
  jurisdictionScope?: 'local' | 'subdivision' | 'district' | 'state';
  // Scientist / Researcher Fields
  scientistVerificationStatus?: ScientistVerificationStatus;
  researchField?: string;
  orcidId?: string;
  googleScholarUrl?: string;
  researchExperience?: string;
  supportingDocumentUrl?: string;
  institution?: string;
  // Government Officer Performance & Recognition Fields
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
  lastEvaluatedAt?: string;
  // Government Employee, Scientist & Admin Approval Fields
  approvalStatus?: 'PENDING_APPROVAL' | 'APPROVED' | 'REJECTED';
  accountStatus?: 'active' | 'pending' | 'deactivated';
  departmentId?: string;
  employeeId?: string;
  approvedBy?: string;
  approvedAt?: string;
  rejectionReason?: string;
  qualification?: string;
  specialization?: string;
  experience?: string;
  // Geo-Jurisdiction & Workload Fields
  zoneId?: string;
  areaId?: string;
  jurisdiction?: string[];
  activeComplaintWorkload?: number;
}

export interface AuthenticatedRequest extends Request {
  user?: AuthUser;
}

// Password Hashing using Node.js crypto scrypt (salted, memory-hard, GPU-resistant)
export function hashPassword(password: string): string {
  const salt = crypto.randomBytes(16).toString('hex');
  const derivedKey = crypto.scryptSync(password, salt, 64).toString('hex');
  return `${salt}:${derivedKey}`;
}

// Secure constant-time password verification
export function verifyPassword(password: string, combinedHash: string): boolean {
  try {
    const parts = combinedHash.split(':');
    if (parts.length !== 2) return false;
    const [salt, key] = parts;
    const derivedKey = crypto.scryptSync(password, salt, 64);
    const keyBuffer = Buffer.from(key, 'hex');
    if (derivedKey.length !== keyBuffer.length) return false;
    return crypto.timingSafeEqual(derivedKey, keyBuffer);
  } catch {
    return false;
  }
}

// Generate secure 6-digit numeric reset token for forgot-password flow
export function generateResetToken(): string {
  return crypto.randomInt(100000, 999999).toString();
}

// 1. Sign JWT Token
export function signToken(user: AuthUser, expiresInSeconds = 86400 * 30): string {
  const header = Buffer.from(JSON.stringify({ alg: 'HS256', typ: 'JWT' })).toString('base64url');
  const exp = Math.floor(Date.now() / 1000) + expiresInSeconds;
  const body = Buffer.from(JSON.stringify({ ...user, exp })).toString('base64url');
  const signature = crypto
    .createHmac('sha256', SECRET)
    .update(`${header}.${body}`)
    .digest('base64url');
  return `${header}.${body}.${signature}`;
}

// 2. Verify JWT Token
export function verifyToken(token: string): AuthUser | null {
  try {
    const parts = token.split('.');
    if (parts.length !== 3) return null;
    const [header, body, signature] = parts;
    const expectedSig = crypto
      .createHmac('sha256', SECRET)
      .update(`${header}.${body}`)
      .digest('base64url');

    if (signature !== expectedSig) return null;

    const payload = JSON.parse(Buffer.from(body, 'base64url').toString('utf-8'));
    if (payload.exp && payload.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }

    return {
      id: payload.id,
      name: payload.name,
      fullName: payload.fullName || payload.name,
      emailOrPhone: payload.emailOrPhone,
      email: payload.email,
      phone: payload.phone,
      role: payload.role as UserRole,
      organization: payload.organization,
      department: payload.department,
      designation: payload.designation,
      course: payload.course,
      branch: payload.branch,
      country: payload.country || 'India',
      state: payload.state,
      district: payload.district,
      city: payload.city,
      village: payload.village,
      academicLevel: payload.academicLevel,
      profilePhotoUrl: payload.profilePhotoUrl,
      preferredLanguage: payload.preferredLanguage || 'en',
      createdAt: payload.createdAt,
      challengesSubmittedCount: payload.challengesSubmittedCount,
      challengesSupportedCount: payload.challengesSupportedCount,
      companyType: payload.companyType,
      industryDomain: payload.industryDomain,
      website: payload.website,
      companyDescription: payload.companyDescription,
      areasOfExpertise: payload.areasOfExpertise,
      hierarchyLevel: payload.hierarchyLevel || (payload.role === 'government' || payload.role === 'government_employee' ? 'state' : undefined),
      subdivision: payload.subdivision,
      block: payload.block,
      jurisdictionScope: payload.jurisdictionScope || (payload.role === 'government' || payload.role === 'government_employee' ? 'state' : undefined),
      scientistVerificationStatus: payload.scientistVerificationStatus,
      researchField: payload.researchField,
      orcidId: payload.orcidId,
      googleScholarUrl: payload.googleScholarUrl,
      researchExperience: payload.researchExperience,
      supportingDocumentUrl: payload.supportingDocumentUrl,
      institution: payload.institution || payload.organization,
      approvalStatus: payload.approvalStatus || (payload.role === 'citizen' || payload.role === 'student' || payload.role === 'university' || payload.role === 'industry' || payload.role === 'admin' || payload.role === 'super_admin' ? 'APPROVED' : undefined),
      accountStatus: payload.accountStatus || 'active',
      departmentId: payload.departmentId,
      employeeId: payload.employeeId,
      approvedBy: payload.approvedBy,
      approvedAt: payload.approvedAt,
      rejectionReason: payload.rejectionReason,
      qualification: payload.qualification,
      specialization: payload.specialization,
      experience: payload.experience,
      zoneId: payload.zoneId,
      areaId: payload.areaId,
      jurisdiction: Array.isArray(payload.jurisdiction) ? payload.jurisdiction : undefined,
    };
  } catch (err) {
    return null;
  }
}

// 3. Authentication Middleware (Enforces Valid Server-Verified Session)
export function requireAuth(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication token required. Please sign in to perform this action.',
    });
    return;
  }

  const token = authHeader.slice(7).trim();
  const verifiedUser = verifyToken(token);

  if (!verifiedUser) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Invalid or expired session token. Please sign in again.',
    });
    return;
  }

  req.user = verifiedUser;
  next();
}

// Optional Auth (populates req.user if present, but doesn't block)
export function optionalAuth(
  req: AuthenticatedRequest,
  _res: Response,
  next: NextFunction
): void {
  const authHeader = req.headers.authorization;
  if (authHeader && authHeader.startsWith('Bearer ')) {
    const token = authHeader.slice(7).trim();
    const verifiedUser = verifyToken(token);
    if (verifiedUser) {
      req.user = verifiedUser;
    }
  }
  next();
}

// 4. Role Authorization Middleware (Server-Side Enforced)
export function requireRole(...allowedRoles: UserRole[]) {
  return (req: AuthenticatedRequest, res: Response, next: NextFunction): void => {
    if (!req.user) {
      res.status(401).json({
        error: 'Unauthorized',
        message: 'Authentication required before accessing this protected resource.',
      });
      return;
    }

    // Platform Super Admins have unrestricted administrative access
    if (req.user.role === 'admin' || req.user.role === 'super_admin') {
      next();
      return;
    }

    // Match requested roles, with government_employee interchangeable with government
    const userRole = req.user.role;
    const isGovMatch = (userRole === 'government' || userRole === 'government_employee') &&
      (allowedRoles.includes('government') || allowedRoles.includes('government_employee'));

    if (isGovMatch || allowedRoles.includes(userRole)) {
      next();
      return;
    }

    res.status(403).json({
      error: 'Forbidden',
      message: `Access denied. Action requires one of the following roles: [${allowedRoles.join(', ')}]. Your authenticated role is: ${req.user.role}.`,
    });
  };
}

// 4.1 Strict Admin-Only Middleware
export function requireAdmin(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication token required. Please log in as an administrator.',
    });
    return;
  }

  if (req.user.role !== 'admin' && req.user.role !== 'super_admin') {
    res.status(403).json({
      error: 'Forbidden',
      message: 'Access denied. Administrative credentials required for this operation.',
    });
    return;
  }

  next();
}

// 4.2 Account Approval Status Guard
export function requireApproved(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): void {
  if (!req.user) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication required.',
    });
    return;
  }

  // Admins bypass approval check
  if (req.user.role === 'admin' || req.user.role === 'super_admin') {
    next();
    return;
  }

  // Check account active state
  if (req.user.accountStatus === 'deactivated') {
    res.status(403).json({
      error: 'Account Deactivated',
      message: 'Your account has been deactivated by the administrator. Please contact support.',
    });
    return;
  }

  // Check approval status for government employees and scientists
  if (req.user.role === 'government_employee' || req.user.role === 'government' || req.user.role === 'scientist') {
    if (req.user.approvalStatus === 'PENDING_APPROVAL' || req.user.accountStatus === 'pending') {
      res.status(403).json({
        error: 'Pending Approval',
        approvalStatus: 'PENDING_APPROVAL',
        message: 'Your account is pending administrator approval. You will receive dashboard access once approved.',
      });
      return;
    }

    if (req.user.approvalStatus === 'REJECTED') {
      res.status(403).json({
        error: 'Registration Rejected',
        approvalStatus: 'REJECTED',
        message: req.user.rejectionReason
          ? `Your account registration has been rejected: ${req.user.rejectionReason}. Please contact the administrator.`
          : 'Your account registration has been rejected. Please contact the administrator.',
      });
      return;
    }
  }

  next();
}

// 5. Verified Scientist Authorization Middleware (Strict Server-Side Enforcement)
export async function requireVerifiedScientist(
  req: AuthenticatedRequest,
  res: Response,
  next: NextFunction
): Promise<void> {
  if (!req.user) {
    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      const token = authHeader.slice(7).trim();
      const verifiedUser = verifyToken(token);
      if (verifiedUser) {
        req.user = verifiedUser;
      }
    }
  }

  if (!req.user) {
    res.status(401).json({
      error: 'Unauthorized',
      message: 'Authentication token required. Please sign in with your verified scientist account.',
    });
    return;
  }

  // Government administrators have supervisory access
  if (req.user.role === 'government') {
    next();
    return;
  }

  // Must have scientist role
  if (req.user.role !== 'scientist') {
    res.status(403).json({
      error: 'Forbidden',
      message: `Access denied. Scientist R&D Track is strictly reserved for verified scientists and research organizations. Your authenticated role is: ${req.user.role}.`,
    });
    return;
  }

  // Live DB check if token does not already have VERIFIED status
  let status = req.user.scientistVerificationStatus;
  if (status !== 'VERIFIED') {
    try {
      const { Database } = await import('../database/db');
      const liveUser = await Database.findUserById(req.user.id);
      if (liveUser && liveUser.scientistVerificationStatus) {
        status = liveUser.scientistVerificationStatus;
        req.user.scientistVerificationStatus = status;
      }
    } catch {}
  }

  // Must have VERIFIED status
  if (status !== 'VERIFIED') {
    const currentStatus = status || 'PENDING_VERIFICATION';
    res.status(403).json({
      error: 'Forbidden',
      verificationStatus: currentStatus,
      message: `Scientist verification required. Your account status is: ${currentStatus}. Until verified by a Government Administrator, scientific R&D challenges and proposal submissions remain protected.`,
    });
    return;
  }

  next();
}

/**
 * Strict Server-Side Government Hierarchy Jurisdiction Verification
 * Validates whether a government user has administrative access to a complaint
 * based on their authority level, district, subdivision, block, and department.
 */
export function checkGovernmentJurisdiction(
  user: AuthUser,
  challenge: {
    district?: string;
    assignedDistrict?: string;
    assignedSubdivision?: string;
    assignedBlock?: string;
    village?: string;
    category?: string;
    assignedDepartment?: string;
    authorityDepartment?: string;
    currentAuthorityLevel?: string;
    escalationLevel?: number;
  }
): { allowed: boolean; reason?: string } {
  // Super Admins have universal oversight across all departments and jurisdictions
  if (user.role === 'admin' || user.role === 'super_admin') {
    return { allowed: true };
  }

  // Non-government users cannot perform government administrative actions
  if (user.role !== 'government' && user.role !== 'government_employee') {
    return {
      allowed: false,
      reason: `User role '${user.role}' is not authorized to perform government administrative operations.`,
    };
  }

  // 1. Strict Department Isolation Check
  const normUserDept = (user.departmentId || user.department || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  const normChallengeDept = (challenge.assignedDepartment || challenge.authorityDepartment || (challenge as any).departmentId || challenge.category || '').toLowerCase().replace(/[^a-z0-9]/g, '');
  if (normUserDept && normChallengeDept) {
    const isPwdDept = (normUserDept.includes('pwd') || normUserDept.includes('road')) && (normChallengeDept.includes('pwd') || normChallengeDept.includes('road'));
    const isWaterDept = normUserDept.includes('water') && normChallengeDept.includes('water');
    const isElecDept = (normUserDept.includes('elect') || normUserDept.includes('light')) && (normChallengeDept.includes('elect') || normChallengeDept.includes('light'));
    const isDrainageDept = (normUserDept.includes('drain') || normUserDept.includes('sewer')) && (normChallengeDept.includes('drain') || normChallengeDept.includes('sewer'));
    const isSanitationDept = (normUserDept.includes('waste') || normUserDept.includes('sanitat') || normUserDept.includes('clean')) && (normChallengeDept.includes('waste') || normChallengeDept.includes('sanitat') || normChallengeDept.includes('clean'));

    const isMunicipalUrban = (normUserDept.includes('municipal') || normUserDept.includes('urban')) &&
      (normChallengeDept.includes('municipal') || normChallengeDept.includes('urban') || normChallengeDept.includes('pwd') || normChallengeDept.includes('road') || normChallengeDept.includes('drain') || normChallengeDept.includes('waste'));

    const deptMatches = normUserDept === normChallengeDept ||
      normUserDept.includes(normChallengeDept) ||
      normChallengeDept.includes(normUserDept) ||
      isPwdDept || isWaterDept || isElecDept || isDrainageDept || isSanitationDept || isMunicipalUrban;

    if (!deptMatches) {
      if (!normUserDept.includes('administration') && !normUserDept.includes('general') && !normUserDept.includes('panchayat')) {
        return {
          allowed: false,
          reason: `Departmental mismatch: Officer belongs to '${user.departmentId || user.department}', but complaint is assigned to '${challenge.assignedDepartment || (challenge as any).departmentId || challenge.category}'.`,
        };
      }
    }
  }

  // 2. Strict Geo-Jurisdiction Boundaries Check (for local officers or officers with jurisdiction)
  const isDirectlyAssigned = (challenge as any).assignedEmployeeId === user.id;
  if (!isDirectlyAssigned && (user.role === 'government_employee' || (Array.isArray(user.jurisdiction) && user.jurisdiction.length > 0) || user.areaId)) {
    const areas = Array.isArray(user.jurisdiction) ? user.jurisdiction.map((a: string) => a.toLowerCase().trim()) : [];
    const challengeArea = ((challenge as any).areaId || challenge.village || (challenge as any).assignedArea || '').toLowerCase().trim();
    const challengeZone = ((challenge as any).zoneId || '').toLowerCase().trim();
    const userArea = (user.areaId || '').toLowerCase().trim();
    const userZone = (user.zoneId || '').toLowerCase().trim();

    let areaMatched = false;
    if (areas.length > 0 && challengeArea) {
      areaMatched = areas.some((a: string) => challengeArea === a || challengeArea.includes(a) || a.includes(challengeArea));
    } else if (userArea && challengeArea) {
      areaMatched = userArea === challengeArea || challengeArea.includes(userArea) || userArea.includes(challengeArea);
    }

    if ((areas.length > 0 || userArea) && challengeArea) {
      if (!areaMatched) {
        return {
          allowed: false,
          reason: `Jurisdiction mismatch: Complaint in area '${challengeArea}' is outside officer's authorized jurisdiction.`,
        };
      }
    } else if (userZone && challengeZone && userZone !== challengeZone) {
      return {
        allowed: false,
        reason: `Zone mismatch: Complaint is in zone '${challengeZone}', but officer is in zone '${userZone}'.`,
      };
    }
  }

  const userLevel = user.hierarchyLevel || user.jurisdictionScope || 'state';

  // 3. STATE LEVEL AUTHORITY: Statewide supervision across all 24 districts
  if (userLevel === 'state') {
    return { allowed: true };
  }

  const challengeDistrict = (challenge.assignedDistrict || challenge.district || '').trim().toLowerCase();
  const userDistrict = (user.district || '').trim().toLowerCase();

  // 4. DISTRICT / DC LEVEL AUTHORITY: Scoped to their specific district
  if (userLevel === 'district') {
    if (userDistrict && challengeDistrict && userDistrict !== challengeDistrict) {
      return {
        allowed: false,
        reason: `District jurisdiction mismatch: Officer is assigned to '${user.district}', but complaint belongs to '${challenge.assignedDistrict || challenge.district}'.`,
      };
    }
    return { allowed: true };
  }

  const challengeSubdivision = (challenge.assignedSubdivision || '').trim().toLowerCase();
  const userSubdivision = (user.subdivision || '').trim().toLowerCase();

  // 5. SUBDIVISION / SDO LEVEL AUTHORITY: Scoped to their specific subdivision
  if (userLevel === 'subdivision') {
    if (userDistrict && challengeDistrict && userDistrict !== challengeDistrict) {
      return {
        allowed: false,
        reason: `District jurisdiction mismatch: Officer is assigned to district '${user.district}', but complaint is in '${challenge.assignedDistrict || challenge.district}'.`,
      };
    }
    if (userSubdivision && challengeSubdivision && userSubdivision !== challengeSubdivision) {
      return {
        allowed: false,
        reason: `Subdivision jurisdiction mismatch: Officer is assigned to subdivision '${user.subdivision}', but complaint is in '${challenge.assignedSubdivision}'.`,
      };
    }
    return { allowed: true };
  }

  // 6. LOCAL / FIELD AUTHORITY: Scoped to block/village
  if (userLevel === 'local') {
    if (userDistrict && challengeDistrict && userDistrict !== challengeDistrict) {
      return {
        allowed: false,
        reason: `District jurisdiction mismatch: Field officer is assigned to '${user.district}', but complaint is in '${challenge.assignedDistrict || challenge.district}'.`,
      };
    }
    if (userSubdivision && challengeSubdivision && userSubdivision !== challengeSubdivision) {
      return {
        allowed: false,
        reason: `Subdivision jurisdiction mismatch: Field officer is assigned to subdivision '${user.subdivision}', but complaint is in '${challenge.assignedSubdivision}'.`,
      };
    }

    const challengeBlock = (challenge.assignedBlock || challenge.village || '').trim().toLowerCase();
    const userBlock = (user.block || user.village || '').trim().toLowerCase();
    if (userBlock && challengeBlock && userBlock !== challengeBlock && !challengeBlock.includes(userBlock) && !userBlock.includes(challengeBlock)) {
      return {
        allowed: false,
        reason: `Local block jurisdiction mismatch: Officer is assigned to block '${user.block}', but complaint is in '${challenge.assignedBlock || challenge.village}'.`,
      };
    }
  }

  return { allowed: true };
}



