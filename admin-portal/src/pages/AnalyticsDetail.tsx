import { useState, useEffect, useMemo } from 'react';
import { useParams, Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, BarChart2 } from 'lucide-react';
import axios from 'axios';
import {
  BarChart,
  Bar,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
  Cell,
  LabelList,
} from 'recharts';
import {
  type SchoolStatItem,
  getSchoolColor,
  formatShortSchoolLabel,
} from '@/lib/analyticsColors';

export default function AnalyticsDetail() {
  const { role } = useParams();
  const navigate = useNavigate();
  const [data, setData] = useState<SchoolStatItem[]>([]);
  const [loading, setLoading] = useState(true);

  const normalizedRole = (role || 'USER').toUpperCase() as
    | 'USER'
    | 'ALUMNI'
    | 'ADMIN';

  const displayRole =
    normalizedRole === 'USER'
      ? 'Students'
      : normalizedRole === 'ALUMNI'
        ? 'Alumni'
        : 'Admins';

  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      try {
        const apiUrl = import.meta.env.VITE_API_URL;
        const response = await axios.get(
          `${apiUrl}/admin-portal/analytics/school/${normalizedRole}`,
          {
            withCredentials: true,
          }
        );
        setData(response.data);
      } catch (err) {
        console.error('Failed to fetch analytics detail', err);
      } finally {
        setLoading(false);
      }
    };
    if (role) fetchData();
  }, [normalizedRole, role]);

  const cleanedData = useMemo(
    () =>
      data.filter((item) => item.name !== 'Not Specified' || item.value > 0),
    [data]
  );

  const totalCount = useMemo(
    () => cleanedData.reduce((sum, item) => sum + item.value, 0),
    [cleanedData]
  );

  const handleDrillDown = (item: SchoolStatItem) => {
    if (normalizedRole === 'USER' || normalizedRole === 'ALUMNI') {
      const params = new URLSearchParams({ role: normalizedRole });
      if (item.schoolKey && item.schoolKey !== 'Not Specified') {
        params.set('school', item.schoolKey);
      }
      navigate(`/users/alumni-students?${params.toString()}`);
    }
  };

  return (
    <div className="w-full flex flex-col min-h-[calc(100vh-64px)] bg-transparent">
      {/* Header */}
      <div className="bg-white border-b border-gray-200 h-16 flex items-center justify-between px-6 shadow-sm">
        <div className="flex items-center">
          <Link
            to="/"
            className="flex items-center text-slate-500 hover:text-[#84749f] transition-colors"
          >
            <ArrowLeft className="w-5 h-5 mr-2" />
            <span className="font-medium">Back to Dashboard</span>
          </Link>
          <div className="h-6 w-px bg-gray-300 mx-4" />
          <h1 className="text-lg font-bold text-slate-700 flex items-center">
            <BarChart2 className="w-5 h-5 mr-2 text-[#84749f]" />
            {displayRole} Distribution by School
          </h1>
        </div>

        {/* Role Switcher */}
        <div className="hidden sm:flex items-center gap-1 bg-slate-100 p-0.5 rounded-sm border border-gray-200">
          {(['USER', 'ALUMNI', 'ADMIN'] as const).map((r) => (
            <Link
              key={r}
              to={`/analytics/${r}`}
              className={`px-3 py-1 rounded-sm text-xs font-semibold transition-colors ${
                normalizedRole === r
                  ? 'bg-slate-800 text-white'
                  : 'text-slate-600 hover:text-slate-900'
              }`}
            >
              {r === 'USER' ? 'Students' : r === 'ALUMNI' ? 'Alumni' : 'Admins'}
            </Link>
          ))}
        </div>
      </div>

      <div className="p-4 sm:p-6 flex-1 flex flex-col items-center justify-center min-h-[calc(100vh-128px)]">
        <div className="bg-white rounded-sm shadow-sm border border-gray-200 p-6 sm:p-8 w-full max-w-7xl flex flex-col">
          <div className="flex flex-wrap items-center justify-between gap-2 mb-8 border-b border-gray-100 pb-3">
            <h2 className="text-xl font-bold text-slate-700">
              {displayRole} Distribution Breakdown
            </h2>
            <span className="text-xs font-semibold text-slate-600 bg-slate-100 border border-gray-200 px-3 py-1 rounded-sm">
              Total Verified: {totalCount.toLocaleString()}
            </span>
          </div>

          {loading ? (
            <div className="flex-1 flex items-center justify-center min-h-[400px]">
              <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-[#84749f]" />
            </div>
          ) : (
            <div className="flex flex-col lg:flex-row gap-10 items-start justify-center">
              {/* Chart Side */}
              <div className="w-full lg:w-2/3 h-[500px]">
                <ResponsiveContainer width="100%" height="100%">
                  <BarChart
                    data={cleanedData}
                    margin={{ top: 24, right: 20, left: 0, bottom: 90 }}
                  >
                    <CartesianGrid
                      strokeDasharray="3 3"
                      vertical={false}
                      stroke="#f1f5f9"
                    />
                    <XAxis
                      dataKey="name"
                      tickFormatter={formatShortSchoolLabel}
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={{ stroke: '#e2e8f0' }}
                      tickLine={false}
                      interval={0}
                      angle={-30}
                      textAnchor="end"
                    />
                    <YAxis
                      tick={{ fill: '#64748b', fontSize: 11 }}
                      axisLine={false}
                      tickLine={false}
                      allowDecimals={false}
                    />
                    <Tooltip
                      cursor={{ fill: '#f8fafc' }}
                      content={({ active, payload }) => {
                        if (!active || !payload?.length) return null;
                        const item = payload[0].payload as SchoolStatItem;
                        const pct =
                          totalCount > 0
                            ? ((item.value / totalCount) * 100).toFixed(1)
                            : '0.0';
                        return (
                          <div className="bg-white text-slate-700 px-3 py-2 rounded-sm shadow-md border border-gray-200 text-xs">
                            <p className="font-semibold text-slate-800 mb-1">
                              {item.name}
                            </p>
                            <p>
                              Total:{' '}
                              <strong className="text-slate-900">
                                {item.value.toLocaleString()} ({pct}%)
                              </strong>
                            </p>
                          </div>
                        );
                      }}
                    />
                    <Bar
                      dataKey="value"
                      radius={[2, 2, 0, 0]}
                      maxBarSize={48}
                      className={
                        normalizedRole !== 'ADMIN' ? 'cursor-pointer' : ''
                      }
                      onClick={(barData) => {
                        const payload = (
                          barData as { payload?: SchoolStatItem }
                        )?.payload;
                        if (payload) {
                          handleDrillDown(payload);
                        }
                      }}
                    >
                      <LabelList
                        dataKey="value"
                        position="top"
                        style={{
                          fill: '#475569',
                          fontSize: 11,
                          fontWeight: 600,
                        }}
                      />
                      {cleanedData.map((item, index) => (
                        <Cell
                          key={`cell-${item.name}`}
                          fill={getSchoolColor(item, index)}
                        />
                      ))}
                    </Bar>
                  </BarChart>
                </ResponsiveContainer>
              </div>

              {/* Table Side */}
              <div className="w-full lg:w-1/3 flex justify-center">
                <div className="w-full border border-gray-200 rounded-sm overflow-hidden shadow-sm">
                  <table className="w-full text-left text-sm">
                    <thead>
                      <tr className="bg-slate-50 border-b border-gray-200">
                        <th className="px-4 py-3 font-semibold text-slate-600 uppercase tracking-wider text-xs">
                          School / Category
                        </th>
                        <th className="px-4 py-3 font-semibold text-slate-600 uppercase tracking-wider text-xs text-right">
                          Total
                        </th>
                        <th className="px-4 py-3 font-semibold text-slate-600 uppercase tracking-wider text-xs text-right">
                          Share
                        </th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-gray-100">
                      {cleanedData.map((item, idx) => {
                        const pct =
                          totalCount > 0
                            ? ((item.value / totalCount) * 100).toFixed(1)
                            : '0.0';
                        return (
                          <tr
                            key={item.name}
                            onClick={() => handleDrillDown(item)}
                            className={`transition-colors ${
                              normalizedRole !== 'ADMIN'
                                ? 'hover:bg-slate-50 cursor-pointer'
                                : 'hover:bg-slate-50'
                            }`}
                          >
                            <td className="px-4 py-2.5 text-slate-700 flex items-center gap-2 text-xs">
                              <div
                                className="w-2.5 h-2.5 rounded-full flex-shrink-0"
                                style={{
                                  backgroundColor: getSchoolColor(item, idx),
                                }}
                              />
                              <span>{item.name}</span>
                            </td>
                            <td className="px-4 py-2.5 text-slate-900 font-medium text-right text-xs">
                              {item.value.toLocaleString()}
                            </td>
                            <td className="px-4 py-2.5 text-gray-500 text-right text-xs">
                              {pct}%
                            </td>
                          </tr>
                        );
                      })}
                    </tbody>
                  </table>
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
