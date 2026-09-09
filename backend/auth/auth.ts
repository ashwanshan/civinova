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
      hierarchyLevel: payload.hierarchyLevel || (payload.role === 'government' ? 'state' : undefined),
      subdivision: payload.subdivision,
      block: payload.block,
      jurisdictionScope: payload.jurisdictionScope || (payload.role === 'government' ? 'state' : undefined),
      scientistVerificationStatus: payload.scientistVerificationStatus,
      researchField: payload.researchField,
      orcidId: payload.orcidId,
      googleScholarUrl: payload.googleScholarUrl,
      researchExperience: payload.researchExperience,
      supportingDocumentUrl: payload.supportingDocumentUrl,
      institution: payload.institution || payload.organization,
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

    // Government / Platform Admins have super-user management rights
    if (req.user.role === 'government' || allowedRoles.includes(req.user.role)) {
      next();
      return;
    }

    res.status(403).json({
      error: 'Forbidden',
      message: `Access denied. Action requires one of the following roles: [${allowedRoles.join(', ')}]. Your authenticated role is: ${req.user.role}.`,
    });
  };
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
  // Non-government users cannot perform government administrative actions
  if (user.role !== 'government') {
    return {
      allowed: false,
      reason: `User role '${user.role}' is not authorized to perform government administrative operations.`,
    };
  }

  const userLevel = user.hierarchyLevel || user.jurisdictionScope || 'state';

  // 1. STATE LEVEL AUTHORITY: Statewide supervision across all 24 districts
  if (userLevel === 'state') {
    return { allowed: true };
  }

  const challengeDistrict = (challenge.assignedDistrict || challenge.district || '').trim().toLowerCase();
  const userDistrict = (user.district || '').trim().toLowerCase();

  // 2. DISTRICT / DC LEVEL AUTHORITY: Scoped to their specific district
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

  // 3. SUBDIVISION / SDO LEVEL AUTHORITY: Scoped to their specific subdivision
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

  // 4. LOCAL / FIELD / DEPARTMENT AUTHORITY: Scoped to block/village & department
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

    // Check department match if specified
    const userDept = (user.department || '').trim().toLowerCase();
    const challengeDept = (challenge.assignedDepartment || challenge.authorityDepartment || challenge.category || '').trim().toLowerCase();
    if (userDept && challengeDept && !challengeDept.includes(userDept) && !userDept.includes(challengeDept)) {
      // Allow general administrative officers, but restrict specific department conflicts
      if (!userDept.includes('administration') && !userDept.includes('general') && !userDept.includes('panchayat')) {
        return {
          allowed: false,
          reason: `Departmental mismatch: Officer belongs to '${user.department}', but complaint is assigned to '${challenge.assignedDepartment || challenge.category}'.`,
        };
      }
    }

    return { allowed: true };
  }

  return { allowed: true };
}



