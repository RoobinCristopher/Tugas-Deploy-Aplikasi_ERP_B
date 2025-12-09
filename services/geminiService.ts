import { GoogleGenAI, Type } from "@google/genai";
import { Transaction, MonthlySummary, FinancialSummary, AIAnalysisReport } from '../types';
import { formatCurrency } from './dataService';

export const generateAnalysisReport = async (
  transactions: Transaction[],
  monthlyData: MonthlySummary[],
  summary: FinancialSummary
): Promise<AIAnalysisReport> => {
  if (!process.env.API_KEY) {
    throw new Error("API Key is missing");
  }

  const ai = new GoogleGenAI({ apiKey: process.env.API_KEY });

  // Prepare data context for the prompt
  const dataContext = {
    summary,
    monthlyBreakdown: monthlyData,
    transactionCount: transactions.length,
    recentTransactions: transactions.slice(-5)
  };

  const systemInstruction = `
    Anda adalah Analis ERP Keuangan senior yang berspesialisasi dalam Manajemen Kas (Cash Management).
    Tugas Anda adalah menganalisis data keuangan yang diberikan dan menghasilkan laporan wawasan strategis.
    
    Gunakan gaya bahasa: Profesional, Korporat, Bahasa Indonesia Formal.
    Fokus pada: Efisiensi, Likuiditas, dan Stabilitas Arus Kas.
  `;

  const prompt = `
    Analisis data keuangan berikut dan berikan laporan terstruktur:
    ${JSON.stringify(dataContext, null, 2)}
    
    Berikan output JSON dengan skema berikut:
    1. trendAnalysis: Penjelasan naratif tentang pola arus kas (tren surplus/defisit).
    2. highestExpenseMonth: Identifikasi bulan dengan pengeluaran terbesar dan konteksnya.
    3. efficiencySuggestions: Daftar 3-5 saran konkret untuk efisiensi arus kas.
    4. alerts: Peringatan tentang potensi risiko (misal: arus kas negatif, rasio pengeluaran tinggi).
    5. overallConclusion: Kesimpulan singkat status keuangan (Stabil/Surplus/Defisit/Kritis).
  `;

  try {
    const response = await ai.models.generateContent({
      model: "gemini-2.5-flash",
      contents: prompt,
      config: {
        systemInstruction: systemInstruction,
        responseMimeType: "application/json",
        responseSchema: {
          type: Type.OBJECT,
          properties: {
            trendAnalysis: { type: Type.STRING },
            highestExpenseMonth: { type: Type.STRING },
            efficiencySuggestions: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            alerts: { 
              type: Type.ARRAY,
              items: { type: Type.STRING }
            },
            overallConclusion: { type: Type.STRING }
          },
          required: ["trendAnalysis", "highestExpenseMonth", "efficiencySuggestions", "alerts", "overallConclusion"]
        }
      }
    });

    if (response.text) {
      return JSON.parse(response.text) as AIAnalysisReport;
    }
    throw new Error("No response generated");
  } catch (error) {
    console.error("Gemini Analysis Error:", error);
    throw error;
  }
};