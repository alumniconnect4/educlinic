import { useMemo } from 'react';
import { useNavigate, Link } from 'react-router-dom';
import {
  Users,
  GraduationCap,
  ShieldCheck,
  Clock,
  RefreshCw,
} from 'lucide-react';
import {
  PieChart,
  Pie,
  Cell,
  ResponsiveContainer,
  Tooltip,
} from 'recharts';
import { SchoolDistributionChart } from './SchoolDistributionChart';
import { type SchoolStatItem } from '@/lib/analyticsColors';
import { Skeleton } from './ui/Skeleton';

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

        <div className="flex items-center gap-2.5">
          {(stats.pendingRequests ?? 0) > 0 && (
            <Link
              to="/users/pending-requests"
              className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-sm text-xs font-medium bg-amber-50 text-amber-800 border border-amber-200 hover:bg-amber-100 transition-colors"
            >
              <Clock className="w-3.5 h-3.5 text-amber-600" />
              <span>{stats.pendingRequests} Pending Requests</span>
            </Link>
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
