export const safeUserSelect = {
  id: true,
  regNo: true,
  fullName: true,
  email: true,
  role: true,
  phone: true,
  isActive: true,
  createdAt: true,
  updatedAt: true,
  department: {
    select: { id: true, code: true, name: true },
  },
  course: {
    select: { id: true, code: true, name: true, durationYrs: true },
  },
  semester: {
    select: { id: true, number: true, label: true, isActive: true },
  },
  classGroup: {
    select: { id: true, name: true, section: true },
  },
};
