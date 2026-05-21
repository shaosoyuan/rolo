import type { NextApiRequest, NextApiResponse } from 'next';

interface StockResponse {
  symbol: string;
  name: string;
  price: number;
  change: number;
  changePercent: number;
  open: number;
  high: number;
  low: number;
  volume: number;
  marketCap: string;
  peRatio: number;
  dividendYield: number;
  data: string;
  source: string;
  error?: string;
}

export default async function handler(req: NextApiRequest, res: NextApiResponse<StockResponse | { error: string }>) {
  if (req.method !== 'GET') {
    return res.status(405).json({ error: '仅支持 GET 请求' });
  }

  const { symbol } = req.query;
  
  if (!symbol || typeof symbol !== 'string') {
    return res.status(400).json({ error: '请提供股票代码' });
  }

  const trimmedSymbol = symbol.trim();
  const lowerSymbol = trimmedSymbol.toLowerCase();

  // 优先尝试国内数据源（无需 VPN）
  console.log('Fetching stock data for:', trimmedSymbol);

  // 尝试新浪财经
  try {
    const sinaResult = await fetchFromSina(lowerSymbol);
    if (sinaResult) {
      console.log('Got data from Sina Finance');
      return res.status(200).json(sinaResult);
    }
  } catch (error) {
    console.error('Sina Finance 错误:', error);
  }

  // 尝试东方财富
  try {
    const eastMoneyResult = await fetchFromEastMoney(lowerSymbol);
    if (eastMoneyResult) {
      console.log('Got data from East Money');
      return res.status(200).json(eastMoneyResult);
    }
  } catch (error) {
    console.error('East Money 错误:', error);
  }

  // 尝试国际数据源
  const upperSymbol = trimmedSymbol.toUpperCase();

  // 尝试 Yahoo Finance
  try {
    const yahooResult = await fetchFromYahooFinance(upperSymbol);
    if (yahooResult) {
      console.log('Got data from Yahoo Finance');
      return res.status(200).json(yahooResult);
    }
  } catch (error) {
    console.error('Yahoo Finance 错误:', error);
  }

  // 尝试 Alpha Vantage
  try {
    const alphaResult = await fetchFromAlphaVantage(upperSymbol);
    if (alphaResult) {
      console.log('Got data from Alpha Vantage');
      return res.status(200).json(alphaResult);
    }
  } catch (error) {
    console.error('Alpha Vantage 错误:', error);
  }

  // 尝试 Finnhub
  try {
    const finnhubResult = await fetchFromFinnhub(upperSymbol);
    if (finnhubResult) {
      console.log('Got data from Finnhub');
      return res.status(200).json(finnhubResult);
    }
  } catch (error) {
    console.error('Finnhub 错误:', error);
  }

  return res.status(404).json({
    error: `无法获取股票代码 ${trimmedSymbol} 的实时数据。请确认股票代码是否正确。\n\n常见股票代码示例：\n美股：AAPL、GOOGL、MSFT、TSLA、AMZN\nA股：sh600519（贵州茅台）、sz000858（五粮液）\n港股：hk00700（腾讯控股）`
  });
}

