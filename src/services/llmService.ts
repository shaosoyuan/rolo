export interface LLMResponse {
  summary: string;
  sentiment: 'Bullish' | 'Neutral' | 'Bearish';
  risk_level: 'Low' | 'Medium' | 'High';
}

const getPrompt = (stockData: string): string => {
  return `
你是一位专业的股票分析师。请分析以下股票数据并返回严格的 JSON 格式结果：

股票数据：
${stockData}

分析要求：
1. 总结股票的当前表现和趋势
2. 判断市场情绪：Bullish（看涨）、Neutral（中性）或 Bearish（看跌）
3. 评估风险等级：Low（低风险）、Medium（中等风险）或 High（高风险）

返回格式要求：
必须返回严格的 JSON 格式，不包含任何额外文本，格式如下：
{"summary": "总结内容", "sentiment": "Bullish|Neutral|Bearish", "risk_level": "Low|Medium|High"}

注意：
- 不要添加任何解释性文字
- 不要使用 markdown 格式
- 确保 JSON 格式正确，使用双引号
- sentiment 必须是 Bullish、Neutral 或 Bearish 中的一个
- risk_level 必须是 Low、Medium 或 High 中的一个
`.trim();
};

const mockAnalysis: LLMResponse = {
  summary: '根据股票数据分析，该股票近期表现稳健。价格波动适中，成交量保持稳定。从技术面来看，当前处于合理估值区间，建议投资者密切关注后续走势。',
  sentiment: 'Neutral',
  risk_level: 'Medium'
};

export async function analyzeStockData(stockData: string): Promise<LLMResponse> {
  const aiProvider = process.env.AI_PROVIDER || 'mock';
  
  console.log('AI Provider:', aiProvider);
  
  switch (aiProvider) {
    case 'doubao':
      return await analyzeWithDoubao(stockData);
    case 'ernie':
      return await analyzeWithErnie(stockData);
    case 'openai':
      return await analyzeWithOpenAI(stockData);
    case 'mock':
    default:
      return mockAnalysis;
  }
}

async function analyzeWithOpenAI(stockData: string): Promise<LLMResponse> {
  const apiKey = process.env.OPENAI_API_KEY;
  if (!apiKey || apiKey === 'your-openai-api-key') {
    return mockAnalysis;
  }

  try {
    const response = await fetch('https://api.openai.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'gpt-3.5-turbo',
        messages: [
          { role: 'system', content: '你是一个专业的股票分析助手，只返回 JSON 格式的分析结果。' },
          { role: 'user', content: getPrompt(stockData) }
        ],
        temperature: 0.3,
        max_tokens: 500
      })
    });

    const data = await response.json();
    const responseText = data.choices?.[0]?.message?.content || '';
    
    console.log('OpenAI Response:', responseText);
    
    try {
      return JSON.parse(responseText);
    } catch (parseError) {
      console.error('OpenAI JSON parse error:', parseError);
      return mockAnalysis;
    }
  } catch (error) {
    console.error('OpenAI API error:', error);
    return mockAnalysis;
  }
}

async function analyzeWithDoubao(stockData: string): Promise<LLMResponse> {
  const apiKey = process.env.DOUBAO_API_KEY;
  if (!apiKey || apiKey === 'your-doubao-api-key') {
    console.log('Doubao API key not configured');
    return mockAnalysis;
  }

  try {
    const response = await fetch('https://api.doubao.com/v1/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${apiKey}`
      },
      body: JSON.stringify({
        model: 'Doubao',
        messages: [
          { role: 'system', content: '你是一个专业的股票分析助手，严格按照要求的 JSON 格式输出，不要添加任何额外文字。' },
          { role: 'user', content: getPrompt(stockData) }
        ],
        temperature: 0.7,
        max_tokens: 1024
      })
    });

    const data = await response.json();
    console.log('Doubao API Response:', JSON.stringify(data, null, 2));
    
    const responseText = data.result?.text || data.choices?.[0]?.message?.content || data.output || '';
    
    console.log('Doubao Response Text:', responseText);
    
    if (!responseText) {
      console.error('Doubao response is empty');
      return mockAnalysis;
    }
    
    try {
      const cleanedText = responseText.trim();
      const jsonMatch = cleanedText.match(/\{.*\}/s);
      if (jsonMatch) {
        return JSON.parse(jsonMatch[0]);
      }
      return JSON.parse(cleanedText);
    } catch (parseError) {
      console.error('Doubao JSON parse error:', parseError);
      console.error('Response that failed to parse:', responseText);
      return mockAnalysis;
    }
  } catch (error) {
    console.error('Doubao API error:', error);
    return mockAnalysis;
  }
}

async function analyzeWithErnie(stockData: string): Promise<LLMResponse> {
  const apiKey = process.env.ERNIE_API_KEY;
  const secretKey = process.env.ERNIE_SECRET_KEY;
  
  if (!apiKey || apiKey === 'your-ernie-api-key' || !secretKey || secretKey === 'your-ernie-secret-key') {
    return mockAnalysis;
  }

  try {
    const tokenResponse = await fetch('https://aip.baidubce.com/oauth/2.0/token', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({
        grant_type: 'client_credentials',
        client_id: apiKey,
        client_secret: secretKey
      })
    });
    
    const tokenData = await tokenResponse.json();
    const accessToken = tokenData.access_token;

    const response = await fetch('https://aip.baidubce.com/rpc/2.0/ai_custom/v1/wenxinworkshop/chat/completions', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'Authorization': `Bearer ${accessToken}`
      },
      body: JSON.stringify({
        messages: [
          { role: 'system', content: '你是一个专业的股票分析助手，只返回 JSON 格式的分析结果。' },
          { role: 'user', content: getPrompt(stockData) }
        ],
        temperature: 0.3
      })
    });

    const data = await response.json();
    const responseText = data.result || '';
    
    console.log('Ernie Response:', responseText);
    
    try {
      return JSON.parse(responseText);
    } catch (parseError) {
      console.error('Ernie JSON parse error:', parseError);
      return mockAnalysis;
    }
  } catch (error) {
    console.error('Ernie API error:', error);
    return mockAnalysis;
  }
}