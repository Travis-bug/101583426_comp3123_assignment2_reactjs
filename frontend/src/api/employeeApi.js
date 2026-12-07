import { apiClient } from './client';

export function buildEmployeeFormData(values, { removePicture = false } = {}) {
  const formData = new FormData();
  formData.append('first_name', values.first_name.trim());
  formData.append('last_name', values.last_name.trim());
  formData.append('email', values.email.trim());
  formData.append('position', values.position.trim());
  formData.append('salary', String(values.salary));
  formData.append('date_of_joining', values.date_of_joining);
  formData.append('department', values.department.trim());

  if (values.profile_picture instanceof File) {
    formData.append('profile_picture', values.profile_picture);
  } else if (removePicture) {
    formData.append('remove_picture', 'true');
  }

  return formData;
}

export async function fetchEmployees({ q = '', department = '', position = '' } = {}) {
  const params = {};
  if (q.trim()) params.q = q.trim();
  if (department.trim()) params.department = department.trim();
  if (position.trim()) params.position = position.trim();

  const hasFilters = Object.keys(params).length > 0;
  const endpoint = hasFilters ? '/api/v1/emp/employees/search' : '/api/v1/emp/employees';

  const { data } = await apiClient.get(endpoint, { params });
  return data;
}

export async function fetchEmployeeById(eid) {
  const { data } = await apiClient.get(`/api/v1/emp/employees/${encodeURIComponent(eid)}`);
  return data;
}

export async function createEmployee(formData) {
  const { data } = await apiClient.post('/api/v1/emp/employees', formData);
  return data;
}

export async function updateEmployee({ eid, formData }) {
  const { data } = await apiClient.put(
    `/api/v1/emp/employees/${encodeURIComponent(eid)}`,
    formData
  );
  return data;
}

export async function deleteEmployee(eid) {
  await apiClient.delete('/api/v1/emp/employees', {
    params: { eid },
  });
}
