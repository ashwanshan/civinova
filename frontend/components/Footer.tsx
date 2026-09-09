import React from 'react';
import { useApp } from '../context/AppContext';
import { useTranslation } from '../utils/translations';
import { JharkhandEmblem } from './JharkhandEmblem';
import {
  Phone,
  Mail,
  ShieldCheck,
  ExternalLink,
  ChevronRight,
} from 'lucide-react';

export const Footer: React.FC = () => {
  const { setActiveView, setRole, setLanguage, language } = useApp();
  const t = useTranslation(language);

  return (
    <footer className="bg-[#1e293b] text-slate-300 text-xs border-t-4 border-[#006837] mt-16 font-sans">
      {/* Tricolor Accent Strip */}
      <div className="flex h-1 w-full">
        <div className="bg-[#FF9933] flex-1"></div>
        <div className="bg-white flex-1"></div>
        <div className="bg-[#138808] flex-1"></div>
      </div>

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10 pb-8">
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-8 pb-8 border-b border-slate-700/80">
          {/* Col 1: Official Seal & Department */}
          <div className="space-y-3">
            <div className="flex items-center space-x-3">
              <div className="w-12 h-12 bg-white rounded-full p-1 border border-slate-200 shrink-0 shadow-xs flex items-center justify-center">
                <JharkhandEmblem className="w-10 h-10" />
              </div>
              <div>
                <span className="text-white font-bold text-sm block leading-tight tracking-wide">
                  CIVINOVA
                </span>
                <span className="text-[11px] text-emerald-400 font-semibold block">
                  {t.portalSub}
                </span>
                <span className="text-[10px] text-slate-400 block mt-0.5">
                  Societal Challenge & Innovation Exchange
                </span>
              </div>
            </div>

            <p className="text-slate-400 text-xs leading-relaxed">
              Independent societal challenge and innovation platform bridging schools, educators, citizens, premier technical universities, and partner organizations.
            </p>

            <div className="pt-1 flex items-center space-x-2 text-[11px] text-emerald-300">
              <ShieldCheck className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
              <span>Societal Challenge & Innovation Exchange</span>
            </div>
          </div>

          {/* Col 2: Citizen & Educator Services */}
          <div className="space-y-2.5">
            <span className="text-white font-bold uppercase tracking-wider text-[11px] block border-b border-slate-700 pb-1.5">
              Citizen & School Services
            </span>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li>
                <button
                  onClick={() => {
                    setRole('citizen');
                    setActiveView('report');
                  }}
                  className="hover:text-emerald-400 transition cursor-pointer flex items-center space-x-1"
                >
                  <ChevronRight className="w-3 h-3 text-slate-500" />
                  <span>{t.shareChallenge}</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setActiveView('search');
                  }}
                  className="hover:text-emerald-400 transition cursor-pointer flex items-center space-x-1"
                >
                  <ChevronRight className="w-3 h-3 text-slate-500" />
                  <span>{language === 'hi' ? 'चुनौती स्थिति ट्रैक करें' : language === 'hinglish' ? 'Challenge Track Karein' : 'Track Challenge by ID'}</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setRole('citizen');
                    setActiveView('home');
                  }}
                  className="hover:text-emerald-400 transition cursor-pointer flex items-center space-x-1"
                >
                  <ChevronRight className="w-3 h-3 text-slate-500" />
                  <span>Public Registry & People's Priority</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => setActiveView('impact-stories')}
                  className="hover:text-emerald-400 transition cursor-pointer flex items-center space-x-1"
                >
                  <ChevronRight className="w-3 h-3 text-slate-500" />
                  <span>Verified Educational Pilots & Impact</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Col 3: Institutional Portals */}
          <div className="space-y-2.5">
            <span className="text-white font-bold uppercase tracking-wider text-[11px] block border-b border-slate-700 pb-1.5">
              Institutional Portals
            </span>
            <ul className="space-y-1.5 text-xs text-slate-300">
              <li>
                <button
                  onClick={() => {
                    setRole('university');
                    setActiveView('university');
                  }}
                  className="hover:text-emerald-400 transition cursor-pointer flex items-center space-x-1"
                >
                  <ChevronRight className="w-3 h-3 text-slate-500" />
                  <span>University R&D Directorate Hub</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setRole('student');
                    setActiveView('student');
                  }}
                  className="hover:text-emerald-400 transition cursor-pointer flex items-center space-x-1"
                >
                  <ChevronRight className="w-3 h-3 text-slate-500" />
                  <span>Student Engineering Challenge Cell</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setRole('industry');
                    setActiveView('industry');
                  }}
                  className="hover:text-emerald-400 transition cursor-pointer flex items-center space-x-1"
                >
                  <ChevronRight className="w-3 h-3 text-slate-500" />
                  <span>Industry & CSR Section 135 Grants</span>
                </button>
              </li>
              <li>
                <button
                  onClick={() => {
                    setRole('government');
                    setActiveView('government');
                  }}
                  className="hover:text-emerald-400 transition cursor-pointer flex items-center space-x-1"
                >
                  <ChevronRight className="w-3 h-3 text-slate-500" />
                  <span>District Education Officer (DEO) Console</span>
                </button>
              </li>
            </ul>
          </div>

          {/* Col 4: Official Helpdesk & Web Policies */}
          <div className="space-y-2.5">
            <span className="text-white font-bold uppercase tracking-wider text-[11px] block border-b border-slate-700 pb-1.5">
              Official Helpdesk & Support
            </span>
            <div className="space-y-2 text-[11px]">
              <div className="flex items-center space-x-2 text-slate-300">
                <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{language === 'hi' ? 'राज्य पोर्टल हेल्पलाइन:' : 'State Portal Helpline:'} <strong className="text-white">12269</strong></span>
              </div>
              <div className="flex items-center space-x-2 text-slate-300">
                <Phone className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                <span>{language === 'hi' ? 'टोल-फ्री हेल्पलाइन:' : 'Toll-Free Helpline:'} <strong className="text-white">1800-345-6570</strong></span>
              </div>
              <div className="flex items-center space-x-2 text-slate-300">
                <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>support[at]civinova[dot]org</span>
              </div>
              <div className="flex items-center space-x-2 text-slate-300">
                <Mail className="w-3.5 h-3.5 text-blue-400 shrink-0" />
                <span>edusupport[at]jharkhand[dot]gov[dot]in</span>
              </div>
            </div>

            <div className="pt-2 text-[10px] text-slate-400 flex flex-wrap gap-2 border-t border-slate-700/60">
              <span className="hover:text-white cursor-pointer">Website Policies</span>
              <span>•</span>
              <span className="hover:text-white cursor-pointer">Terms of Use</span>
              <span>•</span>
              <span className="hover:text-white cursor-pointer">Hyperlinking Policy</span>
              <span>•</span>
              <span className="hover:text-white cursor-pointer">Disclaimer</span>
            </div>
          </div>
        </div>

        {/* Bottom Strip */}
        <div className="pt-6 flex flex-col md:flex-row items-center justify-between text-[11px] text-slate-400 gap-4">
          <div>
            <span className="block">
              © 2026 CiviNova — {t.platformBadge}. All Rights Reserved.
            </span>
            <span className="text-[10px] text-slate-500 block mt-0.5">
              Open collaboration platform for civic technology, university research, and community problem solving.
            </span>
          </div>

          <div className="flex items-center space-x-2 text-[11px]">
            <span className="text-slate-500 font-semibold">{t.language}:</span>
            <button
              onClick={() => setLanguage('en')}
              className={`transition px-2.5 py-1 rounded-md text-xs font-bold border cursor-pointer ${
                language === 'en'
                  ? 'bg-[#006837] text-white border-emerald-500'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
              }`}
            >
              English
            </button>
            <button
              onClick={() => setLanguage('hi')}
              className={`transition px-2.5 py-1 rounded-md text-xs font-bold border cursor-pointer ${
                language === 'hi'
                  ? 'bg-[#006837] text-white border-emerald-500'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
              }`}
            >
              हिन्दी
            </button>
            <button
              onClick={() => setLanguage('hinglish')}
              className={`transition px-2.5 py-1 rounded-md text-xs font-bold border cursor-pointer ${
                language === 'hinglish'
                  ? 'bg-[#006837] text-white border-emerald-500'
                  : 'bg-slate-800 text-slate-300 border-slate-700 hover:text-white'
              }`}
            >
              Hinglish
            </button>
          </div>
        </div>
      </div>
    </footer>
  );
};
