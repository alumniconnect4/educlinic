import { useMemo, useState, useRef, useEffect } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import axios from 'axios';
import { toast } from 'sonner';
import {
  Users,
  GraduationCap,
  ShieldCheck,
  Clock,
  RefreshCw,
  Download,
  ChevronDown,
  FileSpreadsheet,
  FileText,
  Loader2,
} from 'lucide-react';
import { PieChart, Pie, Cell, ResponsiveContainer, Tooltip } from 'recharts';
import { SchoolDistributionChart } from './SchoolDistributionChart';
import { type SchoolStatItem } from '@/lib/analyticsColors';
import {
  downloadAsCsv,
  downloadAsXlsx,
  type SpreadsheetCell,
} from '@/lib/exportSpreadsheet';
import { Skeleton } from './ui/Skeleton';

interface ExportUserRecord {
  id: number;
  name: string;
  email: string;
  role: string;
  schoolCategory?: string | null;
  phoneNumber?: string | null;
  course?: string | null;
  batchFrom?: string | null;
  batchTo?: string | null;
  gender?: string | null;
  bio?: string | null;
  socialLink?: string | null;
  isVerified: boolean;
  isDeveloper?: boolean;
  developerTitle?: string | null;
  createdAt: string;
  updatedAt: string;
}

export interface OverviewStats {
  users: number;
  alumni: number;
  admins: number;
  superAdmins?: number;
  pendingStudents?: number;
  pendingAlumni?: number;
  pendingRequests?: number;
  total: number;
}

interface PlatformAnalyticsProps {
  stats: OverviewStats;
  studentSchoolStats: SchoolStatItem[];
  alumniSchoolStats: SchoolStatItem[];
  user: { role?: string; name?: string } | null;
  isLoading?: boolean;
  isRefreshing?: boolean;
  onRefresh?: () => void;
}

