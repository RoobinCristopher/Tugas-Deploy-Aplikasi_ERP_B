import React, { useMemo, useState, useRef } from 'react';
import { Transaction, AIAnalysisReport } from '../types';
import { calculateSummary, aggregateByMonth, aggregateByCategory, formatCurrency, generateSyntheticData, parseDocument } from '../services/dataService';
import { generateAnalysisReport } from '../services/geminiService';
import { BarChart, Bar, XAxis, YAxis, CartesianGrid, Tooltip, Legend, ResponsiveContainer, PieChart, Pie, Cell } from 'recharts';
import {  TrendingUp, TrendingDown, DollarSign, FileText, AlertTriangle, CheckCircle, BrainCircuit, RefreshCw, Upload, Download } from 'lucide-react';

const COLORS = ['#0088FE', '#00C49F', '#FFBB28', '#FF8042', '#8884d8', '#82ca9d'];

export const Dashboard: React.FC = () => {
  const [transactions, setTransactions] = useState<Transaction[]>(generateSyntheticData());
  const [analysis, setAnalysis] = useState<AIAnalysisReport | null>(null);
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [loadingError, setLoadingError] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const summary = useMemo(() => calculateSummary(transactions), [transactions]);
  const monthlyData = useMemo(() => aggregateByMonth(transactions), [transactions]);
  const categoryData = useMemo(() => aggregateByCategory(transactions).filter(c => c.type === 'Pengeluaran'), [transactions]);

  const handleGenerateData = () => {
    setTransactions(generateSyntheticData());
    setAnalysis(null);
  };

  const handleFileUpload = async (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    if (!file) return;

    try {
      const parsedTransactions = await parseDocument(file);
      setTransactions(parsedTransactions);
      setAnalysis(null); // Reset analysis as data changed
      setLoadingError(null);
    } catch (error) {
      console.error("Error parsing file:", error);
      setLoadingError("Gagal membaca file. Pastikan format Excel/CSV sesuai (Kolom: Tanggal, Kode, Jenis, Kategori, Deskripsi, Jumlah).");
    } finally {
      // Reset input so same file can be selected again if needed
      if (fileInputRef.current) {
        fileInputRef.current.value = '';
      }
    }
  };

  const handleRunAnalysis = async () => {
    setIsAnalyzing(true);
    setLoadingError(null);
    try {
      const result = await generateAnalysisReport(transactions, monthlyData, summary);
      setAnalysis(result);
    } catch (err) {
      setLoadingError("Gagal menghasilkan analisis AI. Pastikan API Key valid.");
    } finally {
      setIsAnalyzing(false);
    }
  };

  return (
    <div className="min-h-screen bg-gray-50 pb-10">
      {/* Header */}
      <header className="bg-white shadow-sm sticky top-0 z-20">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-4 flex justify-between items-center">
          <div className="flex items-center gap-2">
            <div className="bg-indigo-600 p-2 rounded-lg">
              <FileText className="text-white h-6 w-6" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-900">Modul Cash Management</h1>
              <p className="text-xs text-gray-500">Analisis Keuangan ERP</p>
            </div>
          </div>
          <div className="flex gap-2">
            <input 
              type="file" 
              ref={fileInputRef}
              onChange={handleFileUpload}
              className="hidden"
              accept=".csv, .xlsx, .xls"
            />
            <button 
              onClick={() => fileInputRef.current?.click()}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-white bg-indigo-600 rounded-md hover:bg-indigo-700 shadow-sm"
            >
              <Upload className="h-4 w-4" />
              Upload Dokumen
            </button>
            <button 
              onClick={handleGenerateData}
              className="flex items-center gap-2 px-4 py-2 text-sm font-medium text-gray-700 bg-white border border-gray-300 rounded-md hover:bg-gray-50"
            >
              <RefreshCw className="h-4 w-4" />
              Reset Data
            </button>
          </div>
        </div>
      </header>

      <main className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-6">
        
        {/* KPI Cards */}
        <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Penerimaan</p>
              <p className="text-2xl font-bold text-green-600 mt-1">{formatCurrency(summary.totalIncome)}</p>
            </div>
            <div className="bg-green-50 p-3 rounded-full">
              <TrendingUp className="h-6 w-6 text-green-600" />
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Total Pengeluaran</p>
              <p className="text-2xl font-bold text-red-600 mt-1">{formatCurrency(summary.totalExpense)}</p>
            </div>
            <div className="bg-red-50 p-3 rounded-full">
              <TrendingDown className="h-6 w-6 text-red-600" />
            </div>
          </div>
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100 flex items-center justify-between">
            <div>
              <p className="text-sm font-medium text-gray-500">Saldo Akhir Kas</p>
              <p className={`text-2xl font-bold mt-1 ${summary.endingBalance >= 0 ? 'text-indigo-600' : 'text-red-600'}`}>
                {formatCurrency(summary.endingBalance)}
              </p>
            </div>
            <div className="bg-indigo-50 p-3 rounded-full">
              <DollarSign className="h-6 w-6 text-indigo-600" />
            </div>
          </div>
        </div>

        {/* Charts Section */}
        <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
          {/* Monthly Trend Chart */}
          <div className="lg:col-span-2 bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Arus Kas Bulanan</h3>
            <div className="h-80 w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={monthlyData} margin={{ top: 20, right: 30, left: 20, bottom: 5 }}>
                  <CartesianGrid strokeDasharray="3 3" vertical={false} stroke="#e5e7eb" />
                  <XAxis dataKey="month" axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} dy={10} />
                  <YAxis axisLine={false} tickLine={false} tick={{fill: '#6b7280', fontSize: 12}} tickFormatter={(value) => `${value / 1000000}M`} />
                  <Tooltip 
                    formatter={(value: number) => formatCurrency(value)}
                    contentStyle={{ borderRadius: '8px', border: 'none', boxShadow: '0 4px 6px -1px rgba(0, 0, 0, 0.1)' }}
                  />
                  <Legend wrapperStyle={{ paddingTop: '20px' }} />
                  <Bar dataKey="income" name="Penerimaan" fill="#10b981" radius={[4, 4, 0, 0]} barSize={20} />
                  <Bar dataKey="expense" name="Pengeluaran" fill="#ef4444" radius={[4, 4, 0, 0]} barSize={20} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          </div>

          {/* Category Breakdown */}
          <div className="bg-white p-6 rounded-xl shadow-sm border border-gray-100">
            <h3 className="text-lg font-semibold text-gray-800 mb-4">Kategori Pengeluaran</h3>
            <div className="h-80 w-full flex flex-col items-center justify-center">
              <ResponsiveContainer width="100%" height="100%">
                <PieChart>
                  <Pie
                    data={categoryData}
                    cx="50%"
                    cy="50%"
                    innerRadius={60}
                    outerRadius={80}
                    paddingAngle={5}
                    dataKey="value"
                  >
                    {categoryData.map((entry, index) => (
                      <Cell key={`cell-${index}`} fill={COLORS[index % COLORS.length]} />
                    ))}
                  </Pie>
                  <Tooltip formatter={(value: number) => formatCurrency(value)} />
                  <Legend layout="horizontal" verticalAlign="bottom" align="center" wrapperStyle={{ fontSize: '12px' }} />
                </PieChart>
              </ResponsiveContainer>
            </div>
          </div>
        </div>

        {/* AI Analysis Section */}
        <div className="bg-gradient-to-br from-indigo-900 to-slate-900 rounded-xl shadow-lg overflow-hidden text-white">
          <div className="p-6 border-b border-indigo-700 flex justify-between items-center">
            <div className="flex items-center gap-3">
              <BrainCircuit className="h-8 w-8 text-indigo-300" />
              <div>
                <h2 className="text-xl font-bold">Analisis Cerdas ERP</h2>
                <p className="text-indigo-200 text-sm">Powered by Gemini AI</p>
              </div>
            </div>
            <button
              onClick={handleRunAnalysis}
              disabled={isAnalyzing}
              className={`px-6 py-2.5 rounded-lg font-medium transition-all flex items-center gap-2 ${
                isAnalyzing 
                  ? 'bg-indigo-700 text-indigo-300 cursor-not-allowed' 
                  : 'bg-indigo-500 hover:bg-indigo-400 text-white shadow-lg shadow-indigo-500/30'
              }`}
            >
              {isAnalyzing ? (
                <>
                  <RefreshCw className="h-4 w-4 animate-spin" /> Menganalisis...
                </>
              ) : (
                <>
                  <BrainCircuit className="h-4 w-4" /> Jalankan Analisis
                </>
              )}
            </button>
          </div>

          {loadingError && (
             <div className="p-6 bg-red-900/50 text-red-200 text-sm">
                {loadingError}
             </div>
          )}

          {!analysis && !isAnalyzing && !loadingError && (
             <div className="p-12 text-center text-indigo-300">
                <p className="text-lg">Klik "Jalankan Analisis" untuk mendapatkan wawasan mendalam, peringatan risiko, dan rekomendasi efisiensi dari data keuangan Anda.</p>
             </div>
          )}

          {analysis && (
            <div className="p-6 md:p-8 grid grid-cols-1 md:grid-cols-2 gap-8">
              <div className="space-y-6">
                <div>
                  <h4 className="text-indigo-300 font-semibold mb-2 flex items-center gap-2">
                    <TrendingUp className="h-4 w-4" /> Analisis Tren & Pola
                  </h4>
                  <p className="text-gray-100 leading-relaxed text-sm bg-indigo-800/30 p-4 rounded-lg border border-indigo-700/50">
                    {analysis.trendAnalysis}
                  </p>
                </div>

                <div>
                  <h4 className="text-indigo-300 font-semibold mb-2 flex items-center gap-2">
                    <AlertTriangle className="h-4 w-4" /> Bulan Pengeluaran Tertinggi
                  </h4>
                  <div className="text-gray-100 text-sm bg-indigo-800/30 p-4 rounded-lg border border-indigo-700/50">
                     {analysis.highestExpenseMonth}
                  </div>
                </div>
                
                <div>
                   <h4 className="text-indigo-300 font-semibold mb-2 flex items-center gap-2">
                    <CheckCircle className="h-4 w-4" /> Kesimpulan Umum
                  </h4>
                   <div className="inline-block px-3 py-1 bg-green-500/20 text-green-300 border border-green-500/30 rounded-full text-sm font-medium">
                      {analysis.overallConclusion}
                   </div>
                </div>
              </div>

              <div className="space-y-6">
                 <div>
                  <h4 className="text-indigo-300 font-semibold mb-2 flex items-center gap-2">
                    <TrendingDown className="h-4 w-4" /> Rekomendasi Efisiensi
                  </h4>
                  <ul className="space-y-3">
                    {analysis.efficiencySuggestions.map((suggestion, idx) => (
                      <li key={idx} className="flex gap-3 text-sm text-gray-200 bg-indigo-800/30 p-3 rounded-lg border border-indigo-700/50">
                        <span className="flex-shrink-0 w-6 h-6 rounded-full bg-indigo-500 flex items-center justify-center text-xs font-bold">{idx + 1}</span>
                        {suggestion}
                      </li>
                    ))}
                  </ul>
                </div>

                {analysis.alerts.length > 0 && (
                  <div>
                    <h4 className="text-red-300 font-semibold mb-2 flex items-center gap-2">
                      <AlertTriangle className="h-4 w-4" /> Peringatan Dini
                    </h4>
                    <ul className="space-y-2">
                      {analysis.alerts.map((alert, idx) => (
                        <li key={idx} className="flex gap-2 text-sm text-red-100 bg-red-900/20 p-3 rounded-lg border border-red-500/30">
                           <AlertTriangle className="h-4 w-4 flex-shrink-0 mt-0.5" />
                           {alert}
                        </li>
                      ))}
                    </ul>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* Transaction Table */}
        <div className="bg-white rounded-xl shadow-sm border border-gray-100 overflow-hidden">
          <div className="px-6 py-4 border-b border-gray-100 flex justify-between items-center">
            <h3 className="text-lg font-semibold text-gray-800">Daftar Transaksi</h3>
            <span className="text-xs text-gray-400">Menampilkan 50 transaksi terakhir</span>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-gray-200">
              <thead className="bg-gray-50">
                <tr>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Tanggal</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kode</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Kategori</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Deskripsi</th>
                  <th className="px-6 py-3 text-right text-xs font-medium text-gray-500 uppercase tracking-wider">Jumlah</th>
                  <th className="px-6 py-3 text-left text-xs font-medium text-gray-500 uppercase tracking-wider">Metode</th>
                </tr>
              </thead>
              <tbody className="bg-white divide-y divide-gray-200">
                {transactions.map((trx) => (
                  <tr key={trx.id} className="hover:bg-gray-50">
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{trx.date}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm font-medium text-gray-900">{trx.code}</td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">
                      <span className={`px-2 inline-flex text-xs leading-5 font-semibold rounded-full ${trx.type === 'Penerimaan' ? 'bg-green-100 text-green-800' : 'bg-red-100 text-red-800'}`}>
                        {trx.category}
                      </span>
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500 truncate max-w-xs" title={trx.description}>{trx.description}</td>
                    <td className={`px-6 py-4 whitespace-nowrap text-sm text-right font-medium ${trx.type === 'Penerimaan' ? 'text-green-600' : 'text-red-600'}`}>
                      {trx.type === 'Pengeluaran' ? '-' : '+'} {formatCurrency(trx.amount)}
                    </td>
                    <td className="px-6 py-4 whitespace-nowrap text-sm text-gray-500">{trx.paymentMethod}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      </main>
    </div>
  );
};