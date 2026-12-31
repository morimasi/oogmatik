import React from 'react';
import { VariationResultsView } from '../VariationResultsView';
import type { WorksheetData, SingleWorksheetData } from '../../types';

interface OCRVariationsProps {
  variationResults: { variations: WorksheetData; metadata?: { requestedCount: number; successfulCount: number; quality: 'medium' | 'low' | 'high'; warnings?: string[]; processingTimeMs: number } };
  onBack: () => void;
  onAddToWorksheet: (variation: SingleWorksheetData) => void;
}

export const OCRVariations = ({ variationResults, onBack, onAddToWorksheet }: OCRVariationsProps) => {
  return (
    <VariationResultsView
      variations={variationResults.variations}
      metadata={variationResults.metadata}
      onBack={onBack}
      onAddToWorksheet={onAddToWorksheet}
    />
  );
};
