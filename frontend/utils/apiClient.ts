import {
  Problem,
  Notification,
  TeamMember,
  UserProfile,
  UserRole,
  InnovationSubmission,
  CompanyPartnership,
  ResearchProposal,
  OfficerPerformanceProfile,
  PerformanceLedgerEntry,
  PerformanceTier,
  GovernmentHierarchyLevel,
  ComplaintCluster,
  IdeaAiAssessment,
  IdeaProblemMatch,
  Department,
  AuditLog,
  GeoCameraMedia,
  ComplaintTask,
} from '../types';

function getApiBaseUrl(): string {
  if (typeof window !== 'undefined' && window.location) {
    const { hostname, port, protocol } = window.location;
    // On any production domain or remote IP (e.g. AWS EC2 13.60.31.87), always use relative /api
    if (hostname !== 'localhost' && hostname !== '127.0.0.1') {
      return '/api';
    }
    // On local development, route directly to local backend port 3001
    if (port !== '3001') {
      return `${protocol}//${hostname}:3001/api`;
    }
  }

  const envUrl = (import.meta as any).env?.VITE_API_URL;
  if (envUrl && typeof envUrl === 'string' && envUrl.trim() !== '') {
    return envUrl.trim().replace(/\/+$/, '');
  }

  return '/api';
}

const API_BASE = getApiBaseUrl();
const TOKEN_KEY = 'civinova_auth_token';

export interface DuplicateCheckResult {
  hasDuplicate: boolean;
  topMatch: {
    id: string;
    title: string;
    description: string;
    location: string;
    district: string;
    category: string;
    status: string;
    similarityPercentage: number;
  } | null;
  similarMatches: any[];
}

export interface DbStatusResult {
  status: 'connected' | 'disconnected';
  isConnected: boolean;
  databaseType: string;
  challengesCount: number;
  notificationsCount: number;
  message: string;
}

export class ApiClient {
  private static getHeaders(extraHeaders: Record<string, string> = {}): Record<string, string> {
    const headers: Record<string, string> = {
      'Content-Type': 'application/json',
      ...extraHeaders,
    };
    const token = typeof window !== 'undefined' ? localStorage.getItem(TOKEN_KEY) : null;
    if (token) {
      headers['Authorization'] = `Bearer ${token}`;
    }
    return headers;
  }

  static setAuthToken(token: string) {
    if (typeof window !== 'undefined') {
      localStorage.setItem(TOKEN_KEY, token);
    }
  }

  static getAuthToken(): string | null {
    if (typeof window !== 'undefined') {
      return localStorage.getItem(TOKEN_KEY);
    }
    return null;
  }

  static clearAuthToken() {
    if (typeof window !== 'undefined') {
      localStorage.removeItem(TOKEN_KEY);
      sessionStorage.removeItem(TOKEN_KEY);
    }
  }

  // Authentication
  static async login(credentials: {
    emailOrPhone: string;
    password?: string;
    role?: string;
    name?: string;
    organization?: string;
  }): Promise<{ user: UserProfile; token: string; message: string }> {
    const res = await fetch(`${API_BASE}/auth/login`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(credentials),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Login failed');
    }
    const data = await res.json();
    if (data.token) this.setAuthToken(data.token);
    return data;
  }

  static async register(userProfile: {
    role?: UserRole;
    name?: string;
    fullName?: string;
    contactPerson?: string;
    officerName?: string;
    emailOrPhone: string;
    email?: string;
    phone?: string;
    password?: string;
    confirmPassword?: string;
    preferredLanguage?: string;
    country?: string;
    state?: string;
    district?: string;
    city?: string;
    village?: string;
    academicLevel?: string;
    organization?: string;
    department?: string;
    departmentId?: string;
    designation?: string;
    employeeId?: string;
    qualification?: string;
    specialization?: string;
    experience?: string;
    course?: string;
    branch?: string;
    profilePhotoUrl?: string;
    companyType?: string;
    industryDomain?: string;
    website?: string;
    companyDescription?: string;
    areasOfExpertise?: string[];
    institution?: string;
    researchField?: string;
    orcidId?: string;
    googleScholarUrl?: string;
    researchExperience?: string;
    supportingDocumentUrl?: string;
  }): Promise<{ user: UserProfile; token?: string; message: string; isPendingApproval?: boolean }> {
    const res = await fetch(`${API_BASE}/auth/register`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(userProfile),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Registration failed');
    }
    const data = await res.json();
    if (data.token) this.setAuthToken(data.token);
    return data;
  }

