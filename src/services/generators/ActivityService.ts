import { AppError } from '../../utils/AppError';
import { GeneratorOptions, ActivityType } from '../../types';
import { GeneratorMode, IActivityGenerator } from './core/types';
import { GenericActivityGenerator } from './core/GenericActivityGenerator';
import { ACTIVITY_GENERATOR_REGISTRY } from './registry';
import { applySinglePageBudget } from './singlePageBudget';
import { agentService } from '../agentService';
import * as aiGenerators from './index';
import * as offlineGenerators from '../offlineGenerators/index';
import mapDynamicIdToActivityType from '../../utils/dynamicIdMappings';


import { logInfo, logWarn } from '../../utils/logger.js';

// Stub functions for dynamic infographic generators
const generateInfographic = async (_type: ActivityType, _options: GeneratorOptions) => ({ title: 'İnfografik', instruction: 'Etkinliği tamamla' });
const generateOfflineInfographic = async (_type: ActivityType, _options: GeneratorOptions) => ({ title: 'Çevrimdışı İnfografik', instruction: 'Etkinliği tamamla' });
/**
 * Merkezi Aktivite Servisi (Facade / Factory)
 * Tüm aktivite üretim istekleri bu servis üzerinden geçer.
 * İstemci (UI), hangi jeneratörün (AI/Offline) kullanılacağını bilmek zorunda değildir.
 */
export class ActivityService {

    private static instance: ActivityService;
    private generators: Map<ActivityType, IActivityGenerator<unknown>>;
    private defaultMode: GeneratorMode = GeneratorMode.AI; // Varsayılan mod

    private constructor() {
        this.generators = new Map();
        this.defaultMode = GeneratorMode.AI;
        this.registerGenerators();
    }

    public static getInstance(): ActivityService {
        if (!ActivityService.instance) {
            ActivityService.instance = new ActivityService();
        }
        return ActivityService.instance;
    }

    /**
     * Tüm jeneratörleri registry'den alıp kaydeder.
     */
    private registerGenerators() {
        // Varsayılan mod: AI (Eğer varsa)
        const DEFAULT_MODE = GeneratorMode.AI;

        // 1. Manuel kayıtlı jeneratörleri (registry.ts) işle
        for (const [type, mapping] of Object.entries(ACTIVITY_GENERATOR_REGISTRY)) {
            const activityType = type as unknown as ActivityType;

            const generator = new GenericActivityGenerator(
                DEFAULT_MODE,
                mapping.ai,
                mapping.offline
            );

            this.generators.set(activityType, generator);
        }

        // 2. Dinamik kayıt: INFOGRAPHIC_ ile başlayan tüm tipleri otomatik işle
        Object.values(ActivityType).forEach((type) => {
            const activityType = type as unknown as ActivityType;
            if (activityType.startsWith('INFOGRAPHIC_') && !this.generators.has(activityType)) {

                const generator = new GenericActivityGenerator<unknown>(
                    DEFAULT_MODE,
                    async (options) => {
                        const count = options.worksheetCount || 1;
                        if (count > 1) {
                            const results = [];
                            for (let i = 0; i < count; i++) {
                                results.push(await generateInfographic(activityType, options));
                            }
                            return results;
                        }
                        return await generateInfographic(activityType, options);
                    },
                    async (options) => {
                        const count = options.worksheetCount || 1;
                        if (count > 1) {
                            const results = [];
                            for (let i = 0; i < count; i++) {

                                results.push(await generateOfflineInfographic(activityType, options));
                            }
                            return results;
                        }

                        return await generateOfflineInfographic(activityType, options);
                    }
                );
                this.generators.set(activityType, generator);
            }
        });

        // 3. Genel kayıt: Geriye kalan tüm ActivityType enum değerleri için otomatik akıllı fallback tanımla
        Object.values(ActivityType).forEach((type) => {
            const activityType = type as unknown as ActivityType;
            if (!this.generators.has(activityType)) {
                const generator = new GenericActivityGenerator<unknown>(
                    DEFAULT_MODE,
                    async (options) => {
                        return await aiGenerators.generateSmartFallbackAI(activityType, options);
                    },
                    async (options) => {
                        return await offlineGenerators.generateOfflineFallback(activityType, options);
                    }
                );
                this.generators.set(activityType, generator);
            }
        });
    }

