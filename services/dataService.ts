import { Transaction, MonthlySummary, CategorySummary, FinancialSummary } from '../types';
import * as XLSX from 'xlsx';

export const generateSyntheticData = (): Transaction[] => {
  const categories = {
    Penerimaan: ['Penjualan', 'Investasi', 'Lain-lain'],
    Pengeluaran: ['Pembelian', 'Gaji', 'Operasional', 'Pemasaran', 'Sewa'],
  };
  
  const methods = ['Transfer Bank', 'Tunai', 'Kartu Kredit', 'E-Wallet'];
  
  const transactions: Transaction[] = [];
  const startDate = new Date();
  startDate.setMonth(startDate.getMonth() - 6); // Last 6 months

  for (let i = 0; i < 50; i++) {
    const isIncome = Math.random() > 0.6; // More expenses usually in operational data
    const type = isIncome ? 'Penerimaan' : 'Pengeluaran';
    const catList = categories[type];
    const category = catList[Math.floor(Math.random() * catList.length)];
    
    // Random date within last 6 months
    const date = new Date(startDate.getTime() + Math.random() * (new Date().getTime() - startDate.getTime()));
    
    // Amount variation
    let amount = 0;
    if (type === 'Penerimaan') {
      amount = Math.floor(Math.random() * 50000000) + 5000000; // 5m to 55m
    } else {
      amount = Math.floor(Math.random() * 20000000) + 500000; // 500k to 20.5m
    }

    transactions.push({
      id: `TRX-${Math.floor(Math.random() * 10000)}`,
      date: date.toISOString().split('T')[0],
      code: `CODE-${Math.random().toString(36).substring(7).toUpperCase()}`,
      type,
      category,
      description: `${type} untuk ${category} - Ref ${i + 1}`,
      amount,
      paymentMethod: methods[Math.floor(Math.random() * methods.length)],
    });
  }

  // Sort by date
  return transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime());
};

export const parseDocument = async (file: File): Promise<Transaction[]> => {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = (e) => {
      try {
        const data = e.target?.result;
        const workbook = XLSX.read(data, { type: 'array' });
        const firstSheetName = workbook.SheetNames[0];
        const worksheet = workbook.Sheets[firstSheetName];
        
        // Convert to JSON with headers
        const jsonData: any[] = XLSX.utils.sheet_to_json(worksheet);

        const transactions: Transaction[] = jsonData.map((row, index) => {
          // Normalize keys (case insensitive check or specific mapping)
          // Assumption: Columns match the prompt description vaguely
          const dateVal = row['Tanggal Transaksi'] || row['Tanggal'] || row['Date'];
          const codeVal = row['Kode Transaksi'] || row['Kode'] || row['Code'] || `IMP-${index}`;
          const typeVal = row['Jenis Transaksi'] || row['Jenis'] || row['Type'];
          const catVal = row['Kategori'] || row['Category'];
          const descVal = row['Deskripsi'] || row['Description'] || '-';
          const amountVal = row['Jumlah (Rp)'] || row['Jumlah'] || row['Amount'];
          const methodVal = row['Metode Pembayaran'] || row['Metode'] || row['Method'] || 'Lainnya';

          // Basic validation/sanitization
          let amount = 0;
          if (typeof amountVal === 'number') {
            amount = amountVal;
          } else if (typeof amountVal === 'string') {
            amount = parseFloat(amountVal.replace(/[^0-9.-]+/g,""));
          }

          // Handle Excel serial dates if necessary, or string dates
          let dateStr = new Date().toISOString().split('T')[0];
          if (dateVal) {
             if (typeof dateVal === 'number') {
               // Excel serial date
                const dateObj = new Date(Math.round((dateVal - 25569)*86400*1000));
                dateStr = dateObj.toISOString().split('T')[0];
             } else {
               // Try parsing string
               const dateObj = new Date(dateVal);
               if (!isNaN(dateObj.getTime())) {
                 dateStr = dateObj.toISOString().split('T')[0];
               }
             }
          }

          return {
            id: `UPL-${index}-${Math.floor(Math.random() * 1000)}`,
            date: dateStr,
            code: String(codeVal),
            type: String(typeVal).toLowerCase().includes('masuk') || String(typeVal).toLowerCase().includes('penerimaan') ? 'Penerimaan' : 'Pengeluaran',
            category: String(catVal || 'Umum'),
            description: String(descVal),
            amount: amount,
            paymentMethod: String(methodVal)
          };
        });

        // Sort by date
        resolve(transactions.sort((a, b) => new Date(a.date).getTime() - new Date(b.date).getTime()));

      } catch (error) {
        reject(error);
      }
    };

    reader.onerror = (error) => reject(error);
    reader.readAsArrayBuffer(file);
  });
};

export const calculateSummary = (transactions: Transaction[]): FinancialSummary => {
  let totalIncome = 0;
  let totalExpense = 0;

  transactions.forEach(t => {
    if (t.type === 'Penerimaan') totalIncome += t.amount;
    else totalExpense += t.amount;
  });

  return {
    totalIncome,
    totalExpense,
    endingBalance: totalIncome - totalExpense
  };
};

export const aggregateByMonth = (transactions: Transaction[]): MonthlySummary[] => {
  const map = new Map<string, MonthlySummary>();

  transactions.forEach(t => {
    const month = t.date.substring(0, 7); // YYYY-MM
    if (!map.has(month)) {
      map.set(month, { month, income: 0, expense: 0, balance: 0 });
    }
    const entry = map.get(month)!;
    if (t.type === 'Penerimaan') {
      entry.income += t.amount;
    } else {
      entry.expense += t.amount;
    }
    entry.balance = entry.income - entry.expense;
  });

  return Array.from(map.values()).sort((a, b) => a.month.localeCompare(b.month));
};

export const aggregateByCategory = (transactions: Transaction[]): CategorySummary[] => {
  const map = new Map<string, number>();
  
  transactions.forEach(t => {
    const key = `${t.type}-${t.category}`;
    map.set(key, (map.get(key) || 0) + t.amount);
  });

  return Array.from(map.entries()).map(([key, value]) => {
    const [type, name] = key.split('-');
    return { name, value, type: type as 'Penerimaan' | 'Pengeluaran' };
  });
};

export const formatCurrency = (amount: number) => {
  return new Intl.NumberFormat('id-ID', {
    style: 'currency',
    currency: 'IDR',
    minimumFractionDigits: 0,
    maximumFractionDigits: 0,
  }).format(amount);
};