  static async getMe(): Promise<UserProfile | null> {
    const token = this.getAuthToken();
    if (!token) return null;
    try {
      const res = await fetch(`${API_BASE}/auth/me`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        this.clearAuthToken();
        return null;
      }
      const data = await res.json();
      return data.user;
    } catch {
      return null;
    }
  }

  // Profile Management
  static async updateProfile(updates: {
    fullName?: string;
    name?: string;
    email?: string;
    phone?: string;
    profilePhotoUrl?: string;
    preferredLanguage?: string;
    country?: string;
    state?: string;
    district?: string;
    city?: string;
    village?: string;
    academicLevel?: string;
    organization?: string;
    department?: string;
    designation?: string;
    course?: string;
    branch?: string;
    companyType?: string;
    industryDomain?: string;
    website?: string;
    companyDescription?: string;
    areasOfExpertise?: string[];
  }): Promise<{ user: UserProfile; message: string }> {
    const res = await fetch(`${API_BASE}/auth/profile`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify(updates),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to update profile');
    }
    return await res.json();
  }

  // Innovation Contributions (National Innovation Track)
  static async submitInnovation(
    challengeId: string,
    data: {
      title: string;
      problemUnderstanding: string;
      proposedSolution: string;
      technologyUsed?: string[];
      expectedImpact?: string;
      requiredExpertise?: string[];
      prototypeUrl?: string;
      teamMembers?: { name: string; role: string; email?: string }[];
      supportingFiles?: string[];
    }
  ): Promise<InnovationSubmission> {
    const res = await fetch(`${API_BASE}/challenges/${challengeId}/innovations`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to submit innovation');
    }
    return await res.json();
  }

  static async getInnovationsForChallenge(challengeId: string): Promise<InnovationSubmission[]> {
    try {
      const res = await fetch(`${API_BASE}/challenges/${challengeId}/innovations`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        return [];
      }
      return await res.json();
    } catch {
      return [];
    }
  }

  static async getMyInnovations(): Promise<InnovationSubmission[]> {
    try {
      const res = await fetch(`${API_BASE}/innovations/my`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        return [];
      }
      return await res.json();
    } catch {
      return [];
    }
  }

