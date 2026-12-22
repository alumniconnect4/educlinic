import { useState, useEffect, useCallback } from 'react';
import { Link } from 'react-router-dom';
import { MessageCircle, TrendingUp, CalendarDays } from 'lucide-react';
import axios from 'axios';
import { useAuthStore } from '@/store/useAuthStore';
import {
  ResponsiveContainer,
  Tooltip,
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Legend,
} from 'recharts';
import {
  PlatformAnalytics,
  type OverviewStats,
} from '@/components/PlatformAnalytics';
import { type SchoolStatItem } from '@/lib/analyticsColors';
import { Skeleton } from '@/components/ui/Skeleton';

interface RecentEventItem {
  id: number | string;
  name: string;
  eventType: string;
  organizedBy: string;
  startDate: string;
}

interface HelpTicketItem {
  id: number | string;
  title: string;
  description: string;
  name?: string;
  email?: string;
  createdAt: string;
  createdBy?: {
    name?: string;
    email?: string;
    role?: string;
  };
}

export default function Home() {
  const user = useAuthStore((state) => state.user);
  const [stats, setStats] = useState<OverviewStats>({
    users: 0,
    alumni: 0,
    admins: 0,
    superAdmins: 0,
    pendingStudents: 0,
    pendingAlumni: 0,
    pendingRequests: 0,
    total: 0,
  });
  const [studentSchoolStats, setStudentSchoolStats] = useState<
    SchoolStatItem[]
  >([]);
  const [alumniSchoolStats, setAlumniSchoolStats] = useState<SchoolStatItem[]>(
    []
  );
  const [recentEvents, setRecentEvents] = useState<RecentEventItem[]>([]);
  const [communityStats, setCommunityStats] = useState({
    totalPosts: 0,
    postsThisMonth: 0,
    studentPosts: 0,
    alumniPosts: 0,
    commentsThisMonth: 0,
  });
  const [ticketStats, setTicketStats] = useState<{
    latestTickets: HelpTicketItem[];
    totalCount: number;
  }>({
    latestTickets: [],
    totalCount: 0,
  });
  const [userRegStats, setUserRegStats] = useState<{
    totalVerifiedUsers: number;
    roleStats: { role: string; total: number }[];
    monthlyTrend: {
      month: string;
      count: number;
      students?: number;
      alumni?: number;
    }[];
  }>({
    totalVerifiedUsers: 0,
    roleStats: [],
    monthlyTrend: [],
  });
  const [isLoading, setIsLoading] = useState(true);
  const [isRefreshing, setIsRefreshing] = useState(false);

  const loadDashboardData = useCallback(async () => {
    const apiUrl = import.meta.env.VITE_API_URL;
    await Promise.allSettled([
      axios
        .get(`${apiUrl}/admin-portal/analytics/overview`, {
          withCredentials: true,
        })
        .then((res) => setStats(res.data)),
      axios
        .get(`${apiUrl}/admin-portal/analytics/school/USER`, {
          withCredentials: true,
        })
        .then((res) => setStudentSchoolStats(res.data)),
      axios
        .get(`${apiUrl}/admin-portal/analytics/school/ALUMNI`, {
          withCredentials: true,
        })
        .then((res) => setAlumniSchoolStats(res.data)),
      axios
        .get(`${apiUrl}/admin-portal/analytics/recent-events`, {
          withCredentials: true,
        })
        .then((res) => setRecentEvents(res.data)),
      axios
        .get(`${apiUrl}/admin-portal/analytics/community`, {
          withCredentials: true,
        })
        .then((res) => setCommunityStats(res.data)),
      axios
        .get(`${apiUrl}/admin-portal/analytics/help-tickets`, {
          withCredentials: true,
        })
        .then((res) => setTicketStats(res.data)),
      axios
        .get(`${apiUrl}/admin-portal/analytics/user-registrations`, {
          withCredentials: true,
        })
        .then((res) => setUserRegStats(res.data)),
    ]);
  }, []);

  useEffect(() => {
    let cancelled = false;
    loadDashboardData().finally(() => {
      if (!cancelled) {
        setIsLoading(false);
      }
    });
    return () => {
      cancelled = true;
    };
  }, [loadDashboardData]);

  const handleRefresh = async () => {
    setIsRefreshing(true);
    await loadDashboardData();
    setIsRefreshing(false);
  };

  const communityAuthorTotal =
    communityStats.studentPosts + communityStats.alumniPosts;

  return (
    <div className="w-full flex flex-col">
      <div className="flex-1 bg-transparent space-y-6">
        {/* School Distribution Charts + Overview KPIs */}
        <PlatformAnalytics
          stats={stats}
          studentSchoolStats={studentSchoolStats}
          alumniSchoolStats={alumniSchoolStats}
          user={user}
          isLoading={isLoading}
          isRefreshing={isRefreshing}
          onRefresh={handleRefresh}
        />

        {/* Monthly Trend + Community Engagement */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          {/* Monthly Registrations Trend */}
          <div className="bg-white border border-gray-200 rounded-sm shadow-sm flex flex-col">
            <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-slate-700 font-semibold text-base flex items-center gap-2">
                <TrendingUp className="w-4 h-4 text-[#84749f]" />
                Monthly Registrations
              </h3>
              <span className="text-xs text-gray-400">Last 6 months</span>
            </div>

            <div className="p-4 flex-1 flex flex-col justify-center">
              {isLoading ? (
                <Skeleton className="h-[220px] w-full" />
              ) : (
                <div className="w-full h-[220px]">
                  <ResponsiveContainer width="100%" height="100%">
                    <BarChart
                      data={userRegStats.monthlyTrend}
                      margin={{ top: 10, right: 10, left: -18, bottom: 0 }}
                    >
                      <CartesianGrid
                        strokeDasharray="3 3"
                        vertical={false}
                        stroke="#f1f5f9"
                      />
                      <XAxis
                        dataKey="month"
                        tick={{ fill: '#94a3b8', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                      />
                      <YAxis
                        tick={{ fill: '#94a3b8', fontSize: 11 }}
                        axisLine={false}
                        tickLine={false}
                        allowDecimals={false}
                      />
                      <Tooltip
                        cursor={{ fill: '#f8fafc' }}
                        contentStyle={{
                          borderRadius: '4px',
                          border: '1px solid #e2e8f0',
                          fontSize: 12,
                        }}
                      />
                      <Legend verticalAlign="top" height={28} />
                      <Bar
                        dataKey="students"
                        name="Students"
                        fill="#84749f"
                        radius={[2, 2, 0, 0]}
                        maxBarSize={26}
                      />
                      <Bar
                        dataKey="alumni"
                        name="Alumni"
                        fill="#6ea2e6"
                        radius={[2, 2, 0, 0]}
                        maxBarSize={26}
                      />
                    </BarChart>
                  </ResponsiveContainer>
                </div>
              )}
            </div>
          </div>

          {/* Community Engagement */}
          <div className="bg-white border border-gray-200 rounded-sm shadow-sm flex flex-col">
            <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
              <h3 className="text-slate-700 font-semibold text-base flex items-center gap-2">
                <MessageCircle className="w-4 h-4 text-[#6ea2e6]" />
                Community Engagement
              </h3>
              <span className="text-xs text-gray-400">Posts & Comments</span>
            </div>

            <div className="p-5 flex-1 flex flex-col justify-between gap-5">
              <div className="grid grid-cols-3 gap-4">
                <div className="bg-slate-50/70 p-3.5 border border-gray-100 rounded-sm">
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                    Total Posts
                  </p>
                  <p className="text-2xl font-bold text-slate-700">
                    {communityStats.totalPosts.toLocaleString()}
                  </p>
                </div>
                <div className="bg-slate-50/70 p-3.5 border border-gray-100 rounded-sm">
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                    This Month
                  </p>
                  <p className="text-2xl font-bold text-slate-700">
                    {communityStats.postsThisMonth.toLocaleString()}
                  </p>
                </div>
                <div className="bg-slate-50/70 p-3.5 border border-gray-100 rounded-sm">
                  <p className="text-[11px] font-bold text-gray-400 uppercase tracking-wider mb-1">
                    Comments
                  </p>
                  <p className="text-2xl font-bold text-slate-700">
                    {communityStats.commentsThisMonth.toLocaleString()}
                  </p>
                </div>
              </div>

              <div className="space-y-3 pt-1">
                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">
                      Posts by Students
                    </span>
                    <span className="font-semibold text-slate-800">
                      {communityStats.studentPosts.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#84749f]"
                      style={{
                        width:
                          communityAuthorTotal > 0
                            ? `${(communityStats.studentPosts / communityAuthorTotal) * 100}%`
                            : '0%',
                      }}
                    />
                  </div>
                </div>

                <div>
                  <div className="flex items-center justify-between text-xs mb-1.5">
                    <span className="text-slate-600 font-medium">
                      Posts by Alumni
                    </span>
                    <span className="font-semibold text-slate-800">
                      {communityStats.alumniPosts.toLocaleString()}
                    </span>
                  </div>
                  <div className="w-full h-2 bg-gray-100 rounded-sm overflow-hidden">
                    <div
                      className="h-full bg-[#6ea2e6]"
                      style={{
                        width:
                          communityAuthorTotal > 0
                            ? `${(communityStats.alumniPosts / communityAuthorTotal) * 100}%`
                            : '0%',
                      }}
                    />
                  </div>
                </div>
              </div>
            </div>
          </div>
        </div>

        {/* Bottom Row: Events + Help Tickets */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pb-4">
          {/* Events Analytics */}
          <div className="bg-white shadow-sm border border-gray-200 rounded-sm flex flex-col">
            <div className="flex justify-between items-center px-5 py-3.5 border-b border-gray-100">
              <h3 className="text-slate-700 font-semibold text-base flex items-center gap-2">
                <CalendarDays className="w-4 h-4 text-[#84749f]" />
                Recent Events
              </h3>
              <Link
                to="/events"
                className="text-[#6ea2e6] text-xs font-medium hover:underline"
              >
                View All
              </Link>
            </div>
            <div className="overflow-x-auto flex-1">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-gray-100 text-xs font-semibold text-gray-500 uppercase tracking-wider">
                    <th className="px-5 py-3">Title</th>
                    <th className="px-4 py-3">Type</th>
                    <th className="px-4 py-3">Organizer</th>
                    <th className="px-5 py-3 text-right">Date</th>
                  </tr>
                </thead>
                <tbody className="text-sm text-gray-600 divide-y divide-gray-50">
                  {recentEvents.length > 0 ? (
                    recentEvents.map((ev, index) => (
                      <tr
                        key={ev.id || index}
                        className="hover:bg-gray-50 transition-colors"
                      >
                        <td className="px-5 py-3 align-middle min-w-0">
                          <span
                            className="font-medium text-slate-700 truncate block max-w-[180px]"
                            title={ev.name}
                          >
                            {ev.name}
                          </span>
                        </td>
                        <td className="px-4 py-3 align-middle text-xs">
                          {ev.eventType}
                        </td>
                        <td className="px-4 py-3 align-middle text-xs truncate max-w-[110px]">
                          {ev.organizedBy}
                        </td>
                        <td className="px-5 py-3 align-middle text-right text-xs text-gray-400">
                          {new Date(ev.startDate).toLocaleDateString()}
                        </td>
                      </tr>
                    ))
                  ) : (
                    <tr>
                      <td
                        colSpan={4}
                        className="p-6 text-center text-gray-400 text-sm"
                      >
                        No events found
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>

          {/* Contact Submissions */}
          <div className="bg-white border border-gray-200 shadow-sm rounded-sm flex flex-col">
            <div className="px-5 py-3.5 border-b border-gray-100 flex justify-between items-center">
              <div className="flex items-center gap-2">
                <h3 className="text-slate-700 font-semibold text-base">
                  Recent Help Tickets
                </h3>
                <span className="text-xs text-gray-500 bg-slate-100 px-2 py-0.5 rounded-sm">
                  {ticketStats.totalCount || 0}
                </span>
              </div>
              <Link
                to="/help-tickets"
                className="text-[#6ea2e6] text-xs font-medium hover:underline"
              >
                View All
              </Link>
            </div>

            <div className="divide-y divide-gray-100 flex-1">
              {ticketStats.latestTickets &&
              ticketStats.latestTickets.length > 0 ? (
                ticketStats.latestTickets.map((ticket) => (
                  <div
                    key={ticket.id}
                    className="px-5 py-3.5 flex justify-between items-center hover:bg-gray-50 transition-colors gap-4"
                  >
                    <div className="min-w-0 flex-1">
                      <h5 className="text-sm font-semibold text-slate-800 truncate">
                        {ticket.title}
                      </h5>
                      <p className="text-xs text-gray-500 mt-0.5 line-clamp-1">
                        {ticket.description}
                      </p>
                      <span className="text-[11px] text-gray-400 mt-1 block">
                        {ticket.createdBy?.name || ticket.name || 'Guest User'}
                      </span>
                    </div>
                    <span className="text-xs text-gray-400 flex-shrink-0">
                      {new Date(ticket.createdAt).toLocaleDateString()}
                    </span>
                  </div>
                ))
              ) : (
                <div className="p-8 text-center text-gray-400 text-sm">
                  No contact submissions yet
                </div>
              )}
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
