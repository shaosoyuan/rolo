import { useState, useEffect } from 'react';
import { BarChart3, Sparkles } from 'lucide-react';
import { StockInput } from '../components/StockInput';
import { StockCard } from '../components/StockCard';
import { AnalysisHistory } from '../components/AnalysisHistory';
import { getAnalyses } from '../services/supabaseService';
import type { StockData } from '../services/stockService';
import type { LLMResponse } from '../services/llmService';
import type { StockAnalysis } from '../services/supabaseService';

function App() {
  const [loading, setLoading] = useState(false);
  const [stockData, setStockData] = useState<StockData | null>(null);
  const [analysis, setAnalysis] = useState<LLMResponse | null>(null);
  const [analyses, setAnalyses] = useState<StockAnalysis[]>([]);
  const [error, setError] = useState('');

  useEffect(() => {
    loadAnalyses();
  }, []);

  const loadAnalyses = async () => {
    try {
      const data = await getAnalyses();
      setAnalyses(data);
    } catch {
      setAnalyses([]);
    }
  };

  const handleAnalyze = async (symbol: string) => {
    setLoading(true);
    setError('');
    setStockData(null);
    setAnalysis(null);

    try {
      const stockResponse = await fetch(`/api/stock?symbol=${encodeURIComponent(symbol)}`);
      const stockResult = await stockResponse.json();

      if (!stockResponse.ok || stockResult.error) {
        throw new Error(stockResult.error || '获取股票数据失败');
      }

      const stockDataResult: StockData = {
        symbol: stockResult.symbol,
        name: stockResult.name,
        price: stockResult.price,
        change: stockResult.change,
        changePercent: stockResult.changePercent,
        open: stockResult.open,
        high: stockResult.high,
        low: stockResult.low,
        volume: stockResult.volume,
        marketCap: stockResult.marketCap,
        peRatio: stockResult.peRatio,
        dividendYield: stockResult.dividendYield,
        data: stockResult.data
      };

      setStockData(stockDataResult);

      const analyzeResponse = await fetch('/api/analyze', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          symbol: stockDataResult.symbol,
          stockData: stockResult.data,
        }),
      });

      const analyzeResult = await analyzeResponse.json();

      if (!analyzeResponse.ok || analyzeResult.error) {
        throw new Error(analyzeResult.error || '分析失败');
      }

      setAnalysis(analyzeResult.analysis);

      await loadAnalyses();
    } catch (err) {
      setError(err instanceof Error ? err.message : '分析失败');
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="min-h-screen bg-gradient-to-br from-slate-100 via-blue-50 to-purple-50">
      <header className="bg-white/80 backdrop-blur-md shadow-sm sticky top-0 z-10">
        <div className="max-w-6xl mx-auto px-4 py-4">
          <div className="flex items-center gap-3">
            <div className="p-2 bg-gradient-to-r from-blue-600 to-purple-600 rounded-xl">
              <BarChart3 className="w-6 h-6 text-white" />
            </div>
            <div>
              <h1 className="text-xl font-bold text-gray-800">AI 股票分析面板</h1>
              <p className="text-sm text-gray-500">智能分析股票数据，助力投资决策</p>
            </div>
          </div>
        </div>
      </header>

      <main className="max-w-6xl mx-auto px-4 py-8">
        <section className="text-center mb-12">
          <div className="inline-flex items-center gap-2 px-4 py-2 bg-blue-100 text-blue-700 rounded-full mb-4">
            <Sparkles className="w-4 h-4" />
            <span className="text-sm font-medium">使用 AI 技术分析股票</span>
          </div>
          <h2 className="text-3xl font-bold text-gray-800 mb-4">输入股票代码开始分析</h2>
          <p className="text-gray-600 max-w-xl mx-auto">
            输入任意股票代码（如 AAPL、GOOGL、MSFT），系统将自动获取行情数据并使用 AI 进行深度分析
          </p>
        </section>

        <section className="mb-12">
          <StockInput onSubmit={handleAnalyze} loading={loading} />
        </section>

        {error && (
          <div className="mb-8 bg-red-50 border border-red-200 text-red-700 px-6 py-4 rounded-xl max-w-4xl mx-auto">
            <strong>错误:</strong> {error}
          </div>
        )}

        {stockData && analysis && (
          <section className="mb-12">
            <StockCard stockData={stockData} analysis={analysis} />
          </section>
        )}

        <section>
          <AnalysisHistory analyses={analyses} onSelect={handleAnalyze} />
        </section>
      </main>

      <footer className="bg-white/60 backdrop-blur-sm mt-12 py-6">
        <div className="max-w-6xl mx-auto px-4 text-center text-gray-500 text-sm">
          <p>AI 股票分析面板 - 仅供参考，不构成投资建议</p>
        </div>
      </footer>
    </div>
  );
}

export default App;
