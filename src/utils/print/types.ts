/**
 * bdmind Print Engine — Merkezi Tip Tanımları
 * Tüm yazdırma/PDF/önizleme modülleri bu tipleri kullanır.
 */

/** Desteklenen kağıt boyutları */
export type PaperSize = 'A4' | 'Letter' | 'Legal' | 'Extreme_Yatay' | 'Extreme_Dikey';

/** PDF kalitesi — html2canvas scale değerini belirler */
export type PdfQuality = 'standard' | 'high' | 'print';

/** Kağıt kenar boşlukları */
export interface PaperMargins {
  top: string;
  bottom: string;
  left?: string;
  right?: string;
}

/** Yazdırma seçenekleri — tüm print ve PDF metodlarında kullanılır */
export interface PrintOptions {
  action?: 'print' | 'download';
  selectedPages?: number[];
  grayscale?: boolean;
  worksheetData?: Record<string, unknown>[];
  compact?: boolean;
  columnsPerPage?: 1 | 2;
  fontSize?: 10 | 11 | 12;
  paperSize?: PaperSize;
  /** html2canvas capture modu: true = her sayfayı canvas olarak yakala (varsayılan: true) */
  useCapture?: boolean;
  /** PDF kalitesi */
  quality?: PdfQuality;
  /** İlerleme callback'i (0-100 arasında yüzde) */
  onProgress?: (percent: number, message: string) => void;
  /** Tema renklerini PDF'de koru (varsayılan: false - siyah-beyaz) */
  preserveTheme?: boolean;
  /** Yazdırma/PDF alt bilgisinde sayfa numarası (varsayılan: açık) */
  showPageNumbers?: boolean;
  /** PDF alt bilgisinin solunda görünecek marka/materyal notu */
  footerNote?: string;
  /** PDF yer imleri (outline) üret (varsayılan: açık) */
  bookmarks?: boolean;
}

/** Kağıt fiziksel boyutları (mm cinsinden CSS değerleri) */
export interface PaperDimensions {
  width: string;
  height: string;
}

/** Merkezi yazdırma motoru çalışma modu */
export type PrintEngineMode = 'auto' | 'native-print' | 'isolated-iframe' | 'raster-pdf' | 'vector-pdf';

/** Modüle göre özelleştirilebilir yazdırma profili */
export interface PrintProfile {
  /** Profil adı (ör. 'worksheet', 'exam', 'fascicle', 'studio') */
  id: string;
  /** Kullanılacak alt motor */
  engine: PrintEngineMode;
  /** Kağıt boyutu */
  paperSize: PaperSize;
  /** PDF kalitesi */
  quality: PdfQuality;
  /** Siyah-beyaz (mürekkep tasarrufu) modu */
  grayscale?: boolean;
  /** Gerçek Eko-Baskı (arka plan dolgularını sıfırla, çerçeve/metin #000000) */
  ecoMode?: boolean;
  /** Arkalı-önlü (duplex) cilt payı (mm) */
  duplexGutterMm?: number;
  /** Tek sayfa A4 sığdırma modu (iç boşlukları sıkılaştırır) */
  fitToSinglePage?: boolean;
  /** Kenar boşluğu (mm) */
  marginMm?: number;
  /** Sayfa numarası gösterimi */
  showPageNumbers?: boolean;
  /** Alt bilgi marka/materyal notu */
  footerNote?: string;
  /** PDF yer imleri (outline) */
  bookmarks?: boolean;
  /** Yakalama öncesi özelleştirilebilir kanca */
  beforeCapture?: (selector: string) => Promise<void> | void;
  /** Vektör PDF üretici (engine: 'vector-pdf' iken çağrılır) */
  vectorRenderer?: () => Promise<Blob>;
  /** İşlem sonrası özelleştirilebilir kanca */
  afterComplete?: (result: Blob | null) => Promise<void> | void;
  /** İlerleme bildirimi */
  onProgress?: (percent: number, message: string) => void;
}

/** Tek merkezli yazdırma isteği */
export interface PrintRequest {
  /** Hedef DOM seçici (ör. '.worksheet-page') */
  selector: string;
  /** Materyal başlığı */
  title?: string;
  /** İşlem türü */
  action: 'print' | 'download';
  /** Sadece belirli sayfalar */
  selectedPages?: number[];
}
