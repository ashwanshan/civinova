import React from 'react';
import { useApp } from '../context/AppContext';
import {
  TrendingUp,
  MapPin,
  Users,
  GraduationCap,
  Building,
  CheckCircle2,
  ArrowRight,
  ShieldCheck,
  Calendar,
  Sparkles,
} from 'lucide-react';
import { formatPopulation } from '../utils/safeFormat';

export const ImpactStoriesPage: React.FC = () => {
  const { impactStories, problems, openProblemDetail } = useApp();

  const completedCount = problems.filter(
    (p) => p.status === 'Deployed' || p.status === 'Impact Measured'
  ).length;

  const studentsBenefited = problems
    .filter((p) => p.status === 'Deployed' || p.status === 'Impact Measured')
    .reduce((sum, p) => sum + (p.affectedPopulation || 0), 0);

  const teamsDeployed = problems.filter(
    (p) => (p.status === 'Deployed' || p.status === 'Impact Measured') && p.activeTeam
  ).length;

  const pledgedCount = problems.reduce(
    (sum, p) =>
      sum + (p.industryNeeds || []).filter((n) => n.status === 'Pledged' || n.status === 'Delivered').length,
    0
  );

  return (
    <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* Banner */}
      <div className="bg-gradient-to-r from-emerald-950 via-slate-900 to-teal-950 text-white rounded-3xl p-6 sm:p-8 shadow-xl border border-emerald-900/60">
        <div className="max-w-3xl space-y-2">
          <div className="inline-flex items-center space-x-2 px-3 py-1 rounded-full bg-emerald-500/20 text-emerald-300 border border-emerald-400/30 text-xs font-bold uppercase tracking-wider">
            <ShieldCheck className="w-3.5 h-3.5" />
            <span>Smart Education Transparency & School Impact Audit</span>
          </div>
          <h1 className="text-2xl sm:text-3xl font-black text-white">
            From Problem to Real-World Impact
          </h1>
          <p className="text-xs sm:text-sm text-slate-300 leading-relaxed">
            We don't simply "close tickets" with bureaucratic replies. Every verified school problem is transformed into a deployed, measurable EdTech solution with public accountability.
          </p>
        </div>

        {/* Impact Highlights */}
        <div className="mt-8 pt-6 border-t border-slate-800 grid grid-cols-2 sm:grid-cols-4 gap-4">
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 text-[11px] font-bold block">Verified Transformations</span>
            <span className="text-2xl font-black text-white">{completedCount}</span>
          </div>
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 text-[11px] font-bold block">Students & Teachers Benefited</span>
            <span className="text-2xl font-black text-emerald-400">
              {studentsBenefited > 1000 ? `${(studentsBenefited / 1000).toFixed(1)}k+` : studentsBenefited.toString()}
            </span>
          </div>
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 text-[11px] font-bold block">Student Teams Deployed</span>
            <span className="text-2xl font-black text-purple-400">{teamsDeployed}</span>
          </div>
          <div className="bg-slate-800/40 p-3.5 rounded-xl border border-slate-700/50">
            <span className="text-slate-400 text-[11px] font-bold block">CSR Capital Invested</span>
            <span className="text-2xl font-black text-amber-400">
              {pledgedCount > 0 ? `₹${(pledgedCount * 1.5).toFixed(1)} Lakh` : '₹0'}
            </span>
          </div>
        </div>
      </div>

      {/* Stories Grid or Empty State */}
      {impactStories.length === 0 ? (
        <div className="bg-white rounded-3xl border border-slate-200 p-12 text-center max-w-xl mx-auto space-y-3">
          <div className="w-12 h-12 rounded-xl bg-emerald-50 text-emerald-600 flex items-center justify-center mx-auto">
            <ShieldCheck className="w-6 h-6" />
          </div>
          <h3 className="text-lg font-bold text-slate-900">No impact stories published yet.</h3>
          <p className="text-xs text-slate-500">
            Case studies will be published here once university lab prototypes complete field testing and deployment in schools.
          </p>
        </div>
      ) : (
        <div className="space-y-8">
          {impactStories.map((story, idx) => (
          <div
            key={story.id}
            className="bg-white rounded-3xl border border-slate-200 overflow-hidden shadow-xs hover:shadow-xl transition-all duration-300 grid grid-cols-1 lg:grid-cols-12"
          >
            {/* Story Image */}
            <div className="lg:col-span-5 relative h-64 lg:h-auto bg-slate-100">
              <img
                src={story.image}
                alt={story.title}
                className="w-full h-full object-cover"
              />
              <div className="absolute top-4 left-4 bg-slate-950/80 backdrop-blur-md text-white px-3 py-1 rounded-xl text-xs font-bold flex items-center space-x-1.5 border border-white/20">
                <MapPin className="w-3.5 h-3.5 text-emerald-400" />
                <span>{story.village}, {story.district}</span>
              </div>
            </div>

            {/* Story Details */}
            <div className="lg:col-span-7 p-6 sm:p-8 flex flex-col justify-between space-y-6">
              <div>
                <div className="flex items-center justify-between gap-2 mb-2 text-xs text-slate-500">
                  <span className="font-mono text-emerald-700 font-bold bg-emerald-50 px-2 py-0.5 rounded border border-emerald-200">
                    Impact Case Study #{idx + 1}
                  </span>
                  <span className="flex items-center space-x-1">
                    <Calendar className="w-3.5 h-3.5 text-slate-400" />
                    <span>{story.publishedDate}</span>
                  </span>
                </div>

                <h2 className="text-xl sm:text-2xl font-black text-slate-900 leading-snug">
                  {story.title}
                </h2>

                {/* Before vs After Grid */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs">
                  {/* Before */}
                  <div className="p-3.5 rounded-xl bg-red-50/70 border border-red-200 text-red-950">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-red-700 block mb-1">
                      The Problem (Before)
                    </span>
                    <p className="leading-relaxed">{story.beforeProblem}</p>
                  </div>

                  {/* Solution Deployed */}
                  <div className="p-3.5 rounded-xl bg-blue-50/70 border border-blue-200 text-blue-950">
                    <span className="text-[10px] font-bold uppercase tracking-wider text-blue-700 block mb-1">
                      Solution Deployed (How)
                    </span>
                    <p className="leading-relaxed">{story.solutionDeployed}</p>
                  </div>
                </div>

                {/* Result Highlighting Box */}
                <div className="mt-3 p-4 rounded-xl bg-emerald-50 border border-emerald-200 flex items-start space-x-3 text-xs text-emerald-950">
                  <CheckCircle2 className="w-5 h-5 text-emerald-600 shrink-0 mt-0.5" />
                  <div>
                    <span className="font-bold text-emerald-900 block text-xs uppercase tracking-wider">
                      Measurable Ground Result & Impact:
                    </span>
                    <p className="font-bold text-sm text-emerald-900 mt-0.5 leading-relaxed">
                      {story.measurableResult}
                    </p>
                  </div>
                </div>

                {/* Collaborating Actors Strip */}
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-2 text-xs pt-3 border-t border-slate-100">
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Lead University:
                    </span>
                    <span className="font-bold text-slate-800">{story.leadUniversity}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Student Chapter:
                    </span>
                    <span className="font-bold text-slate-800">{story.studentTeam}</span>
                  </div>
                  <div>
                    <span className="text-[10px] text-slate-400 uppercase font-bold block">
                      Industry & CSR Partner:
                    </span>
                    <span className="font-bold text-slate-800">{story.industryPartner}</span>
                  </div>
                </div>
              </div>

              <div className="pt-2 flex items-center justify-between">
                <div className="flex items-center space-x-1.5 text-xs text-slate-600">
                  <Users className="w-4 h-4 text-emerald-600" />
                  <span>
                    <strong>{formatPopulation(story.affectedPopulation, '1,000+')}</strong> Citizens Benefited
                  </span>
                </div>

                <button
                  onClick={() => openProblemDetail(story.problemId)}
                  className="px-4 py-2 rounded-xl bg-slate-900 hover:bg-slate-800 text-white font-bold text-xs shadow-xs transition flex items-center space-x-1.5"
                >
                  <span>View Project Specs</span>
                  <ArrowRight className="w-3.5 h-3.5" />
                </button>
              </div>
            </div>
          </div>
        ))}
      </div>
    )}
  </div>
);
};
