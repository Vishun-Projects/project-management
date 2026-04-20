export const LDAP_ACTIONS = {
  ADD_USER: 1,
  EDIT_USER: 2,
  DELETE_USER: 3,
  SEARCH: 4,
  GET_ALL: 5,
  ADD_DROPDOWN: 6,
  EDIT_FLAG: 7,
  RESET_PASSWORD: 8
};

export const LDAP_FLAGS = {
  ACCOUNT_DISABLED: 2,
  PASSWORD_NEVER_EXPIRES: 65536,
  USER_CANNOT_CHANGE_PASSWORD: 64,
  ACCOUNT_LOCKED: 16,
  NORMAL_ACCOUNT: 512
};

export const LDAP_STATICS = {
  GENDERS: [
    { label: 'Male', value: '1' },
    { label: 'Female', value: '2' }
  ],
  MARITAL_STATUS: [
    { label: 'Single', value: '1' },
    { label: 'Married', value: '2' }
  ],
  OFFICES: [
    { label: 'MBP', value: '1' },
    { label: 'KBP', value: '2' }
  ],
  WORK_TYPES: [
    { label: 'WFO', value: '1' },
    { label: 'WFH', value: '2' },
    { label: 'HYB', value: '3' }
  ],
  LEVELS: [
    { label: '1', value: '1' },
    { label: '2', value: '2' },
    { label: '3', value: '3' },
    { label: '4', value: '4' }
  ],
  DEPARTMENTS: [
    { label: 'Accounts', value: '1' },
    { label: 'Admin', value: '2' },
    { label: 'Business Development', value: '3' },
    { label: 'DTP', value: '4' },
    { label: 'Engineering', value: '5' },
    { label: 'General Management', value: '6' },
    { label: 'HR', value: '7' },
    { label: 'IT', value: '8' },
    { label: 'Linguistic Testing', value: '9' },
    { label: 'Localization', value: '10' },
    { label: 'Multimedia', value: '11' },
    { label: 'Product Development', value: '12' },
    { label: 'Quality', value: '13' },
    { label: 'Testing', value: '14' },
    { label: 'WOL - Engineering', value: '15' },
    { label: 'WOL Support', value: '16' },
    { label: 'Localization Engineering', value: '17' }
  ],
  TITLES: [
    { label: 'Accounts Executive', value: '1' },
    { label: 'Accounts Manager', value: '2' },
    { label: 'Business Analyst', value: '3' },
    { label: 'Business Development Manager', value: '4' },
    { label: 'Head of Technology', value: '5' },
    { label: 'Desktop Support Engineer', value: '6' },
    { label: 'Director', value: '7' },
    { label: 'DTP Executive', value: '8' },
    { label: 'DTP Lead', value: '9' },
    { label: 'DTP Manager', value: '10' },
    { label: 'Graphic Designer', value: '11' },
    { label: 'HR Associate', value: '12' },
    { label: 'HR Executive', value: '13' },
    { label: 'HR Manager', value: '14' },
    { label: 'IT Engineer', value: '15' },
    { label: 'Jr. Localization Engineer', value: '16' },
    { label: 'Localization Engineer', value: '17' },
    { label: 'Localization Project Manager', value: '18' },
    { label: 'Multimedia Engineering Manager', value: '19' },
    { label: 'Multimedia Executive', value: '20' },
    { label: 'Multimedia Specialist', value: '21' },
    { label: 'Network Engineer', value: '22' },
    { label: 'Program Manager', value: '23' },
    { label: 'Project Coordinator', value: '24' },
    { label: 'Project Manager', value: '25' },
    { label: 'Quality Analyst Lead', value: '26' },
    { label: 'Sr. HR Executive', value: '27' },
    { label: 'Sr. Software Tester', value: '28' },
    { label: 'Silo Manager', value: '29' },
    { label: 'Software Developer Trainee', value: '30' },
    { label: 'Software Tester', value: '31' },
    { label: 'Sr. Admin Executive', value: '32' },
    { label: 'Sr. Inside Sales Executive', value: '33' },
    { label: 'Sr. MM Executive', value: '34' },
    { label: 'Sr. Localization Engineer', value: '35' },
    { label: 'Sr. Tester', value: '36' },
    { label: 'Sr. Localization Engineer', value: '37' },
    { label: 'Talent Finder', value: '38' },
    { label: 'Test Coordinator', value: '39' },
    { label: 'Test Lead', value: '40' },
    { label: 'Test Manager', value: '41' },
    { label: 'Testing Coordinator', value: '42' },
    { label: 'Web Developer', value: '43' },
    { label: 'WOL Technical Onboarding Lead', value: '44' },
    { label: 'WOL Senior Support Engineer', value: '45' },
    { label: 'WOL Support Engineer', value: '46' },
    { label: 'WOL Support Manager', value: '47' },
    { label: 'Sr. Test Coordinator', value: '48' }
  ]
};
