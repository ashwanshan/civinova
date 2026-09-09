import { Problem, DistrictData, ImpactStory, Notification } from '../types';

export const JHARKHAND_DISTRICTS: DistrictData[] = [
  { name: 'Ranchi', hindiName: 'राँची', zone: 'South Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'BIT Mesra (EdTech Lab)', populationImpacted: 0, x: 48, y: 55 },
  { name: 'Dhanbad', hindiName: 'धनबाद', zone: 'North Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'IIT (ISM) Dhanbad (STEM & Tinkering)', populationImpacted: 0, x: 68, y: 44 },
  { name: 'East Singhbhum', hindiName: 'पूर्वी सिंहभूम', zone: 'Kolhan', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'NIT Jamshedpur (Social Computing)', populationImpacted: 0, x: 74, y: 76 },
  { name: 'Bokaro', hindiName: 'बोकारो', zone: 'North Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'BIT Sindri (Vocational Automation)', populationImpacted: 0, x: 62, y: 48 },
  { name: 'Hazaribagh', hindiName: 'हजारीबाग', zone: 'North Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Vinoba Bhave University (Assistive Tech)', populationImpacted: 0, x: 46, y: 38 },
  { name: 'Deoghar', hindiName: 'देवघर', zone: 'Santhal Pargana', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'BIT Deoghar (AI Pedagogy Lab)', populationImpacted: 0, x: 70, y: 25 },
  { name: 'Dumka', hindiName: 'दुमका', zone: 'Santhal Pargana', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'SKMU Dumka (Tribal Language NLP)', populationImpacted: 0, x: 80, y: 28 },
  { name: 'Giridih', hindiName: 'गिरिडीह', zone: 'North Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Khandoli Tech (Digital Literacy)', populationImpacted: 0, x: 60, y: 32 },
  { name: 'Gumla', hindiName: 'गुमला', zone: 'South Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Govt Poly Gumla (Solar Classrooms)', populationImpacted: 0, x: 30, y: 64 },
  { name: 'Palamu', hindiName: 'पलामू', zone: 'Palamu', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Nilamber Pitamber Univ (Teacher Training)', populationImpacted: 0, x: 22, y: 30 },
  { name: 'Khunti', hindiName: 'खूँटी', zone: 'South Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Tribal High School STEM Hub', populationImpacted: 0, x: 46, y: 66 },
  { name: 'Ramgarh', hindiName: 'रामगढ़', zone: 'North Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Ramgarh Engg College (Virtual Labs)', populationImpacted: 0, x: 54, y: 50 },
  { name: 'Chatra', hindiName: 'चतरा', zone: 'North Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'VBU Campus Chatra', populationImpacted: 0, x: 36, y: 28 },
  { name: 'Koderma', hindiName: 'कोडरमा', zone: 'North Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Govt Poly Koderma (Robotics)', populationImpacted: 0, x: 50, y: 22 },
  { name: 'Jamtara', hindiName: 'जामताड़ा', zone: 'Santhal Pargana', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Women College Jamtara (EdTech)', populationImpacted: 0, x: 74, y: 36 },
  { name: 'Godda', hindiName: 'गोड्डा', zone: 'Santhal Pargana', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'SKMU Godda College', populationImpacted: 0, x: 82, y: 18 },
  { name: 'Sahibganj', hindiName: 'साहिबगंज', zone: 'Santhal Pargana', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Sahibganj College (WASH Lab)', populationImpacted: 0, x: 90, y: 15 },
  { name: 'Pakur', hindiName: 'पाकुड़', zone: 'Santhal Pargana', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'KKM College Pakur (Multilingual)', populationImpacted: 0, x: 88, y: 24 },
  { name: 'Latehar', hindiName: 'लातेहार', zone: 'Palamu', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Govt Poly Latehar (Solar Kiosks)', populationImpacted: 0, x: 30, y: 42 },
  { name: 'Lohardaga', hindiName: 'लोहरदगा', zone: 'South Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'BS College Lohardaga (Adaptive Pedagogy)', populationImpacted: 0, x: 36, y: 52 },
  { name: 'Simdega', hindiName: 'सिमडेगा', zone: 'South Chotanagpur', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Simdega College (Inclusive Tech)', populationImpacted: 0, x: 30, y: 78 },
  { name: 'West Singhbhum', hindiName: 'पश्चिमी सिंहभूम', zone: 'Kolhan', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Tata College Chaibasa (Ho Language NLP)', populationImpacted: 0, x: 58, y: 78 },
  { name: 'Saraikela Kharsawan', hindiName: 'सरायकेला खरसावां', zone: 'Kolhan', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Arka Jain University (Skill Tech)', populationImpacted: 0, x: 68, y: 68 },
  { name: 'Garhwa', hindiName: 'गढ़वा', zone: 'Palamu', activeProblems: 0, resolvedProblems: 0, activeProjects: 0, topUniversity: 'Garhwa Engg College (IoT Attendance)', populationImpacted: 0, x: 12, y: 22 },
];

export const INITIAL_PROBLEMS: Problem[] = [];

export const INITIAL_IMPACT_STORIES: ImpactStory[] = [];

export const INITIAL_NOTIFICATIONS: Notification[] = [];
