// Maps user roles to their dedicated landing dashboard route
export const getDashboardPathByRole = (role) => {
  switch (role) {
    case 'admin':
      return '/admin/dashboard';
    case 'farmer':
      return '/farmer/dashboard';
    case 'landowner':
      return '/landowner/dashboard';
    case 'user':
    default:
      return '/customer/dashboard';
  }
};

export const getRoleLabel = (role) => {
  switch (role) {
    case 'admin':
      return 'Administrator';
    case 'farmer':
      return 'Farmer';
    case 'landowner':
      return 'Landowner';
    case 'user':
    default:
      return 'Customer';
  }
};
