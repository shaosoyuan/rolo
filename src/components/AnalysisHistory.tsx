import { History, Clock } from 'lucide-react';
import type { StockAnalysis } from '../services/supabaseService';

interface AnalysisHistoryProps {
  analyses: StockAnalysis[];
  onSelect: (symbol: string) => void;
}

export function AnalysisHistory({ analyses, onSelect }: AnalysisHistoryProps) {
  if (analyses.length === 0) {
    return (
      <div className="bg-white rounded-2xl shadow-lg p-8 text-center max-w-4xl mx-auto">
        <History className="w-16 h-16 text-gray-300 mx-auto mb-4" />
        <h3 className="text-xl font-semibold text-gray-600 mb-2">暂无分析记录</h3>
        <p className="text-gray-400">输入股票代码开始分析，历史记录将保存在这里</p>
      </div>
    );
  }

  return (
    <div className="bg-white rounded-2xl shadow-lg p-6 max-w-4xl mx-auto">
      <div className="flex items-center gap-2 mb-6">
        <History className="w-6 h-6 text-blue-600" />
        <h3 className="text-xl font-semibold text-gray-800">分析历史</h3>
      </div>
      <div className="space-y-3">
        {analyses.map((analysis) => (
          <button
            key={analysis.id}
            onClick={() => onSelect(analysis.symbol)}
            className="w-full flex items-center justify-between p-4 bg-gray-50 hover:bg-blue-50 rounded-xl transition-colors text-left"
          >
            <div>
              <div className="font-semibold text-gray-800">{analysis.symbol}</div>
              <div className="text-sm text-gray-500">
                {analysis.analysis.sentiment} | {analysis.analysis.risk_level} Risk
              </div>
            </div>
            <div className="flex items-center gap-2 text-gray-400">
              <Clock className="w-4 h-4" />
              <span className="text-sm">
                {analysis.created_at ? new Date(analysis.created_at).toLocaleString() : ''}
              </span>
            </div>
          </button>
        ))}
      </div>
    </div>
  );
}