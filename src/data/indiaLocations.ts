export interface AreaEntry {
  name: string;
  pincode: string;
  lat: number;
  lng: number;
}

export interface CityEntry {
  name: string;
  lat: number;
  lng: number;
  areas: AreaEntry[];
  hospitals?: string[];
}

export interface DistrictEntry {
  name: string;
  cities: CityEntry[];
}

export interface StateEntry {
  name: string;
  type: 'State' | 'Union Territory';
  code: string;
  districts: DistrictEntry[];
}

// Complete registry of all 28 Indian States and 8 Union Territories
export const INDIA_STATES_AND_UTS: StateEntry[] = [
  {
    name: 'West Bengal',
    type: 'State',
    code: 'WB',
    districts: [
      {
        name: 'Paschim Bardhaman',
        cities: [
          {
            name: 'Durgapur',
            lat: 23.5204,
            lng: 87.3119,
            hospitals: [
              'The Mission Hospital, Durgapur',
              'Durgapur Steel Plant (DSP) Main Hospital',
              'IQ City Medical College Hospital',
              'Durgapur Sub-Divisional Hospital',
              'Healthworld Hospitals, Durgapur',
            ],
            areas: [
              { name: 'City Centre', pincode: '713216', lat: 23.5349, lng: 87.3208 },
              { name: 'Benachity', pincode: '713213', lat: 23.5535, lng: 87.2898 },
              { name: 'Bidhannagar', pincode: '713212', lat: 23.5131, lng: 87.3455 },
              { name: 'Steel Township (A-Zone)', pincode: '713204', lat: 23.5546, lng: 87.3182 },
              { name: 'Muchipara', pincode: '713212', lat: 23.5042, lng: 87.3596 },
              { name: 'Durgapur Station Road', pincode: '713201', lat: 23.4956, lng: 87.3091 },
              { name: 'Sovapur (IQ City)', pincode: '713206', lat: 23.5419, lng: 87.3545 },
            ],
          },
          {
            name: 'Asansol',
            lat: 23.6739,
            lng: 86.9524,
            hospitals: [
              'Asansol District Hospital',
              'HLG Memorial Hospital, Asansol',
              'IISCO Burnpur Hospital',
            ],
            areas: [
              { name: 'Burnpur', pincode: '713325', lat: 23.6664, lng: 86.9355 },
              { name: 'Court More', pincode: '713304', lat: 23.6812, lng: 86.9602 },
              { name: 'Kalyanpur Housing', pincode: '713305', lat: 23.7024, lng: 86.9421 },
              { name: 'Sen Raleigh Road', pincode: '713304', lat: 23.6897, lng: 86.9718 },
            ],
          },
        ],
      },
      {
        name: 'Kolkata',
        cities: [
          {
            name: 'Kolkata',
            lat: 22.5726,
            lng: 88.3639,
            hospitals: [
              'SSKM (IPGMER) Medical College Hospital',
              'Medical College & Hospital, Kolkata',
              'Apollo Multispeciality Hospitals, Kolkata',
              'AMRI Hospital, Dhakuria',
              'Institute of Blood Transfusion Medicine (Central Blood Bank)',
            ],
            areas: [
              { name: 'Salt Lake (Bidhannagar)', pincode: '700091', lat: 22.5867, lng: 88.4171 },
              { name: 'Park Street', pincode: '700016', lat: 22.5519, lng: 88.3531 },
              { name: 'Ballygunge', pincode: '700019', lat: 22.528, lng: 88.3659 },
              { name: 'Jadavpur', pincode: '700032', lat: 22.4955, lng: 88.3709 },
              { name: 'New Town', pincode: '700156', lat: 22.5816, lng: 88.4776 },
              { name: 'Shyambazar', pincode: '700004', lat: 22.6016, lng: 88.3735 },
            ],
          },
        ],
      },
      {
        name: 'Howrah',
        cities: [
          {
            name: 'Howrah',
            lat: 22.5958,
            lng: 88.2636,
            hospitals: ['Howrah District Hospital', 'Narayana Superspeciality Hospital, Howrah'],
            areas: [
              { name: 'Shibpur', pincode: '711102', lat: 22.5673, lng: 88.3168 },
              { name: 'Liluah', pincode: '711204', lat: 22.6213, lng: 88.3422 },
              { name: 'Salkia', pincode: '711106', lat: 22.6041, lng: 88.3471 },
            ],
          },
        ],
      },
      {
        name: 'Darjeeling',
        cities: [
          {
            name: 'Siliguri',
            lat: 26.7271,
            lng: 88.3953,
            hospitals: ['North Bengal Medical College', 'Siliguri District Hospital'],
            areas: [
              { name: 'Sevoke Road', pincode: '734001', lat: 26.7332, lng: 88.4314 },
              { name: 'Matigara', pincode: '734010', lat: 26.7166, lng: 88.3788 },
              { name: 'Pradhan Nagar', pincode: '734003', lat: 26.7294, lng: 88.4148 },
            ],
          },
        ],
      },
      {
        name: 'Purba Bardhaman',
        cities: [
          {
            name: 'Bardhaman',
            lat: 23.2324,
            lng: 87.8615,
            hospitals: ['Burdwan Medical College & Hospital'],
            areas: [
              { name: 'Golapbag', pincode: '713104', lat: 23.2498, lng: 87.8492 },
              { name: 'Curzon Gate', pincode: '713101', lat: 23.2367, lng: 87.8655 },
            ],
          },
        ],
      },
      {
        name: 'Paschim Medinipur',
        cities: [
          {
            name: 'Kharagpur',
            lat: 22.346,
            lng: 87.232,
            hospitals: ['B.C. Roy Technology Hospital (IIT Kharagpur)', 'Kharagpur Sub-Divisional Hospital'],
            areas: [
              { name: 'IIT Campus', pincode: '721302', lat: 22.3149, lng: 87.3105 },
              { name: 'Gole Bazar', pincode: '721301', lat: 22.3396, lng: 87.3266 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Odisha',
    type: 'State',
    code: 'OD',
    districts: [
      {
        name: 'Khordha',
        cities: [
          {
            name: 'Bhubaneswar',
            lat: 20.2961,
            lng: 85.8245,
            hospitals: [
              'AIIMS Bhubaneswar',
              'KIMS (Kalinga Institute of Medical Sciences)',
              'Capital Hospital, Bhubaneswar',
              'Apollo Hospitals, Bhubaneswar',
            ],
            areas: [
              { name: 'Saheed Nagar', pincode: '751007', lat: 20.2896, lng: 85.8453 },
              { name: 'Patia', pincode: '751024', lat: 20.3533, lng: 85.8266 },
              { name: 'Khandagiri', pincode: '751030', lat: 20.2569, lng: 85.7792 },
              { name: 'Unit-6', pincode: '751001', lat: 20.2644, lng: 85.8235 },
            ],
          },
        ],
      },
      {
        name: 'Cuttack',
        cities: [
          {
            name: 'Cuttack',
            lat: 20.4625,
            lng: 85.883,
            hospitals: ['SCB Medical College & Hospital, Cuttack', 'Acharya Harihar Cancer Centre'],
            areas: [
              { name: 'Mangalabag', pincode: '753001', lat: 20.4718, lng: 85.8891 },
              { name: 'Badambadi', pincode: '753012', lat: 20.4567, lng: 85.8758 },
              { name: 'CDA Sector 6', pincode: '753014', lat: 20.4792, lng: 85.8256 },
            ],
          },
        ],
      },
      {
        name: 'Sundargarh',
        cities: [
          {
            name: 'Rourkela',
            lat: 22.2604,
            lng: 84.8536,
            hospitals: ['Ispat General Hospital (IGH), Rourkela', 'Hi-Tech Medical College Rourkela'],
            areas: [
              { name: 'Sector 19 (IGH)', pincode: '769005', lat: 22.2561, lng: 84.8808 },
              { name: 'Civil Township', pincode: '769004', lat: 22.2269, lng: 84.8287 },
              { name: 'Chhend Colony', pincode: '769015', lat: 22.2389, lng: 84.8105 },
            ],
          },
        ],
      },
      {
        name: 'Sambalpur',
        cities: [
          {
            name: 'Sambalpur',
            lat: 21.4669,
            lng: 83.9812,
            hospitals: ['VIMSAR Burla, Sambalpur', 'District Headquarters Hospital Sambalpur'],
            areas: [
              { name: 'Burla', pincode: '768017', lat: 21.5032, lng: 83.8739 },
              { name: 'Ainthapali', pincode: '768004', lat: 21.4836, lng: 83.9977 },
            ],
          },
        ],
      },
      {
        name: 'Ganjam',
        cities: [
          {
            name: 'Berhampur',
            lat: 19.315,
            lng: 84.7941,
            hospitals: ['MKCG Medical College & Hospital, Berhampur'],
            areas: [
              { name: 'Medical Campus (MKCG)', pincode: '760004', lat: 19.3119, lng: 84.8087 },
              { name: 'Gandhi Nagar', pincode: '760001', lat: 19.3144, lng: 84.7905 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Delhi',
    type: 'Union Territory',
    code: 'DL',
    districts: [
      {
        name: 'New Delhi',
        cities: [
          {
            name: 'New Delhi',
            lat: 28.6139,
            lng: 77.209,
            hospitals: [
              'AIIMS Main Blood Bank, Ansari Nagar',
              'Safdarjung Hospital Blood Bank',
              'Dr. Ram Manohar Lohia Hospital',
              'Indian Red Cross Society National HQ Blood Bank',
            ],
            areas: [
              { name: 'Ansari Nagar (AIIMS)', pincode: '110029', lat: 28.5672, lng: 77.21 },
              { name: 'Connaught Place', pincode: '110001', lat: 28.6315, lng: 77.2167 },
              { name: 'Karol Bagh', pincode: '110005', lat: 28.6519, lng: 77.1909 },
            ],
          },
        ],
      },
      {
        name: 'South Delhi',
        cities: [
          {
            name: 'Delhi',
            lat: 28.5355,
            lng: 77.21,
            hospitals: ['Max Super Speciality Hospital, Saket', 'Fortis Escorts Heart Institute'],
            areas: [
              { name: 'Saket', pincode: '110017', lat: 28.5245, lng: 77.2066 },
              { name: 'Hauz Khas', pincode: '110016', lat: 28.5494, lng: 77.2001 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Maharashtra',
    type: 'State',
    code: 'MH',
    districts: [
      {
        name: 'Mumbai Suburban',
        cities: [
          {
            name: 'Mumbai',
            lat: 19.076,
            lng: 72.8777,
            hospitals: [
              'KEM Hospital Blood Bank, Parel',
              'Tata Memorial Hospital, Parel',
              'Lilavati Hospital, Bandra',
              'Kokilaben Dhirubhai Ambani Hospital, Andheri',
            ],
            areas: [
              { name: 'Parel', pincode: '400012', lat: 19.0021, lng: 72.8421 },
              { name: 'Bandra West', pincode: '400050', lat: 19.0596, lng: 72.8295 },
              { name: 'Andheri West', pincode: '400053', lat: 19.1364, lng: 72.8296 },
              { name: 'Powai', pincode: '400076', lat: 19.1176, lng: 72.906 },
            ],
          },
        ],
      },
      {
        name: 'Pune',
        cities: [
          {
            name: 'Pune',
            lat: 18.5204,
            lng: 73.8567,
            hospitals: ['Sassoon General Hospital', 'Ruby Hall Clinic', 'Jehangir Hospital'],
            areas: [
              { name: 'Shivajinagar', pincode: '411005', lat: 18.5308, lng: 73.8475 },
              { name: 'Kothrud', pincode: '411038', lat: 18.5074, lng: 73.8077 },
              { name: 'Viman Nagar', pincode: '411014', lat: 18.5679, lng: 73.9143 },
            ],
          },
        ],
      },
      {
        name: 'Nagpur',
        cities: [
          {
            name: 'Nagpur',
            lat: 21.1458,
            lng: 79.0882,
            hospitals: ['AIIMS Nagpur', 'Government Medical College, Nagpur'],
            areas: [
              { name: 'Dharampeth', pincode: '440010', lat: 21.1407, lng: 79.0598 },
              { name: 'MIHAN', pincode: '441108', lat: 21.0522, lng: 79.0273 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Karnataka',
    type: 'State',
    code: 'KA',
    districts: [
      {
        name: 'Bengaluru Urban',
        cities: [
          {
            name: 'Bengaluru',
            lat: 12.9716,
            lng: 77.5946,
            hospitals: [
              'NIMHANS Blood Bank',
              'Manipal Hospital, Old Airport Road',
              'St. John’s Medical College Hospital',
              'Victoria Hospital Blood Bank',
            ],
            areas: [
              { name: 'Indiranagar', pincode: '560038', lat: 12.9784, lng: 77.6408 },
              { name: 'Koramangala', pincode: '560034', lat: 12.9352, lng: 77.6245 },
              { name: 'Jayanagar', pincode: '560011', lat: 12.9299, lng: 77.5824 },
              { name: 'Whitefield', pincode: '560066', lat: 12.9698, lng: 77.75 },
            ],
          },
        ],
      },
      {
        name: 'Mysuru',
        cities: [
          {
            name: 'Mysuru',
            lat: 12.2958,
            lng: 76.6394,
            hospitals: ['K.R. Hospital, Mysuru', 'Apollo BGS Hospitals'],
            areas: [
              { name: 'Vijayanagar', pincode: '570017', lat: 12.3338, lng: 76.6186 },
              { name: 'Saraswathipuram', pincode: '570009', lat: 12.3022, lng: 76.6333 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Tamil Nadu',
    type: 'State',
    code: 'TN',
    districts: [
      {
        name: 'Chennai',
        cities: [
          {
            name: 'Chennai',
            lat: 13.0827,
            lng: 80.2707,
            hospitals: [
              'Rajiv Gandhi Government General Hospital',
              'Apollo Hospitals, Greams Road',
              'Stanley Medical College Hospital',
            ],
            areas: [
              { name: 'T. Nagar', pincode: '600017', lat: 13.0418, lng: 80.2341 },
              { name: 'Adyar', pincode: '600020', lat: 13.0012, lng: 80.2565 },
              { name: 'Anna Nagar', pincode: '600040', lat: 13.085, lng: 80.2101 },
              { name: 'Velachery', pincode: '600042', lat: 12.9815, lng: 80.218 },
            ],
          },
        ],
      },
      {
        name: 'Coimbatore',
        cities: [
          {
            name: 'Coimbatore',
            lat: 11.0168,
            lng: 76.9558,
            hospitals: ['Coimbatore Medical College Hospital', 'PSG Hospitals'],
            areas: [
              { name: 'RS Puram', pincode: '641002', lat: 11.0102, lng: 76.949 },
              { name: 'Peelamedu', pincode: '641004', lat: 11.0283, lng: 77.0012 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Telangana',
    type: 'State',
    code: 'TG',
    districts: [
      {
        name: 'Hyderabad',
        cities: [
          {
            name: 'Hyderabad',
            lat: 17.385,
            lng: 78.4867,
            hospitals: [
              'NIMS (Nizam’s Institute of Medical Sciences)',
              'Osmania General Hospital Blood Bank',
              'Apollo Hospitals, Jubilee Hills',
              'Yashoda Hospitals, Somajiguda',
            ],
            areas: [
              { name: 'Banjara Hills', pincode: '500034', lat: 17.4156, lng: 78.4347 },
              { name: 'Madhapur', pincode: '500081', lat: 17.4483, lng: 78.3915 },
              { name: 'Secunderabad', pincode: '500003', lat: 17.4399, lng: 78.4983 },
              { name: 'Gachibowli', pincode: '500032', lat: 17.4401, lng: 78.3489 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Andhra Pradesh',
    type: 'State',
    code: 'AP',
    districts: [
      {
        name: 'Visakhapatnam',
        cities: [
          {
            name: 'Visakhapatnam',
            lat: 17.6868,
            lng: 83.2185,
            hospitals: ['King George Hospital (KGH)', 'Apollo Hospitals, Visakhapatnam'],
            areas: [
              { name: 'MVP Colony', pincode: '530017', lat: 17.7435, lng: 83.3324 },
              { name: 'Dwaraka Nagar', pincode: '530016', lat: 17.7289, lng: 83.3072 },
            ],
          },
        ],
      },
      {
        name: 'NTR (Vijayawada)',
        cities: [
          {
            name: 'Vijayawada',
            lat: 16.5062,
            lng: 80.648,
            hospitals: ['Government General Hospital, Vijayawada'],
            areas: [{ name: 'Benz Circle', pincode: '520010', lat: 16.4971, lng: 80.654 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Arunachal Pradesh',
    type: 'State',
    code: 'AR',
    districts: [
      {
        name: 'Papum Pare',
        cities: [
          {
            name: 'Itanagar',
            lat: 27.0844,
            lng: 93.6053,
            hospitals: ['Tomo Riba Institute of Health & Medical Sciences'],
            areas: [
              { name: 'Naharlagun', pincode: '791110', lat: 27.1046, lng: 93.6949 },
              { name: 'Ganga Market', pincode: '791111', lat: 27.0928, lng: 93.6122 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Assam',
    type: 'State',
    code: 'AS',
    districts: [
      {
        name: 'Kamrup Metropolitan',
        cities: [
          {
            name: 'Guwahati',
            lat: 26.1445,
            lng: 91.7362,
            hospitals: ['Gauhati Medical College & Hospital (GMCH)', 'GNRC Hospitals'],
            areas: [
              { name: 'Dispur', pincode: '781006', lat: 26.1408, lng: 91.7905 },
              { name: 'Bhangagarh', pincode: '781005', lat: 26.1618, lng: 91.7662 },
              { name: 'Beltola', pincode: '781028', lat: 26.1225, lng: 91.7975 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Bihar',
    type: 'State',
    code: 'BR',
    districts: [
      {
        name: 'Patna',
        cities: [
          {
            name: 'Patna',
            lat: 25.5941,
            lng: 85.1376,
            hospitals: ['PMCH Patna', 'AIIMS Patna', 'IGIMS Sheikhpura'],
            areas: [
              { name: 'Kankarbagh', pincode: '800020', lat: 25.5988, lng: 85.1583 },
              { name: 'Boring Road', pincode: '800001', lat: 25.6152, lng: 85.1187 },
              { name: 'Phulwari Sharif (AIIMS)', pincode: '801507', lat: 25.5618, lng: 85.0419 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Chhattisgarh',
    type: 'State',
    code: 'CG',
    districts: [
      {
        name: 'Raipur',
        cities: [
          {
            name: 'Raipur',
            lat: 21.2514,
            lng: 81.6296,
            hospitals: ['AIIMS Raipur', 'Dr. B.R. Ambedkar Memorial Hospital'],
            areas: [
              { name: 'Tatibandh', pincode: '492099', lat: 21.2618, lng: 81.5776 },
              { name: 'Shankar Nagar', pincode: '492007', lat: 21.2537, lng: 81.6626 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Goa',
    type: 'State',
    code: 'GA',
    districts: [
      {
        name: 'North Goa',
        cities: [
          {
            name: 'Panaji',
            lat: 15.4909,
            lng: 73.8278,
            hospitals: ['Goa Medical College (GMC), Bambolim'],
            areas: [
              { name: 'Bambolim', pincode: '403202', lat: 15.4622, lng: 73.8548 },
              { name: 'Miramar', pincode: '403001', lat: 15.4815, lng: 73.8091 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Gujarat',
    type: 'State',
    code: 'GJ',
    districts: [
      {
        name: 'Ahmedabad',
        cities: [
          {
            name: 'Ahmedabad',
            lat: 23.0225,
            lng: 72.5714,
            hospitals: ['Civil Hospital, Asarwa', 'Prathama Blood Centre', 'Apollo CVHF'],
            areas: [
              { name: 'Navrangpura', pincode: '380009', lat: 23.0365, lng: 72.5611 },
              { name: 'Satellite', pincode: '380015', lat: 23.0262, lng: 72.523 },
              { name: 'Asarwa', pincode: '380016', lat: 23.0522, lng: 72.6024 },
            ],
          },
        ],
      },
      {
        name: 'Surat',
        cities: [
          {
            name: 'Surat',
            lat: 21.1702,
            lng: 72.8311,
            hospitals: ['New Civil Hospital, Surat', 'Surat Raktadan Kendra'],
            areas: [{ name: 'Adajan', pincode: '395009', lat: 21.1959, lng: 72.7933 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Haryana',
    type: 'State',
    code: 'HR',
    districts: [
      {
        name: 'Gurugram',
        cities: [
          {
            name: 'Gurugram',
            lat: 28.4595,
            lng: 77.0266,
            hospitals: ['Medanta The Medicity', 'Civil Hospital Gurugram', 'Artemis Hospital'],
            areas: [
              { name: 'DLF Phase 3', pincode: '122002', lat: 28.4936, lng: 77.0942 },
              { name: 'Sector 38', pincode: '122001', lat: 28.4396, lng: 77.0414 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Himachal Pradesh',
    type: 'State',
    code: 'HP',
    districts: [
      {
        name: 'Shimla',
        cities: [
          {
            name: 'Shimla',
            lat: 31.1048,
            lng: 77.1734,
            hospitals: ['Indira Gandhi Medical College (IGMC), Shimla'],
            areas: [{ name: 'Lakkar Bazar', pincode: '171001', lat: 31.1066, lng: 77.1763 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Jharkhand',
    type: 'State',
    code: 'JH',
    districts: [
      {
        name: 'Ranchi',
        cities: [
          {
            name: 'Ranchi',
            lat: 23.3441,
            lng: 85.3096,
            hospitals: ['RIMS Ranchi', 'Medica Superspecialty Hospital'],
            areas: [
              { name: 'Bariatu', pincode: '834009', lat: 23.3935, lng: 85.3516 },
              { name: 'Lalpur', pincode: '834001', lat: 23.3728, lng: 85.3358 },
            ],
          },
        ],
      },
      {
        name: 'Dhanbad',
        cities: [
          {
            name: 'Dhanbad',
            lat: 23.7957,
            lng: 86.4304,
            hospitals: ['SNMMCH Dhanbad', 'Asarfi Hospital'],
            areas: [{ name: 'Bank More', pincode: '826001', lat: 23.7889, lng: 86.4184 }],
          },
        ],
      },
      {
        name: 'East Singhbhum',
        cities: [
          {
            name: 'Jamshedpur',
            lat: 22.8046,
            lng: 86.2029,
            hospitals: ['Tata Main Hospital (TMH), Jamshedpur', 'MGM Medical College'],
            areas: [{ name: 'Bistupur', pincode: '831001', lat: 22.7905, lng: 86.1852 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Kerala',
    type: 'State',
    code: 'KL',
    districts: [
      {
        name: 'Ernakulam',
        cities: [
          {
            name: 'Kochi',
            lat: 9.9312,
            lng: 76.2673,
            hospitals: ['Amrita Institute of Medical Sciences', 'Ernakulam General Hospital'],
            areas: [
              { name: 'Edappally', pincode: '682024', lat: 10.0261, lng: 76.3125 },
              { name: 'MG Road', pincode: '682016', lat: 9.9693, lng: 76.2882 },
            ],
          },
        ],
      },
      {
        name: 'Thiruvananthapuram',
        cities: [
          {
            name: 'Thiruvananthapuram',
            lat: 8.5241,
            lng: 76.9366,
            hospitals: ['Government Medical College, Thiruvananthapuram'],
            areas: [{ name: 'Ulloor', pincode: '695011', lat: 8.5284, lng: 76.9255 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Madhya Pradesh',
    type: 'State',
    code: 'MP',
    districts: [
      {
        name: 'Bhopal',
        cities: [
          {
            name: 'Bhopal',
            lat: 23.2599,
            lng: 77.4126,
            hospitals: ['AIIMS Bhopal', 'Hamidia Hospital Blood Bank'],
            areas: [{ name: 'Arera Colony', pincode: '462016', lat: 23.2167, lng: 77.4344 }],
          },
        ],
      },
      {
        name: 'Indore',
        cities: [
          {
            name: 'Indore',
            lat: 22.7196,
            lng: 75.8577,
            hospitals: ['MY Hospital, Indore', 'Bombay Hospital'],
            areas: [{ name: 'Vijay Nagar', pincode: '452010', lat: 22.7533, lng: 75.8937 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Manipur',
    type: 'State',
    code: 'MN',
    districts: [
      {
        name: 'Imphal West',
        cities: [
          {
            name: 'Imphal',
            lat: 24.817,
            lng: 93.9368,
            hospitals: ['RIMS Imphal', 'JNIMS Hospital'],
            areas: [{ name: 'Lamphelpat', pincode: '795004', lat: 24.8185, lng: 93.9228 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Meghalaya',
    type: 'State',
    code: 'ML',
    districts: [
      {
        name: 'East Khasi Hills',
        cities: [
          {
            name: 'Shillong',
            lat: 25.5788,
            lng: 91.8933,
            hospitals: ['NEIGRIHMS Shillong', 'Civil Hospital Shillong'],
            areas: [{ name: 'Laitumkhrah', pincode: '793003', lat: 25.5705, lng: 91.8958 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Mizoram',
    type: 'State',
    code: 'MZ',
    districts: [
      {
        name: 'Aizawl',
        cities: [
          {
            name: 'Aizawl',
            lat: 23.7271,
            lng: 92.7176,
            hospitals: ['Civil Hospital Aizawl'],
            areas: [{ name: 'Dawrpui', pincode: '796001', lat: 23.7294, lng: 92.719 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Nagaland',
    type: 'State',
    code: 'NL',
    districts: [
      {
        name: 'Kohima',
        cities: [
          {
            name: 'Kohima',
            lat: 25.6751,
            lng: 94.1086,
            hospitals: ['Naga Hospital Authority Kohima'],
            areas: [{ name: 'PR Hill', pincode: '797001', lat: 25.664, lng: 94.1037 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Punjab',
    type: 'State',
    code: 'PB',
    districts: [
      {
        name: 'Ludhiana',
        cities: [
          {
            name: 'Ludhiana',
            lat: 30.901,
            lng: 75.8573,
            hospitals: ['CMC Ludhiana', 'DMC & Hospital'],
            areas: [{ name: 'Sarabha Nagar', pincode: '141001', lat: 30.892, lng: 75.8224 }],
          },
        ],
      },
      {
        name: 'Amritsar',
        cities: [
          {
            name: 'Amritsar',
            lat: 31.634,
            lng: 74.8723,
            hospitals: ['Guru Nanak Dev Hospital'],
            areas: [{ name: 'Ranjit Avenue', pincode: '143001', lat: 31.6531, lng: 74.8615 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Rajasthan',
    type: 'State',
    code: 'RJ',
    districts: [
      {
        name: 'Jaipur',
        cities: [
          {
            name: 'Jaipur',
            lat: 26.9124,
            lng: 75.7873,
            hospitals: ['SMS Hospital Blood Bank, Jaipur', 'Fortis Escorts Jaipur'],
            areas: [
              { name: 'Malviya Nagar', pincode: '302017', lat: 26.8549, lng: 75.8243 },
              { name: 'C-Scheme', pincode: '302001', lat: 26.9061, lng: 75.8027 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Sikkim',
    type: 'State',
    code: 'SK',
    districts: [
      {
        name: 'Gangtok',
        cities: [
          {
            name: 'Gangtok',
            lat: 27.3314,
            lng: 88.6138,
            hospitals: ['STNM Hospital, Gangtok'],
            areas: [{ name: 'Sochakgang', pincode: '737101', lat: 27.338, lng: 88.6152 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Tripura',
    type: 'State',
    code: 'TR',
    districts: [
      {
        name: 'West Tripura',
        cities: [
          {
            name: 'Agartala',
            lat: 23.8315,
            lng: 91.2868,
            hospitals: ['AGMC & GBP Hospital, Agartala'],
            areas: [{ name: 'Kunjaban', pincode: '799006', lat: 23.8548, lng: 91.2837 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Uttar Pradesh',
    type: 'State',
    code: 'UP',
    districts: [
      {
        name: 'Lucknow',
        cities: [
          {
            name: 'Lucknow',
            lat: 26.8467,
            lng: 80.9462,
            hospitals: ['KGMU (King George’s Medical University)', 'SGPGIMS Lucknow'],
            areas: [
              { name: 'Gomti Nagar', pincode: '226010', lat: 26.85, lng: 81.0011 },
              { name: 'Hazratganj', pincode: '226001', lat: 26.849, lng: 80.9469 },
            ],
          },
        ],
      },
      {
        name: 'Gautam Buddha Nagar',
        cities: [
          {
            name: 'Noida',
            lat: 28.5355,
            lng: 77.391,
            hospitals: ['Kailash Hospital', 'Max Hospital Noida'],
            areas: [{ name: 'Sector 62', pincode: '201309', lat: 28.6279, lng: 77.3649 }],
          },
        ],
      },
      {
        name: 'Varanasi',
        cities: [
          {
            name: 'Varanasi',
            lat: 25.3176,
            lng: 82.9739,
            hospitals: ['Sir Sunderlal Hospital (IMS-BHU)'],
            areas: [{ name: 'Lanka (BHU)', pincode: '221005', lat: 25.2768, lng: 82.9963 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Uttarakhand',
    type: 'State',
    code: 'UK',
    districts: [
      {
        name: 'Dehradun',
        cities: [
          {
            name: 'Dehradun',
            lat: 30.3165,
            lng: 78.0322,
            hospitals: ['Doon Medical College Hospital', 'Max Super Speciality, Dehradun'],
            areas: [{ name: 'Rajpur Road', pincode: '248001', lat: 30.3519, lng: 78.0672 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Andaman and Nicobar Islands',
    type: 'Union Territory',
    code: 'AN',
    districts: [
      {
        name: 'South Andaman',
        cities: [
          {
            name: 'Sri Vijaya Puram (Port Blair)',
            lat: 11.6234,
            lng: 92.7265,
            hospitals: ['GB Pant Hospital, Port Blair'],
            areas: [{ name: 'Aberdeen Bazaar', pincode: '744101', lat: 11.6683, lng: 92.7378 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Chandigarh',
    type: 'Union Territory',
    code: 'CH',
    districts: [
      {
        name: 'Chandigarh',
        cities: [
          {
            name: 'Chandigarh',
            lat: 30.7333,
            lng: 76.7794,
            hospitals: ['PGIMER Chandigarh Blood Bank', 'GMCH Sector 32'],
            areas: [
              { name: 'Sector 12 (PGIMER)', pincode: '160012', lat: 30.7649, lng: 76.7746 },
              { name: 'Sector 17', pincode: '160017', lat: 30.7415, lng: 76.7832 },
            ],
          },
        ],
      },
    ],
  },
  {
    name: 'Dadra and Nagar Haveli and Daman and Diu',
    type: 'Union Territory',
    code: 'DN',
    districts: [
      {
        name: 'Dadra and Nagar Haveli',
        cities: [
          {
            name: 'Silvassa',
            lat: 20.2739,
            lng: 73.0192,
            hospitals: ['Vinoba Bhave Civil Hospital, Silvassa'],
            areas: [{ name: 'Tokarkhada', pincode: '396230', lat: 20.2764, lng: 73.0085 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Jammu and Kashmir',
    type: 'Union Territory',
    code: 'JK',
    districts: [
      {
        name: 'Srinagar',
        cities: [
          {
            name: 'Srinagar',
            lat: 34.0837,
            lng: 74.7973,
            hospitals: ['SMHS Hospital, Srinagar', 'SKIMS Soura'],
            areas: [{ name: 'Lal Chowk', pincode: '190001', lat: 34.0725, lng: 74.807 }],
          },
        ],
      },
      {
        name: 'Jammu',
        cities: [
          {
            name: 'Jammu',
            lat: 32.7266,
            lng: 74.857,
            hospitals: ['Government Medical College, Jammu'],
            areas: [{ name: 'Gandhi Nagar', pincode: '180004', lat: 32.7056, lng: 74.8578 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Ladakh',
    type: 'Union Territory',
    code: 'LA',
    districts: [
      {
        name: 'Leh',
        cities: [
          {
            name: 'Leh',
            lat: 34.1526,
            lng: 77.5771,
            hospitals: ['SNM Hospital, Leh'],
            areas: [{ name: 'Main Bazaar Leh', pincode: '194101', lat: 34.1642, lng: 77.5841 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Lakshadweep',
    type: 'Union Territory',
    code: 'LD',
    districts: [
      {
        name: 'Lakshadweep',
        cities: [
          {
            name: 'Kavaratti',
            lat: 10.5669,
            lng: 72.642,
            hospitals: ['Indira Gandhi Hospital, Kavaratti'],
            areas: [{ name: 'Kavaratti Island', pincode: '682555', lat: 10.5669, lng: 72.642 }],
          },
        ],
      },
    ],
  },
  {
    name: 'Puducherry',
    type: 'Union Territory',
    code: 'PY',
    districts: [
      {
        name: 'Puducherry',
        cities: [
          {
            name: 'Puducherry',
            lat: 11.9416,
            lng: 79.8083,
            hospitals: ['JIPMER Puducherry Blood Bank', 'IGMCRI Puducherry'],
            areas: [{ name: 'Gorimedu', pincode: '605006', lat: 11.9531, lng: 79.7988 }],
          },
        ],
      },
    ],
  },
];

export const DEFAULT_DEMO_LOCATION = {
  country: 'India' as const,
  state: 'West Bengal',
  district: 'Paschim Bardhaman',
  city: 'Durgapur',
  area: 'City Centre',
  pincode: '713216',
  address: 'City Centre, Durgapur, Paschim Bardhaman, West Bengal',
  lat: 23.5349,
  lng: 87.3208,
};

export function isValidIndianPin(pin: string): boolean {
  return /^[1-9][0-9]{5}$/.test(pin.trim());
}

export function isValidIndianMobile(phone: string): boolean {
  const digits = phone.replace(/\D/g, '');
  const normalized = digits.length === 12 && digits.startsWith('91') ? digits.slice(2) : digits;
  return /^[6-9][0-9]{9}$/.test(normalized);
}

export function normalizeIndianMobile(phone: string): string {
  const digits = phone.replace(/\D/g, '');
  if (digits.length === 12 && digits.startsWith('91')) {
    return digits.slice(2);
  }
  return digits.slice(-10);
}

export function formatIndianMobile(phone: string): string {
  const clean = normalizeIndianMobile(phone);
  if (clean.length !== 10) return phone;
  return `+91 ${clean.slice(0, 5)} ${clean.slice(5)}`;
}

export function formatIST(isoDate: string): string {
  try {
    return (
      new Intl.DateTimeFormat('en-IN', {
        timeZone: 'Asia/Kolkata',
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        hour12: true,
      }).format(new Date(isoDate)) + ' IST'
    );
  } catch {
    return isoDate;
  }
}

export function formatISTDateOnly(isoDate: string | null): string {
  if (!isoDate) return 'No prior donation recorded';
  try {
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'short',
      year: 'numeric',
    }).format(new Date(isoDate));
  } catch {
    return isoDate;
  }
}

export function haversineDistanceKm(
  lat1: number,
  lng1: number,
  lat2: number,
  lng2: number
): number {
  const R = 6371;
  const dLat = ((lat2 - lat1) * Math.PI) / 180;
  const dLng = ((lng2 - lng1) * Math.PI) / 180;
  const a =
    Math.sin(dLat / 2) * Math.sin(dLat / 2) +
    Math.cos((lat1 * Math.PI) / 180) *
      Math.cos((lat2 * Math.PI) / 180) *
      Math.sin(dLng / 2) *
      Math.sin(dLng / 2);
  const c = 2 * Math.atan2(Math.sqrt(a), Math.sqrt(1 - a));
  return Math.round(R * c * 10) / 10;
}

export function lookupCoordinates(
  stateName?: string,
  districtName?: string,
  cityName?: string,
  areaName?: string,
  pincode?: string
): { lat: number; lng: number } {
  for (const st of INDIA_STATES_AND_UTS) {
    if (stateName && st.name.toLowerCase() !== stateName.toLowerCase()) continue;
    for (const dist of st.districts) {
      if (districtName && dist.name.toLowerCase() !== districtName.toLowerCase()) continue;
      for (const city of dist.cities) {
        if (cityName && city.name.toLowerCase() !== cityName.toLowerCase()) continue;
        for (const area of city.areas) {
          if (pincode && area.pincode === pincode) {
            return { lat: area.lat, lng: area.lng };
          }
          if (areaName && area.name.toLowerCase() === areaName.toLowerCase()) {
            return { lat: area.lat, lng: area.lng };
          }
        }
        return { lat: city.lat, lng: city.lng };
      }
      if (dist.cities[0]) {
        return { lat: dist.cities[0].lat, lng: dist.cities[0].lng };
      }
    }
  }
  return { lat: DEFAULT_DEMO_LOCATION.lat, lng: DEFAULT_DEMO_LOCATION.lng };
}

export function findLocalPinMatch(pin: string): {
  state: string;
  district: string;
  city: string;
  area: string;
  pincode: string;
  lat: number;
  lng: number;
} | null {
  const clean = pin.trim();
  for (const st of INDIA_STATES_AND_UTS) {
    for (const dist of st.districts) {
      for (const city of dist.cities) {
        for (const area of city.areas) {
          if (area.pincode === clean) {
            return {
              state: st.name,
              district: dist.name,
              city: city.name,
              area: area.name,
              pincode: area.pincode,
              lat: area.lat,
              lng: area.lng,
            };
          }
        }
      }
    }
  }
  return null;
}
