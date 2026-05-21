import { TrendingUp, TrendingDown, Minus, AlertTriangle, Shield, AlertCircle } from 'lucide-react';
import type { StockData } from '../services/stockService';
import type { LLMResponse } from '../services/llmService';

interface StockCardProps {
  stockData: StockData;
  analysis: LLMResponse;
}

export function StockCard({ stockData, analysis }: StockCardProps) {
  const isPositive = stockData.change >= 0;
  
  const getSentimentColor = (sentiment: string) => {
    switch (sentiment) {
      case 'Bullish': return 'text-green-600 bg-green-50';
      case 'Bearish': return 'text-red-600 bg-red-50';
      default: return 'text-gray-600 bg-gray-50';
    }
  };

  const getSentimentIcon = (sentiment: string) => {
    switch (sentiment) {
      case 'Bullish': return <TrendingUp className="w-4 h-4" />;
      case 'Bearish': return <TrendingDown className="w-4 h-4" />;
      default: return <Minus className="w-4 h-4" />;
    }
  };

  const getRiskColor = (risk: string) => {
    switch (risk) {
      case 'Low': return 'text-green-600 bg-green-50';
      case 'High': return 'text-red-600 bg-red-50';
      default: return 'text-yellow-600 bg-yellow-50';
    }
  };

  const getRiskIcon = (risk: string) => {
    switch (risk) {
      case 'Low': return <Shield className="w-4 h-4" />;
      case 'High': return <AlertTriangle className="w-4 h-4" />;
      default: return <AlertCircle className="w-4 h-4" />;
    }
  };

  return (
    <div className="bg-white rounded-2xl shadow-lg overflow-hidden max-w-4xl mx-auto">
      <div className="bg-gradient-to-r from-blue-600 to-purple-600 p-6">
        <div className="flex items-center justify-between">
          <div>
            <h2 className="text-2xl font-bold text-white">{stockData.symbol}</h2>
            <p className="text-blue-100">{stockData.name}</p>
          </div>
          <div className="text-right">
            <div className="text-4xl font-bold text-white">${stockData.price.toFixed(2)}</div>
            <div className={`flex items-center justify-end gap-1 text-sm ${isPositive ? 'text-green-300' : 'text-red-300'}`}>
              {isPositive ? <TrendingUp className="w-4 h-4" /> : <TrendingDown className="w-4 h-4" />}
              <span>{isPositive ? '+' : ''}{stockData.change.toFixed(2)}</span>
              <span>({isPositive ? '+' : ''}{stockData.changePercent.toFixed(2)}%)</span>
            </div>
          </div>
        </div>
      </div>
      
      <div className="p-6">
        <div className="grid grid-cols-2 md:grid-cols-4 gap-4 mb-6">
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="text-sm text-gray-500 mb-1">开盘价</div>
            <div className="text-lg font-semibold">${stockData.open.toFixed(2)}</div>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="text-sm text-gray-500 mb-1">最高价</div>
            <div className="text-lg font-semibold">${stockData.high.toFixed(2)}</div>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="text-sm text-gray-500 mb-1">最低价</div>
            <div className="text-lg font-semibold">${stockData.low.toFixed(2)}</div>
          </div>
          <div className="bg-gray-50 rounded-xl p-4">
            <div className="text-sm text-gray-500 mb-1">成交量</div>
            <div className="text-lg font-semibold">{stockData.volume.toLocaleString()}</div>
          </div>
        </div>

        <div className="flex gap-4 mb-6">
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${getSentimentColor(analysis.sentiment)}`}>
            {getSentimentIcon(analysis.sentiment)}
            <span className="font-medium capitalize">{analysis.sentiment}</span>
          </div>
          <div className={`flex items-center gap-2 px-4 py-2 rounded-full ${getRiskColor(analysis.risk_level)}`}>
            {getRiskIcon(analysis.risk_level)}
            <span className="font-medium capitalize">{analysis.risk_level} Risk</span>
          </div>
        </div>

        <div className="bg-gradient-to-r from-blue-50 to-purple-50 rounded-xl p-6">
          <h3 className="text-lg font-semibold text-gray-800 mb-3">AI 分析总结</h3>
          <p className="text-gray-600 leading-relaxed">{analysis.summary}</p>
        </div>
      </div>
    </div>
  );
}