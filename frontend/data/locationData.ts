// Scalable India-Wide Location & Institution Directory
// Supports hierarchical location: India -> State -> District/City -> Institution / Block / Village

export interface IndianState {
  code: string;
  name: string;
  hindiName: string;
  isCivicPilotState?: boolean;
}

export interface JharkhandBlock {
  name: string;
  hindiName: string;
  pincode: string;
}

export interface JharkhandDistrictDetail {
  id: string;
  name: string;
  hindiName: string;
  headquarters: string;
  zone: string;
  subdivisions?: string[];
  blocks: string[];
}

export interface HierarchyRoutingResult {
  assignedDistrict: string;
  assignedSubdivision: string;
  assignedBlock: string;
  assignedDepartment: string;
  currentAuthorityLevel: 'local' | 'subdivision' | 'district' | 'state';
  currentAuthority: string;
  slaHours: number;
  sdoAuthority: string;
  dcAuthority: string;
  stateAuthority: string;
}


export interface InstitutionItem {
  id: string;
  name: string;
  state: string;
  city: string;
  type: 'IIT' | 'NIT' | 'IIIT' | 'Central University' | 'State University' | 'Private/Deemed' | 'Polytechnic/College';
  popularFields: string[];
}

// 1. ALL 28 INDIAN STATES + 8 UNION TERRITORIES
export const INDIAN_STATES: IndianState[] = [
  { code: 'JH', name: 'Jharkhand', hindiName: 'झारखंड', isCivicPilotState: true },
  { code: 'KA', name: 'Karnataka', hindiName: 'कर्नाटक' },
  { code: 'MH', name: 'Maharashtra', hindiName: 'महाराष्ट्र' },
  { code: 'DL', name: 'Delhi', hindiName: 'दिल्ली' },
  { code: 'TN', name: 'Tamil Nadu', hindiName: 'तमिलनाडु' },
  { code: 'WB', name: 'West Bengal', hindiName: 'पश्चिम बंगाल' },
  { code: 'UP', name: 'Uttar Pradesh', hindiName: 'उत्तर प्रदेश' },
  { code: 'BR', name: 'Bihar', hindiName: 'बिहार' },
  { code: 'TG', name: 'Telangana', hindiName: 'तेलंगाना' },
  { code: 'GJ', name: 'Gujarat', hindiName: 'गुजरात' },
  { code: 'RJ', name: 'Rajasthan', hindiName: 'राजस्थान' },
  { code: 'KL', name: 'Kerala', hindiName: 'केरल' },
  { code: 'AP', name: 'Andhra Pradesh', hindiName: 'आंध्र प्रदेश' },
  { code: 'MP', name: 'Madhya Pradesh', hindiName: 'मध्य प्रदेश' },
  { code: 'OR', name: 'Odisha', hindiName: 'ओडिशा' },
  { code: 'PB', name: 'Punjab', hindiName: 'पंजाब' },
  { code: 'HR', name: 'Haryana', hindiName: 'हरियाणा' },
  { code: 'AS', name: 'Assam', hindiName: 'असम' },
  { code: 'CT', name: 'Chhattisgarh', hindiName: 'छत्तीसगढ़' },
  { code: 'UK', name: 'Uttarakhand', hindiName: 'उत्तराखंड' },
  { code: 'HP', name: 'Himachal Pradesh', hindiName: 'हिमाचल प्रदेश' },
  { code: 'GA', name: 'Goa', hindiName: 'गोवा' },
  { code: 'TR', name: 'Tripura', hindiName: 'त्रिपुरा' },
  { code: 'ML', name: 'Meghalaya', hindiName: 'मेघालय' },
  { code: 'MN', name: 'Manipur', hindiName: 'मणिपुर' },
  { code: 'NL', name: 'Nagaland', hindiName: 'नागालैंड' },
  { code: 'MZ', name: 'Mizoram', hindiName: 'मिजोरम' },
  { code: 'AR', name: 'Arunachal Pradesh', hindiName: 'अरुणाचल प्रदेश' },
  { code: 'SK', name: 'Sikkim', hindiName: 'सिक्किम' },
  { code: 'JK', name: 'Jammu & Kashmir', hindiName: 'जम्मू और कश्मीर' },
  { code: 'CH', name: 'Chandigarh', hindiName: 'चंडीगढ़' },
  { code: 'PY', name: 'Puducherry', hindiName: 'पुदुचेरी' },
  { code: 'LA', name: 'Ladakh', hindiName: 'लद्दाख' },
  { code: 'AN', name: 'Andaman & Nicobar Islands', hindiName: 'अंडमान और निकोबार द्वीप समूह' },
  { code: 'DN', name: 'Dadra & Nagar Haveli and Daman & Diu', hindiName: 'दादरा और नगर हवेली एवं दमन और दीव' },
  { code: 'LD', name: 'Lakshadweep', hindiName: 'लक्षद्वीप' },
];

