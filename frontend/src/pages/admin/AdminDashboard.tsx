import React, { useEffect, useMemo, useState } from 'react';
import {
  DollarSign,
  ShoppingBag,
  TrendingUp,
  Users,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useSpinners } from '../../context/useSpinners';
import {
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ResponsiveContainer,
} from 'recharts';
import { Sidebar } from '../../components/layout/Sidebar';
import { Navbar } from '../../components/layout/Navbar';
import { getThrownErrorMessage } from '../../components/auth/authErrors';

interface StatCardProps {
  title: string;
  value: string | number;
  icon: LucideIcon;
  iconClassName: string;
}

const StatCard: React.FC<StatCardProps> = ({
  title,
  value,
  icon: Icon,
  iconClassName,
}) => (
  <div className="bg-gray-900/50 backdrop-blur-xl p-6 rounded-2xl border border-white/5 group hover:border-primary/20 transition-all">
    <div className="flex justify-between items-start mb-4">
      <div
        className={`p-3 rounded-xl group-hover:scale-110 transition-transform ${iconClassName}`}
      >
        <Icon className="w-6 h-6" />
      </div>
    </div>
    <p className="text-gray-500 text-sm font-medium uppercase tracking-wider">
      {title}
    </p>
    <h3 className="text-2xl font-bold text-white mt-1">{value}</h3>
  </div>
);

