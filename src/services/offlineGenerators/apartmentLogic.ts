import { GeneratorOptions, ApartmentLogicData, ApartmentResident, ApartmentLogicPuzzleItem } from '../../types';
import { shuffle } from './helpers';

const BUILDING_NAMES = [
    'Martı Apartmanı', 'Güneş Konutları', 'Lale Sütunları', 'Papatya Rezidans',
    'Yıldız Apartmanı', 'Zümrüt Palas', 'Çınar Konakları', 'Deniz Apartmanı'
];

const NAMES_MALE = ['Ali', 'Can', 'Efe', 'Burak', 'Mert', 'Kaan', 'Arda', 'Ozan', 'Emre', 'Deniz'];
const NAMES_FEMALE = ['Zeynep', 'Ayşe', 'Elif', 'Selin', 'Duru', 'Ceren', 'Mira', 'Ece', 'Sera', 'Leyla'];

const PETS = ['Kedi', 'Köpek', 'Kuş', 'Balık', 'Tavşan', 'Hamster'];
const JOBS = ['Mimar', 'Doktor', 'Öğretmen', 'Ressam', 'Mühendis', 'Aşçı', 'Kaptan', 'Müzisyen'];
const COLORS = ['Kırmızı', 'Mavi', 'Yeşil', 'Sarı', 'Turuncu', 'Mor'];

