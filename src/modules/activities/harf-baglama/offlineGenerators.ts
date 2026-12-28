import { GeneratorOptions } from '../../../types';
import { ActivityType } from '../../../types/activity';
import { generateOfflineLETTER_CONNECT } from '../letter-connect/offlineGenerators';

export const generateOfflineHARF_BAGLAMA = async (options: GeneratorOptions) => {
  const cp = (options.customParams || {}) as Record<string, unknown>;
  const result = await generateOfflineLETTER_CONNECT({
    ...options,
    customParams: {
      letterPool: 'confusable',
      activityMode: 'pastel',
      ...cp,
    },
  });

  return {
    ...result,
    type: ActivityType.HARF_BAGLAMA,
    title: 'Harf Bağlama Etkinliği',
  };
};
