import { AppError } from './AppError.js';
import { logError } from './logger.js';
import { auth } from '../services/firebaseClient.js';

/**
 * API çağrıları için kimlik başlıkları.
 * Birincil kimlik: Firebase ID token (Authorization: Bearer) — sunucu Admin SDK ile doğrular.
 * x-user-id / x-user-role yalnızca geliştirme ortamındaki başlık yedeği içindir.
 * Kota kademesi istemciden gönderilmez; sunucu rolü kullanıcı belgesinden türetir.
 */
export const getAuthHeaders = async (
    userId: string,
    userRole: string
): Promise<Record<string, string>> => {
    const headers: Record<string, string> = {
        'x-user-id': userId,
        'x-user-role': userRole,
    };

    try {
        const currentUser = auth?.currentUser;
        if (currentUser) {
            const token = await currentUser.getIdToken();
            headers.Authorization = `Bearer ${token}`;
        }
    } catch (error: unknown) {
        logError('Kimlik token\'ı alınamadı', {
            error: error instanceof Error ? error.message : String(error),
        });
    }

    return headers;
};

/**
 * BDMIND - Güvenli Fetch İstemcisi
 * Sunucu tarafındaki 500/504 HTML hatalarını JSON parse hatasına dönüşmeden yakalar.
 * 
 * Muhendislik Direktoru Bora Demir: "Naked fetch" kullanımı yasaktır, her zaman safeFetch kullanılmalı.
 */
export async function safeFetch<T>(url: string, options?: RequestInit): Promise<T> {
  try {
    const response = await fetch(url, {
      ...options,
      headers: {
        'Content-Type': 'application/json',
        ...options?.headers,
      },
    });

    const contentType = response.headers.get('content-type');
    
    // Yanıt OK değilse
    if (!response.ok) {
      let errorMessage = `Sunucu Hatası (${response.status})`;
      
      if (contentType && contentType.includes('application/json')) {
        const errData = await response.json().catch(() => ({}));
        errorMessage = errData.error?.message || errData.message || errorMessage;
      } else {
        const textError = await response.text().catch(() => '');
        logError('API JSON dışı yanıt döndürdü', { 
          status: response.status, 
          url,
          text: textError.substring(0, 100) 
        });
        
        if (response.status === 504) errorMessage = 'Sunucu zaman aşımına uğradı. Lütfen tekrar deneyin.';
        else if (response.status === 500) errorMessage = 'Sunucu tarafında beklenmedik bir hata oluştu.';
      }
      
      throw new AppError(errorMessage, 'API_FETCH_ERROR', response.status);
    }

    // Yanıt JSON değilse (Beklenmeyen durum)
    if (!contentType || !contentType.includes('application/json')) {
      const preview = await response.text().catch(() => '');
      logError('Beklenmeyen içerik tipi', { url, contentType, preview: preview.substring(0, 50) });
      throw new AppError('Sunucudan geçersiz veri formatı alındı.', 'INVALID_FORMAT', 500);
    }

    return await response.json();
  } catch (error) {
    if (error instanceof AppError) throw error;
    
    logError('Ağ isteği başarısız oldu', { url, error });
    
    if (error instanceof SyntaxError) {
      throw new AppError('Sunucudan gelen veri işlenemedi (JSON Hatası).', 'PARSE_ERROR', 500);
    }
    
    throw error;
  }
}
