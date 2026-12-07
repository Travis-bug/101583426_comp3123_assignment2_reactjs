import { useMemo, useState } from 'react';
import {
  AlertCircle,
  Briefcase,
  Building2,
  DollarSign,
  Plus,
  Search,
  Users,
  X,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import EmployeeTable from '../components/EmployeeTable';
import EmployeeFormModal from '../components/EmployeeFormModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import { useDebouncedValue } from '../hooks/useDebouncedValue';
import {
  useCreateEmployee,
  useDeleteEmployee,
  useEmployees,
  useUpdateEmployee,
} from '../hooks/useEmployees';

export default function EmployeesDashboardPage() {
  const [searchQuery, setSearchQuery] = useState('');
  const [departmentFilter, setDepartmentFilter] = useState('');
  const [positionFilter, setPositionFilter] = useState('');

  const debouncedFilters = useDebouncedValue(
    {
      q: searchQuery,
      department: departmentFilter,
      position: positionFilter,
    },
    300
  );

  const { data: employees = [], isLoading, isFetching, error } = useEmployees(debouncedFilters);

  const createMutation = useCreateEmployee();
  const updateMutation = useUpdateEmployee();
  const deleteMutation = useDeleteEmployee();

  const [formModalOpen, setFormModalOpen] = useState(false);
  const [editingEmployee, setEditingEmployee] = useState(null);
  const [deletingEmployee, setDeletingEmployee] = useState(null);

  const stats = useMemo(() => {
    const count = employees.length;
    const departments = new Set(employees.map((e) => e.department?.toLowerCase()).filter(Boolean));
    const avgSalary =
      count > 0
        ? employees.reduce((sum, e) => sum + Number(e.salary || 0), 0) / count
        : 0;
    return {
      count,
      departmentsCount: departments.size,
      avgSalary,
    };
  }, [employees]);

  const hasActiveFilters = Boolean(searchQuery || departmentFilter || positionFilter);

  function openCreateModal() {
    createMutation.reset();
    updateMutation.reset();
    setEditingEmployee(null);
    setFormModalOpen(true);
  }

  function openEditModal(emp) {
    createMutation.reset();
    updateMutation.reset();
    setEditingEmployee(emp);
    setFormModalOpen(true);
  }

  function closeFormModal() {
    setFormModalOpen(false);
    setEditingEmployee(null);
  }

  async function handleFormSubmit(formData) {
    try {
      if (editingEmployee) {
        await updateMutation.mutateAsync({ eid: editingEmployee._id, formData });
      } else {
        await createMutation.mutateAsync(formData);
      }
      closeFormModal();
    } catch {
      // Error state is rendered inline inside EmployeeFormModal
    }
  }

  async function handleConfirmDelete() {
    if (!deletingEmployee) return;
    try {
      await deleteMutation.mutateAsync(deletingEmployee._id);
      setDeletingEmployee(null);
    } catch {
      // Error state is rendered inline inside DeleteConfirmModal
    }
  }

  function clearFilters() {
    setSearchQuery('');
    setDepartmentFilter('');
    setPositionFilter('');
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-7xl px-4 py-8 sm:px-6 lg:px-8">
        <div className="mb-8 flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-white">
              Employee Directory
            </h1>
            <p className="mt-1 text-sm text-slate-400">
              Manage, search, and update employees owned by your account.
            </p>
          </div>
          <button
            type="button"
            onClick={openCreateModal}
            className="inline-flex items-center justify-center gap-2 rounded-xl bg-indigo-600 px-4 py-2.5 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500 cursor-pointer"
          >
            <Plus className="h-4 w-4" />
            <span>Add Employee</span>
          </button>
        </div>

        {/* Summary Cards */}
        <div className="mb-6 grid grid-cols-1 gap-4 sm:grid-cols-3">
          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                {hasActiveFilters ? 'Matching Employees' : 'Total Employees'}
              </span>
              <Users className="h-4 w-4 text-indigo-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{stats.count}</p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Departments
              </span>
              <Building2 className="h-4 w-4 text-violet-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">{stats.departmentsCount}</p>
          </div>

          <div className="rounded-2xl border border-slate-800/90 bg-slate-900/50 p-5">
            <div className="flex items-center justify-between">
              <span className="text-xs font-medium uppercase tracking-wider text-slate-400">
                Average Salary
              </span>
              <DollarSign className="h-4 w-4 text-emerald-400" />
            </div>
            <p className="mt-2 text-2xl font-bold text-white">
              {new Intl.NumberFormat('en-US', {
                style: 'currency',
                currency: 'USD',
                maximumFractionDigits: 0,
              }).format(stats.avgSalary)}
            </p>
          </div>
        </div>

        {/* Search & Filter Bar */}
        <div className="mb-6 grid grid-cols-1 gap-3 rounded-2xl border border-slate-800/90 bg-slate-900/40 p-4 md:grid-cols-12">
          <div className="relative md:col-span-5">
            <Search className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search name, email, department, or role..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="relative md:col-span-3">
            <Building2 className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={departmentFilter}
              onChange={(e) => setDepartmentFilter(e.target.value)}
              placeholder="Filter department..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="relative md:col-span-3">
            <Briefcase className="pointer-events-none absolute left-3.5 top-3 h-4 w-4 text-slate-500" />
            <input
              type="text"
              value={positionFilter}
              onChange={(e) => setPositionFilter(e.target.value)}
              placeholder="Filter position..."
              className="w-full rounded-xl border border-slate-700/80 bg-slate-950/70 py-2.5 pl-10 pr-3.5 text-sm text-white placeholder-slate-500 outline-none transition focus:border-indigo-500 focus:ring-2 focus:ring-indigo-500/30"
            />
          </div>

          <div className="flex items-center justify-end md:col-span-1">
            {hasActiveFilters && (
              <button
                type="button"
                onClick={clearFilters}
                title="Clear filters"
                className="inline-flex w-full items-center justify-center gap-1 rounded-xl border border-slate-700 px-3 py-2.5 text-xs font-medium text-slate-300 transition hover:bg-slate-800 hover:text-white cursor-pointer"
              >
                <X className="h-3.5 w-3.5" />
                <span>Clear</span>
              </button>
            )}
          </div>
        </div>

        {error && (
          <div className="mb-6 flex items-start gap-3 rounded-2xl border border-rose-500/30 bg-rose-500/10 p-4 text-sm text-rose-200">
            <AlertCircle className="mt-0.5 h-5 w-5 shrink-0 text-rose-400" />
            <div>
              <p className="font-medium">{error.message}</p>
              {error.status === 429 && error.retryAfter && (
                <p className="mt-1 text-xs text-rose-300/80">
                  Rate limit reached. Try again in {error.retryAfter} seconds.
                </p>
              )}
            </div>
          </div>
        )}

        {isLoading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/40 p-12 text-center text-sm text-slate-400">
            Loading employees...
          </div>
        ) : employees.length === 0 ? (
          <div className="rounded-2xl border border-dashed border-slate-800 bg-slate-900/30 p-12 text-center">
            <Users className="mx-auto h-10 w-10 text-slate-600" />
            <h2 className="mt-3 text-base font-semibold text-white">
              {hasActiveFilters ? 'No matching employees found' : 'No employees yet'}
            </h2>
            <p className="mt-1 text-sm text-slate-400">
              {hasActiveFilters
                ? 'Try adjusting or clearing your search filters.'
                : 'Click "Add Employee" to create your first record.'}
            </p>
            {hasActiveFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-4 rounded-xl border border-slate-700 px-4 py-2 text-xs font-medium text-slate-200 transition hover:bg-slate-800 cursor-pointer"
              >
                Reset filters
              </button>
            ) : (
              <button
                type="button"
                onClick={openCreateModal}
                className="mt-4 inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-4 py-2 text-xs font-semibold text-white transition hover:bg-indigo-500 cursor-pointer"
              >
                <Plus className="h-3.5 w-3.5" />
                <span>Add Employee</span>
              </button>
            )}
          </div>
        ) : (
          <div className={isFetching ? 'opacity-80 transition-opacity' : ''}>
            <EmployeeTable
              employees={employees}
              onEdit={openEditModal}
              onDelete={(emp) => {
                deleteMutation.reset();
                setDeletingEmployee(emp);
              }}
            />
          </div>
        )}
      </main>

      <EmployeeFormModal
        isOpen={formModalOpen}
        employee={editingEmployee}
        isSubmitting={createMutation.isPending || updateMutation.isPending}
        serverError={editingEmployee ? updateMutation.error : createMutation.error}
        onClose={closeFormModal}
        onSubmit={handleFormSubmit}
      />

      <DeleteConfirmModal
        employee={deletingEmployee}
        isDeleting={deleteMutation.isPending}
        error={deleteMutation.error}
        onCancel={() => setDeletingEmployee(null)}
        onConfirm={handleConfirmDelete}
      />
    </div>
  );
}
