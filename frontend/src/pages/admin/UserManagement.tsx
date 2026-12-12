import React, { useEffect, useMemo, useState } from 'react';
import { Calendar, Download, PieChart, Search, Trophy } from 'lucide-react';
import * as XLSX from 'xlsx';
import { useSpinners } from '../../context/useSpinners';
import type { Purchase } from '../../context/spinnerTypes';
import { Sidebar } from '../../components/layout/Sidebar';
import { Navbar } from '../../components/layout/Navbar';
import { getThrownErrorMessage } from '../../components/auth/authErrors';
import { getColorHex } from '../../utils/colorHex';

const formatMoney = (amount: number): string =>
  `₹${amount.toLocaleString('en-IN', {
    minimumFractionDigits: 0,
    maximumFractionDigits: 2,
  })}`;

interface PurchaseGroup {
  key: string;
  userId: number;
  userEmail: string;
  spinnerId: number;
  spinnerName: string;
  totalAmount: number;
  selections: Purchase[];
  isWin: boolean;
  timestamp: string;
}

export const UserManagement: React.FC = () => {
  const { purchases, spinners, fetchAdminSpinners, fetchPurchases } =
    useSpinners();
  const [searchTerm, setSearchTerm] = useState('');
  const [isLoading, setIsLoading] = useState(true);
  const [loadError, setLoadError] = useState('');

  useEffect(() => {
    let cancelled = false;
    const load = async () => {
      try {
        await Promise.all([fetchAdminSpinners(), fetchPurchases()]);
      } catch (error) {
        if (!cancelled) {
          setLoadError(
            getThrownErrorMessage(error, 'Failed to load purchase data.'),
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
  }, [fetchAdminSpinners, fetchPurchases]);

  const filteredPurchases = useMemo(() => {
    const term = searchTerm.trim().toLowerCase();
    if (!term) return purchases;
    return purchases.filter((purchase) =>
      purchase.userEmail.toLowerCase().includes(term),
    );
  }, [purchases, searchTerm]);

  const groupedPurchases = useMemo<PurchaseGroup[]>(() => {
    const groups = new Map<string, PurchaseGroup>();
    filteredPurchases.forEach((purchase) => {
      const key =
        purchase.spinGroupId ?? `${purchase.userId}-${purchase.id}`;
      const existing = groups.get(key);
      if (existing) {
        existing.selections.push(purchase);
        existing.totalAmount += purchase.amount;
        existing.isWin = existing.isWin || purchase.isWinningResult;
      } else {
        groups.set(key, {
          key,
          userId: purchase.userId,
          userEmail: purchase.userEmail,
          spinnerId: purchase.spinnerId,
          spinnerName: purchase.spinnerName,
          totalAmount: purchase.amount,
          selections: [purchase],
          isWin: purchase.isWinningResult,
          timestamp: purchase.timestamp,
        });
      }
    });
    return [...groups.values()];
  }, [filteredPurchases]);

  const exportReport = () => {
    const dataToExport = purchases.map((purchase) => ({
      User: purchase.userEmail,
      UserId: purchase.userId,
      Spinner: purchase.spinnerName,
      SelectedColor: purchase.selectedColorName,
      Amount: purchase.amount,
      WinningColor: purchase.winningColorName,
      Result: purchase.isWinningResult ? 'Won' : 'Lost',
      Date: purchase.timestamp,
    }));
    const worksheet = XLSX.utils.json_to_sheet(dataToExport);
    const workbook = XLSX.utils.book_new();
    XLSX.utils.book_append_sheet(workbook, worksheet, 'Purchases');
    XLSX.writeFile(workbook, 'purchase_report.xlsx');
  };

  if (isLoading) {
    return (
      <div className="min-h-screen bg-[#0b0c10] flex text-foreground">
        <Sidebar />
        <main className="flex-1 ml-64 min-h-screen">
          <Navbar />
          <div className="p-8 text-gray-500">Loading purchase data…</div>
        </main>
      </div>
    );
  }

  return (
    <div className="min-h-screen bg-[#0b0c10] flex text-foreground">
      <Sidebar />
      <main className="flex-1 ml-64 min-h-screen">
        <Navbar />

        <div className="p-8 space-y-8 animate-in fade-in slide-in-from-bottom-4 duration-700">
          <div className="flex justify-between items-end">
            <div>
              <h2 className="text-3xl font-bold text-white tracking-tight">
                Spin Purchase Analytics
              </h2>
              <p className="text-gray-500 mt-1">
                Detailed breakdown of spinner purchases and user selections.
              </p>
            </div>
            <button
              type="button"
              onClick={exportReport}
              className="flex items-center gap-2 bg-white/5 border border-white/10 px-4 py-2 rounded-xl text-sm text-gray-400 hover:text-white transition-all"
            >
              <Download className="w-4 h-4" /> Export Report
            </button>
          </div>

          {loadError && (
            <div className="rounded-2xl border border-red-500/30 bg-red-500/10 px-5 py-4 text-red-400">
              {loadError}
            </div>
          )}

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-8">
            {spinners.map((spinner) => {
              const spinnerPurchases = purchases.filter(
                (purchase) => purchase.spinnerId === spinner.id,
              );
              const assignments = [...spinner.colorAssignments].sort(
                (a, b) => a.position - b.position,
              );

              return (
                <div
                  key={spinner.id}
                  className="bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white/5 overflow-hidden group hover:border-primary/20 transition-all flex flex-col"
                >
                  <div className="p-6 border-b border-white/5">
                    <div className="flex justify-between items-center mb-4">
                      <div className="p-2 rounded-lg bg-primary/10 text-primary">
                        <PieChart className="w-5 h-5" />
                      </div>
                      <span className="text-[10px] font-black text-gray-500 uppercase tracking-widest">
                        Analytics
                      </span>
                    </div>
                    <h3 className="text-xl font-bold text-white">
                      {spinner.spinnerName}
                    </h3>
                    <p className="text-gray-500 text-sm mt-1">
                      Total Purchases:{' '}
                      <span className="text-white font-bold">
                        {spinnerPurchases.length}
                      </span>
                    </p>
                  </div>

                  <div className="p-6 flex-1 space-y-6">
                    <div className="space-y-4">
                      <p className="text-[10px] text-gray-500 uppercase font-black tracking-widest">
                        Color-wise Distribution
                      </p>
                      <div className="space-y-3">
                        {assignments.map((assignment) => {
                          const count = spinnerPurchases.filter(
                            (purchase) =>
                              purchase.selectedColorId === assignment.colorId,
                          ).length;
                          const percentage =
                            spinnerPurchases.length > 0
                              ? (count / spinnerPurchases.length) * 100
                              : 0;

                          return (
                            <div key={assignment.id} className="space-y-1.5">
                              <div className="flex justify-between text-xs">
                                <div className="flex items-center gap-2">
                                  <div
                                    className="w-2 h-2 rounded-full"
                                    style={{
                                      backgroundColor: getColorHex(
                                        assignment.color,
                                      ),
                                    }}
                                  />
                                  <span className="text-gray-400">
                                    {assignment.color?.colorName ??
                                      `Segment ${assignment.position}`}
                                  </span>
                                </div>
                                <span className="text-white font-medium">
                                  {count} ({Math.round(percentage)}%)
                                </span>
                              </div>
                              <div className="h-1.5 w-full bg-white/5 rounded-full overflow-hidden">
                                <div
                                  className="h-full rounded-full transition-all duration-1000"
                                  style={{
                                    backgroundColor: getColorHex(
                                      assignment.color,
                                    ),
                                    width: `${percentage}%`,
                                  }}
                                />
                              </div>
                            </div>
                          );
                        })}
                        {assignments.length === 0 && (
                          <p className="text-xs text-gray-500 italic">
                            No segments configured.
                          </p>
                        )}
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {spinners.length === 0 && !loadError && (
            <div className="rounded-3xl border border-white/5 bg-gray-900/50 p-10 text-center text-gray-500">
              No spinners configured yet.
            </div>
          )}

          <div className="bg-gray-900/50 backdrop-blur-xl rounded-3xl border border-white/5 overflow-hidden">
            <div className="p-6 border-b border-white/5 flex flex-col md:flex-row md:items-center justify-between gap-4">
              <h3 className="text-xl font-bold text-white">
                All Purchase History
              </h3>
              <div className="bg-white/5 px-4 py-2 rounded-xl border border-white/10 flex items-center gap-3">
                <Search className="w-4 h-4 text-gray-500" />
                <input
                  type="text"
                  aria-label="Search user email"
                  placeholder="Search user email..."
                  value={searchTerm}
                  onChange={(e) => setSearchTerm(e.target.value)}
                  className="bg-transparent border-none outline-none text-sm text-white"
                />
              </div>
            </div>

            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-white/5 bg-white/20">
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">
                      User
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">
                      Spinner
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">
                      Amount
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">
                      Selected Colors
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">
                      Result
                    </th>
                    <th className="px-6 py-4 text-[10px] font-black text-gray-500 uppercase tracking-widest">
                      Date &amp; Time
                    </th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-white/5">
                  {groupedPurchases.map((group) => (
                    <tr key={group.key} className="hover:bg-white/5 transition-colors">
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-3">
                          <div className="w-8 h-8 rounded-lg bg-primary/20 flex items-center justify-center text-primary font-bold text-xs shrink-0">
                            {(group.userEmail[0] ?? '?').toUpperCase()}
                          </div>
                          <div>
                            <p className="text-sm font-bold text-white">
                              {group.userEmail}
                            </p>
                            <p className="text-[10px] text-gray-500">
                              ID: {group.userId}
                            </p>
                          </div>
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm text-gray-400">
                          {group.spinnerName}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <span className="text-sm font-bold text-white">
                          {formatMoney(group.totalAmount)}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex flex-wrap gap-2">
                          {group.selections.map((purchase) => (
                            <span
                              key={purchase.id}
                              className="inline-flex items-center gap-1.5 rounded-full bg-white/5 px-2 py-1 text-[11px] text-gray-300 border border-white/10"
                            >
                              <span
                                className="w-2.5 h-2.5 rounded-full"
                                style={{
                                  backgroundColor:
                                    purchase.selectedColorHex ?? '#9CA3AF',
                                }}
                              />
                              {purchase.selectedColorName}
                            </span>
                          ))}
                        </div>
                      </td>
                      <td className="px-6 py-4">
                        {group.isWin ? (
                          <span className="inline-flex items-center gap-1.5 rounded-lg bg-green-500/10 text-green-400 px-2 py-1 text-xs font-bold">
                            <Trophy className="w-3.5 h-3.5" /> Won
                          </span>
                        ) : (
                          <span className="text-xs text-gray-500">Lost</span>
                        )}
                        <span className="block text-[10px] text-gray-500 mt-1">
                          Winner: {group.selections[0]?.winningColorName || '—'}
                        </span>
                      </td>
                      <td className="px-6 py-4">
                        <div className="flex items-center gap-2 text-gray-500 text-sm">
                          <Calendar className="w-3.5 h-3.5" />
                          {new Date(group.timestamp).toLocaleString()}
                        </div>
                      </td>
                    </tr>
                  ))}
                  {groupedPurchases.length === 0 && (
                    <tr>
                      <td
                        colSpan={6}
                        className="px-6 py-12 text-center text-gray-600 italic"
                      >
                        No purchase records found.
                      </td>
                    </tr>
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      </main>
    </div>
  );
};

export default UserManagement;
