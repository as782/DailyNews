import { requestSixtyApi } from './client';

interface TextItemResponse {
  index: number;
  hitokoto?: string;
  duanzi?: string;
  kfc?: string;
  content?: string;
}

interface AnswerResponse {
  id: string;
  answer: string;
  answer_en?: string;
  index: number;
}

interface LuckResponse {
  luck_desc: string;
  luck_rank: number;
  luck_tip: string;
  luck_tip_index: number;
}

export interface EntertainmentText {
  index: number;
  content: string;
}

export interface AnswerData {
  id: string;
  answer: string;
  answerEn: string;
  index: number;
}

export interface LuckData {
  description: string;
  rank: number;
  tip: string;
  tipIndex: number;
}

function normalizeTextContent(data: TextItemResponse) {
  return data.hitokoto || data.duanzi || data.kfc || data.content || '';
}

export async function fetchHitokoto(): Promise<EntertainmentText> {
  const data = await requestSixtyApi<TextItemResponse>('/v2/hitokoto');
  return {
    index: data.index || 0,
    content: normalizeTextContent(data),
  };
}

export async function fetchDuanzi(): Promise<EntertainmentText> {
  const data = await requestSixtyApi<TextItemResponse>('/v2/duanzi');
  return {
    index: data.index || 0,
    content: normalizeTextContent(data),
  };
}

export async function fetchKfcCopy(): Promise<EntertainmentText> {
  const data = await requestSixtyApi<TextItemResponse>('/v2/kfc');
  return {
    index: data.index || 0,
    content: normalizeTextContent(data),
  };
}

export async function fetchDadJoke(): Promise<EntertainmentText> {
  const data = await requestSixtyApi<TextItemResponse>('/v2/dad-joke');
  return {
    index: data.index || 0,
    content: normalizeTextContent(data),
  };
}

export async function fetchAnswerBook(): Promise<AnswerData> {
  const data = await requestSixtyApi<AnswerResponse>('/v2/answer');
  return {
    id: data.id || '',
    answer: data.answer || '',
    answerEn: data.answer_en || '',
    index: data.index || 0,
  };
}

export async function fetchLuck(): Promise<LuckData> {
  const data = await requestSixtyApi<LuckResponse>('/v2/luck');
  return {
    description: data.luck_desc || '',
    rank: Number(data.luck_rank || 0),
    tip: data.luck_tip || '',
    tipIndex: Number(data.luck_tip_index || 0),
  };
}
