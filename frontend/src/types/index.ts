export interface User {
  id: string;
  email: string;
  first_name: string;
  last_name: string;
  company_id: string;
  roles: Role[];
}

export interface Role {
  id: string;
  name: string;
  description?: string;
}

export interface Company {
  id: string;
  name: string;
  registration_number?: string;
  address?: string;
  phone?: string;
  email?: string;
  status: string;
}

export interface Employee {
  id: string;
  employee_id: string;
  first_name: string;
  last_name: string;
  email?: string;
  phone?: string;
  status: string;
}
