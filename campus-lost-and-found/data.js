// Fictional sample data for CampusFind (Oakridge University Lost & Found Prototype)
window.CAMPUS_CATEGORIES = [
  'All',
  'Electronics',
  'IDs & Keys',
  'Bags & Bottles',
  'Books & Notes',
  'Clothing',
  'Accessories'
];

window.CAMPUS_LOCATIONS = [
  'Main Library (3rd Floor)',
  'Student Union Café',
  'Engineering Quad',
  'Science Hall Lab 204',
  'Recreation Center',
  'North Shuttle Stop',
  'Arts & Humanities Building'
];

// Helper to create clean SVG data-URI illustrations so every sample card has crisp, offline-ready visuals
function makeItemIllustration(bg, accent, label, iconPath) {
  const svg = `<svg xmlns="http://www.w3.org/2000/svg" width="600" height="320" viewBox="0 0 600 320">
    <defs>
      <linearGradient id="g" x1="0" y1="0" x2="1" y2="1">
        <stop offset="0%" stop-color="${bg}"/>
        <stop offset="100%" stop-color="#ffffff"/>
      </linearGradient>
    </defs>
    <rect width="600" height="320" fill="url(#g)"/>
    <circle cx="300" cy="145" r="64" fill="${accent}" fill-opacity="0.14"/>
    <g transform="translate(272, 117)" stroke="${accent}" stroke-width="2.2" fill="none" stroke-linecap="round" stroke-linejoin="round">
      <svg width="56" height="56" viewBox="0 0 24 24">${iconPath}</svg>
    </g>
    <text x="300" y="246" text-anchor="middle" font-family="Inter, Arial, sans-serif" font-size="16" font-weight="600" fill="${accent}">${label}</text>
  </svg>`;
  return `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`;
}

