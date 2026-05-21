import { createClient, type SupabaseClient } from '@supabase/supabase-js';
import type { StockData } from './stockService';
import type { LLMResponse } from './llmService';

const supabaseUrl = process.env.SUPABASE_URL || '';
const supabaseAnonKey = process.env.SUPABASE_ANON_KEY || '';

console.log('Supabase Configuration:', {
  url: supabaseUrl ? `${supabaseUrl.substring(0, 30)}...` : 'Not set',
  key: supabaseAnonKey ? `${supabaseAnonKey.substring(0, 20)}...` : 'Not set'
});

let supabase: SupabaseClient | null = null;

if (supabaseUrl && supabaseAnonKey && supabaseUrl !== 'your-supabase-url') {
  try {
    console.log('Creating Supabase client...');
    supabase = createClient(supabaseUrl, supabaseAnonKey);
    console.log('Supabase client created successfully');
  } catch (error) {
    console.error('Failed to create Supabase client:', error);
  }
} else {
  console.log('Supabase not configured, using memory storage');
}

export interface StockAnalysis {
  id?: string;
  symbol: string;
  stock_data: StockData;
  analysis: LLMResponse;
  created_at?: string;
}

const memoryStorage: StockAnalysis[] = [];

export async function saveAnalysis(analysis: Omit<StockAnalysis, 'id' | 'created_at'>): Promise<void> {
  console.log('Saving analysis...', { symbol: analysis.symbol, hasSupabase: !!supabase });

  if (supabase) {
    try {
      console.log('Inserting into Supabase...');
      const { data, error } = await supabase.from('stock_analyses').insert({
        symbol: analysis.symbol,
        stock_data: analysis.stock_data,
        analysis: analysis.analysis,
      });
      
      if (error) {
        console.error('Supabase insert error:', error);
        throw error;
      }
      
      console.log('Supabase insert successful:', data);
    } catch (error) {
      console.error('Error saving to Supabase:', error);
      console.log('Falling back to memory storage');
      memoryStorage.unshift({
        ...analysis,
        id: Date.now().toString(),
        created_at: new Date().toISOString(),
      });
    }
  } else {
    console.log('Using memory storage');
    memoryStorage.unshift({
      ...analysis,
      id: Date.now().toString(),
      created_at: new Date().toISOString(),
    });
    console.log('Saved to memory, current storage size:', memoryStorage.length);
  }
}

export async function getAnalyses(): Promise<StockAnalysis[]> {
  console.log('Getting analyses...', { hasSupabase: !!supabase });

  if (supabase) {
    try {
      const { data, error } = await supabase
        .from('stock_analyses')
        .select('*')
        .order('created_at', { ascending: false });
      
      if (error) {
        console.error('Supabase select error:', error);
        throw error;
      }
      
      console.log('Retrieved from Supabase:', data?.length, 'records');
      return data || [];
    } catch (error) {
      console.error('Error getting from Supabase:', error);
      return memoryStorage;
    }
  }
  
  console.log('Returning from memory storage:', memoryStorage.length, 'records');
  return memoryStorage;
}