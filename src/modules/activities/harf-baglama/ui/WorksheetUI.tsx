import React from 'react';
import { LetterConnectSheet } from '../../letter-connect/ui/WorksheetUI';
import type { LetterConnectData } from '../../letter-connect/types';
import { HarfBaglamaData } from '../types';

interface HarfBaglamaSheetProps {
  data: HarfBaglamaData;
}

export const HarfBaglamaSheet: React.FC<HarfBaglamaSheetProps> = ({ data }) => {
  return <LetterConnectSheet data={{ ...(data as unknown as Record<string, unknown>), title: data?.title || 'Harf Bağlama Etkinliği' } as unknown as LetterConnectData & Record<string, unknown>} />;
};
