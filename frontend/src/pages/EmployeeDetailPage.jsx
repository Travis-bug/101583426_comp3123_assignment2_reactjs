import { useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import {
  AlertCircle,
  ArrowLeft,
  Briefcase,
  Building2,
  Calendar,
  DollarSign,
  Mail,
  Pencil,
  ShieldAlert,
  Trash2,
} from 'lucide-react';
import Navbar from '../components/Navbar';
import Avatar from '../components/Avatar';
import EmployeeFormModal from '../components/EmployeeFormModal';
import DeleteConfirmModal from '../components/DeleteConfirmModal';
import {
  useDeleteEmployee,
  useEmployee,
  useUpdateEmployee,
} from '../hooks/useEmployees';

export default function EmployeeDetailPage() {
  const { eid } = useParams();
  const navigate = useNavigate();

  const { data: employee, isLoading, error } = useEmployee(eid);
  const updateMutation = useUpdateEmployee();
  const deleteMutation = useDeleteEmployee();

  const [editOpen, setEditOpen] = useState(false);
  const [confirmDeleteOpen, setConfirmDeleteOpen] = useState(false);

  async function handleUpdate(formData) {
    try {
      await updateMutation.mutateAsync({ eid, formData });
      setEditOpen(false);
    } catch {
      // Displayed inside EmployeeFormModal
    }
  }

  async function handleDelete() {
    try {
      await deleteMutation.mutateAsync(eid);
      navigate('/employees', { replace: true });
    } catch {
      // Displayed inside DeleteConfirmModal
    }
  }

  return (
    <div className="min-h-screen bg-slate-950 text-slate-100">
      <Navbar />

      <main className="mx-auto max-w-4xl px-4 py-8 sm:px-6 lg:px-8">
        <Link
          to="/employees"
          className="mb-6 inline-flex items-center gap-1.5 text-sm font-medium text-slate-400 transition hover:text-white"
        >
          <ArrowLeft className="h-4 w-4" />
          <span>Back to directory</span>
        </Link>

        {isLoading ? (
          <div className="rounded-2xl border border-slate-800 bg-slate-900/50 p-12 text-center text-sm text-slate-400">
            Loading employee profile...
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-rose-500/30 bg-rose-500/10 p-8 text-center">
            {error.status === 403 ? (
              <ShieldAlert className="mx-auto h-10 w-10 text-rose-400" />
            ) : (
              <AlertCircle className="mx-auto h-10 w-10 text-rose-400" />
            )}
            <h2 className="mt-3 text-lg font-semibold text-white">
              {error.status === 403
                ? 'Access Denied (403 Forbidden)'
                : error.status === 404
                ? 'Employee Not Found (404)'
                : 'Unable to Load Employee'}
            </h2>
            <p className="mt-1 text-sm text-rose-200/90">{error.message}</p>
            <Link
              to="/employees"
              className="mt-5 inline-flex items-center gap-1.5 rounded-xl bg-slate-800 px-4 py-2 text-xs font-medium text-white transition hover:bg-slate-700"
            >
              Return to your employees
            </Link>
          </div>
        ) : (
          <div className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/60 shadow-xl">
            <div className="border-b border-slate-800 bg-gradient-to-r from-indigo-950/50 via-slate-900 to-slate-900 p-6 sm:p-8">
              <div className="flex flex-col justify-between gap-6 sm:flex-row sm:items-center">
                <div className="flex items-center gap-5">
                  <Avatar
                    firstName={employee.first_name}
                    lastName={employee.last_name}
                    picturePath={employee.profile_picture}
                    size="lg"
                  />
                  <div>
                    <h1 className="text-2xl font-bold text-white">
                      {employee.first_name} {employee.last_name}
                    </h1>
                    <p className="mt-0.5 text-sm text-indigo-300">{employee.position}</p>
                    <span className="mt-2 inline-flex items-center rounded-md bg-slate-800 px-2.5 py-0.5 text-xs font-medium text-slate-300 ring-1 ring-slate-700">
                      {employee.department}
                    </span>
                  </div>
                </div>

                <div className="flex items-center gap-2.5">
                  <button
                    type="button"
                    onClick={() => {
                      updateMutation.reset();
                      setEditOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl border border-slate-700 bg-slate-800 px-4 py-2 text-xs font-semibold text-white transition hover:bg-slate-700 cursor-pointer"
                  >
                    <Pencil className="h-3.5 w-3.5" />
                    <span>Edit</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      deleteMutation.reset();
                      setConfirmDeleteOpen(true);
                    }}
                    className="inline-flex items-center gap-1.5 rounded-xl bg-rose-600/90 px-4 py-2 text-xs font-semibold text-white transition hover:bg-rose-500 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Delete</span>
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-6 p-6 sm:grid-cols-2 sm:p-8">
              <div className="flex items-start gap-3">
                <Mail className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Email
                  </p>
                  <p className="mt-0.5 text-sm text-white">{employee.email}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <DollarSign className="mt-0.5 h-4 w-4 text-emerald-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Salary
                  </p>
                  <p className="mt-0.5 font-mono text-sm text-emerald-300">
                    {new Intl.NumberFormat('en-US', {
                      style: 'currency',
                      currency: 'USD',
                      maximumFractionDigits: 0,
                    }).format(Number(employee.salary || 0))}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Building2 className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Department
                  </p>
                  <p className="mt-0.5 text-sm text-white">{employee.department}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Briefcase className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Position
                  </p>
                  <p className="mt-0.5 text-sm text-white">{employee.position}</p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Date of Joining
                  </p>
                  <p className="mt-0.5 text-sm text-white">
                    {new Date(employee.date_of_joining).toLocaleDateString('en-US', {
                      year: 'numeric',
                      month: 'long',
                      day: 'numeric',
                      timeZone: 'UTC',
                    })}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Calendar className="mt-0.5 h-4 w-4 text-slate-400" />
                <div>
                  <p className="text-xs font-medium uppercase tracking-wider text-slate-500">
                    Record ID
                  </p>
                  <p className="mt-0.5 font-mono text-xs text-slate-300">{employee._id}</p>
                </div>
              </div>
            </div>
          </div>
        )}
      </main>

      <EmployeeFormModal
        isOpen={editOpen}
        employee={employee}
        isSubmitting={updateMutation.isPending}
        serverError={updateMutation.error}
        onClose={() => setEditOpen(false)}
        onSubmit={handleUpdate}
      />

      <DeleteConfirmModal
        employee={confirmDeleteOpen ? employee : null}
        isDeleting={deleteMutation.isPending}
        error={deleteMutation.error}
        onCancel={() => setConfirmDeleteOpen(false)}
        onConfirm={handleDelete}
      />
    </div>
  );
}
