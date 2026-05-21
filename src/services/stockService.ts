export interface StockData {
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
}

async function fetchFromSina(symbol: string): Promise<StockData | null> {
  try {
    const url = `https://hq.sinajs.cn/list=${symbol}`;
    const response = await fetch(url, { timeout: 10000 });
    
    if (!response.ok) {
      return null;
    }
    
    const text = await response.text();
    const match = text.match(/var hq_str_\S+="([^"]+)"/);
    
    if (!match) {
      return null;
    }
    
    const data = match[1].split(',');
    if (data.length < 11) {
      return null;
    }
    
    const price = parseFloat(data[3]) || 0;
    if (price <= 0) {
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
      data: JSON.stringify(data)
    };
  } catch {
    return null;
  }
}

async function fetchFromEastMoney(symbol: string): Promise<StockData | null> {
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
      data: JSON.stringify(result)
    };
  } catch {
    return null;
  }
}

async function fetchFromYahooFinance(symbol: string): Promise<StockData | null> {
  try {
    const url = `https://query1.finance.yahoo.com/v8/finance/chart/${symbol}?region=US&lang=en-US&includePrePost=false&interval=1d&range=1d`;
    const response = await fetch(url, { 
      timeout: 15000,
      headers: {
        'User-Agent': 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/120.0.0.0 Safari/537.36',
        'Accept': 'application/json',
        'Origin': 'https://finance.yahoo.com'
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
    
    const price = indicators.close?.[0] || 0;
    const open = indicators.open?.[0] || 0;
    const high = indicators.high?.[0] || 0;
    const low = indicators.low?.[0] || 0;
    const volume = indicators.volume?.[0] || 0;
    
    if (price <= 0) {
      return null;
    }
    
    return {
      symbol: meta.symbol || symbol,
      name: meta.symbol || symbol,
      price: parseFloat(price.toString()),
      change: parseFloat((price - open).toString()),
      changePercent: parseFloat((((price - open) / open) * 100).toString()),
      open: parseFloat(open.toString()),
      high: parseFloat(high.toString()),
      low: parseFloat(low.toString()),
      volume: parseInt(volume.toString()),
      marketCap: '',
      peRatio: 0,
      dividendYield: 0,
      data: JSON.stringify(data)
    };
  } catch {
    return null;
  }
}

async function fetchFromAlphaVantage(symbol: string): Promise<StockData | null> {
  const apiKey = process.env.ALPHA_VANTAGE_API_KEY || 'demo';
  const url = `https://www.alphavantage.co/query?function=GLOBAL_QUOTE&symbol=${symbol}&apikey=${apiKey}`;
  
  try {
    const response = await fetch(url, { timeout: 15000 });
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    const quote = data['Global Quote'];
    
    if (!quote || quote['01. symbol'] === undefined) {
      return null;
    }
    
    const price = parseFloat(quote['05. price'] || '0');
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
      peRatio: parseFloat(quote['08. previous close'] || '0'),
      dividendYield: 0,
      data: JSON.stringify(quote)
    };
  } catch {
    return null;
  }
}

async function fetchFromTiingo(symbol: string): Promise<StockData | null> {
  const apiKey = process.env.TIINGO_API_KEY;
  if (!apiKey || apiKey === 'your-tiingo-api-key') {
    return null;
  }
  
  try {
    const url = `https://api.tiingo.com/tiingo/daily/${symbol}/prices?token=${apiKey}&limit=1`;
    const response = await fetch(url, { timeout: 15000 });
    
    if (!response.ok) {
      return null;
    }
    
    const data = await response.json();
    const result = data[0];
    
    if (!result) {
      return null;
    }
    
    const price = result.close || 0;
    if (price <= 0) {
      return null;
    }
    
    return {
      symbol: symbol,
      name: symbol,
      price: parseFloat(price.toString()),
      change: parseFloat((result.close - result.open).toString()),
      changePercent: parseFloat((((result.close - result.open) / result.open) * 100).toString()),
      open: parseFloat(result.open.toString()),
      high: parseFloat(result.high.toString()),
      low: parseFloat(result.low.toString()),
      volume: parseInt(result.volume.toString()),
      marketCap: '',
      peRatio: 0,
      dividendYield: 0,
      data: JSON.stringify(result)
    };
  } catch {
    return null;
  }
}

export async function fetchStockData(symbol: string): Promise<StockData> {
  const trimmedSymbol = symbol.trim();
  
  const sinaResult = await fetchFromSina(trimmedSymbol.toLowerCase());
  if (sinaResult) {
    return sinaResult;
  }
  
  const eastMoneyResult = await fetchFromEastMoney(trimmedSymbol.toLowerCase());
  if (eastMoneyResult) {
    return eastMoneyResult;
  }
  
  const upperSymbol = trimmedSymbol.toUpperCase();
  
  const yahooResult = await fetchFromYahooFinance(upperSymbol);
  if (yahooResult) {
    return yahooResult;
  }
  
  const alphaResult = await fetchFromAlphaVantage(upperSymbol);
  if (alphaResult) {
    return alphaResult;
  }
  
  const tiingoResult = await fetchFromTiingo(upperSymbol);
  if (tiingoResult) {
    return tiingoResult;
  }
  
  throw new Error(`无法获取股票代码 ${trimmedSymbol} 的实时数据。请确认股票代码是否正确，或稍后再试。\n\n常见股票代码示例：\n美股：AAPL、GOOGL、MSFT、TSLA、AMZN\nA股：sh600519（贵州茅台）、sz000858（五粮液）\n港股：hk00700（腾讯控股）`);
}