// 2. COMPLETE 24 JHARKHAND DISTRICTS WITH BLOCKS & SUBDIVISIONS
export const JHARKHAND_DISTRICT_DETAILS: JharkhandDistrictDetail[] = [
  {
    id: 'ranchi',
    name: 'Ranchi',
    hindiName: 'राँची',
    headquarters: 'Ranchi',
    zone: 'South Chotanagpur',
    blocks: ['Ranchi Sadar', 'Kanke', 'Namkum', 'Ormanjhi', 'Ratu', 'Angara', 'Nagri', 'Bundu', 'Tamar', 'Silli', 'Sonahatu', 'Bero', 'Itki', 'Lapung', 'Mandar', 'Chanho', 'Burmu', 'Khelari'],
  },
  {
    id: 'dhanbad',
    name: 'Dhanbad',
    hindiName: 'धनबाद',
    headquarters: 'Dhanbad',
    zone: 'North Chotanagpur',
    blocks: ['Dhanbad Sadar', 'Jharia', 'Baghmara', 'Nirsa', 'Govindpur', 'Baliapur', 'Tundi', 'Topchanchi', 'Egarkund', 'Kaliasole'],
  },
  {
    id: 'east_singhbhum',
    name: 'East Singhbhum',
    hindiName: 'पूर्वी सिंहभूम',
    headquarters: 'Jamshedpur',
    zone: 'Kolhan',
    blocks: ['Jamshedpur (Golmuri)', 'Ghatshila', 'Potka', 'Patamda', 'Baharagora', 'Chakulia', 'Dhalbhumgarh', 'Dumaria', 'Musabani', 'Boram', 'Ghorabandha'],
  },
  {
    id: 'bokaro',
    name: 'Bokaro',
    hindiName: 'बोकारो',
    headquarters: 'Bokaro Steel City',
    zone: 'North Chotanagpur',
    blocks: ['Chas', 'Bermo', 'Gomia', 'Chandankiyari', 'Jaridih', 'Kasmar', 'Petarwar', 'Nawadih', 'Chandrapura'],
  },
  {
    id: 'hazaribagh',
    name: 'Hazaribagh',
    hindiName: 'हजारीबाग',
    headquarters: 'Hazaribagh',
    zone: 'North Chotanagpur',
    blocks: ['Sadar Hazaribagh', 'Barhi', 'Barkagaon', 'Ichak', 'Chauparan', 'Bishnugarh', 'Katkamsandi', 'Churchu', 'Daru', 'Padma', 'Keredari', 'Barkatha', 'Chalkusa', 'Katkamdag', 'Tati Jhariya', 'Dadi'],
  },
  {
    id: 'deoghar',
    name: 'Deoghar',
    hindiName: 'देवघर',
    headquarters: 'Deoghar',
    zone: 'Santhal Pargana',
    blocks: ['Deoghar Sadar', 'Madhupur', 'Sarath', 'Karon', 'Devipur', 'Mohanpur', 'Palojori', 'Sarwan', 'Sonaraithari', 'Margomunda'],
  },
  {
    id: 'dumka',
    name: 'Dumka',
    hindiName: 'दुमका',
    headquarters: 'Dumka',
    zone: 'Santhal Pargana',
    blocks: ['Dumka Sadar', 'Shikaripara', 'Ranishwar', 'Jama', 'Jarmundi', 'Kathikund', 'Gopikandar', 'Ramgarh', 'Sarayahat', 'Masalia'],
  },
  {
    id: 'giridih',
    name: 'Giridih',
    hindiName: 'गिरिडीह',
    headquarters: 'Giridih',
    zone: 'North Chotanagpur',
    blocks: ['Giridih Sadar', 'Bengabad', 'Gandey', 'Jamua', 'Deori', 'Dhanwar', 'Bagodar', 'Suriya', 'Dumri', 'Pirtand', 'Birni', 'Tisri', 'Gawan'],
  },
  {
    id: 'palamu',
    name: 'Palamu',
    hindiName: 'पलामू',
    headquarters: 'Medininagar (Daltonganj)',
    zone: 'Palamu',
    blocks: ['Medininagar', 'Chainpur', 'Satbarwa', 'Patan', 'Chhatarpur', 'Hussainabad', 'Hariharganj', 'Bishrampur', 'Pandu', 'Untari Road', 'Tarhasi', 'Manatu', 'Lesliganj', 'Panki', 'Pipra', 'Haidernagar', 'Mohammadganj', 'Nawa Bazar', 'Ramgarh'],
  },
  {
    id: 'west_singhbhum',
    name: 'West Singhbhum',
    hindiName: 'पश्चिमी सिंहभूम',
    headquarters: 'Chaibasa',
    zone: 'Kolhan',
    blocks: ['Chaibasa Sadar', 'Chakradharpur', 'Jhinkpani', 'Khuntpani', 'Tanto', 'Jagannathpur', 'Noamundi', 'Manjhari', 'Kumardungi', 'Tonto', 'Goilkera', 'Sonua', 'Manoharpur', 'Anandpur', 'Bandgaon', 'Gudri', 'Hatgamharia', 'Majhgaon'],
  },
  {
    id: 'saraikela_kharsawan',
    name: 'Saraikela Kharsawan',
    hindiName: 'सरायकेला खरसावां',
    headquarters: 'Saraikela',
    zone: 'Kolhan',
    blocks: ['Saraikela', 'Kharsawan', 'Adityapur (Gamharia)', 'Kandra', 'Chandil', 'Ichagarh', 'Kukru', 'Nimdih', 'Rajnagar', 'Kuchai'],
  },
  {
    id: 'ramgarh',
    name: 'Ramgarh',
    hindiName: 'रामगढ़',
    headquarters: 'Ramgarh',
    zone: 'North Chotanagpur',
    blocks: ['Ramgarh', 'Patratu', 'Mandu', 'Gola', 'Chitarpur', 'Dulmi'],
  },
  {
    id: 'koderma',
    name: 'Koderma',
    hindiName: 'कोडरमा',
    headquarters: 'Koderma',
    zone: 'North Chotanagpur',
    blocks: ['Koderma', 'Jhumri Telaiya', 'Jainagar', 'Markacho', 'Satgawan', 'Chandwara'],
  },
  {
    id: 'chatra',
    name: 'Chatra',
    hindiName: 'चतरा',
    headquarters: 'Chatra',
    zone: 'North Chotanagpur',
    blocks: ['Chatra', 'Hunterganj', 'Itkhori', 'Pratappur', 'Kunda', 'Simaria', 'Tandwa', 'Pathalgada', 'Gidhaur', 'Lawalong', 'Kanhachatti', 'Mayurhand'],
  },
  {
    id: 'gumla',
    name: 'Gumla',
    hindiName: 'गुमला',
    headquarters: 'Gumla',
    zone: 'South Chotanagpur',
    blocks: ['Gumla', 'Sisai', 'Ghaghra', 'Bishunpur', 'Raidih', 'Palkot', 'Basia', 'Kamdara', 'Albert Ekka (Jari)', 'Dumri', 'Chainpur'],
  },
  {
    id: 'khunti',
    name: 'Khunti',
    hindiName: 'खूँटी',
    headquarters: 'Khunti',
    zone: 'South Chotanagpur',
    blocks: ['Khunti', 'Murhu', 'Torpa', 'Rania', 'Karra', 'Arki'],
  },
  {
    id: 'simdega',
    name: 'Simdega',
    hindiName: 'सिमडेगा',
    headquarters: 'Simdega',
    zone: 'South Chotanagpur',
    blocks: ['Simdega', 'Kolebira', 'Bano', 'Jaldega', 'Thethaitangar', 'Kurdeg', 'Bolba', 'Bansjor', 'Kersai', 'Pakartanr'],
  },
  {
    id: 'lohardaga',
    name: 'Lohardaga',
    hindiName: 'लोहरदगा',
    headquarters: 'Lohardaga',
    zone: 'South Chotanagpur',
    blocks: ['Lohardaga', 'Kuru', 'Kisko', 'Seno', 'Bhandra', 'Peshrar'],
  },
  {
    id: 'latehar',
    name: 'Latehar',
    hindiName: 'लातेहार',
    headquarters: 'Latehar',
    zone: 'Palamu',
    blocks: ['Latehar', 'Chandwa', 'Balumath', 'Barwadih', 'Manika', 'Garu', 'Mahuadanr', 'Bariyatu', 'Herhanj'],
  },
  {
    id: 'garhwa',
    name: 'Garhwa',
    hindiName: 'गढ़वा',
    headquarters: 'Garhwa',
    zone: 'Palamu',
    blocks: ['Garhwa', 'Meral', 'Ranka', 'Bhandaria', 'Majhiaon', 'Nagar Untari', 'Bhawanathpur', 'Kharoundhi', 'Dhurki', 'Ramna', 'Chinia', 'Ramkanda', 'Dandai', 'Kandi', 'Ketar', 'Bishunpura'],
  },
  {
    id: 'godda',
    name: 'Godda',
    hindiName: 'गोड्डा',
    headquarters: 'Godda',
    zone: 'Santhal Pargana',
    blocks: ['Godda', 'Pathargama', 'Mahagama', 'Boarijor', 'Meherma', 'Sundarpahari', 'Poraiyahat', 'Thakurgangti'],
  },
  {
    id: 'sahibganj',
    name: 'Sahibganj',
    hindiName: 'साहिबगंज',
    headquarters: 'Sahibganj',
    zone: 'Santhal Pargana',
    blocks: ['Sahibganj', 'Rajmahal', 'Taljhari', 'Udhwa', 'Barharwa', 'Borio', 'Barhait', 'Mandro'],
  },
  {
    id: 'pakur',
    name: 'Pakur',
    hindiName: 'पाकुड़',
    headquarters: 'Pakur',
    zone: 'Santhal Pargana',
    blocks: ['Pakur', 'Hiranpur', 'Littipara', 'Amrapara', 'Maheshpur', 'Pakuria'],
  },
  {
    id: 'jamtara',
    name: 'Jamtara',
    hindiName: 'जामताड़ा',
    headquarters: 'Jamtara',
    zone: 'Santhal Pargana',
    blocks: ['Jamtara', 'Karmatanr', 'Narayanpur', 'Kundhit', 'Nala', 'Fatehpur'],
  },
];

