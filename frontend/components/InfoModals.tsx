import React from 'react';
import {
  X,
  Cpu,
  GraduationCap,
  Users,
  TrendingUp,
  ArrowRight,
  Phone,
  Mail,
  Lightbulb,
} from 'lucide-react';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
}

// 1. HOW IT WORKS MODAL
export const HowItWorksModal: React.FC<ModalProps & { onStartChallenge: () => void }> = ({
  isOpen,
  onClose,
  onStartChallenge,
}) => {
  if (!isOpen) return null;

  const steps = [
    {
      num: 1,
      title: 'Share a Challenge',
      desc: 'Describe any real societal, school, or community issue in natural language (Hindi, English, or Hinglish) using text, voice, photos, or location.',
      icon: Lightbulb,
      color: 'bg-amber-50 text-amber-700 border-amber-200',
    },
    {
      num: 2,
      title: 'AI Understands It',
      desc: 'Our AI engine analyzes the submission, structures key details, estimates severity and impacted population, and automatically checks for duplicate reports.',
      icon: Cpu,
      color: 'bg-blue-50 text-blue-700 border-blue-200',
    },
    {
      num: 3,
      title: 'Relevant Expertise Is Matched',
      desc: 'Challenges are routed to relevant university departments, research labs (e.g. BIT Mesra, NIT Jamshedpur, IIT ISM Dhanbad), and corporate CSR partners based on proven domain capability.',
      icon: GraduationCap,
      color: 'bg-emerald-50 text-emerald-700 border-emerald-200',
    },
    {
      num: 4,
      title: 'A Team Works on the Solution',
      desc: 'Faculty mentors and student engineering teams formulate actionable prototypes, test in real conditions, and partner with industry sponsors for hardware and deployment.',
      icon: Users,
      color: 'bg-purple-50 text-purple-700 border-purple-200',
    },
    {
      num: 5,
      title: 'Progress Can Be Tracked',
      desc: 'Citizens, universities, and administrators follow every stage in real time across the transparent 10-stage solution lifecycle from submission to verified field impact.',
      icon: TrendingUp,
      color: 'bg-teal-50 text-teal-700 border-teal-200',
    },
  ];

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
      <div className="bg-white rounded-2xl max-w-2xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">How CiviNova Works</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              A transparent bridge from citizen-reported challenges to verified university solutions
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 max-h-[70vh] overflow-y-auto">
          {steps.map((step) => {
            const Icon = step.icon;
            return (
              <div
                key={step.num}
                className="flex items-start space-x-3.5 p-3.5 rounded-xl border border-slate-200/80 hover:border-slate-300 bg-slate-50/50 transition"
              >
                <div
                  className={`w-9 h-9 rounded-xl border flex items-center justify-center shrink-0 font-black text-xs ${step.color}`}
                >
                  <Icon className="w-4 h-4" />
                </div>
                <div className="flex-1 text-xs">
                  <div className="flex items-center space-x-2">
                    <span className="font-bold text-slate-900 text-sm">
                      {step.num}. {step.title}
                    </span>
                  </div>
                  <p className="text-slate-600 mt-1 leading-relaxed">{step.desc}</p>
                </div>
              </div>
            );
          })}
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <span className="text-xs text-slate-500">Ready to participate?</span>
          <div className="flex space-x-2">
            <button
              onClick={onClose}
              className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white transition cursor-pointer"
            >
              Close
            </button>
            <button
              onClick={() => {
                onClose();
                onStartChallenge();
              }}
              className="px-5 py-2 rounded-lg bg-[#006837] hover:bg-[#00522c] text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer shadow-xs"
            >
              <span>Share a Challenge</span>
              <ArrowRight className="w-3.5 h-3.5" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};

// 2. ABOUT PLATFORM MODAL
export const AboutModal: React.FC<ModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">About CiviNova</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Societal Challenge & University Innovation Platform
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs text-slate-700 leading-relaxed max-h-[70vh] overflow-y-auto">
          <p>
            <strong>CiviNova</strong> is an independent digital platform designed to bridge the gap between everyday societal challenges faced by citizens, rural communities, and schools, and the research and engineering capabilities of state universities and academic labs.
          </p>

          <div className="p-4 rounded-xl bg-emerald-50 border border-emerald-200 space-y-2">
            <h4 className="font-bold text-emerald-900 text-xs uppercase tracking-wide">
              Core Principles
            </h4>
            <ul className="space-y-1.5 text-emerald-800 list-disc list-inside">
              <li><strong>Citizen-First:</strong> Anyone can describe problems in everyday spoken language.</li>
              <li><strong>Zero Intermediaries:</strong> Direct routing to relevant research departments and labs.</li>
              <li><strong>Radical Transparency:</strong> Every project step is audited and visible to the public.</li>
              <li><strong>Outcome-Driven:</strong> Focus on deployable prototypes and measurable impact.</li>
            </ul>
          </div>

          <p>
            CiviNova facilitates collaborative problem solving across 24 districts with premier technical institutions including BIT Mesra, NIT Jamshedpur, and IIT (ISM) Dhanbad.
          </p>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
          >
            Got It
          </button>
        </div>
      </div>
    </div>
  );
};

