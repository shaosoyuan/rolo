import type { NextApiRequest, NextApiResponse } from 'next';
import { analyzeStockData } from '../../services/llmService';
import { saveAnalysis } from '../../services/supabaseService';
import type { LLMResponse } from '../../services/llmService';

export default async function handler(
  req: NextApiRequest,
  res: NextApiResponse<{ analysis: LLMResponse } | { error: string }>
) {
  if (req.method !== 'POST') {
    return res.status(405).json({ error: 'Method not allowed' });
  }

  try {
    const { symbol, stockData } = req.body;
    
    console.log('Analyzing stock:', symbol);
    
    const analysis = await analyzeStockData(JSON.stringify(stockData));
    
    console.log('Analysis result:', analysis);
    
    await saveAnalysis({
      symbol,
      stock_data: stockData,
      analysis,
    });
    
    res.status(200).json({ analysis });
  } catch (error) {
    console.error('Analysis error:', error);
    res.status(500).json({ error: '分析失败' });
  }
}
