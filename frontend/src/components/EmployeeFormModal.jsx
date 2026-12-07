import { useEffect, useState } from 'react';
import { AlertCircle, ImagePlus, Loader2, Trash2, X } from 'lucide-react';
import { getAssetUrl } from '../api/client';
import { buildEmployeeFormData } from '../api/employeeApi';

const ALLOWED_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
const MAX_FILE_BYTES = 2 * 1024 * 1024;

function toDateInputValue(isoDate) {
  if (!isoDate) return '';
  return String(isoDate).slice(0, 10);
}

export default function EmployeeFormModal({
  isOpen,
  employee,
  isSubmitting,
  serverError,
  onClose,
  onSubmit,
}) {
  const isEditing = Boolean(employee);

  const [values, setValues] = useState({
    first_name: '',
    last_name: '',
    email: '',
    position: '',
    salary: '',
    date_of_joining: '',
    department: '',
    profile_picture: null,
  });
  const [removePicture, setRemovePicture] = useState(false);
  const [previewUrl, setPreviewUrl] = useState(null);
  const [localErrors, setLocalErrors] = useState({});

  useEffect(() => {
    if (!isOpen) return;
    setLocalErrors({});
    setRemovePicture(false);

    if (employee) {
      setValues({
        first_name: employee.first_name || '',
        last_name: employee.last_name || '',
        email: employee.email || '',
        position: employee.position || '',
        salary: employee.salary ?? '',
        date_of_joining: toDateInputValue(employee.date_of_joining),
        department: employee.department || '',
        profile_picture: null,
      });
      setPreviewUrl(getAssetUrl(employee.profile_picture));
    } else {
      setValues({
        first_name: '',
        last_name: '',
        email: '',
        position: '',
        salary: '',
        date_of_joining: new Date().toISOString().slice(0, 10),
        department: '',
        profile_picture: null,
      });
      setPreviewUrl(null);
    }
  }, [isOpen, employee]);

  useEffect(() => {
    return () => {
      if (previewUrl && previewUrl.startsWith('blob:')) {
        URL.revokeObjectURL(previewUrl);
      }
    };
  }, [previewUrl]);

  if (!isOpen) return null;

  const fieldErrors = {
    ...(serverError?.fieldErrors || {}),
    ...localErrors,
  };

  function handleChange(e) {
    const { name, value } = e.target;
    setValues((prev) => ({ ...prev, [name]: value }));
    if (localErrors[name]) {
      setLocalErrors((prev) => {
        const next = { ...prev };
        delete next[name];
        return next;
      });
    }
  }

  function handleFileChange(e) {
    const file = e.target.files?.[0];
    if (!file) return;

    if (!ALLOWED_TYPES.includes(file.type)) {
      setLocalErrors((prev) => ({
        ...prev,
        profile_picture: 'Only JPEG, PNG, or WEBP images are allowed.',
      }));
      return;
    }

    if (file.size > MAX_FILE_BYTES) {
      setLocalErrors((prev) => ({
        ...prev,
        profile_picture: 'Image must be smaller than 2 MB.',
      }));
      return;
    }

    setLocalErrors((prev) => {
      const next = { ...prev };
      delete next.profile_picture;
      return next;
    });
    setRemovePicture(false);
    setValues((prev) => ({ ...prev, profile_picture: file }));
    setPreviewUrl(URL.createObjectURL(file));
  }

  function handleClearPicture() {
    setValues((prev) => ({ ...prev, profile_picture: null }));
    setPreviewUrl(null);
    setRemovePicture(true);
  }

  function validateClient() {
    const next = {};
    if (!values.first_name.trim()) next.first_name = 'First name is required';
    if (!values.last_name.trim()) next.last_name = 'Last name is required';
    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(values.email.trim())) {
      next.email = 'Valid email is required';
    }
    if (!values.department.trim()) next.department = 'Department is required';
    if (!values.position.trim()) next.position = 'Position is required';
    if (values.salary === '' || Number(values.salary) < 0 || Number.isNaN(Number(values.salary))) {
      next.salary = 'Salary must be a non-negative number';
    }
    if (!values.date_of_joining) next.date_of_joining = 'Date of joining is required';
    setLocalErrors(next);
    return Object.keys(next).length === 0;
  }

  function handleSubmit(e) {
    e.preventDefault();
    if (!validateClient()) return;
    const formData = buildEmployeeFormData(values, { removePicture });
    onSubmit(formData);
  }

  const inputClass = (field) =>
    `w-full rounded-xl border bg-slate-950/70 px-3.5 py-2 text-sm text-white placeholder-slate-500 outline-none transition focus:ring-2 ${
      fieldErrors[field]
        ? 'border-rose-500/70 focus:ring-rose-500/30'
        : 'border-slate-700/80 focus:border-indigo-500 focus:ring-indigo-500/30'
    }`;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/80 p-4 backdrop-blur-sm">
      <div className="relative max-h-[92vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-slate-800 bg-slate-900 p-6 shadow-2xl">
        <div className="mb-5 flex items-center justify-between">
          <div>
            <h2 className="text-lg font-semibold text-white">
              {isEditing ? 'Edit Employee' : 'Add New Employee'}
            </h2>
            <p className="text-xs text-slate-400">
              {isEditing
                ? 'Update employee details or replace their profile photo.'
                : 'Create a new employee record under your account.'}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white cursor-pointer"
          >
            <X className="h-5 w-5" />
          </button>
        </div>

        {serverError && (
          <div className="mb-4 flex items-start gap-2.5 rounded-xl border border-rose-500/30 bg-rose-500/10 p-3 text-xs text-rose-200">
            <AlertCircle className="mt-0.5 h-4 w-4 shrink-0 text-rose-400" />
            <div>
              <p className="font-medium">{serverError.message}</p>
              {serverError.status === 429 && serverError.retryAfter && (
                <p className="mt-0.5 text-rose-300/80">
                  Please wait ~{serverError.retryAfter} seconds before trying again.
                </p>
              )}
            </div>
          </div>
        )}

        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="flex items-center gap-4 rounded-xl border border-slate-800 bg-slate-950/50 p-3.5">
            {previewUrl ? (
              <img
                src={previewUrl}
                alt="Preview"
                className="h-16 w-16 rounded-full object-cover ring-2 ring-indigo-500/40"
              />
            ) : (
              <div className="flex h-16 w-16 items-center justify-center rounded-full bg-slate-800 text-slate-400">
                <ImagePlus className="h-6 w-6" />
              </div>
            )}
            <div className="flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <label className="inline-flex cursor-pointer items-center gap-1.5 rounded-lg bg-slate-800 px-3 py-1.5 text-xs font-medium text-slate-200 transition hover:bg-slate-700">
                  <span>{previewUrl ? 'Change photo' : 'Upload photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    onChange={handleFileChange}
                    className="sr-only"
                  />
                </label>
                {previewUrl && (
                  <button
                    type="button"
                    onClick={handleClearPicture}
                    className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1.5 text-xs font-medium text-rose-300 transition hover:bg-rose-500/10 cursor-pointer"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    <span>Remove</span>
                  </button>
                )}
              </div>
              <p className="mt-1.5 text-[11px] text-slate-500">
                JPEG, PNG, or WEBP up to 2 MB.
              </p>
              {fieldErrors.profile_picture && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.profile_picture}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                First Name
              </label>
              <input
                name="first_name"
                value={values.first_name}
                onChange={handleChange}
                placeholder="Jane"
                className={inputClass('first_name')}
              />
              {fieldErrors.first_name && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.first_name}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Last Name
              </label>
              <input
                name="last_name"
                value={values.last_name}
                onChange={handleChange}
                placeholder="Doe"
                className={inputClass('last_name')}
              />
              {fieldErrors.last_name && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.last_name}</p>
              )}
            </div>
          </div>

          <div>
            <label className="mb-1 block text-xs font-medium text-slate-300">
              Work Email
            </label>
            <input
              type="email"
              name="email"
              value={values.email}
              onChange={handleChange}
              placeholder="jane.doe@company.com"
              className={inputClass('email')}
            />
            {fieldErrors.email && (
              <p className="mt-1 text-xs text-rose-400">{fieldErrors.email}</p>
            )}
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Department
              </label>
              <input
                name="department"
                value={values.department}
                onChange={handleChange}
                placeholder="Engineering"
                className={inputClass('department')}
              />
              {fieldErrors.department && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.department}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Position
              </label>
              <input
                name="position"
                value={values.position}
                onChange={handleChange}
                placeholder="Senior Software Engineer"
                className={inputClass('position')}
              />
              {fieldErrors.position && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.position}</p>
              )}
            </div>
          </div>

          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Salary (USD)
              </label>
              <input
                type="number"
                min="0"
                step="0.01"
                name="salary"
                value={values.salary}
                onChange={handleChange}
                placeholder="95000"
                className={inputClass('salary')}
              />
              {fieldErrors.salary && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.salary}</p>
              )}
            </div>

            <div>
              <label className="mb-1 block text-xs font-medium text-slate-300">
                Date of Joining
              </label>
              <input
                type="date"
                name="date_of_joining"
                value={values.date_of_joining}
                onChange={handleChange}
                className={inputClass('date_of_joining')}
              />
              {fieldErrors.date_of_joining && (
                <p className="mt-1 text-xs text-rose-400">{fieldErrors.date_of_joining}</p>
              )}
            </div>
          </div>

          <div className="flex items-center justify-end gap-3 pt-2">
            <button
              type="button"
              onClick={onClose}
              disabled={isSubmitting}
              className="rounded-xl border border-slate-700 px-4 py-2 text-sm font-medium text-slate-300 transition hover:bg-slate-800 cursor-pointer"
            >
              Cancel
            </button>
            <button
              type="submit"
              disabled={isSubmitting}
              className="inline-flex items-center gap-2 rounded-xl bg-indigo-600 px-5 py-2 text-sm font-semibold text-white shadow-lg shadow-indigo-500/20 transition hover:bg-indigo-500 disabled:opacity-50 cursor-pointer"
            >
              {isSubmitting && <Loader2 className="h-4 w-4 animate-spin" />}
              <span>{isEditing ? 'Save Changes' : 'Create Employee'}</span>
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}