window.SAMPLE_ITEMS = [
  {
    id: 'cf-101',
    type: 'found',
    status: 'found',
    title: 'Apple AirPods Pro (2nd Gen) in Clear Case',
    category: 'Electronics',
    location: 'Main Library (3rd Floor)',
    date: '2026-12-28',
    description: 'Found near the quiet study carrels by the east windows. Clear silicone case with a small brass carabiner clip attached.',
    verification: 'What is the engraved initials or sticker inside the case?',
    urgency: 'urgent',
    reporterName: 'Library Desk Staff',
    reporterEmail: 'library-desk@oakridge.edu',
    pickupDesk: 'Main Library Front Security Desk',
    image: makeItemIllustration('#dbeafe', '#1d4ed8', 'Electronics · AirPods Pro', '<path d="M3 18v-6a9 9 0 0 1 18 0v6"/><path d="M21 19a2 2 0 0 1-2 2h-1a2 2 0 0 1-2-2v-3a2 2 0 0 1 2-2h3zM3 19a2 2 0 0 0 2 2h1a2 2 0 0 0 2-2v-3a2 2 0 0 0-2-2H3z"/>'),
    createdAt: '2026-12-28T15:40:00Z'
  },
  {
    id: 'cf-102',
    type: 'lost',
    status: 'lost',
    title: 'Oakridge Student ID + Dorm Keychain',
    category: 'IDs & Keys',
    location: 'Student Union Café',
    date: '2026-12-28',
    description: 'Lost my campus ID card in a navy lanyard along with two brass dorm keys and a tiny green frog charm. Likely left on a booth near the coffee bar.',
    verification: 'Name on ID: Jordan Patel (Class of 2028)',
    urgency: 'urgent',
    reporterName: 'Jordan Patel',
    reporterEmail: 'jpatel28@oakridge.edu',
    pickupDesk: '',
    image: makeItemIllustration('#fef3c7', '#b45309', 'IDs & Keys · Student Lanyard', '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/><path d="m15.5 7.5 3 3L22 7l-3-3"/>'),
    createdAt: '2026-12-28T13:15:00Z'
  },
  {
    id: 'cf-103',
    type: 'found',
    status: 'found',
    title: 'Matte Black 32oz Hydro Flask',
    category: 'Bags & Bottles',
    location: 'Recreation Center',
    date: '2026-12-27',
    description: 'Left on the bench beside basketball court #2. Covered in national park stickers and has a dent near the bottom rim.',
    verification: 'Name three stickers on the bottle.',
    urgency: 'normal',
    reporterName: 'Rec Center Front Desk',
    reporterEmail: 'reccenter@oakridge.edu',
    pickupDesk: 'Recreation Center Equipment Counter',
    image: makeItemIllustration('#d1fae5', '#047857', 'Bags & Bottles · Hydro Flask', '<path d="M10 2h4"/><path d="M12 2v3"/><rect x="7" y="5" width="10" height="17" rx="3"/>'),
    createdAt: '2026-12-27T18:20:00Z'
  },
  {
    id: 'cf-104',
    type: 'lost',
    status: 'lost',
    title: 'Graphing Calculator (TI-84 Plus CE, Blue)',
    category: 'Electronics',
    location: 'Science Hall Lab 204',
    date: '2026-12-27',
    description: 'Forgot my blue TI-84 Plus CE on the back lab bench after afternoon physics review. Has a white label with initials "E.C." on the slide cover.',
    verification: 'Initials on the back cover',
    urgency: 'urgent',
    reporterName: 'Elena Chen',
    reporterEmail: 'echen@oakridge.edu',
    pickupDesk: '',
    image: makeItemIllustration('#dbeafe', '#1d4ed8', 'Electronics · TI-84 Calculator', '<rect x="4" y="2" width="16" height="20" rx="2"/><line x1="8" x2="16" y1="6" y2="6"/><line x1="8" x2="8" y1="14" y2="14"/><line x1="12" x2="12" y1="14" y2="14"/><line x1="16" x2="16" y1="14" y2="14"/><line x1="8" x2="8" y1="18" y2="18"/><line x1="12" x2="12" y1="18" y2="18"/><line x1="16" x2="16" y1="18" y2="18"/>'),
    createdAt: '2026-12-27T16:05:00Z'
  },
  {
    id: 'cf-105',
    type: 'found',
    status: 'claimed',
    title: 'Olive Green Canvas Backpack (Fjällräven)',
    category: 'Bags & Bottles',
    location: 'North Shuttle Stop',
    date: '2026-12-26',
    description: 'Left on the covered bench at the North Shuttle Stop. Contained a sketchbook and pencil pouch. Verified and returned to owner!',
    verification: 'Sketchbook cover color',
    urgency: 'normal',
    reporterName: 'Campus Transit Office',
    reporterEmail: 'transit@oakridge.edu',
    pickupDesk: 'Returned to Owner',
    image: makeItemIllustration('#e0e7ff', '#4338ca', 'Returned · Canvas Backpack', '<path d="M4 10a4 4 0 0 1 4-4h8a4 4 0 0 1 4 4v10a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2Z"/><path d="M9 6V4a3 3 0 0 1 6 0v2"/><path d="M8 14h8"/>'),
    createdAt: '2026-12-26T11:30:00Z'
  },
  {
    id: 'cf-106',
    type: 'lost',
    status: 'lost',
    title: 'Organic Chemistry Lab Notebook + Blue Folder',
    category: 'Books & Notes',
    location: 'Engineering Quad',
    date: '2026-12-26',
    description: 'Set down on the stone tables near the Engineering fountain while packing up. Spiral-bound notebook with tabbed lab sections inside a translucent blue folder.',
    verification: 'Course section number written on page 1',
    urgency: 'urgent',
    reporterName: 'Marcus Vance',
    reporterEmail: 'mvance@oakridge.edu',
    pickupDesk: '',
    image: makeItemIllustration('#fef3c7', '#b45309', 'Books & Notes · Lab Notebook', '<path d="M4 19.5v-15A2.5 2.5 0 0 1 6.5 2H20v20H6.5a2.5 2.5 0 0 1 0-5H20"/>'),
    createdAt: '2026-12-26T09:50:00Z'
  },
  {
    id: 'cf-107',
    type: 'found',
    status: 'found',
    title: 'Charcoal Knit Scarf & Leather Gloves',
    category: 'Clothing',
    location: 'Arts & Humanities Building',
    date: '2026-12-25',
    description: 'Found draped over a chair in Lecture Hall 102 after the evening seminar. Clean, medium-weight knit scarf with matching black gloves tucked inside.',
    verification: 'Brand tag on the gloves',
    urgency: 'normal',
    reporterName: 'Samira Al-Mansoor',
    reporterEmail: 'salmansoor@oakridge.edu',
    pickupDesk: 'Arts & Humanities Room 101 Info Desk',
    image: makeItemIllustration('#d1fae5', '#047857', 'Clothing · Scarf & Gloves', '<path d="M20.38 3.46 16 2a4 4 0 0 1-8 0L3.62 3.46a2 2 0 0 0-1.34 2.23l.58 3.47a1 1 0 0 0 .99.84H6v10c0 1.1.9 2 2 2h8a2 2 0 0 0 2-2V10h2.15a1 1 0 0 0 .99-.84l.58-3.47a2 2 0 0 0-1.34-2.23z"/>'),
    createdAt: '2026-12-25T20:10:00Z'
  },
  {
    id: 'cf-108',
    type: 'found',
    status: 'found',
    title: 'Tortoiseshell Prescription Glasses in Hard Case',
    category: 'Accessories',
    location: 'Student Union Café',
    date: '2026-12-25',
    description: 'Found on a charging counter table near the south entrance. Inside a dark green hard-shell case with a microfiber cloth.',
    verification: 'Pattern on the microfiber cloth',
    urgency: 'urgent',
    reporterName: 'Union Info Desk',
    reporterEmail: 'union@oakridge.edu',
    pickupDesk: 'Student Union Information Desk',
    image: makeItemIllustration('#d1fae5', '#047857', 'Accessories · Eyeglasses', '<circle cx="6" cy="15" r="4"/><circle cx="18" cy="15" r="4"/><path d="M14 15a2 2 0 0 0-2-2 2 2 0 0 0-2 2"/><path d="M2.5 13 5 7c.7-1.3 1.4-2 3-2"/><path d="M21.5 13 19 7c-.7-1.3-1.5-2-3-2"/>'),
    createdAt: '2026-12-25T14:00:00Z'
  },
  {
    id: 'cf-109',
    type: 'lost',
    status: 'lost',
    title: 'USB-C Laptop Charger (65W) + Black Cable Tie',
    category: 'Electronics',
    location: 'Main Library (3rd Floor)',
    date: '2026-12-24',
    description: 'Left plugged into the floor outlet at the group study table near the 3rd-floor printers. Has a small piece of blue painter tape wrapped near the plug.',
    verification: 'Brand name printed on the adapter brick',
    urgency: 'normal',
    reporterName: 'Devon Brooks',
    reporterEmail: 'dbrooks@oakridge.edu',
    pickupDesk: '',
    image: makeItemIllustration('#fef3c7', '#b45309', 'Electronics · USB-C Charger', '<path d="M12 22v-5"/><path d="M9 8V2"/><path d="M15 8V2"/><path d="M18 8v5a4 4 0 0 1-4 4h-4a4 4 0 0 1-4-4V8Z"/>'),
    createdAt: '2026-12-24T17:45:00Z'
  },
  {
    id: 'cf-110',
    type: 'found',
    status: 'claimed',
    title: 'Silver Bike U-Lock Key on Orange Wrist Coil',
    category: 'IDs & Keys',
    location: 'Engineering Quad',
    date: '2026-12-23',
    description: 'Picked up near the west bike racks outside the Mechanical Engineering wing. Claimed and verified by the owner.',
    verification: 'Key serial number tag',
    urgency: 'normal',
    reporterName: 'Campus Safety',
    reporterEmail: 'safety@oakridge.edu',
    pickupDesk: 'Returned to Owner',
    image: makeItemIllustration('#e0e7ff', '#4338ca', 'Returned · Bike Key', '<circle cx="7.5" cy="15.5" r="5.5"/><path d="m21 2-9.6 9.6"/>'),
    createdAt: '2026-12-23T12:15:00Z'
  }
];