export const generateOfflineApartmentLogicPuzzle = async (options: GeneratorOptions): Promise<ApartmentLogicData[]> => {
    const customParams = (options.customParams || {}) as Record<string, unknown>;
    const optsCustomSettings = (options.customSettings || {}) as Record<string, unknown>;
    const nested = (options.apartmentLogic || customParams.apartmentLogic || optsCustomSettings.apartmentLogic || {}) as Record<string, unknown>;
    const difficulty = String(customParams.difficulty ?? options.difficulty ?? 'Orta');
    const pick = <T,>(key: string, fallback: T): T => {
        const sources: Record<string, unknown>[] = [customParams, options as Record<string, unknown>, optsCustomSettings, nested];
        for (const src of sources) {
            const val = src[key];
            if (val !== undefined && val !== null && val !== '') return val as T;
        }
        return fallback;
    };

    const worksheetCount = Math.max(1, Number(pick('worksheetCount', 1)) || 1);
    const rawFloors = Number(pick('apartmentFloors', 0));
    const rawRooms = Number(pick('apartmentRoomsPerFloor', 0));
    const rawVarCount = Number(pick('variableCount', 0));
    const floors = Math.max(1, Math.min(6, rawFloors || (difficulty === 'Kolay' ? 2 : difficulty === 'Zor' ? 3 : 2)));
    const roomsPerFloor = Math.max(1, Math.min(4, rawRooms || (difficulty === 'Kolay' ? 2 : 3)));
    const varCount = Math.max(1, Math.min(4, rawVarCount || (difficulty === 'Kolay' ? 1 : difficulty === 'Zor' ? 3 : 2)));
    const negativeClues = pick<boolean>('negativeClues', true) !== false;
    const buildingTheme = String(pick('buildingTheme', 'modern')) as 'modern' | 'classic' | 'colorful' | 'vintage';
    const defaultPuzzleCount = floors * roomsPerFloor <= 4 ? 2 : 1;
    const puzzleCount = Math.max(1, Math.min(6, Number(pick('puzzleCount', defaultPuzzleCount)) || defaultPuzzleCount));
    const difficultyKey = difficulty.toLocaleLowerCase('tr-TR');
    const normalizedDifficulty = (['çok kolay', 'kolay', 'orta', 'zor'].includes(difficultyKey) ? difficultyKey : 'orta') as 'çok kolay' | 'kolay' | 'orta' | 'zor';

    const activities: ApartmentLogicData[] = [];

    for (let w = 0; w < worksheetCount; w++) {
        const puzzles: ApartmentLogicPuzzleItem[] = [];

        for (let p = 0; p < puzzleCount; p++) {
            const totalRooms = floors * roomsPerFloor;
            const shuffledMales = shuffle([...NAMES_MALE]);
            const shuffledFemales = shuffle([...NAMES_FEMALE]);
            const namesPool = shuffle([...shuffledMales.slice(0, Math.ceil(totalRooms / 2)), ...shuffledFemales.slice(0, Math.floor(totalRooms / 2))]);

            const petsPool = shuffle([...PETS]).slice(0, totalRooms);
            const jobsPool = shuffle([...JOBS]).slice(0, totalRooms);
            const colorsPool = shuffle([...COLORS]).slice(0, totalRooms);

            const varTypes = ['İsim'];
            if (varCount >= 2) varTypes.push('Evcil Hayvan');
            if (varCount >= 3) varTypes.push('Meslek');
            if (varCount >= 4) varTypes.push('Kapı Rengi');

            const residents: ApartmentResident[] = [];
            let rIdx = 0;

            for (let f = 1; f <= floors; f++) {
                for (let r = 1; r <= roomsPerFloor; r++) {
                    const vars: Record<string, string> = {
                        'İsim': namesPool[rIdx] || `Sakin ${rIdx + 1}`
                    };
                    if (varCount >= 2) vars['Evcil Hayvan'] = petsPool[rIdx];
                    if (varCount >= 3) vars['Meslek'] = jobsPool[rIdx];
                    if (varCount >= 4) vars['Kapı Rengi'] = colorsPool[rIdx];

                    residents.push({
                        id: `R_${f}_${r}`,
                        floor: f,
                        room: r,
                        variables: vars
                    });
                    rIdx++;
                }
            }

            const clues: string[] = [];
            const addClue = (text: string): void => {
                if (!clues.includes(text) && clues.length < 8) clues.push(text);
            };

            const r1 = residents[Math.floor(Math.random() * residents.length)];
            addClue(`${r1.variables['İsim']}, ${r1.floor}. katta oturmaktadır.`);

            if (roomsPerFloor > 1) {
                const r2 = residents.find(r => r.id !== r1.id) || residents[0];
                addClue(`${r2.variables['İsim']}, ${r2.room}. numaralı dairede oturmaktadır.`);
            }

            // Üst/alt kat ipuçları yalnızca anlamlıysa (çok katlı bina) eklenir.
            if (floors > 1) {
                const topFloorResident = residents.find(r => r.floor === floors);
                if (topFloorResident && topFloorResident.id !== r1.id) {
                    addClue(`${topFloorResident.variables['İsim']} en üst katta oturmaktadır.`);
                }
                if (floors > 2) {
                    const bottomFloorResident = residents.find(r => r.floor === 1);
                    if (bottomFloorResident && bottomFloorResident.id !== r1.id && bottomFloorResident.id !== topFloorResident?.id) {
                        addClue(`${bottomFloorResident.variables['İsim']} giriş katında (1. Kat) oturmaktadır.`);
                    }
                }
            }

            residents.forEach(res => {
                if (res.variables['Evcil Hayvan'] && Math.random() > 0.4) {
                    addClue(`${res.variables['İsim']} adlı sakinin evcil hayvanı ${res.variables['Evcil Hayvan']}'dır.`);
                }
                if (res.variables['Meslek'] && Math.random() > 0.5) {
                    addClue(`${res.variables['Meslek']} olan kişi ${res.floor}. katta oturmaktadır.`);
                }
                if (res.variables['Kapı Rengi'] && Math.random() > 0.5) {
                    addClue(`Kapısı ${res.variables['Kapı Rengi']} olan daire ${res.room}. numaralı dairedir.`);
                }
            });

            if (negativeClues && residents.length > 2 && floors > 1) {
                const negRes = residents[Math.floor(Math.random() * residents.length)];
                const otherFloor = negRes.floor === 1 ? 2 : 1;
                if (otherFloor <= floors) {
                    addClue(`${negRes.variables['İsim']}, ${otherFloor}. katta OTURMAMAKTADIR.`);
                }
            }

            puzzles.push({
                id: `puzzle_${p + 1}`,
                buildingName: BUILDING_NAMES[(w * puzzleCount + p) % BUILDING_NAMES.length],
                buildingTheme,
                floorsCount: floors,
                roomsPerFloor,
                variableTypes: varTypes,
                residents,
                clues: shuffle(clues)
            });
        }

        const firstPuzzle = puzzles[0];

        activities.push({
            id: 'apartment_' + Date.now() + '_' + w,
            activityType: 'APARTMENT_LOGIC_PUZZLE',
            title: `Nerede Oturuyor? (${floors} Kat - ${floors * roomsPerFloor} Daire)`,
            instruction: "İpuçlarını okuyarak binada oturan kişilerin isimlerini ve özelliklerini doğru dairelere yerleştirin.",
            content: {
                title: firstPuzzle.buildingName,
                variableTypes: firstPuzzle.variableTypes,
                residents: firstPuzzle.residents,
                clues: firstPuzzle.clues
            },
            puzzles,
            settings: {
                difficulty: normalizedDifficulty,
                apartmentFloors: floors,
                apartmentRoomsPerFloor: roomsPerFloor,
                variableCount: varCount,
                negativeClues,
                buildingTheme,
                puzzleCount
            },
            pedagogicalNote: 'Apartman mantığı; analitik çıkarım ve konumlandırma becerisini güçlendirir.'
        } as ApartmentLogicData);
    }

    return activities;
};