    /**
     * Belirtilen aktivite türü için içerik üretir.
     */
    public async generate(type: ActivityType, options: GeneratorOptions, _mode?: GeneratorMode): Promise<unknown> {
        // [ALIas unknown as MAPPING] - Firestore'dan gelen dinamik ID'leri sistem enum değerlerine eşle
        let activeType = type;
        // 1) Dynamic ID mapping via centralized utility
        const dynamicMapped = mapDynamicIdToActivityType(type as unknown as string);
        if (dynamicMapped) {
            logInfo(`[ActivityService] Dynamic ID '${type}' mapped to ${dynamicMapped}`);
            activeType = dynamicMapped;
        }
        const ID_MAPPINGS: Record<string, ActivityType> = {
            'PZW4TWcMW7eB89z1M2EB': ActivityType.ES_ANLAMLI_KELIMELER,
            'L0L6Y9PrZNzsiJ2Ott7g': ActivityType.MATH_PUZZLE, // Meyveli Toplama
            'vY3R8kM9z1P2Q3R4S5T6': ActivityType.NUMBER_LOGIC_RIDDLES, // Gizemli Sayılar
            'ACT_1766403743393': ActivityType.NUMBER_LOGIC_RIDDLES, // Gizemli Sayılar (New ID)
            'k3R8kM9z1P2Q3R4S5T6a': ActivityType.BRAIN_TEASERS, // Kafayı Çalıştır
            'MfH9I6jyuvHJWTadIb91': ActivityType.NUMBER_SENSE, // Sayı Dedektifi
            'ücgwen_1769002912962': ActivityType.SHAPE_COUNTING, // Kaç Tane Üçgen Var
            'Msc0QEAM8Ax1bcIWJ33v': ActivityType.MAP_INSTRUCTION, // Map-based detective (new dynID)
        };

        if (ID_MAPPINGS[type as unknown as string]) {
            const mappedType = ID_MAPPINGS[type as unknown as string];
            logInfo(`[ActivityService] Mapping Firestore ID '${type}' to ${mappedType}`);
            activeType = mappedType;
        }

        // Önce jeneratörü ara
        let generator = this.generators.get(activeType);

        // Jeneratör bulunamadıysa, fallback mekanizmasını dene
        if (!generator) {
            logWarn(`No generator found for activity type: ${type}. Attempting fallback...`);

            // Bilinmeyen tipler için GenericActivityGenerator ile fallback dene
            const fallbackMode = _mode ?? this.defaultMode;
            const fallbackGenerator = new GenericActivityGenerator(
                fallbackMode,
                async () => {
                    throw new AppError(
                        `No AI generator implemented for activity type: ${type}. Please add it to the registry.`,
                        'NOT_FOUND',
                        404
                    );
                },
                async () => {
                    throw new AppError(
                        `No offline generator implemented for activity type: ${type}. Please add it to the registry.`,
                        'NOT_FOUND',
                        404
                    );
                }
            );

            generator = fallbackGenerator;
            logWarn(`Using fallback generator for activity type: ${type}`);
        }

        // Eğer spesifik bir mod parametresi gelmişse options'ı güncelle
        if (_mode) {
            options = {
                ...options,
                mode: _mode === GeneratorMode.AI ? 'ai' : 'fast',
            };
        }

        // Registry varsayılan ayarlarını (customParams dahil) kullanıcı ayarlarının altına derinlemesine birleştir
        const regDefaults = ACTIVITY_GENERATOR_REGISTRY[activeType]?.defaultOptions;
        if (regDefaults) {
            const defaultCustom =
                regDefaults.customParams && typeof regDefaults.customParams === 'object'
                    ? (regDefaults.customParams as Record<string, unknown>)
                    : {};
            const userCustom =
                options.customParams && typeof options.customParams === 'object'
                    ? (options.customParams as Record<string, unknown>)
                    : {};
            options = {
                ...regDefaults,
                ...options,
                mode: options.mode || regDefaults.mode || 'ai',
                customParams: { ...defaultCustom, ...userCustom },
            };
        }

        // studentContext mevcutsa ancak studentProfile eksikse otomatik türet
        const rawCtx = options.studentContext as Record<string, unknown> | undefined;
        if (rawCtx && !options.studentProfile) {
            options = {
                ...options,
                studentProfile: {
                    ageGroup: rawCtx.ageGroup,
                    learningDisabilityProfile: rawCtx.learningDisabilityProfile || rawCtx.diagnosis,
                    grade: rawCtx.grade,
                },
            } as unknown as GeneratorOptions;
        }

        // Jeneratörlerin doğru activityType üretmesi için options'a enjekte et
        (options as Record<string, unknown>).activityType = activeType;

        // A4 için varsayılan yoğunluğu uygula; kullanıcının açıkça belirttiği
        // soru sayısını koru. Jeneratör özel sayaçları da eşitlenir.
        options = applySinglePageBudget(
            activeType as unknown as string,
            options as unknown as Record<string, unknown>
        ) as unknown as GeneratorOptions;

        // [v6 OTOMATİK AJAN AKTİVASYONU]
        // Hem hızlı modda (fast/offline) hem AI modunda 13 Ordinaryüs ajanı aktif et ve koordine et.
        const activeMode = options.mode || 'ai';
        agentService.activateAllAgents();
        const agentCoordination = await agentService.coordinateAgents(
            `${activeType} (${activeMode === 'fast' ? 'Hızlı Mod' : 'AI Mod'} · ${String(options.difficulty || 'Orta')} · ${String(options.itemCount || '')} madde)`
        );

        const itemCount = options.itemCount || 10;

        let safeData: unknown[] = [];

        if (activeMode === 'ai' && itemCount > 10) {
            logInfo(`[ActivityService] Large batch detected (${itemCount}). Processing in PARALLEL sub-batches...`);
            const BATCH_SIZE = 5;
            const batches = Math.ceil(itemCount / BATCH_SIZE);

            // Create all batch promises for parallel execution
            const batchPromises = Array.from({ length: batches }, async (_, i) => {
                const subItemCount = Math.min(BATCH_SIZE, itemCount - (i * BATCH_SIZE));
                const subCustomParams =
                    options.customParams && typeof options.customParams === 'object'
                        ? { ...(options.customParams as Record<string, unknown>), itemCount: subItemCount }
                        : options.customParams;
                const subOptions = { ...options, itemCount: subItemCount, customParams: subCustomParams };

                logInfo(`[ActivityService] Batch ${i + 1}/${batches} starting (${subItemCount} items)...`);
                return await generator.generate(subOptions);
            });

            // Execute all batches in parallel (7-10x faster)
            const batchResults = await Promise.all(batchPromises);

            // Flatten results
            safeData = batchResults.flat().filter(Boolean);
        } else {
            // Normal üretim (tek seferde)
            const data = await generator.generate(options);
            safeData = Array.isArray(data) ? data : [data];
        }

        // Her üretilen çalışma kâğıdına ajan koordinasyon izini ve eksikse pedagogicalNote'u ekle
        safeData = safeData.map((entry) => {
            if (entry && typeof entry === 'object' && !Array.isArray(entry)) {
                const rec = entry as Record<string, unknown>;
                return {
                    ...rec,
                    agentCoordination: {
                        coordinated: agentCoordination.coordinated,
                        activeAgentCount: agentCoordination.activeAgentCount,
                        mode: activeMode,
                        summary: agentCoordination.summary,
                    },
                };
            }
            return entry;
        });

        // UI'ın beklediği ApiResponse formatında sarmala
        return {
            success: true,
            data: safeData,
            agentCoordination,
            timestamp: new Date().toISOString()
        };
    }
}

// Singleton export
export const activityService = ActivityService.getInstance();