// 3. UNIVERSITIES & LABS PARTICIPATION MODAL
export const UniversitiesModal: React.FC<ModalProps & { onOpenUniversityView: () => void }> = ({
  isOpen,
  onClose,
  onOpenUniversityView,
}) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Universities & Research Labs</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              How academic institutions and student engineering teams participate
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs text-slate-700 leading-relaxed max-h-[70vh] overflow-y-auto">
          <p>
            University departments, faculty researchers, and student development cells use CiviNova to find verified real-world problems for capstone projects, academic R&D, and innovation grants.
          </p>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <span className="font-bold text-slate-900 block">1. Claim & Mentor</span>
              <p className="text-slate-600 text-[11px]">
                Departments review AI-matched challenges, accept projects, and assign faculty mentors.
              </p>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <span className="font-bold text-slate-900 block">2. Form Student Teams</span>
              <p className="text-slate-600 text-[11px]">
                Multi-disciplinary student teams build prototypes with dedicated faculty supervision.
              </p>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <span className="font-bold text-slate-900 block">3. Access CSR Grants</span>
              <p className="text-slate-600 text-[11px]">
                Industry partners pledge micro-grants and testing equipment for hardware trials.
              </p>
            </div>
            <div className="p-3 rounded-xl border border-slate-200 bg-slate-50 space-y-1">
              <span className="font-bold text-slate-900 block">4. Deploy in Field</span>
              <p className="text-slate-600 text-[11px]">
                Solutions are piloted directly in schools, healthcare centers, and rural communities.
              </p>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex items-center justify-between">
          <button
            onClick={onClose}
            className="px-4 py-2 rounded-lg border border-slate-300 text-xs font-semibold text-slate-700 hover:bg-white transition cursor-pointer"
          >
            Close
          </button>
          <button
            onClick={() => {
              onClose();
              onOpenUniversityView();
            }}
            className="px-5 py-2 rounded-lg bg-[#0b3c5d] hover:bg-[#082b42] text-white text-xs font-bold transition flex items-center space-x-1.5 cursor-pointer"
          >
            <GraduationCap className="w-3.5 h-3.5" />
            <span>Open University Dashboard</span>
          </button>
        </div>
      </div>
    </div>
  );
};

// 4. HELP & GUIDANCE MODAL
export const HelpModal: React.FC<ModalProps> = ({ isOpen, onClose }) => {
  if (!isOpen) return null;

  return (
    <div className="fixed inset-0 z-50 bg-slate-950/70 backdrop-blur-xs flex items-center justify-center p-4 overflow-y-auto font-sans">
      <div className="bg-white rounded-2xl max-w-xl w-full shadow-2xl border border-slate-200 overflow-hidden animate-in zoom-in-95 duration-150">
        <div className="p-6 border-b border-slate-100 flex items-center justify-between">
          <div>
            <h3 className="text-lg font-bold text-slate-900">Help & User Guidance</h3>
            <p className="text-xs text-slate-500 mt-0.5">
              Assistance for citizens, schools, and researchers
            </p>
          </div>
          <button
            onClick={onClose}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 transition cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 space-y-4 text-xs text-slate-700 leading-relaxed max-h-[70vh] overflow-y-auto">
          <div>
            <h4 className="font-bold text-slate-900 mb-1">Frequently Asked Questions</h4>
            <div className="space-y-2 mt-2">
              <details className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 group cursor-pointer">
                <summary className="font-semibold text-slate-800 flex items-center justify-between">
                  <span>How do I submit a challenge?</span>
                  <span className="text-slate-400 text-sm group-open:rotate-180 transition">▼</span>
                </summary>
                <p className="text-slate-600 mt-2 text-[11px]">
                  Click "Share Challenge" or use the home box to type or speak your problem in simple Hindi or English. The AI engine handles categorization, formatting, and university routing.
                </p>
              </details>

              <details className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 group cursor-pointer">
                <summary className="font-semibold text-slate-800 flex items-center justify-between">
                  <span>How do duplicate challenges work?</span>
                  <span className="text-slate-400 text-sm group-open:rotate-180 transition">▼</span>
                </summary>
                <p className="text-slate-600 mt-2 text-[11px]">
                  If someone has already submitted a similar issue, the system alerts you and gives you the choice to either support the existing challenge (which increases its priority) or submit as a new record.
                </p>
              </details>

              <details className="p-2.5 rounded-lg border border-slate-200 bg-slate-50 group cursor-pointer">
                <summary className="font-semibold text-slate-800 flex items-center justify-between">
                  <span>Can I withdraw a challenge I submitted?</span>
                  <span className="text-slate-400 text-sm group-open:rotate-180 transition">▼</span>
                </summary>
                <p className="text-slate-600 mt-2 text-[11px]">
                  Yes. Open your challenge page and click the "Withdraw Challenge" button.
                </p>
              </details>
            </div>
          </div>

          <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 space-y-2">
            <h4 className="font-bold text-slate-900 text-xs">Official Support Contacts</h4>
            <div className="space-y-1.5 text-slate-600">
              <div className="flex items-center space-x-2">
                <Phone className="w-3.5 h-3.5 text-emerald-600 shrink-0" />
                <span>State Helpline (Toll Free): 1800-345-6570</span>
              </div>
              <div className="flex items-center space-x-2">
                <Mail className="w-3.5 h-3.5 text-blue-600 shrink-0" />
                <span>Support Desk: stateportal_assist@jharkhand.gov.in</span>
              </div>
            </div>
          </div>
        </div>

        <div className="p-4 bg-slate-50 border-t border-slate-100 flex justify-end">
          <button
            onClick={onClose}
            className="px-5 py-2 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-bold transition cursor-pointer"
          >
            Close
          </button>
        </div>
      </div>
    </div>
  );
};
