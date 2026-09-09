import React, { useState, useEffect } from 'react';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import { apiClient } from '../utils/apiClient';
import { Problem, InnovationSubmission, TeamMember } from '../types';

interface InnovationSubmissionFlowProps {
  challengeId: string;
  onBack: () => void;
  onSuccess: (innovation: InnovationSubmission) => void;
}

const COMMON_TECH_TAGS = [
  'Computer Vision',
  'IoT Sensors',
  'GIS & Satellite Mapping',
  'Mobile App (Flutter / React Native)',
  'Predictive AI & Analytics',
  'Machine Learning',
  'Robotics & Automation',
  'Solar & Renewable Tech',
  'Water Filtration Tech',
  'Edge Computing',
  'SMS / USSD Rural Tech',
  'Smart City Dashboard',
];

export const InnovationSubmissionFlow: React.FC<InnovationSubmissionFlowProps> = ({
  challengeId,
  onBack,
  onSuccess,
}) => {
  const { language, currentUser, problems } = useApp();
  const t = useTranslation(language);

  const challenge: Problem | undefined = problems.find((p) => p.id === challengeId);

  const [title, setTitle] = useState('');
  const [problemUnderstanding, setProblemUnderstanding] = useState('');
  const [proposedSolution, setProposedSolution] = useState('');
  const [technologyUsed, setTechnologyUsed] = useState('');
  const [expectedImpact, setExpectedImpact] = useState('');
  const [requiredExpertise, setRequiredExpertise] = useState('');
  const [prototypeUrl, setPrototypeUrl] = useState('');
  const [teamMembersList, setTeamMembersList] = useState<TeamMember[]>([
    { name: currentUser?.name || 'Lead Innovator', role: 'Team Lead' },
    { name: '', role: 'Student Researcher' },
  ]);

  const addTeamMember = () => {
    if (teamMembersList.length >= 6) return;
    setTeamMembersList((prev) => [...prev, { name: '', role: 'Student Researcher' }]);
  };

  const removeTeamMember = (index: number) => {
    if (teamMembersList.length <= 2) return;
    setTeamMembersList((prev) => prev.filter((_, i) => i !== index));
  };

  const updateTeamMember = (index: number, field: keyof TeamMember, val: string) => {
    setTeamMembersList((prev) =>
      prev.map((m, i) => (i === index ? { ...m, [field]: val } : m))
    );
  };

  const [selectedTags, setSelectedTags] = useState<string[]>([]);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submittedResult, setSubmittedResult] = useState<InnovationSubmission | null>(null);

  const toggleTag = (tag: string) => {
    if (selectedTags.includes(tag)) {
      const next = selectedTags.filter((t) => t !== tag);
      setSelectedTags(next);
      setTechnologyUsed(next.join(', '));
    } else {
      const next = [...selectedTags, tag];
      setSelectedTags(next);
      setTechnologyUsed(next.join(', '));
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!title.trim() || !proposedSolution.trim()) {
      setError('Please provide at least an Innovation Title and Proposed Solution.');
      return;
    }

    const validMembers = teamMembersList.filter((m) => m.name && m.name.trim());
    if (validMembers.length < 2 || validMembers.length > 6) {
      setError('A team must contain between 2 and 6 members. Please provide at least 2 team members.');
      return;
    }

    setSubmitting(true);
    setError(null);

    try {
      const response = await apiClient.submitInnovation(challengeId, {
        title: title.trim(),
        problemUnderstanding: problemUnderstanding.trim(),
        proposedSolution: proposedSolution.trim(),
        technologyUsed: selectedTags.length > 0 ? selectedTags : (typeof technologyUsed === 'string' ? technologyUsed : String(technologyUsed || '')).split(',').map((s) => s.trim()).filter(Boolean),
        expectedImpact: expectedImpact.trim() || undefined,
        requiredExpertise: requiredExpertise && typeof requiredExpertise === 'string' && requiredExpertise.trim() ? requiredExpertise.split(',').map((s) => s.trim()).filter(Boolean) : undefined,
        prototypeUrl: prototypeUrl.trim() || undefined,
        teamMembers: validMembers,
      });

      if (response && response.id) {
        setSubmittedResult(response);
        onSuccess(response);
      } else {
        setError('Failed to submit innovation proposal.');
      }
    } catch (err: any) {
      setError(err.message || 'An unexpected error occurred.');
    } finally {
      setSubmitting(false);
    }
  };

  if (!challenge) {
    return (
      <div className="max-w-3xl mx-auto py-12 px-4 text-center">
        <p className="text-gray-600 dark:text-gray-300">Challenge not found.</p>
        <button
          onClick={onBack}
          className="mt-4 px-4 py-2 bg-emerald-600 text-white rounded-lg hover:bg-emerald-700"
        >
          {t.backToFeed}
        </button>
      </div>
    );
  }

  return (
    <div className="max-w-4xl mx-auto py-8 px-4 sm:px-6">
      {/* Top Breadcrumb & Return */}
      <div className="flex items-center justify-between mb-6">
        <button
          onClick={onBack}
          className="flex items-center text-sm font-medium text-gray-600 dark:text-gray-300 hover:text-emerald-600 dark:hover:text-emerald-400 transition"
        >
          <svg className="w-4 h-4 mr-1.5" fill="none" viewBox="0 0 24 24" stroke="currentColor">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
          </svg>
          {t.backToFeed}
        </button>
        <span className="px-3 py-1 bg-emerald-50 dark:bg-emerald-950/50 border border-emerald-200 dark:border-emerald-800 text-emerald-700 dark:text-emerald-300 rounded-full text-xs font-semibold">
          💡 {t.contributeIdea}
        </span>
      </div>

      {/* Target Challenge Context Card */}
      <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 mb-8">
        <div className="flex items-center gap-2 mb-2">
          <span className="px-2.5 py-0.5 rounded-full text-xs font-bold uppercase bg-blue-100 dark:bg-blue-900/60 text-blue-800 dark:text-blue-200">
            {challenge.category}
          </span>
          <span className="text-xs text-gray-500 dark:text-gray-400 font-medium">
            📍 {challenge.district || 'Jharkhand'}, Jharkhand
          </span>
        </div>
        <h2 className="text-xl font-bold text-gray-900 dark:text-white mb-2">
          {challenge.title}
        </h2>
        <p className="text-sm text-gray-600 dark:text-gray-300 line-clamp-3 mb-4">
          {challenge.description}
        </p>

        {/* Dual-Track Separation Banner */}
        <div className="bg-amber-50 dark:bg-amber-950/40 border-l-4 border-amber-500 p-3 rounded-r-lg text-xs text-amber-900 dark:text-amber-200">
          <div className="font-semibold flex items-center gap-1.5 mb-1">
            <svg className="w-4 h-4 text-amber-600 dark:text-amber-400" fill="none" viewBox="0 0 24 24" stroke="currentColor">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {t.allIndiaStudentNotice}
          </div>
          <p className="text-amber-800 dark:text-amber-300/90">
            {t.physicalRepairNotice}
          </p>
        </div>
      </div>

      {submittedResult ? (
        /* Submission Success & AI Match Card */
        <div className="bg-white dark:bg-gray-800 rounded-2xl shadow-lg border border-emerald-300 dark:border-emerald-700 p-6 sm:p-8">
          <div className="flex items-center gap-3 mb-6 pb-4 border-b border-gray-100 dark:border-gray-700">
            <div className="w-12 h-12 rounded-full bg-emerald-100 dark:bg-emerald-900/50 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
              <svg className="w-6 h-6" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" />
              </svg>
            </div>
            <div>
              <h3 className="text-xl font-bold text-gray-900 dark:text-white">
                {t.innovationSubmittedSuccess}
              </h3>
              <p className="text-sm text-gray-500 dark:text-gray-400">
                {submittedResult.title}
              </p>
            </div>
          </div>

          {/* AI Match Score Badge */}
          {submittedResult.aiAnalysis && (
            <div className="bg-gradient-to-br from-emerald-500/10 via-blue-500/10 to-purple-500/10 dark:from-emerald-950/40 dark:via-blue-950/40 dark:to-purple-950/40 rounded-2xl p-6 border border-emerald-200 dark:border-emerald-800 mb-6">
              <div className="flex flex-wrap items-center justify-between gap-4 mb-4">
                <div>
                  <span className="text-xs uppercase tracking-wider font-bold text-emerald-600 dark:text-emerald-400">
                    Gemini AI Innovation Analysis
                  </span>
                  <h4 className="text-2xl font-black text-gray-900 dark:text-white">
                    {t.aiMatchScore}: <span className="text-emerald-600 dark:text-emerald-400">{submittedResult.aiAnalysis.aiMatchScore || submittedResult.aiAnalysis.matchScore || submittedResult.aiMatchScore}%</span>
                  </h4>
                </div>
                <div className="px-3 py-1.5 rounded-full text-xs font-semibold bg-white dark:bg-gray-800 shadow-sm border border-gray-200 dark:border-gray-700 text-gray-700 dark:text-gray-300">
                  Track: Academic R&D Prototype
                </div>
              </div>

              <p className="text-sm text-gray-700 dark:text-gray-200 leading-relaxed mb-4">
                {submittedResult.aiAnalysis.matchExplanation || submittedResult.aiAnalysis.explanation || ''}
              </p>

              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 text-xs">
                <div className="bg-white/80 dark:bg-gray-800/80 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                  <span className="font-semibold text-gray-500 dark:text-gray-400 block mb-1">
                    {t.technicalFeasibility}
                  </span>
                  <p className="text-gray-800 dark:text-gray-200 font-medium">
                    {String(submittedResult.aiAnalysis.technicalFeasibility || submittedResult.aiAnalysis.feasibility || 'High')}
                  </p>
                </div>
                <div className="bg-white/80 dark:bg-gray-800/80 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                  <span className="font-semibold text-gray-500 dark:text-gray-400 block mb-1">
                    {t.expectedImpact}
                  </span>
                  <p className="text-gray-800 dark:text-gray-200 font-medium">
                    {String(submittedResult.aiAnalysis.potentialImpact || submittedResult.aiAnalysis.impact || 'High')}
                  </p>
                </div>
                <div className="bg-white/80 dark:bg-gray-800/80 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                  <span className="font-semibold text-gray-500 dark:text-gray-400 block mb-1">
                    {t.suggestedTechnologies}
                  </span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {(submittedResult.aiAnalysis.suggestedTechnologies || []).map((tech: string, idx: number) => (
                      <span key={idx} className="px-2 py-0.5 bg-blue-50 dark:bg-blue-900/50 text-blue-700 dark:text-blue-300 rounded font-medium">
                        {tech}
                      </span>
                    ))}
                  </div>
                </div>
                <div className="bg-white/80 dark:bg-gray-800/80 p-3 rounded-lg border border-gray-100 dark:border-gray-700">
                  <span className="font-semibold text-gray-500 dark:text-gray-400 block mb-1">
                    {t.possibleInstitutions}
                  </span>
                  <div className="flex flex-wrap gap-1 mt-1">
                    {((submittedResult.aiAnalysis.possibleAcademicMatches || submittedResult.aiAnalysis.possibleUniversityMatches) || []).map((inst: string, idx: number) => (
                      <span key={idx} className="px-2 py-0.5 bg-purple-50 dark:bg-purple-900/50 text-purple-700 dark:text-purple-300 rounded font-medium">
                        {inst}
                      </span>
                    ))}
                  </div>
                </div>
              </div>
            </div>
          )}

          <div className="flex justify-end gap-3">
            <button
              onClick={onBack}
              className="px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl font-medium shadow-sm transition"
            >
              {t.backToFeed}
            </button>
          </div>
        </div>
      ) : (
        /* The Contribution Form */
        <form onSubmit={handleSubmit} className="bg-white dark:bg-gray-800 rounded-2xl shadow-sm border border-gray-200 dark:border-gray-700 p-6 sm:p-8 space-y-6">
          {/* Submitter Bio Summary */}
          {currentUser && (
            <div className="bg-gray-50 dark:bg-gray-900/60 rounded-xl p-4 flex flex-wrap items-center justify-between gap-3 text-xs border border-gray-100 dark:border-gray-800">
              <div className="flex items-center gap-2">
                <div className="w-8 h-8 rounded-full bg-emerald-500 text-white font-bold flex items-center justify-center text-xs">
                  {currentUser.fullName ? currentUser.fullName[0] : 'U'}
                </div>
                <div>
                  <p className="font-semibold text-gray-900 dark:text-white">{currentUser.fullName}</p>
                  <p className="text-gray-500 dark:text-gray-400">
                    {currentUser.role === 'student' ? 'Student Innovator' : currentUser.role === 'university' ? 'University / Lab' : currentUser.role}
                    {(currentUser.organization || currentUser.universityCollege) ? ` • ${currentUser.organization || currentUser.universityCollege}` : ''}
                    {currentUser.state ? ` • ${currentUser.state}` : ''}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 rounded-full bg-emerald-100 dark:bg-emerald-950/80 text-emerald-800 dark:text-emerald-300 font-semibold">
                Verified Contributor
              </span>
            </div>
          )}

          {error && (
            <div className="p-3 bg-red-50 dark:bg-red-950/40 border border-red-200 dark:border-red-800 rounded-xl text-xs text-red-700 dark:text-red-300 font-medium">
              {error}
            </div>
          )}

          {/* Title */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
              {t.innovationTitle} <span className="text-red-500">*</span>
            </label>
            <input
              type="text"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="e.g. Edge-AI Pothole Detection & Telemetry via Low-Cost Vehicle Cameras"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
              required
            />
          </div>

          {/* Problem Understanding */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
              {t.problemUnderstanding}
            </label>
            <textarea
              rows={3}
              value={problemUnderstanding}
              onChange={(e) => setProblemUnderstanding(e.target.value)}
              placeholder="Describe the root cause from an engineering or systemic perspective..."
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>

          {/* Proposed Solution */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
              {t.proposedSolution} <span className="text-red-500">*</span>
            </label>
            <textarea
              rows={4}
              value={proposedSolution}
              onChange={(e) => setProposedSolution(e.target.value)}
              placeholder="Explain how software, IoT, machine learning, or research addresses this problem..."
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
              required
            />
          </div>

          {/* Technology Used & Quick Select Tags */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
              {t.technologyUsed}
            </label>
            <div className="flex flex-wrap gap-1.5 mb-2">
              {COMMON_TECH_TAGS.map((tag) => {
                const isSelected = selectedTags.includes(tag);
                return (
                  <button
                    key={tag}
                    type="button"
                    onClick={() => toggleTag(tag)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition ${
                      isSelected
                        ? 'bg-emerald-600 text-white shadow-sm'
                        : 'bg-gray-100 dark:bg-gray-700 text-gray-700 dark:text-gray-300 hover:bg-gray-200 dark:hover:bg-gray-600'
                    }`}
                  >
                    {isSelected ? '✓ ' : '+ '}
                    {tag}
                  </button>
                );
              })}
            </div>
            <input
              type="text"
              value={technologyUsed}
              onChange={(e) => setTechnologyUsed(e.target.value)}
              placeholder="Or type custom technologies: Python, TensorFlow, LoRaWAN, ESP32..."
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>

          {/* Expected Impact & Required Expertise */}
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div>
              <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
                {t.expectedImpact}
              </label>
              <textarea
                rows={2}
                value={expectedImpact}
                onChange={(e) => setExpectedImpact(e.target.value)}
                placeholder="e.g. 70% faster pothole detection, preventive maintenance before monsoons..."
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
              />
            </div>
            <div>
              <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
                {t.requiredExpertise}
              </label>
              <textarea
                rows={2}
                value={requiredExpertise}
                onChange={(e) => setRequiredExpertise(e.target.value)}
                placeholder="e.g. Embedded C, Computer Vision, Civil Transport Engineering..."
                className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
              />
            </div>
          </div>

          {/* Prototype / GitHub / Demo Link */}
          <div>
            <label className="block text-sm font-semibold text-gray-800 dark:text-gray-200 mb-1.5">
              {t.prototypeUrl}
            </label>
            <input
              type="url"
              value={prototypeUrl}
              onChange={(e) => setPrototypeUrl(e.target.value)}
              placeholder="https://github.com/your-username/repo"
              className="w-full px-4 py-2.5 bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 rounded-xl text-gray-900 dark:text-white focus:outline-none focus:ring-2 focus:ring-emerald-500 text-sm"
            />
          </div>

          {/* Dynamic Team Members Roster (2 to 6 Members) */}
          <div className="p-4 rounded-2xl bg-gray-50 dark:bg-gray-900/60 border border-gray-200 dark:border-gray-700 space-y-3">
            <div className="flex items-center justify-between">
              <div>
                <label className="block text-sm font-bold text-gray-900 dark:text-white">
                  Student & Innovation Team Members (Min 2, Max 6)
                </label>
                <span className="text-xs text-gray-500 dark:text-gray-400">
                  Include team leads, researchers, developers, or faculty mentors.
                </span>
              </div>
              <button
                type="button"
                disabled={teamMembersList.length >= 6}
                onClick={addTeamMember}
                className="px-2.5 py-1 rounded-lg bg-emerald-50 dark:bg-emerald-950 text-emerald-800 dark:text-emerald-300 font-bold text-xs hover:bg-emerald-100 transition disabled:opacity-40 cursor-pointer"
              >
                + Add Member ({teamMembersList.length}/6)
              </button>
            </div>

            <div className="space-y-2.5">
              {teamMembersList.map((m, idx) => (
                <div key={idx} className="p-3 rounded-xl bg-white dark:bg-gray-800 border border-gray-200 dark:border-gray-700 space-y-2">
                  <div className="flex items-center justify-between text-xs font-semibold text-gray-600 dark:text-gray-400">
                    <span>Member {idx + 1} {idx === 0 ? '(Lead)' : ''}</span>
                    {teamMembersList.length > 2 && (
                      <button
                        type="button"
                        onClick={() => removeTeamMember(idx)}
                        className="text-red-500 hover:text-red-700 text-xs font-bold cursor-pointer"
                      >
                        ✕ Remove
                      </button>
                    )}
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                    <input
                      type="text"
                      required
                      value={m.name}
                      onChange={(e) => updateTeamMember(idx, 'name', e.target.value)}
                      placeholder="Full Name"
                      className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-xs text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    />
                    <select
                      value={m.role}
                      onChange={(e) => updateTeamMember(idx, 'role', e.target.value as any)}
                      className="px-3 py-2 rounded-lg bg-gray-50 dark:bg-gray-900 border border-gray-200 dark:border-gray-700 text-xs font-semibold text-gray-900 dark:text-white focus:ring-2 focus:ring-emerald-500"
                    >
                      <option value="Team Lead">Team Lead</option>
                      <option value="Student Researcher">Student Researcher</option>
                      <option value="Technical / Developer">Technical / Developer</option>
                      <option value="Faculty Mentor">Faculty Mentor</option>
                      <option value="Domain Expert">Domain Expert</option>
                    </select>
                  </div>
                </div>
              ))}
            </div>
          </div>

          {/* Submit Action */}
          <div className="pt-4 flex items-center justify-between border-t border-gray-100 dark:border-gray-700">
            <button
              type="button"
              onClick={onBack}
              className="px-5 py-2.5 border border-gray-300 dark:border-gray-600 rounded-xl text-sm font-medium text-gray-700 dark:text-gray-300 hover:bg-gray-50 dark:hover:bg-gray-700 transition"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={submitting}
              className="flex items-center gap-2 px-6 py-2.5 bg-emerald-600 hover:bg-emerald-700 disabled:opacity-60 text-white rounded-xl text-sm font-bold shadow-md shadow-emerald-500/20 transition"
            >
              {submitting ? (
                <>
                  <svg className="animate-spin -ml-1 mr-2 h-4 w-4 text-white" fill="none" viewBox="0 0 24 24">
                    <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                    <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                  </svg>
                  {t.submittingInnovation}
                </>
              ) : (
                <>
                  <span>💡</span>
                  {t.submitInnovationBtn}
                </>
              )}
            </button>
          </div>
        </form>
      )}
    </div>
  );
};
