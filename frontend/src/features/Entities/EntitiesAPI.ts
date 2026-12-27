import { apiRequest } from "../../shared/api/client";
import type { Company, Department, User, UserRole } from "../../shared/types";

export interface CreateCompanyPayload {
  name: string;
  code: string;
  email_domain?: string;
  sla_l1_minutes: number;
  sla_l2_minutes: number;
}

export interface CreateUserPayload {
  email: string;
  full_name: string;
  password: string;
  role: UserRole;
  company_id: string | null;
  department_id: string | null;
  whatsapp_number: string | null;
}

export const organizationsApi = {
  listCompanies: () => apiRequest<Company[]>("/companies"),

  createCompany: (payload: CreateCompanyPayload) =>
    apiRequest<Company>("/companies", {
      method: "POST",
      body: JSON.stringify(payload),
    }),

  listDepartments: (companyId: string) =>
    apiRequest<Department[]>(`/companies/${companyId}/departments`),

  createDepartment: (companyId: string, name: string) =>
    apiRequest<Department>(`/companies/${companyId}/departments`, {
      method: "POST",
      body: JSON.stringify({ name }),
    }),

  createUser: (payload: CreateUserPayload) =>
    apiRequest<User>("/auth/users", {
      method: "POST",
      body: JSON.stringify(payload),
    }),
};