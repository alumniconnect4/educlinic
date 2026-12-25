import { useMemo } from 'react';
import { Link, useNavigate } from 'react-router-dom';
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
import { BarChart3 } from 'lucide-react';
import { Skeleton } from './ui/Skeleton';
import {
  type SchoolStatItem,
  getSchoolColor,
  formatShortSchoolLabel,
} from '@/lib/analyticsColors';

interface SchoolDistributionChartProps {
  title: string;
  role: 'USER' | 'ALUMNI' | 'ADMIN';
  data: SchoolStatItem[];
  isLoading?: boolean;
  onSelectSchool?: (item: SchoolStatItem) => void;
}

export function SchoolDistributionChart({
  title,
  role,
  data,
  isLoading = false,
  onSelectSchool,
}: SchoolDistributionChartProps) {
  const navigate = useNavigate();

  const cleanedData = useMemo(
    () =>
      data.filter((item) => item.name !== 'Not Specified' || item.value > 0),
    [data]
  );

  const totalCount = useMemo(
    () => cleanedData.reduce((sum, item) => sum + item.value, 0),
    [cleanedData]
  );

  const handleBarClick = (entry: SchoolStatItem) => {
    if (onSelectSchool) {
      onSelectSchool(entry);
      return;
    }
    if (role === 'USER' || role === 'ALUMNI') {
      const schoolKey =
        entry.schoolKey && entry.schoolKey !== 'Not Specified'
          ? entry.schoolKey
          : '';
      const params = new URLSearchParams({ role });
      if (schoolKey) params.set('school', schoolKey);
      navigate(`/users/alumni-students?${params.toString()}`);
    } else {
      navigate(`/analytics/${role}`);
    }
  };

  return (
    <div className="bg-white border border-gray-200 rounded-sm shadow-sm flex flex-col">
      {/* Clean Card Header */}
      <div className="px-5 py-3.5 border-b border-gray-100 flex items-center justify-between">
        <div className="flex items-center gap-2.5 min-w-0">
          <h3 className="text-slate-700 font-semibold text-base truncate">
            {title}
          </h3>
          <span className="text-xs font-medium text-gray-500 bg-slate-100 px-2 py-0.5 rounded-sm">
            {totalCount.toLocaleString()}
          </span>
        </div>

        <Link
          to={`/analytics/${role}`}
          className="text-[#6ea2e6] text-xs font-medium hover:underline flex-shrink-0"
        >
          View All
        </Link>
      </div>

      {/* Chart Area */}
      <div className="p-4 flex-1 flex flex-col">
        {isLoading ? (
          <div className="h-[280px] flex flex-col justify-between p-2 animate-pulse">
            <div className="flex items-end justify-around h-52 gap-2 px-4">
              {[65, 85, 30, 55, 45, 90, 25, 40, 60, 35].map((h, idx) => (
                <Skeleton
                  key={idx}
                  className="w-6 rounded-t-sm"
                  style={{ height: `${h}%` }}
                />
              ))}
            </div>
            <Skeleton className="h-3 w-1/2 mx-auto mt-2" />
          </div>
        ) : cleanedData.length === 0 ? (
          <div className="h-[280px] flex flex-col items-center justify-center text-gray-400 text-sm gap-2">
            <BarChart3 className="w-7 h-7 text-gray-300" />
            <p>No registrations recorded across schools yet.</p>
          </div>
        ) : (
          <div className="w-full h-[280px]">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart
                data={cleanedData}
                margin={{ top: 20, right: 10, left: -16, bottom: 50 }}
              >
                <CartesianGrid
                  strokeDasharray="3 3"
                  vertical={false}
                  stroke="#f1f5f9"
                />
                <XAxis
                  dataKey="name"
                  tickFormatter={formatShortSchoolLabel}
                  tick={{ fill: '#64748b', fontSize: 10.5 }}
                  axisLine={{ stroke: '#e2e8f0' }}
                  tickLine={false}
                  interval={0}
                  angle={-30}
                  textAnchor="end"
                  height={60}
                />
                <YAxis
                  tick={{ fill: '#94a3b8', fontSize: 11 }}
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
                        <p className="text-slate-600">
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
                  radius={[3, 3, 0, 0]}
                  maxBarSize={32}
                  className="cursor-pointer"
                  onClick={(barData) => {
                    const payload = (barData as { payload?: SchoolStatItem })
                      ?.payload;
                    if (payload) {
                      handleBarClick(payload);
                    }
                  }}
                >
                  <LabelList
                    dataKey="value"
                    position="top"
                    formatter={(val) =>
                      Number(val) > 0 ? Number(val).toLocaleString() : '0'
                    }
                    style={{
                      fill: '#64748b',
                      fontSize: 10.5,
                      fontWeight: 600,
                    }}
                  />
                  {cleanedData.map((entry, idx) => (
                    <Cell
                      key={`cell-${entry.name}`}
                      fill={getSchoolColor(entry, idx)}
                      className="transition-opacity hover:opacity-80"
                    />
                  ))}
                </Bar>
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </div>
    </div>
  );
}