// 3. COMPREHENSIVE INDIA-WIDE UNIVERSITY & INSTITUTION DIRECTORY
export const SCALABLE_INSTITUTIONS: InstitutionItem[] = [
  // --- JHARKHAND INSTITUTIONS ---
  { id: 'bit_mesra', name: 'Birla Institute of Technology (BIT) Mesra', state: 'Jharkhand', city: 'Ranchi', type: 'Private/Deemed', popularFields: ['Computer Science', 'AI & Machine Learning', 'Civil & Environmental', 'Robotics'] },
  { id: 'nit_jsr', name: 'National Institute of Technology (NIT) Jamshedpur', state: 'Jharkhand', city: 'Jamshedpur', type: 'NIT', popularFields: ['Social Computing', 'Civil Infrastructure', 'Electronics & IoT', 'Data Science'] },
  { id: 'iit_ism', name: 'Indian Institute of Technology (IIT-ISM) Dhanbad', state: 'Jharkhand', city: 'Dhanbad', type: 'IIT', popularFields: ['STEM Tinkering', 'Geotechnical Engineering', 'Mining Automation', 'Environmental AI'] },
  { id: 'iiit_ranchi', name: 'Indian Institute of Information Technology (IIIT) Ranchi', state: 'Jharkhand', city: 'Ranchi', type: 'IIIT', popularFields: ['Artificial Intelligence', 'Data Engineering', 'IoT & Embedded Systems'] },
  { id: 'bit_sindri', name: 'BIT Sindri', state: 'Jharkhand', city: 'Dhanbad', type: 'State University', popularFields: ['Electrical Systems', 'Mechanical Engineering', 'Civil Infrastructure', 'Vocational Tech'] },
  { id: 'cu_jharkhand', name: 'Central University of Jharkhand (CUJ)', state: 'Jharkhand', city: 'Ranchi', type: 'Central University', popularFields: ['Tribal Studies', 'Renewable Energy', 'Applied Sciences', 'Environmental Science'] },
  { id: 'ranchi_univ', name: 'Ranchi University', state: 'Jharkhand', city: 'Ranchi', type: 'State University', popularFields: ['Basic Sciences', 'Humanities', 'Vocational Studies'] },
  { id: 'vinoba_bhave', name: 'Vinoba Bhave University (VBU)', state: 'Jharkhand', city: 'Hazaribagh', type: 'State University', popularFields: ['Assistive Tech', 'Computer Applications', 'Education'] },
  { id: 'kolhan_univ', name: 'Kolhan University', state: 'Jharkhand', city: 'Chaibasa', type: 'State University', popularFields: ['Tribal Dialect NLP', 'Social Work', 'General Sciences'] },
  { id: 'skmu_dumka', name: 'Sido Kanhu Murmu University (SKMU)', state: 'Jharkhand', city: 'Dumka', type: 'State University', popularFields: ['Multilingual AI', 'Rural Development', 'Tribal Linguistics'] },
  { id: 'npu_medininagar', name: 'Nilamber-Pitamber University', state: 'Jharkhand', city: 'Medininagar', type: 'State University', popularFields: ['Agricultural Tech', 'Teacher Training', 'Information Tech'] },
  { id: 'arka_jain', name: 'Arka Jain University', state: 'Jharkhand', city: 'Jamshedpur', type: 'Private/Deemed', popularFields: ['Skill Tech', 'Robotics', 'Business Analytics'] },
  { id: 'usha_martin', name: 'Usha Martin University', state: 'Jharkhand', city: 'Ranchi', type: 'Private/Deemed', popularFields: ['Computer Applications', 'Agriculture', 'Healthcare'] },
  { id: 'ramgarh_engg', name: 'Ramgarh Engineering College', state: 'Jharkhand', city: 'Ramgarh', type: 'State University', popularFields: ['Virtual Labs', 'Civil Engineering', 'Computer Science'] },
  { id: 'chaibasa_engg', name: 'Chaibasa Engineering College', state: 'Jharkhand', city: 'Chaibasa', type: 'State University', popularFields: ['Mechanical', 'Electrical', 'Electronics'] },
  { id: 'dumka_engg', name: 'Dumka Engineering College', state: 'Jharkhand', city: 'Dumka', type: 'State University', popularFields: ['Civil Infrastructure', 'Computer Applications'] },
  { id: 'govt_poly_ranchi', name: 'Government Polytechnic Ranchi', state: 'Jharkhand', city: 'Ranchi', type: 'Polytechnic/College', popularFields: ['IoT Systems', 'Electrical Maintenance', 'Civil Works'] },

  // --- KARNATAKA INSTITUTIONS ---
  { id: 'iisc_blr', name: 'Indian Institute of Science (IISc) Bangalore', state: 'Karnataka', city: 'Bengaluru', type: 'Central University', popularFields: ['AI Research', 'Robotics', 'Sensors & IoT', 'Sustainable Technologies'] },
  { id: 'nit_surathkal', name: 'NIT Karnataka (NITK) Surathkal', state: 'Karnataka', city: 'Surathkal', type: 'NIT', popularFields: ['Water Resources', 'Computer Vision', 'Clean Energy', 'Civil Engineering'] },
  { id: 'iiit_blr', name: 'IIIT Bangalore', state: 'Karnataka', city: 'Bengaluru', type: 'IIIT', popularFields: ['Civic Tech', 'Data Science', 'Software Architecture', 'GIS'] },
  { id: 'rvce_blr', name: 'RV College of Engineering (RVCE)', state: 'Karnataka', city: 'Bengaluru', type: 'Private/Deemed', popularFields: ['Autonomous Systems', 'IoT', 'Machine Learning'] },
  { id: 'pes_univ', name: 'PES University', state: 'Karnataka', city: 'Bengaluru', type: 'Private/Deemed', popularFields: ['AI & ML', 'Cloud Computing', 'Embedded Systems'] },
  { id: 'msrit_blr', name: 'Ramaiah Institute of Technology', state: 'Karnataka', city: 'Bengaluru', type: 'Private/Deemed', popularFields: ['Bio-Engineering', 'Civil Infrastructure', 'Computer Science'] },
  { id: 'bmsce_blr', name: 'BMS College of Engineering', state: 'Karnataka', city: 'Bengaluru', type: 'Private/Deemed', popularFields: ['Urban Planning', 'Electronics', 'Software Engineering'] },

  // --- MAHARASHTRA INSTITUTIONS ---
  { id: 'iit_bombay', name: 'Indian Institute of Technology (IIT) Bombay', state: 'Maharashtra', city: 'Mumbai', type: 'IIT', popularFields: ['Rural Technology Action Group (RuTAG)', 'AI & Robotics', 'Water Harvesting', 'Energy Systems'] },
  { id: 'vjti_mumbai', name: 'Veermata Jijabai Technological Institute (VJTI)', state: 'Maharashtra', city: 'Mumbai', type: 'State University', popularFields: ['Smart Cities', 'Power Systems', 'Structural Engineering'] },
  { id: 'coep_pune', name: 'COEP Technological University', state: 'Maharashtra', city: 'Pune', type: 'State University', popularFields: ['Robotics', 'Civil & Geomatics', 'Automotive Automation'] },
  { id: 'vnit_nagpur', name: 'VNIT Nagpur', state: 'Maharashtra', city: 'Nagpur', type: 'NIT', popularFields: ['Environmental Engineering', 'Rural Electrification', 'Computer Science'] },
  { id: 'pict_pune', name: 'Pune Institute of Computer Technology (PICT)', state: 'Maharashtra', city: 'Pune', type: 'Private/Deemed', popularFields: ['Deep Learning', 'Edge Computing', 'Cybersecurity'] },

  // --- DELHI & NCR INSTITUTIONS ---
  { id: 'iit_delhi', name: 'Indian Institute of Technology (IIT) Delhi', state: 'Delhi', city: 'New Delhi', type: 'IIT', popularFields: ['Assistive Tech', 'Smart Mobility', 'Atmospheric Modeling', 'AI & Data Science'] },
  { id: 'dtu_delhi', name: 'Delhi Technological University (DTU)', state: 'Delhi', city: 'Delhi', type: 'State University', popularFields: ['Renewable Energy', 'Automated Sensing', 'Software Engineering'] },
  { id: 'nsut_delhi', name: 'Netaji Subhas University of Technology (NSUT)', state: 'Delhi', city: 'New Delhi', type: 'State University', popularFields: ['IoT', 'AI & ML', 'Instrumentation'] },
  { id: 'iiit_delhi', name: 'IIIT Delhi', state: 'Delhi', city: 'New Delhi', type: 'IIIT', popularFields: ['Human-Centered Computing', 'Computational Biology', 'Urban Informatics'] },
  { id: 'jnu_delhi', name: 'Jawaharlal Nehru University (JNU)', state: 'Delhi', city: 'New Delhi', type: 'Central University', popularFields: ['Environmental Sciences', 'Computational Linguistics', 'Social Policies'] },

  // --- TAMIL NADU INSTITUTIONS ---
  { id: 'iit_madras', name: 'Indian Institute of Technology (IIT) Madras', state: 'Tamil Nadu', city: 'Chennai', type: 'IIT', popularFields: ['Pavement Engineering', 'Vernacular Speech AI', 'Water Management', 'Healthcare Devices'] },
  { id: 'nit_trichy', name: 'NIT Tiruchirappalli (NITT)', state: 'Tamil Nadu', city: 'Tiruchirappalli', type: 'NIT', popularFields: ['Energy Studies', 'Transportation Systems', 'AI & Robotics'] },
  { id: 'anna_univ', name: 'Anna University (CEG Campus)', state: 'Tamil Nadu', city: 'Chennai', type: 'State University', popularFields: ['Remote Sensing & GIS', 'Urban Infrastructure', 'Computer Science'] },
  { id: 'psg_tech', name: 'PSG College of Technology', state: 'Tamil Nadu', city: 'Coimbatore', type: 'Private/Deemed', popularFields: ['Industrial IoT', 'Embedded Systems', 'Robotics'] },

  // --- WEST BENGAL INSTITUTIONS ---
  { id: 'iit_kgp', name: 'Indian Institute of Technology (IIT) Kharagpur', state: 'West Bengal', city: 'Kharagpur', type: 'IIT', popularFields: ['Agricultural & Food Engineering', 'Rural Development', 'Computer Vision', 'Civil Eng'] },
  { id: 'jadavpur_univ', name: 'Jadavpur University', state: 'West Bengal', city: 'Kolkata', type: 'State University', popularFields: ['Mobile Computing', 'Power Engineering', 'Water Resources'] },
  { id: 'iiest_shibpur', name: 'IIEST Shibpur', state: 'West Bengal', city: 'Howrah', type: 'Central University', popularFields: ['Renewable Energy', 'Structural Health Monitoring', 'VLSI'] },
  { id: 'nit_dgp', name: 'NIT Durgapur', state: 'West Bengal', city: 'Durgapur', type: 'NIT', popularFields: ['Micro-grid Systems', 'Environmental Biotechnology', 'Machine Learning'] },

  // --- TELANGANA & ANDHRA PRADESH ---
  { id: 'iiit_hyd', name: 'IIIT Hyderabad', state: 'Telangana', city: 'Hyderabad', type: 'IIIT', popularFields: ['Computer Vision', 'Language Technologies Research (LTRC)', 'Smart Cities', 'Earthquake Engg'] },
  { id: 'iit_hyd', name: 'IIT Hyderabad', state: 'Telangana', city: 'Hyderabad', type: 'IIT', popularFields: ['5G/IoT', 'Additive Manufacturing', 'AI & Deep Learning', 'Smart Mobility'] },
  { id: 'nit_warangal', name: 'NIT Warangal', state: 'Telangana', city: 'Warangal', type: 'NIT', popularFields: ['Water & Environment', 'Smart Transportation', 'Power Electronics'] },
  { id: 'iit_tirupati', name: 'IIT Tirupati', state: 'Andhra Pradesh', city: 'Tirupati', type: 'IIT', popularFields: ['Smart Infrastructure', 'Geographic Information Systems'] },

  // --- UTTAR PRADESH & BIHAR ---
  { id: 'iit_kanpur', name: 'Indian Institute of Technology (IIT) Kanpur', state: 'Uttar Pradesh', city: 'Kanpur', type: 'IIT', popularFields: ['Unmanned Aerial Vehicles', 'Air Quality Telemetry', 'Cybersecurity', 'Smart Grid'] },
  { id: 'iit_bhu', name: 'IIT (BHU) Varanasi', state: 'Uttar Pradesh', city: 'Varanasi', type: 'IIT', popularFields: ['Ceramic & Materials', 'Clean Water', 'Biochemical Engineering'] },
  { id: 'mnnit_allahabad', name: 'MNNIT Allahabad', state: 'Uttar Pradesh', city: 'Prayagraj', type: 'NIT', popularFields: ['GIS & Remote Sensing', 'Computer Science', 'Design Engineering'] },
  { id: 'iit_patna', name: 'IIT Patna', state: 'Bihar', city: 'Patna', type: 'IIT', popularFields: ['NLP & Vernacular AI', 'Data Science', 'Mechatronics'] },
  { id: 'nit_patna', name: 'NIT Patna', state: 'Bihar', city: 'Patna', type: 'NIT', popularFields: ['Flood Modeling & Hydrology', 'Architecture & Planning', 'Civil Engineering'] },

  // --- RAJASTHAN & GUJARAT ---
  { id: 'bits_pilani', name: 'BITS Pilani', state: 'Rajasthan', city: 'Pilani', type: 'Private/Deemed', popularFields: ['Edge AI', 'Autonomous Systems', 'Micro-fluidics', 'Software Systems'] },
  { id: 'iit_jodhpur', name: 'IIT Jodhpur', state: 'Rajasthan', city: 'Jodhpur', type: 'IIT', popularFields: ['Sensors & IoT', 'Desert Technology', 'AI & Digital Humanities'] },
  { id: 'iit_gn', name: 'IIT Gandhinagar', state: 'Gujarat', city: 'Gandhinagar', type: 'IIT', popularFields: ['Archaeological Sciences', 'Structural Safety', 'Cognitive Sciences'] },
  { id: 'svnit_surat', name: 'SVNIT Surat', state: 'Gujarat', city: 'Surat', type: 'NIT', popularFields: ['Urban Planning', 'Water Resources', 'Chemical Tech'] },
];

