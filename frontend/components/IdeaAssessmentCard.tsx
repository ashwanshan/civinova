import React, { useState, useEffect } from 'react';
import {
  Sparkles,
  CheckCircle2,
  TrendingUp,
  AlertTriangle,
  Clock,
  DollarSign,
  Cpu,
  Layers,
  ShieldAlert,
  Lightbulb,
  ExternalLink,
  RefreshCw,
  Info,
  Building2,
  Target
} from 'lucide-react';
import { IdeaAiAssessment, IdeaProblemMatch } from '../types';
import { ApiClient } from '../utils/apiClient';

interface IdeaAssessmentCardProps {
  innovationId: string;
  onOpenProblem?: (problemId: string) => void;
  canReassess?: boolean;
}

export const IdeaAssessmentCard: React.FC<IdeaAssessmentCardProps> = ({
  innovationId,
  onOpenProblem,
  canReassess = true,
}) => {
  const [assessment, setAssessment] = useState<IdeaAiAssessment | null>(null);
  const [matches, setMatches] = useState<IdeaProblemMatch[]>([]);
  const [isLoading, setIsLoading] = useState<boolean>(true);
  const [isReassessing, setIsReassessing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [activeTab, setActiveTab] = useState<'assessment' | 'matches'>('assessment');

  const loadData = async () => {
    setIsLoading(true);
    setError(null);
    try {
      const [assessRes, matchesRes] = await Promise.allSettled([
        ApiClient.getInnovationAssessment(innovationId),
        ApiClient.getInnovationMatches(innovationId)
      ]);

      if (assessRes.status === 'fulfilled') {
        setAssessment(assessRes.value);
      } else {
        console.warn('Could not fetch assessment:', assessRes.reason);
      }

      if (matchesRes.status === 'fulfilled') {
        setMatches(Array.isArray(matchesRes.value) ? matchesRes.value : []);
      }
    } catch (err: any) {
      console.error('Error loading idea assessment:', err);
      setError('AI assessment is currently unavailable. You can retry anytime.');
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    if (innovationId) {
      loadData();
    }
  }, [innovationId]);

  const handleReassess = async () => {
    setIsReassessing(true);
    try {
      const res = await ApiClient.assessInnovation(innovationId);
      if (res?.assessment) {
        setAssessment(res.assessment);
      }
      if (res?.matches) {
        setMatches(res.matches);
      }
    } catch (err: any) {
      console.error('Failed to reassess:', err);
      alert('Unable to re-evaluate at this moment. Please try again later.');
    } finally {
      setIsReassessing(false);
    }
  };

  const getScoreColor = (score: number) => {
    if (score >= 80) return 'text-emerald-600 dark:text-emerald-400 bg-emerald-50 dark:bg-emerald-950/40 border-emerald-200 dark:border-emerald-800';
    if (score >= 65) return 'text-amber-600 dark:text-amber-400 bg-amber-50 dark:bg-amber-950/40 border-amber-200 dark:border-amber-800';
    return 'text-rose-600 dark:text-rose-400 bg-rose-50 dark:bg-rose-950/40 border-rose-200 dark:border-rose-800';
  };

  const getComplexityBadge = (complexity?: 'low' | 'medium' | 'high') => {
    switch (complexity) {
      case 'low':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-emerald-100 dark:bg-emerald-900/60 text-emerald-800 dark:text-emerald-200 border border-emerald-300 dark:border-emerald-700">Low Complexity</span>;
      case 'high':
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-rose-100 dark:bg-rose-900/60 text-rose-800 dark:text-rose-200 border border-rose-300 dark:border-rose-700">High Complexity</span>;
      default:
        return <span className="px-2.5 py-1 rounded-full text-xs font-bold bg-amber-100 dark:bg-amber-900/60 text-amber-800 dark:text-amber-200 border border-amber-300 dark:border-amber-700">Medium Complexity</span>;
    }
  };

  if (isLoading) {
    return (
      <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 p-8 text-center space-y-3">
        <div className="w-10 h-10 border-4 border-indigo-600 border-t-transparent rounded-full animate-spin mx-auto" />
        <h4 className="text-base font-bold text-slate-900 dark:text-white">AI Innovation Assessment In Progress</h4>
        <p className="text-xs text-slate-500 dark:text-slate-400 max-w-md mx-auto">
          Evaluating technical feasibility, municipal scalability, cost-efficiency, and government problem alignment...
        </p>
      </div>
    );
  }

  if (error && !assessment) {
    return (
      <div className="bg-amber-50 dark:bg-slate-900 border border-amber-200 dark:border-slate-800 rounded-2xl p-6 text-center space-y-3">
        <AlertTriangle className="w-8 h-8 text-amber-600 mx-auto" />
        <h4 className="text-base font-bold text-slate-900 dark:text-white">AI Assessment Temporarily Unavailable</h4>
        <p className="text-xs text-slate-600 dark:text-slate-400 max-w-md mx-auto">{error}</p>
        {canReassess && (
          <button
            onClick={loadData}
            className="px-4 py-2 bg-indigo-600 text-white rounded-xl text-xs font-bold hover:bg-indigo-700 transition"
          >
            Retry AI Assessment
          </button>
        )}
      </div>
    );
  }

  if (!assessment) return null;

  return (
    <div className="bg-white dark:bg-slate-900 rounded-2xl border border-slate-200 dark:border-slate-800 shadow-sm overflow-hidden">
      {/* Header */}
      <div className="p-5 sm:p-6 bg-gradient-to-r from-indigo-900/10 via-purple-900/10 to-slate-900/10 dark:from-indigo-950/40 dark:via-purple-950/30 dark:to-slate-900/30 border-b border-slate-200 dark:border-slate-800 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <div className="inline-flex items-center space-x-1.5 px-3 py-1 rounded-full bg-indigo-100 dark:bg-indigo-900/60 text-indigo-800 dark:text-indigo-200 border border-indigo-200 dark:border-indigo-700 text-xs font-bold uppercase tracking-wider mb-2">
            <Sparkles className="w-3.5 h-3.5 text-indigo-600 dark:text-indigo-400" />
            <span>AI Innovation Assessment</span>
          </div>
          <h3 className="text-lg sm:text-xl font-black text-slate-900 dark:text-white">
            Comprehensive Viability & Impact Evaluation
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
            Evaluated by <span className="font-semibold text-slate-700 dark:text-slate-300">{assessment.aiModel || assessment.modelIdentifier || 'AI Innovation Engine'}</span> on {new Date(assessment.evaluatedAt || assessment.assessedAt || Date.now()).toLocaleDateString()}
          </p>
        </div>

        <div className="flex items-center space-x-2">
          {canReassess && (
            <button
              onClick={handleReassess}
              disabled={isReassessing}
              className="px-3.5 py-1.5 rounded-xl border border-slate-300 dark:border-slate-700 hover:bg-slate-100 dark:hover:bg-slate-800 text-slate-700 dark:text-slate-300 text-xs font-semibold flex items-center space-x-1.5 transition disabled:opacity-50"
            >
              <RefreshCw className={`w-3.5 h-3.5 ${isReassessing ? 'animate-spin' : ''}`} />
              <span>{isReassessing ? 'Evaluating...' : 'Re-Evaluate'}</span>
            </button>
          )}

          <div className="flex bg-slate-100 dark:bg-slate-800 p-0.5 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold">
            <button
              onClick={() => setActiveTab('assessment')}
              className={`px-3 py-1.5 rounded-lg transition ${
                activeTab === 'assessment'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              Assessment
            </button>
            <button
              onClick={() => setActiveTab('matches')}
              className={`px-3 py-1.5 rounded-lg transition flex items-center space-x-1 ${
                activeTab === 'matches'
                  ? 'bg-white dark:bg-slate-900 text-indigo-600 dark:text-indigo-400 shadow-xs'
                  : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-white'
              }`}
            >
              <span>Problem Matches</span>
              <span className="px-1.5 py-0.2 rounded-full text-[10px] bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">
                {matches.length}
              </span>
            </button>
          </div>
        </div>
      </div>

      {/* Official Disclaimer Banner */}
      <div className="px-5 py-2.5 bg-amber-50/80 dark:bg-amber-950/30 border-b border-amber-200/80 dark:border-amber-900/40 flex items-start space-x-2 text-xs text-amber-800 dark:text-amber-300">
        <Info className="w-4 h-4 text-amber-600 shrink-0 mt-0.5" />
        <span>
          <strong>AI Recommendation Notice:</strong> {assessment.disclaimer || 'AI analytical recommendation only. Authorized government officers maintain final discretion.'}
        </span>
      </div>

      {activeTab === 'assessment' ? (
        <div className="p-5 sm:p-6 space-y-6">
          {/* Top 5 AI Estimated Scores */}
          <div className="grid grid-cols-2 sm:grid-cols-5 gap-3">
            <div className={`p-4 rounded-xl border ${getScoreColor(assessment.overallScore ?? assessment.overallPotentialScore ?? 75)}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase">Overall Potential</span>
                <Sparkles className="w-4 h-4 opacity-80" />
              </div>
              <div className="text-2xl font-black mt-1">{assessment.overallScore ?? assessment.overallPotentialScore ?? 75}<span className="text-sm font-normal">/100</span></div>
              <span className="text-[10px] opacity-80 mt-1 block leading-tight">AI Estimated Score</span>
            </div>

            <div className={`p-4 rounded-xl border ${getScoreColor(assessment.feasibilityScore)}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase">Feasibility</span>
                <CheckCircle2 className="w-4 h-4 opacity-80" />
              </div>
              <div className="text-2xl font-black mt-1">{assessment.feasibilityScore}<span className="text-sm font-normal">/100</span></div>
              <span className="text-[10px] opacity-80 mt-1 block leading-tight">Implementation Viability</span>
            </div>

            <div className={`p-4 rounded-xl border ${getScoreColor(assessment.scalabilityScore)}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase">Scalability</span>
                <TrendingUp className="w-4 h-4 opacity-80" />
              </div>
              <div className="text-2xl font-black mt-1">{assessment.scalabilityScore}<span className="text-sm font-normal">/100</span></div>
              <span className="text-[10px] opacity-80 mt-1 block leading-tight">Multi-ward Expansion</span>
            </div>

            <div className={`p-4 rounded-xl border ${getScoreColor(assessment.costEfficiencyScore)}`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase">Cost Efficiency</span>
                <DollarSign className="w-4 h-4 opacity-80" />
              </div>
              <div className="text-2xl font-black mt-1">{assessment.costEfficiencyScore}<span className="text-sm font-normal">/100</span></div>
              <span className="text-[10px] opacity-80 mt-1 block leading-tight">Capital Amortization</span>
            </div>

            <div className={`p-4 rounded-xl border ${getScoreColor(assessment.impactScore)} col-span-2 sm:col-span-1`}>
              <div className="flex items-center justify-between">
                <span className="text-xs font-bold uppercase">Societal Impact</span>
                <Target className="w-4 h-4 opacity-80" />
              </div>
              <div className="text-2xl font-black mt-1">{assessment.impactScore}<span className="text-sm font-normal">/100</span></div>
              <span className="text-[10px] opacity-80 mt-1 block leading-tight">Public Welfare Gain</span>
            </div>
          </div>

          {/* AI Score Reasoning Breakdown */}
          <div className="bg-slate-50 dark:bg-slate-800/50 rounded-xl p-4.5 border border-slate-200 dark:border-slate-800 space-y-3">
            <h4 className="text-xs font-bold uppercase tracking-wider text-slate-700 dark:text-slate-300">
              Analytical Reasoning & Justifications
            </h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
              <div className="space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-indigo-500" />
                  <span>Feasibility Reasoning:</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed pl-3.5">
                  {assessment.feasibilityReason}
                </p>
              </div>

              <div className="space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-500" />
                  <span>Scalability Reasoning:</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed pl-3.5">
                  {assessment.scalabilityReason}
                </p>
              </div>

              <div className="space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-amber-500" />
                  <span>Cost Efficiency Reasoning:</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed pl-3.5">
                  {assessment.costEfficiencyReason}
                </p>
              </div>

              <div className="space-y-1">
                <div className="font-bold text-slate-800 dark:text-slate-200 flex items-center space-x-1.5">
                  <span className="w-2 h-2 rounded-full bg-purple-500" />
                  <span>Impact Reasoning:</span>
                </div>
                <p className="text-slate-600 dark:text-slate-400 leading-relaxed pl-3.5">
                  {assessment.impactReason}
                </p>
              </div>
            </div>
          </div>

          {/* Operational Metrics: Complexity, Cost, Timeline */}
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <div className="p-4 rounded-xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Technical Complexity
              </span>
              <div className="flex items-center space-x-2 mt-1">
                {getComplexityBadge((assessment.technicalComplexity?.toLowerCase() as any) || 'medium')}
              </div>
              <p className="text-xs text-slate-600 dark:text-slate-400 mt-2">
                {assessment.technicalComplexityReason || assessment.aiExplanation || 'Evaluated for civic system architecture'}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Estimated Implementation Cost
              </span>
              <div className="text-sm font-black text-slate-900 dark:text-white mt-1">
                {assessment.estimatedCostRange || assessment.estimatedCost || 'Standard Municipal Pilot'}
              </div>
              <span className="text-[10px] text-slate-400 block mt-1">
                Estimated CAPEX for pilot deployment
              </span>
            </div>

            <div className="p-4 rounded-xl bg-white dark:bg-slate-850 border border-slate-200 dark:border-slate-800">
              <span className="text-[11px] font-bold text-slate-500 dark:text-slate-400 uppercase block mb-1">
                Estimated Timeline
              </span>
              <div className="text-sm font-black text-slate-900 dark:text-white mt-1 flex items-center space-x-1.5">
                <Clock className="w-4 h-4 text-indigo-500" />
                <span>{assessment.estimatedTimeline || '3 to 6 months'}</span>
              </div>
              <span className="text-[10px] text-slate-400 block mt-1">
                From pilot authorization to live field test
              </span>
            </div>
          </div>

          {/* Technology & Infrastructure Requirements */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold uppercase text-slate-800 dark:text-slate-200">
                <Cpu className="w-4 h-4 text-indigo-500" />
                <span>Required Technologies</span>
              </div>
              <div className="flex flex-wrap gap-1.5 pt-1">
                {(assessment.requiredTechnologies || []).map((tech, idx) => (
                  <span
                    key={idx}
                    className="px-2.5 py-1 rounded-lg bg-indigo-50 dark:bg-indigo-950/50 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800 text-xs font-medium"
                  >
                    {tech}
                  </span>
                ))}
              </div>
            </div>

            <div className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold uppercase text-slate-800 dark:text-slate-200">
                <Layers className="w-4 h-4 text-purple-500" />
                <span>Required Infrastructure</span>
              </div>
              <ul className="space-y-1.5 pt-1">
                {(assessment.infrastructureRequirements || assessment.requiredInfrastructure || []).map((infra: string, idx: number) => (
                  <li key={idx} className="text-xs text-slate-600 dark:text-slate-400 flex items-start space-x-1.5">
                    <span className="text-purple-500 font-bold">•</span>
                    <span>{infra}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* Risks & Implementation Requirements */}
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div className="p-4 rounded-xl border border-rose-200 dark:border-rose-900/40 bg-rose-50/40 dark:bg-rose-950/20 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold uppercase text-rose-800 dark:text-rose-300">
                <ShieldAlert className="w-4 h-4 text-rose-600" />
                <span>Major Risks & Challenges</span>
              </div>
              <ul className="space-y-1.5 pt-1">
                {(assessment.majorRisks || []).map((risk: string, idx: number) => (
                  <li key={idx} className="text-xs text-slate-700 dark:text-slate-300 flex items-start space-x-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 text-rose-500 shrink-0 mt-0.5" />
                    <span>{risk}</span>
                  </li>
                ))}
              </ul>
            </div>

            <div className="p-4 rounded-xl border border-emerald-200 dark:border-emerald-900/40 bg-emerald-50/40 dark:bg-emerald-950/20 space-y-2">
              <div className="flex items-center space-x-2 text-xs font-bold uppercase text-emerald-800 dark:text-emerald-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600" />
                <span>Implementation Requirements</span>
              </div>
              <ul className="space-y-1.5 pt-1">
                {(assessment.implementationRequirements || []).map((req: string, idx: number) => (
                  <li key={idx} className="text-xs text-slate-700 dark:text-slate-300 flex items-start space-x-1.5">
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-500 shrink-0 mt-0.5" />
                    <span>{req}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          {/* AI Recommendations for Improvement */}
          <div className="p-4.5 rounded-xl border border-indigo-200 dark:border-indigo-900/50 bg-indigo-50/50 dark:bg-indigo-950/30 space-y-2">
            <div className="flex items-center space-x-2 text-xs font-bold uppercase text-indigo-900 dark:text-indigo-200">
              <Lightbulb className="w-4 h-4 text-indigo-600 dark:text-indigo-400" />
              <span>AI Recommendations For Improving Proposal</span>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-3 gap-3 pt-1">
              {(assessment.recommendations || []).map((rec: string, idx: number) => (
                <div key={idx} className="p-3 bg-white dark:bg-slate-900 rounded-lg border border-indigo-100 dark:border-indigo-800/60 text-xs text-slate-700 dark:text-slate-300 leading-relaxed">
                  <div className="font-bold text-indigo-600 dark:text-indigo-400 mb-1">Recommendation #{idx + 1}</div>
                  {rec}
                </div>
              ))}
            </div>
          </div>
        </div>
      ) : (
        /* Tab 2: Government Problem ↔ Student Idea Matching */
        <div className="p-5 sm:p-6 space-y-4">
          <div className="flex items-center justify-between">
            <div>
              <h4 className="text-sm font-bold text-slate-900 dark:text-white">
                Matched Government Problems & Civic Challenges
              </h4>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Problems where this innovation can be piloted or deployed as a public technology solution.
              </p>
            </div>
            <span className="text-xs font-semibold px-2.5 py-1 rounded-full bg-indigo-50 dark:bg-indigo-950 text-indigo-700 dark:text-indigo-300 border border-indigo-200 dark:border-indigo-800">
              {matches.length} Synergistic Opportunities
            </span>
          </div>

          {matches.length === 0 ? (
            <div className="text-center py-8 border border-dashed border-slate-300 dark:border-slate-800 rounded-xl space-y-2">
              <Building2 className="w-8 h-8 text-slate-400 mx-auto" />
              <p className="text-xs text-slate-500">No direct problem matches found above the 50% confidence threshold yet.</p>
            </div>
          ) : (
            <div className="space-y-3">
              {matches.map((match) => (
                <div
                  key={match.id}
                  className="p-4 rounded-xl border border-slate-200 dark:border-slate-800 hover:border-indigo-400 dark:hover:border-indigo-600 bg-white dark:bg-slate-850 transition flex flex-col sm:flex-row sm:items-center justify-between gap-3"
                >
                  <div className="space-y-1.5 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-indigo-100 dark:bg-indigo-900 text-indigo-700 dark:text-indigo-300">
                        {match.problemCategory || match.challengeCategory || 'Civic Infrastructure'}
                      </span>
                      <span className="text-xs font-semibold text-slate-500 dark:text-slate-400 flex items-center space-x-1">
                        <Building2 className="w-3 h-3 text-slate-400" />
                        <span>{match.department || match.relevantDepartment || 'Public Works'}</span>
                      </span>
                      {(match.district || match.challengeDistrict || match.area) && (
                        <span className="text-xs text-slate-500 dark:text-slate-400">
                          • {match.district || match.challengeDistrict || match.area}
                        </span>
                      )}
                    </div>

                    <h5 className="text-sm font-bold text-slate-900 dark:text-white">
                      {match.problemTitle || match.challengeTitle}
                    </h5>

                    <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                      {match.matchReason}
                    </p>

                    {(match.potentialImpactSummary || match.matchReason) && (
                      <p className="text-[11px] text-emerald-600 dark:text-emerald-400 font-medium">
                        💡 {match.potentialImpactSummary || match.matchReason}
                      </p>
                    )}
                  </div>

                  <div className="flex sm:flex-col items-center sm:items-end justify-between gap-2 shrink-0">
                    <div className="text-right">
                      <div className="text-xs text-slate-400 font-semibold">Match Score</div>
                      <div className="text-lg font-black text-indigo-600 dark:text-indigo-400">
                        {match.matchScore}%
                      </div>
                    </div>

                    {(match.problemId || match.challengeId) && onOpenProblem && (
                      <button
                        onClick={() => onOpenProblem((match.problemId || match.challengeId)!)}
                        className="px-3 py-1.5 rounded-lg bg-indigo-600 hover:bg-indigo-700 text-white text-xs font-bold transition flex items-center space-x-1"
                      >
                        <span>View Problem</span>
                        <ExternalLink className="w-3 h-3" />
                      </button>
                    )}
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}
    </div>
  );
};