  static async getAllInnovations(): Promise<InnovationSubmission[]> {
    try {
      const res = await fetch(`${API_BASE}/innovations`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  static async updateInnovationStatus(
    id: string,
    status: string,
    notes?: string
  ): Promise<InnovationSubmission> {
    const res = await fetch(`${API_BASE}/innovations/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ status, notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to update innovation status');
    }
    return await res.json();
  }

  static async updateInnovationTeam(
    id: string,
    teamMembers: TeamMember[]
  ): Promise<InnovationSubmission> {
    const res = await fetch(`${API_BASE}/innovations/${encodeURIComponent(id)}/team`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ teamMembers }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to update innovation team');
    }
    return await res.json();
  }

  static async createPartnership(data: Partial<CompanyPartnership>): Promise<CompanyPartnership> {
    const res = await fetch(`${API_BASE}/partnerships`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to submit partnership offer');
    }
    return await res.json();
  }

  static async getMyPartnerships(): Promise<CompanyPartnership[]> {
    try {
      const res = await fetch(`${API_BASE}/partnerships/my`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  static async getChallengePartnerships(challengeId: string): Promise<CompanyPartnership[]> {
    try {
      const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(challengeId)}/partnerships`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  static async getInnovationPartnerships(innovationId: string): Promise<CompanyPartnership[]> {
    try {
      const res = await fetch(`${API_BASE}/innovations/${encodeURIComponent(innovationId)}/partnerships`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  static async getAllPartnerships(): Promise<CompanyPartnership[]> {
    try {
      const res = await fetch(`${API_BASE}/partnerships`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  static async updatePartnershipStatus(
    id: string,
    status: string,
    feedbackOrNotes?: string,
    milestones?: any[],
    measurableImpact?: string
  ): Promise<CompanyPartnership> {
    const res = await fetch(`${API_BASE}/partnerships/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ status, feedbackOrNotes, milestones, measurableImpact }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to update partnership status');
    }
    return await res.json();
  }

  // ==========================================
  // Verified Scientist R&D Track Methods
  // ==========================================
  static async getScientistChallenges(): Promise<Problem[]> {
    try {
      const res = await fetch(`${API_BASE}/scientist/challenges`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        if (res.status === 403) {
          throw new Error('VERIFICATION_REQUIRED');
        }
        return [];
      }
      return await res.json();
    } catch (err: any) {
      if (err.message === 'VERIFICATION_REQUIRED') throw err;
      return [];
    }
  }

  static async submitResearchProposal(data: {
    challengeId: string;
    title: string;
    abstract: string;
    methodology: string;
    expectedOutcome?: string;
    requiredResources?: string;
    timeline?: string;
  }): Promise<ResearchProposal> {
    const res = await fetch(`${API_BASE}/scientist/proposals`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to submit research proposal');
    }
    return await res.json();
  }

  static async getMyResearchProposals(): Promise<ResearchProposal[]> {
    try {
      const res = await fetch(`${API_BASE}/scientist/my-proposals`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  static async getChallengeResearchProposals(challengeId: string): Promise<ResearchProposal[]> {
    try {
      const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(challengeId)}/research-proposals`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  // Government Admin Scientist Verification
  static async getPendingScientists(): Promise<UserProfile[]> {
    try {
      const res = await fetch(`${API_BASE}/admin/scientists/pending`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  static async updateScientistVerification(
    userId: string,
    status: 'VERIFIED' | 'REJECTED' | 'PENDING_VERIFICATION'
  ): Promise<{ user: UserProfile; message: string }> {
    const res = await fetch(`${API_BASE}/admin/scientists/${encodeURIComponent(userId)}/verification`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify({ status }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to update verification status');
    }
    return await res.json();
  }

  // Official Resolution Evidence (Before / After Gallery)
  static async uploadResolutionEvidence(
    challengeId: string,
    photoUrl: string,
    notes?: string
  ): Promise<Problem> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(challengeId)}/resolution-evidence`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ photoUrl, notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to upload resolution evidence');
    }
    return await res.json();
  }

  static async chatWithAi(
    message: string,
    history?: any[],
    context?: any
  ): Promise<{
    reply: string;
    detectedLanguage: 'hi' | 'hinglish' | 'en';
    action?: { label: string; view?: string; problemId?: string };
    trackingId?: string;
  }> {
    const res = await fetch(`${API_BASE}/ai/chat`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ message, history, context }),
    });
    if (!res.ok) {
      throw new Error('Failed to get AI response');
    }
    return await res.json();
  }

  static async changePassword(passwords: {
    currentPassword: string;
    newPassword: string;
    confirmNewPassword?: string;
  }): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/auth/change-password`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(passwords),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to change password');
    }
    return await res.json();
  }

  static async forgotPassword(emailOrPhone: string): Promise<{ message: string; resetCode?: string }> {
    const res = await fetch(`${API_BASE}/auth/forgot-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ emailOrPhone }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to request password reset');
    }
    return await res.json();
  }

  static async resetPassword(data: {
    token: string;
    newPassword: string;
    confirmNewPassword?: string;
  }): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/auth/reset-password`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to reset password');
    }
    return await res.json();
  }

  static async uploadAvatar(avatar: string): Promise<{ user: UserProfile; profilePhotoUrl: string; message: string }> {
    const res = await fetch(`${API_BASE}/auth/upload-avatar`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ avatar }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to upload photo');
    }
    return await res.json();
  }

  static async uploadMedia(
    imageData: string,
    type: 'evidence' | 'avatar' = 'evidence',
    fileNamePrefix?: string
  ): Promise<{ url: string; path: string }> {
    const res = await fetch(`${API_BASE}/storage/upload`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ image: imageData, type, fileNamePrefix }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to upload media to cloud storage');
    }
    return await res.json();
  }

  static async deleteAccount(password: string): Promise<{ success: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/auth/account`, {
      method: 'DELETE',
      headers: this.getHeaders(),
      body: JSON.stringify({ password }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to delete account');
    }
    const data = await res.json();
    this.clearAuthToken();
    return data;
  }

  static async getMyChallenges(): Promise<Problem[]> {
    try {
      const res = await fetch(`${API_BASE}/user/my-challenges`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  static async getSupportedChallenges(): Promise<Problem[]> {
    try {
      const res = await fetch(`${API_BASE}/user/supported-challenges`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  // Database Diagnostic
  static async getDbStatus(): Promise<DbStatusResult> {
    try {
      const res = await fetch(`${API_BASE}/db-status`);
      if (!res.ok) throw new Error(`HTTP ${res.status}`);
      return await res.json();
    } catch (err: any) {
      return {
        status: 'disconnected',
        isConnected: false,
        databaseType: 'Unavailable',
        challengesCount: 0,
        notificationsCount: 0,
        message: 'Could not connect to API server or database.',
      };
    }
  }

  // Challenges
  static async getChallenges(filter?: {
    scope?: string;
    district?: string;
    subdivision?: string;
    block?: string;
    department?: string;
  }): Promise<Problem[]> {
    try {
      let url = `${API_BASE}/challenges`;
      if (filter) {
        const params = new URLSearchParams();
        if (filter.scope) params.append('scope', filter.scope);
        if (filter.district) params.append('district', filter.district);
        if (filter.subdivision) params.append('subdivision', filter.subdivision);
        if (filter.block) params.append('block', filter.block);
        if (filter.department) params.append('department', filter.department);
        const q = params.toString();
        if (q) url += `?${q}`;
      }
      const res = await fetch(url, {
        headers: this.getHeaders(),
      });
      if (!res.ok) {
        if (res.status === 503) {
          console.warn('Database offline or unconfigured.');
        }
        return [];
      }
      return await res.json();
    } catch (err) {
      console.error('Failed to fetch challenges from API:', err);
      return [];
    }
  }

  // Escalation System
  static async escalateChallenge(id: string, reason: string, notes?: string): Promise<{ success: boolean; challenge: Problem; message: string }> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/escalate`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason, notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to escalate challenge');
    }
    return await res.json();
  }

  static async triggerEscalationCheck(): Promise<{ success: boolean; result: any; timestamp: string }> {
    const res = await fetch(`${API_BASE}/admin/escalation/trigger-check`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to trigger escalation check');
    }
    return await res.json();
  }

  static async getEscalationHistory(id: string): Promise<any> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/escalation-history`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch escalation history');
    }
    return await res.json();
  }

  static async getChallengeById(id: string): Promise<Problem | null> {
    try {
      const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return null;
      return await res.json();
    } catch (err) {
      console.error(`Failed to fetch challenge ${id}:`, err);
      return null;
    }
  }

  static async checkDuplicate(candidate: {
    title?: string;
    description: string;
    category?: string;
    subcategory?: string;
    district?: string;
    village?: string;
  }): Promise<DuplicateCheckResult> {
    try {
      const res = await fetch(`${API_BASE}/challenges/check-duplicate`, {
        method: 'POST',
        headers: this.getHeaders(),
        body: JSON.stringify(candidate),
      });
      if (!res.ok) throw new Error(`HTTP error ${res.status}`);
      return await res.json();
    } catch (err) {
      console.error('Failed to check duplicates:', err);
      return { hasDuplicate: false, topMatch: null, similarMatches: [] };
    }
  }

  static async createChallenge(problem: Problem): Promise<Problem> {
    const res = await fetch(`${API_BASE}/challenges`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(problem),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `HTTP error ${res.status}`);
    }
    return await res.json();
  }

  static async supportChallenge(id: string): Promise<Problem> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/support`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error(`Failed to support challenge ${id}`);
    return await res.json();
  }

  static async updateStatus(
    id: string,
    newStatus: string,
    actor: string,
    notes: string
  ): Promise<Problem> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ newStatus, actor, notes }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to update status for ${id}`);
    }
    return await res.json();
  }

  static async acceptChallenge(
    id: string,
    universityName: string,
    facultyMentor: string
  ): Promise<Problem> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/accept`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ universityName, facultyMentor }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to accept challenge ${id}`);
    }
    return await res.json();
  }

  static async updateAuthorityStatus(
    id: string,
    payload: {
      status: string;
      actionRequired?: string;
      evidence?: string[];
      notes?: string;
      actor?: string;
      assignedDepartment?: string;
      assignedAuthority?: string;
    }
  ): Promise<Problem> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/authority-status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to update authority status for ${id}`);
    }
    return await res.json();
  }

  static async updateRdStatus(
    id: string,
    payload: {
      rdStatus: string;
      prototypeResearchOutput?: string;
      notes?: string;
      actor?: string;
    }
  ): Promise<Problem> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/rd-status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to update R&D status for ${id}`);
    }
    return await res.json();
  }

  static async assignTeam(
    id: string,
    teamName: string,
    students: TeamMember[]
  ): Promise<Problem> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/team`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ teamName, students }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to assign team for ${id}`);
    }
    return await res.json();
  }

  static async pledgeSupport(
    id: string,
    needId: string,
    partnerName: string
  ): Promise<Problem> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/pledge`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ needId, partnerName }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to pledge support for ${id}`);
    }
    return await res.json();
  }

  static async withdrawChallenge(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}`, {
      method: 'DELETE',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to withdraw challenge ${id}`);
    }
    return res.ok;
  }

  static async analyzeText(
    text: string,
    overrides?: { district?: string; village?: string; language?: string }
  ): Promise<any> {
    const res = await fetch(`${API_BASE}/analyze-challenge`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ text, ...overrides }),
    });
    if (!res.ok) throw new Error('Failed to analyze challenge');
    return await res.json();
  }

  static async resolveComplaint(
    id: string,
    payload: {
      photoUrl?: string;
      resolutionPhotos?: string[];
      notes: string;
      location?: string;
      coordinates?: { lat: number; lng: number };
      timestamp?: string;
    }
  ): Promise<{ success: boolean; challenge: Problem; message: string }> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/resolve`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to submit resolution for ${id}`);
    }
    return await res.json();
  }

  static async verifyComplaintResolution(
    id: string,
    action: 'CONFIRM' | 'REOPEN',
    feedback?: string
  ): Promise<{ success: boolean; challenge: Problem; reopened: boolean; message: string }> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/verify-resolution`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ action, feedback }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to verify resolution for ${id}`);
    }
    return await res.json();
  }

  static async escalateComplaint(
    id: string,
    reason: string,
    notes?: string
  ): Promise<{ success: boolean; challenge: Problem; message: string }> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/escalate`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason, notes }),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to escalate complaint ${id}`);
    }
    return await res.json();
  }

  static async getRecurringStatus(
    id: string
  ): Promise<{
    challengeId: string;
    isRecurring: boolean;
    recurringCount: number;
    collaborationCandidate: boolean;
    collaborationReason?: string;
    department: string;
    area: string;
  }> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/recurring-status`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const errData = await res.json().catch(() => ({}));
      throw new Error(errData.message || errData.error || `Failed to fetch recurring status for ${id}`);
    }
    return await res.json();
  }


  static async getNotifications(): Promise<Notification[]> {
    try {
      const res = await fetch(`${API_BASE}/notifications`, {
        headers: this.getHeaders(),
      });
      if (!res.ok) return [];
      return await res.json();
    } catch {
      return [];
    }
  }

  static async markNotificationRead(id: string): Promise<boolean> {
    const res = await fetch(`${API_BASE}/notifications/${encodeURIComponent(id)}/read`, {
      method: 'PATCH',
      headers: this.getHeaders(),
    });
    return res.ok;
  }

  // ============================================================
  // GOVERNMENT OFFICER PERFORMANCE & RECOGNITION API CLIENT
  // ============================================================

  /**
   * Fetch authenticated officer's own performance profile & recent points ledger
   */
  static async getMyPerformance(): Promise<OfficerPerformanceProfile> {
    const res = await fetch(`${API_BASE}/officers/me/performance`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch your performance profile');
    }
    return await res.json();
  }

  /**
   * Fetch list of officers with performance profiles scoped by senior officer jurisdiction
   */
  static async getOfficersPerformance(filters?: {
    district?: string;
    subdivision?: string;
    block?: string;
    department?: string;
    hierarchyLevel?: GovernmentHierarchyLevel;
    performanceTier?: PerformanceTier;
  }): Promise<OfficerPerformanceProfile[]> {
    const params = new URLSearchParams();
    if (filters?.district) params.append('district', filters.district);
    if (filters?.subdivision) params.append('subdivision', filters.subdivision);
    if (filters?.block) params.append('block', filters.block);
    if (filters?.department) params.append('department', filters.department);
    if (filters?.hierarchyLevel) params.append('hierarchyLevel', filters.hierarchyLevel);
    if (filters?.performanceTier) params.append('performanceTier', filters.performanceTier);

    const qs = params.toString();
    const url = `${API_BASE}/officers/performance${qs ? `?${qs}` : ''}`;

    const res = await fetch(url, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch officers performance list');
    }
    return await res.json();
  }

  /**
   * Fetch single officer performance profile
   */
  static async getOfficerPerformance(id: string): Promise<OfficerPerformanceProfile> {
    const res = await fetch(`${API_BASE}/officers/${encodeURIComponent(id)}/performance`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch officer performance profile');
    }
    return await res.json();
  }

  /**
   * Fetch audit ledger entries for an officer
   */
  static async getOfficerLedger(id: string): Promise<PerformanceLedgerEntry[]> {
    const res = await fetch(`${API_BASE}/officers/${encodeURIComponent(id)}/ledger`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch officer audit ledger');
    }
    return await res.json();
  }

  // ==========================================
  // AI/GIS COMPLAINT CLUSTERING & WORK ORDERS (FEATURES 1, 2, 3)
  // ==========================================

  static async getClusters(filters?: {
    district?: string;
    category?: string;
    status?: string;
  }): Promise<ComplaintCluster[]> {
    const params = new URLSearchParams();
    if (filters?.district) params.append('district', filters.district);
    if (filters?.category) params.append('category', filters.category);
    if (filters?.status) params.append('status', filters.status);

    const qs = params.toString();
    const url = `${API_BASE}/clusters${qs ? `?${qs}` : ''}`;
    const res = await fetch(url, { headers: this.getHeaders() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch clusters');
    }
    return await res.json();
  }

  static async getClusterById(id: string): Promise<ComplaintCluster & { memberComplaints?: Problem[] }> {
    const res = await fetch(`${API_BASE}/clusters/${encodeURIComponent(id)}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch cluster details');
    }
    return await res.json();
  }

  static async triggerClusteringSweep(radiusMeters?: number): Promise<{
    message: string;
    clustersCreatedOrUpdated: number;
    clusters: ComplaintCluster[];
  }> {
    const res = await fetch(`${API_BASE}/clusters/generate`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ radiusMeters }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to trigger clustering sweep');
    }
    return await res.json();
  }

  static async verifyCluster(id: string, notes?: string): Promise<{
    message: string;
    cluster: ComplaintCluster;
  }> {
    const res = await fetch(`${API_BASE}/clusters/${encodeURIComponent(id)}/verify`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ notes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to verify cluster');
    }
    return await res.json();
  }

  static async rejectCluster(id: string, reason?: string): Promise<{
    message: string;
    cluster: ComplaintCluster;
  }> {
    const res = await fetch(`${API_BASE}/clusters/${encodeURIComponent(id)}/reject`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to reject cluster');
    }
    return await res.json();
  }

  static async assignClusterWorkOrder(
    id: string,
    data: {
      assignedTeam?: string;
      assignedWorkerId?: string;
      assignedWorkerName?: string;
      workOrderNotes?: string;
    }
  ): Promise<{
    message: string;
    cluster: ComplaintCluster;
  }> {
    const res = await fetch(`${API_BASE}/clusters/${encodeURIComponent(id)}/assign`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to assign cluster work order');
    }
    return await res.json();
  }

  static async promoteClusterToChallenge(id: string): Promise<{
    message: string;
    cluster: ComplaintCluster;
  }> {
    const res = await fetch(`${API_BASE}/clusters/${encodeURIComponent(id)}/promote-challenge`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to promote cluster');
    }
    return await res.json();
  }

  static async getNearbyRelatedComplaints(id: string, radius?: number): Promise<{
    complaintId: string;
    radiusMeters: number;
    totalNearby: number;
    matches: Array<{
      complaint: Problem;
      distanceMeters: number;
      similarityScore: number;
      isSameProblem: boolean;
      reasons: string[];
    }>;
  }> {
    const url = `${API_BASE}/challenges/${encodeURIComponent(id)}/nearby-related${radius ? `?radius=${radius}` : ''}`;
    const res = await fetch(url, { headers: this.getHeaders() });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch nearby related complaints');
    }
    return await res.json();
  }

  // ==========================================
  // AI IDEA ASSESSMENT & PROBLEM MATCHING (FEATURES 4, 5, 6, 7)
  // ==========================================

  static async assessInnovation(id: string): Promise<{
    assessment: IdeaAiAssessment;
    matchesCount: number;
    matches: IdeaProblemMatch[];
  }> {
    const res = await fetch(`${API_BASE}/innovations/${encodeURIComponent(id)}/assess`, {
      method: 'POST',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to assess innovation');
    }
    return await res.json();
  }

  static async getInnovationAssessment(id: string): Promise<IdeaAiAssessment> {
    const res = await fetch(`${API_BASE}/innovations/${encodeURIComponent(id)}/assessment`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch innovation assessment');
    }
    return await res.json();
  }

  static async getInnovationMatches(id: string): Promise<IdeaProblemMatch[]> {
    const res = await fetch(`${API_BASE}/innovations/${encodeURIComponent(id)}/matches`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch problem matches');
    }
    return await res.json();
  }

  static async getProblemIdeaMatches(id: string): Promise<IdeaProblemMatch[]> {
    const res = await fetch(`${API_BASE}/challenges/${encodeURIComponent(id)}/idea-matches`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch idea matches for problem');
    }
    return await res.json();
  }

  static async getPromotedChallenges(): Promise<Problem[]> {
    const res = await fetch(`${API_BASE}/challenges/promoted-challenges`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch promoted challenges');
    }
    return await res.json();
  }

  // ==========================================
  // DEPARTMENT MANAGEMENT CLIENT
  // ==========================================
  static async getDepartments(): Promise<Department[]> {
    const res = await fetch(`${API_BASE}/departments`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch departments');
    }
    return await res.json();
  }

  static async getDepartmentById(id: string): Promise<Department> {
    const res = await fetch(`${API_BASE}/departments/${encodeURIComponent(id)}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch department');
    }
    return await res.json();
  }

  static async createDepartment(data: Partial<Department>): Promise<Department> {
    const res = await fetch(`${API_BASE}/admin/departments`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to create department');
    }
    return await res.json();
  }

  static async updateDepartment(id: string, data: Partial<Department>): Promise<Department> {
    const res = await fetch(`${API_BASE}/admin/departments/${encodeURIComponent(id)}`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(data),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to update department');
    }
    return await res.json();
  }

  static async toggleDepartmentStatus(id: string, _isActive?: boolean): Promise<Department> {
    const res = await fetch(`${API_BASE}/admin/departments/${encodeURIComponent(id)}/status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to toggle department status');
    }
    return await res.json();
  }

  // ==========================================
  // ADMIN DASHBOARD & USER APPROVALS CLIENT
  // ==========================================
  static async getAdminStats(): Promise<{
    totalCitizens: number;
    totalGovernmentEmployees: number;
    pendingGovernmentApprovals: number;
    totalScientists: number;
    pendingScientistApprovals: number;
    totalComplaints: number;
    pendingComplaints: number;
    inProgressComplaints: number;
    resolvedComplaints: number;
    criticalComplaints: number;
    departmentsCount: number;
    departmentWorkload: { department: string; count: number }[];
    statusDistribution: { status: string; count: number }[];
  }> {
    const res = await fetch(`${API_BASE}/admin/stats`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch admin stats');
    }
    return await res.json();
  }

  static async getAdminUsers(filters?: {
    role?: string;
    status?: string;
    approvalStatus?: string;
    department?: string;
    search?: string;
  }): Promise<UserProfile[]> {
    const params = new URLSearchParams();
    if (filters?.role) params.set('role', filters.role);
    if (filters?.status) params.set('status', filters.status);
    if (filters?.approvalStatus) params.set('approvalStatus', filters.approvalStatus);
    if (filters?.department) params.set('department', filters.department);
    if (filters?.search) params.set('search', filters.search);

    const qs = params.toString();
    const res = await fetch(`${API_BASE}/admin/users${qs ? `?${qs}` : ''}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch users');
    }
    return await res.json();
  }

  static async approveUser(
    userId: string,
    jurisdictionConfig?: {
      departmentId?: string;
      department?: string;
      zoneId?: string;
      areaId?: string;
      jurisdiction?: string[];
    }
  ): Promise<{ success: boolean; user: UserProfile; message: string }> {
    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(userId)}/approve`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: jurisdictionConfig ? JSON.stringify(jurisdictionConfig) : undefined,
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to approve user');
    }
    return await res.json();
  }

  static async updateUserJurisdiction(
    userId: string,
    jurisdictionConfig: {
      departmentId?: string;
      department?: string;
      zoneId?: string;
      areaId?: string;
      jurisdiction?: string[];
    }
  ): Promise<{ success: boolean; user: UserProfile; message: string }> {
    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(userId)}/jurisdiction`, {
      method: 'PUT',
      headers: this.getHeaders(),
      body: JSON.stringify(jurisdictionConfig),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to update user jurisdiction');
    }
    return await res.json();
  }

  static async getComplaintTasks(complaintId: string): Promise<ComplaintTask[]> {
    const res = await fetch(`${API_BASE}/complaints/${encodeURIComponent(complaintId)}/tasks`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      return [];
    }
    return await res.json();
  }

  static async updateComplaintTaskStatus(
    taskId: string,
    status: string,
    resolutionNotes?: string
  ): Promise<{ success: boolean; task: ComplaintTask }> {
    const res = await fetch(`${API_BASE}/complaints/tasks/${encodeURIComponent(taskId)}/status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
      body: JSON.stringify({ status, resolutionNotes }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to update complaint task status');
    }
    return await res.json();
  }

  static async getDepartmentQueue(): Promise<Problem[]> {
    const res = await fetch(`${API_BASE}/government/department-queue`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch department queue');
    }
    return await res.json();
  }

  static async rejectUser(userId: string, reason?: string): Promise<{ success: boolean; user: UserProfile; message: string }> {
    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(userId)}/reject`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify({ reason }),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to reject user');
    }
    return await res.json();
  }

  static async toggleUserStatus(userId: string, _status?: any): Promise<UserProfile> {
    const res = await fetch(`${API_BASE}/admin/users/${encodeURIComponent(userId)}/status`, {
      method: 'PATCH',
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to toggle user status');
    }
    return await res.json();
  }

  // ==========================================
  // ADMIN COMPLAINTS OVERSIGHT CLIENT
  // ==========================================
  static async getAdminComplaints(filters?: {
    department?: string;
    status?: string;
    priority?: string;
    category?: string;
    search?: string;
  }): Promise<Problem[]> {
    const params = new URLSearchParams();
    if (filters?.department) params.set('department', filters.department);
    if (filters?.status) params.set('status', filters.status);
    if (filters?.priority) params.set('priority', filters.priority);
    if (filters?.category) params.set('category', filters.category);
    if (filters?.search) params.set('search', filters.search);

    const qs = params.toString();
    const res = await fetch(`${API_BASE}/admin/complaints${qs ? `?${qs}` : ''}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch admin complaints');
    }
    return await res.json();
  }

  static async reassignComplaint(
    complaintId: string,
    departmentOrData: string | {
      departmentName?: string;
      departmentId?: string;
      assignedEmployeeId?: string;
      reason?: string;
    },
    notes?: string
  ): Promise<Problem> {
    const payload = typeof departmentOrData === 'string'
      ? { departmentId: departmentOrData, departmentName: departmentOrData, reason: notes }
      : departmentOrData;

    const res = await fetch(`${API_BASE}/admin/complaints/${encodeURIComponent(complaintId)}/reassign`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to reassign complaint');
    }
    return await res.json();
  }

  // ==========================================
  // GOVERNMENT EMPLOYEE COMPLAINTS
  // ==========================================
  static async getGovernmentComplaints(): Promise<Problem[]> {
    const res = await fetch(`${API_BASE}/government/my-complaints`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch government complaints');
    }
    return await res.json();
  }

  // ==========================================
  // GEO-TAGGED CAMERA CLIENT
  // ==========================================
  static async uploadGeoCameraMedia(data: {
    complaintId?: string;
    image?: string;
    imageData?: string;
    watermarkedData?: string;
    latitude: number;
    longitude: number;
    accuracy?: number;
    address?: string;
    capturedAt?: string;
    cameraSource?: string;
    deviceInfo?: any;
    metadata?: any;
  }): Promise<GeoCameraMedia> {
    const payload = {
      ...data,
      image: data.image || data.watermarkedData || data.imageData || '',
    };
    const res = await fetch(`${API_BASE}/geo-camera/upload`, {
      method: 'POST',
      headers: this.getHeaders(),
      body: JSON.stringify(payload),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to upload geo-tagged photo');
    }
    return await res.json();
  }

  static async getComplaintGeoMedia(complaintId: string): Promise<GeoCameraMedia[]> {
    const res = await fetch(`${API_BASE}/complaints/${encodeURIComponent(complaintId)}/geo-media`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch geo media');
    }
    return await res.json();
  }

  static async getAdminGeoRecords(): Promise<GeoCameraMedia[]> {
    const res = await fetch(`${API_BASE}/admin/geo-records`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch geo records');
    }
    return await res.json();
  }

  // ==========================================
  // AUDIT LOGS CLIENT
  // ==========================================
  static async getAdminAuditLogs(filters?: { action?: string; userId?: string; limit?: number }): Promise<AuditLog[]> {
    const params = new URLSearchParams();
    if (filters?.action) params.set('action', filters.action);
    if (filters?.userId) params.set('userId', filters.userId);
    if (filters?.limit) params.set('limit', String(filters.limit));

    const qs = params.toString();
    const res = await fetch(`${API_BASE}/admin/audit-logs${qs ? `?${qs}` : ''}`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) {
      const err = await res.json().catch(() => ({}));
      throw new Error(err.message || err.error || 'Failed to fetch audit logs');
    }
    return await res.json();
  }

  // Aliases for component convenience
  static getAllGeoRecords = (filters?: any) => ApiClient.getAdminGeoRecords();
  static getAuditLogs = (filters?: { action?: string; userId?: string; limit?: number }) => ApiClient.getAdminAuditLogs(filters);
  static uploadGeoEvidence = (data: Parameters<typeof ApiClient.uploadGeoCameraMedia>[0]) => ApiClient.uploadGeoCameraMedia(data);
}

export const apiClient = ApiClient;