export function PlatformAnalytics({
  stats,
  studentSchoolStats,
  alumniSchoolStats,
  user,
  isLoading = false,
  isRefreshing = false,
  onRefresh,
}: PlatformAnalyticsProps) {
  const navigate = useNavigate();
  const isSuperAdmin = user?.role === 'SUPER_ADMIN';

  const [openMenu, setOpenMenu] = useState<'users' | 'admins' | null>(null);
  const [exportingKey, setExportingKey] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (
        menuContainerRef.current &&
        !menuContainerRef.current.contains(e.target as Node)
      ) {
        setOpenMenu(null);
      }
    };
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') setOpenMenu(null);
    };
    document.addEventListener('mousedown', handleClickOutside);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handleClickOutside);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, []);

  const formatRoleLabel = (role: string) => {
    if (role === 'USER') return 'Student';
    if (role === 'ALUMNI') return 'Alumni';
    if (role === 'ADMIN') return 'Admin';
    if (role === 'SUPER_ADMIN') return 'Super Admin';
    return role;
  };

  const handleExport = async (
    target: 'users' | 'admins',
    format: 'xlsx' | 'csv'
  ) => {
    const key = `${target}-${format}`;
    setOpenMenu(null);
    setExportingKey(key);
    try {
      const apiUrl = import.meta.env.VITE_API_URL;
      const res = await axios.get<{ data: ExportUserRecord[]; total: number }>(
        `${apiUrl}/admin-portal/export-users?type=${target}`,
        { withCredentials: true }
      );

      const records = res.data?.data || [];
      if (records.length === 0) {
        toast.info(
          target === 'admins'
            ? 'No admin records available to export.'
            : 'No user records available to export.'
        );
        return;
      }

      const dateStamp = new Date().toISOString().split('T')[0];

      if (target === 'admins') {
        const headers = [
          'ID',
          'Name',
          'Email',
          'Role',
          'School',
          'Phone Number',
          'Gender',
          'Verified',
          'Social Link',
          'Bio',
          'Joined Date',
        ];
        const rows: SpreadsheetCell[][] = records.map((r) => [
          r.id,
          r.name,
          r.email,
          formatRoleLabel(r.role),
          r.schoolCategory ? r.schoolCategory.replace(/_/g, ' ') : '',
          r.phoneNumber || '',
          r.gender || '',
          r.isVerified ? 'Yes' : 'No',
          r.socialLink || '',
          r.bio || '',
          new Date(r.createdAt).toLocaleDateString(),
        ]);

        if (format === 'xlsx') {
          downloadAsXlsx(
            headers,
            rows,
            `bfgi_admins_${dateStamp}.xlsx`,
            'Admins'
          );
        } else {
          downloadAsCsv(headers, rows, `bfgi_admins_${dateStamp}.csv`);
        }
        toast.success(
          `Exported ${records.length} admin records as ${format.toUpperCase()}`
        );
      } else {
        const headers = [
          'ID',
          'Name',
          'Email',
          'Role',
          'School',
          'Course',
          'Batch From',
          'Batch To',
          'Phone Number',
          'Gender',
          'Verified',
          'Developer',
          'Developer Title',
          'Social Link',
          'Bio',
          'Joined Date',
        ];
        const rows: SpreadsheetCell[][] = records.map((r) => [
          r.id,
          r.name,
          r.email,
          formatRoleLabel(r.role),
          r.schoolCategory ? r.schoolCategory.replace(/_/g, ' ') : '',
          r.course || '',
          r.batchFrom || '',
          r.batchTo || '',
          r.phoneNumber || '',
          r.gender || '',
          r.isVerified ? 'Yes' : 'No',
          r.isDeveloper ? 'Yes' : 'No',
          r.developerTitle || '',
          r.socialLink || '',
          r.bio || '',
          new Date(r.createdAt).toLocaleDateString(),
        ]);

        if (format === 'xlsx') {
          downloadAsXlsx(
            headers,
            rows,
            `bfgi_users_${dateStamp}.xlsx`,
            'Users'
          );
        } else {
          downloadAsCsv(headers, rows, `bfgi_users_${dateStamp}.csv`);
        }
        toast.success(
          `Exported ${records.length} user records as ${format.toUpperCase()}`
        );
      }
    } catch (err) {
      console.error('Export failed:', err);
      toast.error('Failed to export data. Please try again.');
    } finally {
      setExportingKey(null);
    }
  };

  const userTypeData = useMemo(
    () => [
      { name: 'Students', value: stats.users, color: '#84749f' },
      { name: 'Alumni', value: stats.alumni, color: '#6ea2e6' },
    ],
    [stats.users, stats.alumni]
  );

  const memberTotal = stats.users + stats.alumni;
  const studentSharePct =
    memberTotal > 0 ? ((stats.users / memberTotal) * 100).toFixed(1) : '0.0';

  return (
    <div className="space-y-6">
      {/* Simple Section Header */}
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-gray-300 pb-2">
        <h2 className="text-xl font-bold text-gray-800">Platform Analytics</h2>

        <div
          className="flex flex-wrap items-center gap-2"
          ref={menuContainerRef}
        >
          {(stats.pendingRequests ?? 0) > 0 && (
            <Link
              to="/users/pending-requests"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
            >
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>{stats.pendingRequests} Pending Requests</span>
            </Link>
          )}

          {isSuperAdmin && (
            <>
              {/* Export Users Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === 'users' ? null : 'users')
                  }
                  disabled={exportingKey !== null}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-white border border-gray-200 text-slate-600 hover:border-[#84749f]/50 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
                  title="Download students & alumni data (without passwords)"
                >
                  {exportingKey?.startsWith('users-') ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#84749f]" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[#84749f]" />
                  )}
                  <span>Export Users</span>
                  <ChevronDown className="w-3 h-3 text-gray-400" />
                </button>

                {openMenu === 'users' && (
                  <div className="absolute right-0 mt-1 w-44 bg-white border border-gray-200 rounded-sm shadow-md py-1 z-30">
                    <button
                      type="button"
                      onClick={() => handleExport('users', 'xlsx')}
                      className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#1ebda0]" />
                      <span>Excel (.xlsx)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('users', 'csv')}
                      className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#84749f]" />
                      <span>CSV (.csv)</span>
                    </button>
                  </div>
                )}
              </div>

              {/* Export Admins Dropdown */}
              <div className="relative">
                <button
                  type="button"
                  onClick={() =>
                    setOpenMenu(openMenu === 'admins' ? null : 'admins')
                  }
                  disabled={exportingKey !== null}
                  className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-white border border-gray-200 text-slate-600 hover:border-[#6ea2e6]/60 hover:text-slate-800 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
                  title="Download admins data (without passwords)"
                >
                  {exportingKey?.startsWith('admins-') ? (
                    <Loader2 className="w-3.5 h-3.5 animate-spin text-[#6ea2e6]" />
                  ) : (
                    <Download className="w-3.5 h-3.5 text-[#6ea2e6]" />
                  )}
                  <span>Export Admins</span>
                  <ChevronDown className="w-3 h-3 text-gray-400" />
                </button>

                {openMenu === 'admins' && (
                  <div className="absolute right-0 mt-1 w-44 bg-white border border-gray-200 rounded-sm shadow-md py-1 z-30">
                    <button
                      type="button"
                      onClick={() => handleExport('admins', 'xlsx')}
                      className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <FileSpreadsheet className="w-3.5 h-3.5 text-[#1ebda0]" />
                      <span>Excel (.xlsx)</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => handleExport('admins', 'csv')}
                      className="w-full px-3 py-2 text-left text-xs text-slate-700 hover:bg-slate-50 flex items-center gap-2 cursor-pointer"
                    >
                      <FileText className="w-3.5 h-3.5 text-[#6ea2e6]" />
                      <span>CSV (.csv)</span>
                    </button>
                  </div>
                )}
              </div>
            </>
          )}

          {onRefresh && (
            <button
              type="button"
              onClick={onRefresh}
              disabled={isRefreshing}
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-white border border-gray-200 text-slate-600 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-60"
              title="Refresh analytics"
            >
              <RefreshCw
                className={`w-3.5 h-3.5 ${isRefreshing ? 'animate-spin text-[#84749f]' : ''}`}
              />
              Refresh
            </button>
          )}
        </div>
      </div>

      {/* Row 1: Direct School Distribution Bar Charts */}
      <div className="grid grid-cols-1 xl:grid-cols-2 gap-6">
        <SchoolDistributionChart
          title="Students by School"
          role="USER"
          data={studentSchoolStats}
          isLoading={isLoading}
        />
        <SchoolDistributionChart
          title="Alumni by School"
          role="ALUMNI"
          data={alumniSchoolStats}
          isLoading={isLoading}
        />
      </div>

      {/* Row 2: Clean KPI Cards + User Split Donut */}
      {isLoading ? (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {[1, 2, 3, 4].map((i) => (
            <Skeleton key={i} className="h-32 w-full rounded-sm" />
          ))}
        </div>
      ) : (
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-5">
          {/* Registered Students */}
          <div
            onClick={() => navigate('/analytics/USER')}
            className="bg-white border border-gray-200 rounded-sm p-5 shadow-sm flex flex-col justify-between cursor-pointer hover:border-[#84749f]/40 hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Registered Students
              </span>
              <div className="w-8 h-8 rounded-full bg-[#84749f]/10 text-[#84749f] flex items-center justify-center">
                <Users className="w-4 h-4" />
              </div>
            </div>
            <div className="my-2">
              <span className="text-3xl font-bold text-slate-700">
                {stats.users.toLocaleString()}
              </span>
            </div>
            <span className="text-xs text-gray-400 group-hover:text-[#6ea2e6] transition-colors">
              View breakdown →
            </span>
          </div>

          {/* Registered Alumni */}
          <div
            onClick={() => navigate('/analytics/ALUMNI')}
            className="bg-white border border-gray-200 rounded-sm p-5 shadow-sm flex flex-col justify-between cursor-pointer hover:border-[#6ea2e6]/50 hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Registered Alumni
              </span>
              <div className="w-8 h-8 rounded-full bg-[#6ea2e6]/15 text-[#6ea2e6] flex items-center justify-center">
                <GraduationCap className="w-4 h-4" />
              </div>
            </div>
            <div className="my-2">
              <span className="text-3xl font-bold text-slate-700">
                {stats.alumni.toLocaleString()}
              </span>
            </div>
            <span className="text-xs text-gray-400 group-hover:text-[#6ea2e6] transition-colors">
              View breakdown →
            </span>
          </div>

          {/* Platform Admins */}
          <div
            onClick={() =>
              navigate(
                isSuperAdmin ? '/analytics/ADMIN' : '/users/alumni-students'
              )
            }
            className="bg-white border border-gray-200 rounded-sm p-5 shadow-sm flex flex-col justify-between cursor-pointer hover:border-slate-300 hover:shadow-md transition-all group"
          >
            <div className="flex items-center justify-between">
              <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                Platform Admins
              </span>
              <div className="w-8 h-8 rounded-full bg-slate-100 text-slate-600 flex items-center justify-center">
                <ShieldCheck className="w-4 h-4" />
              </div>
            </div>
            <div className="my-2">
              <span className="text-3xl font-bold text-slate-700">
                {stats.admins.toLocaleString()}
              </span>
            </div>
            <span className="text-xs text-gray-400 group-hover:text-[#6ea2e6] transition-colors">
              {(stats.superAdmins ?? 0) > 0
                ? `+${stats.superAdmins} Super Admin`
                : 'Verified admins'}
            </span>
          </div>

          {/* User Overview Donut */}
          <div className="bg-white border border-gray-200 rounded-sm p-4 shadow-sm flex items-center gap-3">
            {memberTotal > 0 ? (
              <>
                <div className="relative w-[100px] h-[100px] flex-shrink-0">
                  <ResponsiveContainer width="100%" height="100%">
                    <PieChart>
                      <Pie
                        data={userTypeData}
                        cx="50%"
                        cy="50%"
                        innerRadius={30}
                        outerRadius={45}
                        paddingAngle={2}
                        dataKey="value"
                        stroke="none"
                      >
                        {userTypeData.map((entry) => (
                          <Cell key={entry.name} fill={entry.color} />
                        ))}
                      </Pie>
                      <Tooltip
                        formatter={(val, name) => [
                          Number(val ?? 0).toLocaleString(),
                          String(name ?? ''),
                        ]}
                      />
                    </PieChart>
                  </ResponsiveContainer>
                  <div className="absolute inset-0 flex items-center justify-center pointer-events-none">
                    <span className="text-xs font-bold text-slate-700">
                      {studentSharePct}%
                    </span>
                  </div>
                </div>
                <div className="flex flex-col gap-1.5 min-w-0 flex-1">
                  <span className="text-xs font-bold text-gray-400 uppercase tracking-wider">
                    User Split
                  </span>
                  {userTypeData.map((item) => {
                    const pct =
                      memberTotal > 0
                        ? ((item.value / memberTotal) * 100).toFixed(1)
                        : '0.0';
                    return (
                      <div
                        key={item.name}
                        className="flex items-center justify-between text-xs"
                      >
                        <span className="flex items-center gap-1.5 text-gray-600">
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: item.color }}
                          />
                          {item.name}
                        </span>
                        <span className="font-semibold text-slate-700">
                          {pct}%
                        </span>
                      </div>
                    );
                  })}
                </div>
              </>
            ) : (
              <p className="text-xs text-gray-400 w-full text-center">
                No user data yet
              </p>
            )}
          </div>
        </div>
      )}
    </div>
  );
}
