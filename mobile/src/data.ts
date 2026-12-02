export const colors = {
  purple: '#6546D7', purpleDark: '#4930A8', lavender: '#F2EEFF', ink: '#211D32', muted: '#777487',
  line: '#ECEAF2', bg: '#F8F7FB', white: '#FFFFFF', green: '#248A61', greenBg: '#E8F6EF', orange: '#C77B19', orangeBg: '#FFF3DF', red: '#C2525B',
};

export const rooms = [
  { id: '101', tenant: 'Aarav Sharma', status: 'Occupied', rent: 10000 },
  { id: '102', tenant: 'Meera Iyer', status: 'Occupied', rent: 12000 },
  { id: '103', tenant: 'Available', status: 'Vacant', rent: 9500 },
  { id: '201', tenant: 'Kabir Patel', status: 'Occupied', rent: 11000 },
];

export const tenants = [
  { name: 'Aarav Sharma', room: 'Room 101', building: 'Maple Residency', status: 'Active', phone: '+91 98765 43210', since: '01 Jan 2025', rent: 10000, previous: 1250, current: 1264, paid: 10140, due: '05 Dec 2026' },
  { name: 'Meera Iyer', room: 'Room 102', building: 'Maple Residency', status: 'Active', phone: '+91 98123 45678', since: '15 Mar 2025', rent: 12000, previous: 887, current: 914, paid: 0, due: '05 Dec 2026' },
  { name: 'Kabir Patel', room: 'Room 201', building: 'Cedar Homes', status: 'Active', phone: '+91 99234 56781', since: '10 Jun 2024', rent: 11000, previous: 2301, current: 2318, paid: 0, due: '05 Dec 2026' },
  { name: 'Sana Khan', room: 'Room 204 · Cedar Homes', building: 'Cedar Homes', status: 'Vacated', phone: '+91 99876 54321', since: '01 Feb 2023', rent: 9000, previous: 0, current: 0, paid: 0, due: 'Moved out 30 Sep 2026' },
];

export const buildings = [
  {
    id: '1',
    name: 'Maple Residency',
    address: '42 Lake View Road, Pune',
    units: 12,
    occupied: 10,
    rent: '₹1,14,000',
    rooms: [
      { id: '101', tenant: 'Aarav Sharma', status: 'Occupied', rent: 10000 },
      { id: '102', tenant: 'Meera Iyer', status: 'Occupied', rent: 12000 },
      { id: '103', tenant: 'Available', status: 'Vacant', rent: 9500 },
    ],
  },
  {
    id: '2',
    name: 'Cedar Homes',
    address: '18 Green Park, Pune',
    units: 8,
    occupied: 6,
    rent: '₹68,000',
    rooms: [
      { id: '201', tenant: 'Kabir Patel', status: 'Occupied', rent: 11000 },
      { id: '202', tenant: 'Available', status: 'Vacant', rent: 9500 },
      { id: '204', tenant: 'Sana Khan', status: 'Vacated', rent: 9000 },
    ],
  },
];

export const ownerProfile = {
  name: 'Raj Mehta',
  role: 'Property Owner',
  email: 'raj.mehta@email.com',
  phone: '+91 98765 40000',
};

export const ownerDashboard = {
  rentCollectedThisMonth: 182000,
  pendingRent: 34000,
  collectionChangePercent: 8.4,
};

export const recentOwnerActivities = [
  { id: 'activity-1', title: 'Aarav Sharma paid November rent', time: 'Today · 9:42 AM' },
  { id: 'activity-2', title: 'Bill generated for Meera Iyer', time: 'Yesterday · 4:15 PM' },
  { id: 'activity-3', title: 'Cedar Homes · Room 204 vacated', time: '25 Nov · 11:30 AM' },
];

export const bill = { previous: 1250, current: 1264, rate: 10, rent: 10000 };
export const units = bill.current - bill.previous;
export const power = units * bill.rate;
export const total = bill.rent + power;