// Helper search function for institutions
export function searchInstitutions(query: string, stateFilter?: string): InstitutionItem[] {
  let list = SCALABLE_INSTITUTIONS;
  if (stateFilter && stateFilter !== 'All') {
    list = list.filter((inst) => inst.state.toLowerCase() === stateFilter.toLowerCase());
  }
  if (!query || !query.trim()) {
    return list;
  }
  const cleanQuery = query.toLowerCase().trim();
  return list.filter(
    (inst) =>
      inst.name.toLowerCase().includes(cleanQuery) ||
      inst.city.toLowerCase().includes(cleanQuery) ||
      inst.state.toLowerCase().includes(cleanQuery) ||
      inst.popularFields.some((f) => f.toLowerCase().includes(cleanQuery))
  );
}

// Helper to get Jharkhand district by name
export function getJharkhandDistrict(districtName: string): JharkhandDistrictDetail | undefined {
  return JHARKHAND_DISTRICT_DETAILS.find(
    (d) => d.name.toLowerCase() === districtName.toLowerCase() || d.id === districtName.toLowerCase()
  );
}

// Convenient aliases for backward and cross-component compatibility
export const JHARKHAND_DISTRICTS = JHARKHAND_DISTRICT_DETAILS;
export const INSTITUTION_DIRECTORY = SCALABLE_INSTITUTIONS;

