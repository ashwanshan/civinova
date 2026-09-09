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
    designation?: string;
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
  }): Promise<{ user: UserProfile; token: string; message: string }> {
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

  static async getAdminStats(): Promise<any> {
    const res = await fetch(`${API_BASE}/stats`, {
      headers: this.getHeaders(),
    });
    if (!res.ok) throw new Error('Failed to fetch stats');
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
}

export const apiClient = ApiClient;