const formatMoney = (amount: number): string =>
  `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

const AdminDashboard: React.FC = () => {
  const { purchases, spinners, fetchPurchases, fetchAdminSpinners } =
    useSpinners();
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        await Promise.all([fetchPurchases(), fetchAdminSpinners()]);
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            getThrownErrorMessage(error, 'Failed to load dashboard data.'),
          );
        }
      } finally {
        if (!cancelled) {
          setIsLoading(false);
        }
      }
    };
    void load();
    return () => {
      cancelled = true;
    };
  }, [fetchPurchases, fetchAdminSpinners]);

  const totalRevenue = useMemo(
    () => purchases.reduce((sum, purchase) => sum + purchase.amount, 0),
    [purchases],
  );
  const totalUsers = useMemo(
    () => new Set(purchases.map((purchase) => purchase.userId)).size,
    [purchases],
  );
  const activeSpinners = useMemo(
    () => spinners.filter((spinner) => spinner.activeStatus).length,
    [spinners],
  );

  const chartData = useMemo(() => {
    const days: Array<{ label: string; start: number; revenue: number }> = [];
    const now = new Date();
    for (let offset = 6; offset >= 0; offset -= 1) {
      const day = new Date(now);
      day.setDate(now.getDate() - offset);
      day.setHours(0, 0, 0, 0);
      days.push({
        label: day.toLocaleDateString([], {
          weekday: 'short',
          day: 'numeric',
        }),
        start: day.getTime(),
        revenue: 0,
      });
    }

    purchases.forEach((purchase) => {
      const timestamp = new Date(purchase.timestamp).getTime();
      const bucket = days.find(
        (day) => timestamp >= day.start && timestamp < day.start + 86_400_000,
      );
      if (bucket) {
        bucket.revenue += purchase.amount;
      }
    });

    return days.map((day) => ({ name: day.label, revenue: day.revenue }));
  }, [purchases]);

  return (
    <div className="min-h-screen bg-[#0b0c10] flex text-foreground">
      <Sidebar />

      <main className="flex-1 ml-64 min-h-screen">
        <Navbar />

        <div className="p-8 space-y-8 animate-in fade-in duration-700">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-3xl font-bold text-white tracking-tight">
                Overview
              </h2>
              <p className="text-gray-500 mt-1">
                Spin purchases recorded in the system.
              </p>
            </div>
          </div>

          {loadError && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-red-400">
              {loadError}
            </div>
          )}

          {isLoading ? (
            <div className="py-16 text-center text-gray-500">
              Loading dashboard…
            </div>
          ) : (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
                <StatCard
                  title="Users with purchases"
                  value={totalUsers}
                  icon={Users}
                  iconClassName="bg-blue-500/10 text-blue-500"
                />
                <StatCard
                  title="Total Purchases"
                  value={purchases.length}
                  icon={ShoppingBag}
                  iconClassName="bg-purple-500/10 text-purple-500"
                />
                <StatCard
                  title="Total Revenue"
                  value={formatMoney(totalRevenue)}
                  icon={DollarSign}
                  iconClassName="bg-green-500/10 text-green-500"
                />
                <StatCard
                  title="Active Spinners"
                  value={`${activeSpinners} / ${spinners.length}`}
                  icon={TrendingUp}
                  iconClassName="bg-orange-500/10 text-orange-500"
                />
              </div>

              <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
                <div className="lg:col-span-2 bg-gray-900/50 backdrop-blur-xl p-8 rounded-3xl border border-white/5">
                  <h3 className="text-xl font-bold text-white mb-6">
                    Revenue Analytics (last 7 days)
                  </h3>
                  <div className="h-[300px] w-full">
                    {purchases.length === 0 ? (
                      <div className="h-full flex items-center justify-center text-gray-500 italic">
                        No purchase data yet.
                      </div>
                    ) : (
                      <ResponsiveContainer width="100%" height="100%">
                        <AreaChart data={chartData}>
                          <defs>
                            <linearGradient id="colorRev" x1="0" y1="0" x2="1" y2="0">
                              <stop offset="5%" stopColor="#aa3bff" stopOpacity={0.3} />
                              <stop offset="95%" stopColor="#aa3bff" stopOpacity={0} />
                            </linearGradient>
                          </defs>
                          <CartesianGrid
                            strokeDasharray="3 3"
                            vertical={false}
                            stroke="#ffffff05"
                          />
                          <XAxis
                            dataKey="name"
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#6b7280', fontSize: 12 }}
                          />
                          <YAxis
                            axisLine={false}
                            tickLine={false}
                            tick={{ fill: '#6b7280', fontSize: 12 }}
                            tickFormatter={(value: number) =>
                              `₹${value / 1000}k`
                            }
                          />
                          <Tooltip
                            contentStyle={{
                              backgroundColor: '#111827',
                              borderColor: '#374151',
                              color: '#fff',
                            }}
                            itemStyle={{ color: '#aa3bff' }}
                            formatter={(value) => [
                              formatMoney(Number(value ?? 0)),
                              'Revenue',
                            ]}
                          />
                          <Area
                            type="monotone"
                            dataKey="revenue"
                            stroke="#aa3bff"
                            strokeWidth={3}
                            fillOpacity={1}
                            fill="url(#colorRev)"
                          />
                        </AreaChart>
                      </ResponsiveContainer>
                    )}
                  </div>
                </div>

                <div className="bg-gray-900/50 backdrop-blur-xl p-8 rounded-3xl border border-white/5">
                  <h3 className="text-xl font-bold text-white mb-6">
                    Recent Purchases
                  </h3>
                  <div className="space-y-6">
                    {purchases.slice(0, 5).map((purchase) => (
                      <div
                        key={purchase.id}
                        className="flex items-center gap-4 group"
                      >
                        <div className="w-10 h-10 rounded-full bg-white/5 flex items-center justify-center text-primary group-hover:bg-primary/20 transition-colors shrink-0">
                          {(purchase.userEmail[0] ?? '?').toUpperCase()}
                        </div>
                        <div className="flex-1 min-w-0">
                          <p className="text-sm font-bold text-white truncate">
                            {purchase.userEmail}
                          </p>
                          <p className="text-[10px] text-gray-500 uppercase font-black">
                            {purchase.spinnerName}
                          </p>
                        </div>
                        <div className="text-right shrink-0">
                          <p className="text-sm font-bold text-white">
                            {formatMoney(purchase.amount)}
                          </p>
                          <p className="text-[10px] text-gray-500">
                            {new Date(purchase.timestamp).toLocaleTimeString(
                              [],
                              { hour: '2-digit', minute: '2-digit' },
                            )}
                          </p>
                        </div>
                      </div>
                    ))}
                    {purchases.length === 0 && (
                      <div className="text-center py-8 text-gray-600">
                        No recent activity
                      </div>
                    )}
                  </div>
                </div>
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
};

export default AdminDashboard;