// Global Countries List for International Scientists & Researchers
export const GLOBAL_COUNTRIES: string[] = [
  'India',
  'United States',
  'United Kingdom',
  'Germany',
  'Japan',
  'France',
  'Canada',
  'Australia',
  'Singapore',
  'Switzerland',
  'Sweden',
  'Netherlands',
  'South Korea',
  'Israel',
  'Norway',
  'Denmark',
  'Finland',
  'Belgium',
  'Austria',
  'Ireland',
  'Italy',
  'Spain',
  'New Zealand',
  'Brazil',
  'South Africa',
  'United Arab Emirates',
  'Saudi Arabia',
  'Mexico',
  'Argentina',
  'Chile',
  'Colombia',
  'Egypt',
  'Nigeria',
  'Kenya',
  'Ghana',
  'Poland',
  'Czech Republic',
  'Portugal',
  'Greece',
  'Turkey',
  'Malaysia',
  'Indonesia',
  'Thailand',
  'Vietnam',
  'Philippines',
  'Taiwan',
  'Hong Kong',
  'China',
  'Other / International'
];

// 4. COMPLETE 45 SUBDIVISIONS OF JHARKHAND
export const JHARKHAND_SUBDIVISIONS_MAP: Record<string, string[]> = {
  Ranchi: ['Ranchi Sadar', 'Bundu'],
  Dhanbad: ['Dhanbad Sadar'],
  'East Singhbhum': ['Dhalbhum (Jamshedpur)', 'Ghatshila'],
  Bokaro: ['Chas', 'Bermo (Tenughat)'],
  Hazaribagh: ['Hazaribagh Sadar', 'Barhi'],
  Deoghar: ['Deoghar Sadar', 'Madhupur'],
  Dumka: ['Dumka Sadar'],
  Giridih: ['Giridih Sadar', 'Khori Mahuwa', 'Bagodar-Sariya', 'Dumri'],
  Palamu: ['Medininagar (Daltonganj)', 'Hussainabad', 'Chhatarpur'],
  'West Singhbhum': ['Chaibasa Sadar', 'Chakradharpur', 'Jagannathpur'],
  'Saraikela Kharsawan': ['Saraikela Sadar', 'Chandil'],
  Ramgarh: ['Ramgarh Sadar'],
  Koderma: ['Koderma Sadar'],
  Chatra: ['Chatra Sadar', 'Simaria'],
  Gumla: ['Gumla Sadar', 'Basia', 'Chainpur'],
  Khunti: ['Khunti Sadar'],
  Simdega: ['Simdega Sadar'],
  Lohardaga: ['Lohardaga Sadar'],
  Latehar: ['Latehar Sadar', 'Mahuadanr'],
  Garhwa: ['Garhwa Sadar', 'Ranka', 'Nagar Untari'],
  Godda: ['Godda Sadar', 'Mahagama'],
  Sahibganj: ['Sahibganj Sadar', 'Rajmahal'],
  Pakur: ['Pakur Sadar'],
  Jamtara: ['Jamtara Sadar'],
};

