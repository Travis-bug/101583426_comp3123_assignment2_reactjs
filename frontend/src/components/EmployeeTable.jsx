import { useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  flexRender,
  getCoreRowModel,
  getSortedRowModel,
  useReactTable,
} from '@tanstack/react-table';
import { ArrowUpDown, Eye, Pencil, Trash2 } from 'lucide-react';
import Avatar from './Avatar';

function formatCurrency(amount) {
  return new Intl.NumberFormat('en-US', {
    style: 'currency',
    currency: 'USD',
    maximumFractionDigits: 0,
  }).format(Number(amount || 0));
}

function formatDate(isoDate) {
  if (!isoDate) return '—';
  const date = new Date(isoDate);
  if (Number.isNaN(date.getTime())) return '—';
  return date.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    timeZone: 'UTC',
  });
}

export default function EmployeeTable({ employees, onEdit, onDelete }) {
  const [sorting, setSorting] = useState([]);

  const columns = useMemo(
    () => [
      {
        id: 'name',
        accessorFn: (row) => `${row.first_name} ${row.last_name}`,
        header: 'Employee',
        cell: ({ row }) => {
          const emp = row.original;
          return (
            <div className="flex items-center gap-3">
              <Avatar
                firstName={emp.first_name}
                lastName={emp.last_name}
                picturePath={emp.profile_picture}
              />
              <div className="min-w-0">
                <Link
                  to={`/employees/${emp._id}`}
                  className="block truncate font-medium text-white transition hover:text-indigo-300"
                >
                  {emp.first_name} {emp.last_name}
                </Link>
                <span className="block truncate text-xs text-slate-400">{emp.email}</span>
              </div>
            </div>
          );
        },
      },
      {
        accessorKey: 'department',
        header: 'Department',
        cell: ({ getValue }) => (
          <span className="inline-flex items-center rounded-md bg-slate-800/90 px-2.5 py-1 text-xs font-medium text-slate-200 ring-1 ring-slate-700/70">
            {getValue()}
          </span>
        ),
      },
      {
        accessorKey: 'position',
        header: 'Position',
        cell: ({ getValue }) => <span className="text-slate-300">{getValue()}</span>,
      },
      {
        accessorKey: 'salary',
        header: 'Salary',
        cell: ({ getValue }) => (
          <span className="font-mono text-sm text-emerald-300">
            {formatCurrency(getValue())}
          </span>
        ),
      },
      {
        accessorKey: 'date_of_joining',
        header: 'Joined',
        cell: ({ getValue }) => (
          <span className="text-slate-400">{formatDate(getValue())}</span>
        ),
      },
      {
        id: 'actions',
        header: () => <span className="sr-only">Actions</span>,
        enableSorting: false,
        cell: ({ row }) => {
          const emp = row.original;
          return (
            <div className="flex items-center justify-end gap-1.5">
              <Link
                to={`/employees/${emp._id}`}
                title="View details"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-slate-800 hover:text-white"
              >
                <Eye className="h-4 w-4" />
              </Link>
              <button
                type="button"
                onClick={() => onEdit(emp)}
                title="Edit employee"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-indigo-500/15 hover:text-indigo-300 cursor-pointer"
              >
                <Pencil className="h-4 w-4" />
              </button>
              <button
                type="button"
                onClick={() => onDelete(emp)}
                title="Delete employee"
                className="rounded-lg p-1.5 text-slate-400 transition hover:bg-rose-500/15 hover:text-rose-300 cursor-pointer"
              >
                <Trash2 className="h-4 w-4" />
              </button>
            </div>
          );
        },
      },
    ],
    [onEdit, onDelete]
  );

  const table = useReactTable({
    data: employees,
    columns,
    state: { sorting },
    onSortingChange: setSorting,
    getCoreRowModel: getCoreRowModel(),
    getSortedRowModel: getSortedRowModel(),
  });

  return (
    <div className="overflow-hidden rounded-2xl border border-slate-800/90 bg-slate-900/50 shadow-xl">
      <div className="overflow-x-auto">
        <table className="min-w-full divide-y divide-slate-800 text-left text-sm">
          <thead className="bg-slate-900/90 text-xs font-semibold uppercase tracking-wider text-slate-400">
            {table.getHeaderGroups().map((headerGroup) => (
              <tr key={headerGroup.id}>
                {headerGroup.headers.map((header) => {
                  const canSort = header.column.getCanSort();
                  return (
                    <th key={header.id} className="px-5 py-3.5">
                      {header.isPlaceholder ? null : canSort ? (
                        <button
                          type="button"
                          onClick={header.column.getToggleSortingHandler()}
                          className="inline-flex items-center gap-1.5 text-left transition hover:text-white cursor-pointer"
                        >
                          {flexRender(header.column.columnDef.header, header.getContext())}
                          <ArrowUpDown className="h-3.5 w-3.5 opacity-60" />
                        </button>
                      ) : (
                        flexRender(header.column.columnDef.header, header.getContext())
                      )}
                    </th>
                  );
                })}
              </tr>
            ))}
          </thead>
          <tbody className="divide-y divide-slate-800/70">
            {table.getRowModel().rows.map((row) => (
              <tr
                key={row.id}
                className="transition hover:bg-slate-800/35"
              >
                {row.getVisibleCells().map((cell) => (
                  <td key={cell.id} className="whitespace-nowrap px-5 py-3.5">
                    {flexRender(cell.column.columnDef.cell, cell.getContext())}
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