async function fetchFromSina(symbol: string): Promise<StockResponse | null> {
  try {
    const url = `https://hq.sinajs.cn/list=${symbol}`;
    console.log('Trying Sina Finance:', url);
    
    const response = await fetch(url, { 
      timeout: 10000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': '*/*',
        'Accept-Language': 'zh-CN,zh;q=0.9,en;q=0.8',
        'Accept-Encoding': 'gzip, deflate, br',
        'Connection': 'keep-alive',
        'Referer': 'https://finance.sina.com.cn/'
      }
    });
    
    console.log('Sina response status:', response.status);
    
    if (!response.ok) {
      console.log('Sina response not ok, status:', response.status);
      return null;
    }
    
    const text = await response.text();
    console.log('Sina response text (first 300 chars):', text.substring(0, 300));
    
    const match = text.match(/var hq_str_\S+="([^"]+)"/);
    
    if (!match) {
      console.log('Sina response format not matched');
      return null;
    }
    
    const data = match[1].split(',');
    console.log('Sina data length:', data.length);
    
    if (data.length < 11) {
      console.log('Sina data too short');
      return null;
    }
    
    const price = parseFloat(data[3]) || 0;
    console.log('Sina price:', price);
    
    if (price <= 0) {
      console.log('Sina price is 0 or negative');
      return null;
    }
    
    return {
      symbol: symbol,
      name: data[0] || symbol,
      price: price,
      change: parseFloat(data[4]) || 0,
      changePercent: parseFloat(data[5]) || 0,
      open: parseFloat(data[1]) || 0,
      high: parseFloat(data[4]) || 0,
      low: parseFloat(data[5]) || 0,
      volume: parseInt(data[8]) || 0,
      marketCap: data[10] || '',
      peRatio: parseFloat(data[11]) || 0,
      dividendYield: 0,
      data: JSON.stringify(data),
      source: '新浪财经'
    };
  } catch (error: any) {
    console.error('Sina Finance fetch error:', error.message || error);
    return null;
  }
}

async function fetchFromEastMoney(symbol: string): Promise<StockResponse | null> {
  try {
    let secid = '';
    if (symbol.startsWith('sh')) {
      secid = `1.${symbol.slice(2)}`;
    } else if (symbol.startsWith('sz')) {
      secid = `0.${symbol.slice(2)}`;
    } else if (/^\d{6}$/.test(symbol)) {
      secid = `1.${symbol}`;
    } else {
      return null;
    }
    
    const url = `https://push2.eastmoney.com/api/qt/stock/get?secid=${secid}&fields=f57,f58,f116,f117,f118,f119,f120,f121,f127,f136,f161,f167`;
    const response = await fetch(url, { timeout: 10000 });
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    console.log('East Money response:', JSON.stringify(data).substring(0, 200));
    
    const result = data.data;
    
    if (!result) {
      return null;
    }
    
    const price = parseFloat(result.f116) || 0;
    if (price <= 0) {
      return null;
    }
    
    return {
      symbol: result.f57 || symbol,
      name: result.f58 || symbol,
      price: price,
      change: parseFloat(result.f117) || 0,
      changePercent: parseFloat(result.f118) || 0,
      open: parseFloat(result.f119) || 0,
      high: parseFloat(result.f120) || 0,
      low: parseFloat(result.f121) || 0,
      volume: parseInt(result.f127) || 0,
      marketCap: result.f136 || '',
      peRatio: parseFloat(result.f161) || 0,
      dividendYield: parseFloat(result.f167) || 0,
      data: JSON.stringify(result),
      source: '东方财富'
    };
  } catch (error) {
    console.error('East Money fetch error:', error);
    return null;
  }
}

async function fetchFromYahooFinance(symbol: string): Promise<StockResponse | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?region=US&lang=en-US&includePrePost=false&interval=1d&range=1d`;
    
    const response = await fetch(url, {
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Accept-Language': 'en-US,en;q=0.9',
        'Origin': 'https://finance.yahoo.com',
        'Referer': 'https://finance.yahoo.com/'
      }
    });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const meta = data.chart?.result?.[0]?.meta;
    const indicators = data.chart?.result?.[0]?.indicators?.quote?.[0];

    if (!meta || !indicators) {
      return null;
    }

    const price = indicators.close?.[0];
    const open = indicators.open?.[0];
    const high = indicators.high?.[0];
    const low = indicators.low?.[0];
    const volume = indicators.volume?.[0];

    if (!price || price <= 0) {
      return null;
    }

    return {
      symbol: meta.symbol || symbol,
      name: meta.shortName || meta.symbol || symbol,
      price: price,
      change: open ? price - open : 0,
      changePercent: open ? ((price - open) / open) * 100 : 0,
      open: open || 0,
      high: high || 0,
      low: low || 0,
      volume: volume || 0,
      marketCap: '',
      peRatio: 0,
      dividendYield: 0,
      data: JSON.stringify({ meta, indicators }),
      source: 'Yahoo Finance'
    };
  } catch (error) {
    console.error('Yahoo Finance fetch error:', error);
    return null;
  }
}

async function fetchFromAlphaVantage(symbol: string): Promise<StockResponse | null> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY || 'demo';
  const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${apiKey}`;

  try {
    const response = await fetch(url, { timeout: 15000 });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();
    const quote = data['Global Quote'];

    if (!quote || !quote['01. symbol'] || quote['05. price'] === undefined) {
      return null;
    }

    const price = parseFloat(quote['05. price']);
    if (price <= 0) {
      return null;
    }

    return {
      symbol: quote['01. symbol'],
      name: quote['01. symbol'],
      price: price,
      change: parseFloat(quote['09. change'] || '0'),
      changePercent: parseFloat((quote['10. change percent'] || '0').replace('%', '')),
      open: parseFloat(quote['02. open'] || '0'),
      high: parseFloat(quote['03. high'] || '0'),
      low: parseFloat(quote['04. low'] || '0'),
      volume: parseInt(quote['06. volume'] || '0'),
      marketCap: quote['07. latest trading day'] || '',
      peRatio: 0,
      dividendYield: 0,
      data: JSON.stringify(quote),
      source: 'Alpha Vantage'
    };
  } catch (error) {
    console.error('Alpha Vantage fetch error:', error);
    return null;
  }
}

async function fetchFromFinnhub(symbol: string): Promise<StockResponse | null> {
  const apiKey = process.env.FINNHUB_API_KEY;
  if (!apiKey || apiKey === 'your-finnhub-api-key') {
    return null;
  }

  const url = `https://finnhub.io/api/v1/quote?symbol=${symbol}&token=${apiKey}`;

  try {
    const response = await fetch(url, { timeout: 15000 });

    if (!response.ok) {
      return null;
    }

    const data = await response.json();

    if (!data.c || data.c <= 0) {
      return null;
    }

    const price = data.c;
    const open = data.o || data.c;
    const change = price - open;

    return {
      symbol: symbol,
      name: symbol,
      price: price,
      change: change,
      changePercent: open ? (change / open) * 100 : 0,
      open: open,
      high: data.h || 0,
      low: data.l || 0,
      volume: 0,
      marketCap: '',
      peRatio: 0,
      dividendYield: 0,
      data: JSON.stringify(data),
      source: 'Finnhub'
    };
  } catch (error) {
    console.error('Finnhub fetch error:', error);
    return null;
  }
}
