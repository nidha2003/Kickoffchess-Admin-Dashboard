export interface PaginatedResponse<T> {
  data: T[];
  total: number;
  page: number;
  limit: number;
  total_pages: number;
}

export interface QueryParams {
  page?: number;
  limit?: number;
  search?: string;
  sort_by?: string;
  order?: 'asc' | 'desc';
}

export interface CustomerFilters extends QueryParams {
  country?: string;
  timezone?: string;
  service_id?: string;
}

export interface InvoiceFilters extends QueryParams {
  status?: 'Draft' | 'Paid' | 'Unpaid';
  customer_id?: string;
  date_from?: string;
  date_to?: string;
}

export interface EmployeeFilters extends QueryParams {
  designation?: string;
}

export interface PayslipFilters extends QueryParams {
  employee_id?: string;
  wage_period?: string;
}