// 5. AUTOMATIC GOVERNMENT HIERARCHY ROUTING & SLA COMPUTATION
export function getHierarchyRouting(
  districtName: string,
  blockOrVillage?: string,
  category?: string,
  severity?: string
): HierarchyRoutingResult {
  const normDist = districtName ? districtName.trim() : 'Ranchi';
  const distDetail = getJharkhandDistrict(normDist) || JHARKHAND_DISTRICT_DETAILS[0];
  const actualDistrict = distDetail.name;
  const subdivisions = JHARKHAND_SUBDIVISIONS_MAP[actualDistrict] || [`${actualDistrict} Sadar`];

  // Resolve Subdivision from block or village text
  let assignedSubdivision = subdivisions[0];
  const candidateText = (blockOrVillage || '').toLowerCase();
  for (const sub of subdivisions) {
    const subClean = sub.toLowerCase().replace(/[^a-z0-9]/g, '');
    if (candidateText.includes(subClean) || (subClean.includes('bundu') && candidateText.includes('bundu')) || (subClean.includes('ghatshila') && candidateText.includes('ghatshila')) || (subClean.includes('bermo') && candidateText.includes('bermo')) || (subClean.includes('madhupur') && candidateText.includes('madhupur'))) {
      assignedSubdivision = sub;
      break;
    }
  }

  // Resolve Block
  let assignedBlock = distDetail.blocks[0] || `${actualDistrict} Block`;
  for (const blk of distDetail.blocks) {
    if (candidateText.includes(blk.toLowerCase())) {
      assignedBlock = blk;
      break;
    }
  }

  // Resolve Department based on civic category and operational infrastructure context
  let assignedDepartment = 'Municipal & Rural Works Wing';
  let fieldRoleTitle = 'Junior Engineer / Field Inspection Officer';
  const cat = (category || '').toLowerCase();
  const context = (blockOrVillage || '').toLowerCase();

  if (cat.includes('waste') || cat.includes('garbage') || context.includes('garbage') || context.includes('kachra') || context.includes('kuda') || context.includes('solid waste')) {
    assignedDepartment = 'Municipal Corporation / Sanitation (Urban Local Body)';
    fieldRoleTitle = 'Sanitation Field Inspector / Ward Officer';
  } else if (cat.includes('drain') || cat.includes('sewer') || context.includes('drain') || context.includes('sewer') || context.includes('nali') || context.includes('waterlogging')) {
    assignedDepartment = 'Water & Sanitation / Drainage (DWSD)';
    fieldRoleTitle = 'Assistant Engineer / Drainage Division';
  } else if (cat.includes('water') || context.includes('water supply') || context.includes('peyejal') || context.includes('pipeline')) {
    assignedDepartment = 'Water Supply / PHED (Drinking Water & Sanitation Department)';
    fieldRoleTitle = 'Assistant Engineer / Block Water Incharge';
  } else if (cat.includes('road') || cat.includes('transport') || context.includes('pothole') || context.includes('gaddha') || context.includes('sadak')) {
    assignedDepartment = 'Roads & Transport / PWD (Road Construction Department & RMC)';
    fieldRoleTitle = 'Junior Engineer (Roads & Infrastructure)';
  } else if (cat.includes('health') || cat.includes('medical') || context.includes('hospital') || context.includes('clinic')) {
    assignedDepartment = 'Health Department (Health, Medical Education & Family Welfare)';
    fieldRoleTitle = 'Block Medical Officer (BMO) / Health Center Incharge';
  } else if (cat.includes('education') || cat.includes('school') || context.includes('school') || context.includes('classroom')) {
    assignedDepartment = 'Education Department (School Education & Literacy)';
    fieldRoleTitle = 'Block Education Extension Officer (BEEO)';
  } else if (cat.includes('agriculture') || cat.includes('irrigation') || context.includes('kisan') || context.includes('crop') || context.includes('farming')) {
    assignedDepartment = 'Agriculture Department (Agriculture, Animal Husbandry & Cooperative)';
    fieldRoleTitle = 'Block Agriculture Officer (BAO)';
  } else if (cat.includes('environment') || cat.includes('forest')) {
    assignedDepartment = 'Forest, Environment & Climate Change Department';
    fieldRoleTitle = 'Range Forest Officer (RFO) / Environment Inspector';
  } else if (cat.includes('energy') || cat.includes('electric') || cat.includes('power') || context.includes('streetlight') || context.includes('batti')) {
    assignedDepartment = 'Electricity / Energy Department (JBVNL)';
    fieldRoleTitle = 'Assistant Electrical Engineer (AEE)';
  } else if (cat.includes('mining') || cat.includes('pollution')) {
    assignedDepartment = 'Mines & Geology Department / State Pollution Control Board';
    fieldRoleTitle = 'Mining Inspector / Environmental Field Officer';
  }

  // Calculate SLA hours by severity
  let slaHours = 72; // Default 72h (3 days) for normal issues
  const sev = (severity || 'high').toLowerCase();
  if (sev === 'critical') {
    slaHours = 24; // 24 hours for Emergency/Critical issues
  } else if (sev === 'high') {
    slaHours = 48; // 48 hours for High severity issues
  } else if (sev === 'low') {
    slaHours = 120; // 120 hours (5 days) for Low severity
  }

  // Lowest authorized local field authority
  const currentAuthority = `${fieldRoleTitle}, ${assignedBlock} (${assignedDepartment})`;
  const sdoAuthority = `Subdivisional Officer (SDO / SDM), ${assignedSubdivision}`;
  const dcAuthority = `Deputy Commissioner & District Magistrate (DC), ${actualDistrict}`;
  const stateAuthority = `Principal Secretary / Directorate, ${assignedDepartment}, Govt of Jharkhand`;

  return {
    assignedDistrict: actualDistrict,
    assignedSubdivision,
    assignedBlock,
    assignedDepartment,
    currentAuthorityLevel: 'local',
    currentAuthority,
    slaHours,
    sdoAuthority,
    dcAuthority,
    stateAuthority,
  };
}


