/**
 * BDMIND - Worksheets Hook
 * Frontend synchronization with API using safeFetch for robustness
 */

import { useState, useEffect, useCallback } from 'react';
import { SavedWorksheet } from '../types.js';
import { AppError } from '../utils/AppError.js';
import { logError } from '../utils/logger.js';
import { safeFetch, getAuthHeaders } from '../utils/apiClient.js';

interface ApiResponse<T> {
    success: boolean;
    data: T;
    error?: { message: string; code: string };
    message?: string;
    timestamp?: string;
}

interface ApiState<T> {
    data: T | null;
    loading: boolean;
    error: { message: string; code: string } | null;
}

interface UseWorksheetsOptions {
    userId: string;
    userRole: 'admin' | 'teacher' | 'parent' | 'student';
    page?: number;
    pageSize?: number;
    categoryId?: string;
}

/**
 * Hook: Fetch user's worksheets with pagination
 */
export const useGetUserWorksheets = ({
    userId,
    userRole,
    page = 0,
    pageSize = 20,
    categoryId,
}: UseWorksheetsOptions) => {
    const [state, setState] = useState<ApiState<{ items: SavedWorksheet[]; count: number; page: number; pageSize: number }>>({
        data: null,
        loading: true,
        error: null,
    });

    useEffect(() => {
        const fetchWorksheets = async () => {
            try {
                setState(prev => ({ ...prev, loading: true, error: null }));

                const params = new URLSearchParams({
                    page: page.toString(),
                    pageSize: pageSize.toString(),
                    ...(categoryId && { categoryId }),
                });

                const result = await safeFetch<ApiResponse<{ items: SavedWorksheet[]; count: number; page: number; pageSize: number }>>(
                    `/api/worksheets?${params}`,
                    {
                        method: 'GET',
                        headers: await getAuthHeaders(userId, userRole),
                    }
                );

                setState({
                    data: result.data,
                    loading: false,
                    error: null,
                });
            } catch (error: unknown) {
                const errMessage = error instanceof AppError ? error.userMessage : (error instanceof Error ? error.message : 'Çalışma sayfaları yükleme başarısız');
                const errCode = error instanceof AppError ? error.code : 'FETCH_ERROR';
                logError(error instanceof Error ? error : String(error), { context: 'useGetUserWorksheets' });
                setState({
                    data: null,
                    loading: false,
                    error: {
                        message: errMessage,
                        code: errCode,
                    },
                });
            }
        };

        if (userId) {
            fetchWorksheets();
        }
    }, [userId, userRole, page, pageSize, categoryId]);

    return state;
};

/**
 * Hook: Fetch single worksheet by ID
 */
export const useGetWorksheet = (
    worksheetId: string,
    userId: string,
    userRole: string
) => {
    const [state, setState] = useState<ApiState<SavedWorksheet>>({
        data: null,
        loading: true,
        error: null,
    });

    useEffect(() => {
        const fetchWorksheet = async () => {
            try {
                setState(prev => ({ ...prev, loading: true, error: null }));

                const result = await safeFetch<ApiResponse<SavedWorksheet>>(`/api/worksheets?id=${worksheetId}`, {
                    method: 'GET',
                    headers: await getAuthHeaders(userId, userRole),
                });

                setState({
                    data: result.data || null,
                    loading: false,
                    error: null,
                });
            } catch (error: unknown) {
                const errMessage = error instanceof AppError ? error.userMessage : (error instanceof Error ? error.message : 'Çalışma sayfası yükleme başarısız');
                const errCode = error instanceof AppError ? error.code : 'FETCH_ERROR';
                logError(error instanceof Error ? error : String(error), { context: 'useGetWorksheet' });
                setState({
                    data: null,
                    loading: false,
                    error: {
                        message: errMessage,
                        code: errCode,
                    },
                });
            }
        };

        if (worksheetId && userId) {
            fetchWorksheet();
        }
    }, [worksheetId, userId, userRole]);

    return state;
};

/**
 * Hook: Create new worksheet
 */
export const useCreateWorksheet = (userId: string, userRole: string) => {
    const [state, setState] = useState<ApiState<SavedWorksheet>>({
        data: null,
        loading: false,
        error: null,
    });

    const createWorksheet = useCallback(
        async (worksheetData: Partial<SavedWorksheet>) => {
            try {
                setState({ data: null, loading: true, error: null });

                const result = await safeFetch<ApiResponse<SavedWorksheet>>('/api/worksheets', {
                    method: 'POST',
                    headers: await getAuthHeaders(userId, userRole),
                    body: JSON.stringify(worksheetData),
                });

                setState({
                    data: result.data || null,
                    loading: false,
                    error: null,
                });

                return result.data;
            } catch (error: unknown) {
                const errorMessage = error instanceof AppError ? error.userMessage : (error instanceof Error ? error.message : 'Çalışma sayfası oluşturma başarısız');
                const errorCode = error instanceof AppError ? error.code : 'CREATE_ERROR';
                logError(error instanceof Error ? error : String(error), { context: 'useCreateWorksheet' });
                const errorState = {
                    message: errorMessage,
                    code: errorCode,
                };
                setState({
                    data: null,
                    loading: false,
                    error: errorState,
                });
                throw error;
            }
        },
        [userId, userRole]
    );

    return { ...state, createWorksheet };
};

/**
 * Hook: Update worksheet
 */
export const useUpdateWorksheet = (userId: string, userRole: string) => {
    const [state, setState] = useState<ApiState<SavedWorksheet>>({
        data: null,
        loading: false,
        error: null,
    });

    const updateWorksheet = useCallback(
        async (worksheetId: string, updateData: Partial<SavedWorksheet>) => {
            try {
                setState({ data: null, loading: true, error: null });

                const result = await safeFetch<ApiResponse<SavedWorksheet>>(`/api/worksheets?id=${worksheetId}`, {
                    method: 'PUT',
                    headers: await getAuthHeaders(userId, userRole),
                    body: JSON.stringify(updateData),
                });

                setState({
                    data: result.data || null,
                    loading: false,
                    error: null,
                });

                return result.data;
            } catch (error: unknown) {
                const errorMessage = error instanceof AppError ? error.userMessage : (error instanceof Error ? error.message : 'Çalışma sayfası güncelleme başarısız');
                const errorCode = error instanceof AppError ? error.code : 'UPDATE_ERROR';
                logError(error instanceof Error ? error : String(error), { context: 'useUpdateWorksheet' });
                const errorState = {
                    message: errorMessage,
                    code: errorCode,
                };
                setState({
                    data: null,
                    loading: false,
                    error: errorState,
                });
                throw error;
            }
        },
        [userId, userRole]
    );

    return { ...state, updateWorksheet };
};

/**
 * Hook: Delete worksheet
 */
export const useDeleteWorksheet = (userId: string, userRole: string) => {
    const [state, setState] = useState<{ loading: boolean; error: { message: string; code: string } | null }>({
        loading: false,
        error: null,
    });

    const deleteWorksheet = useCallback(
        async (worksheetId: string) => {
            try {
                setState({ loading: true, error: null });

                await safeFetch<ApiResponse<void>>(`/api/worksheets?id=${worksheetId}`, {
                    method: 'DELETE',
                    headers: await getAuthHeaders(userId, userRole),
                });

                setState({ loading: false, error: null });
                return true;
            } catch (error: unknown) {
                const errorMessage = error instanceof AppError ? error.userMessage : (error instanceof Error ? error.message : 'Çalışma sayfası silme başarısız');
                const errorCode = error instanceof AppError ? error.code : 'DELETE_ERROR';
                logError(error instanceof Error ? error : String(error), { context: 'useDeleteWorksheet' });
                const errorState = {
                    message: errorMessage,
                    code: errorCode,
                };
                setState({
                    loading: false,
                    error: errorState,
                });
                throw error;
            }
        },
        [userId, userRole]
    );

    return { ...state, deleteWorksheet };
};

/**
 * Hook: Share worksheet
 */
export const useShareWorksheet = (userId: string, userRole: string) => {
    const [state, setState] = useState<{ loading: boolean; error: { message: string; code: string } | null }>({
        loading: false,
        error: null,
    });

    const shareWorksheet = useCallback(
        async (worksheetId: string, recipientId: string, ownerName: string) => {
            try {
                setState({ loading: true, error: null });

                await safeFetch<ApiResponse<void>>(`/api/worksheets?id=${worksheetId}&share=true`, {
                    method: 'POST',
                    headers: await getAuthHeaders(userId, userRole),
                    body: JSON.stringify({ recipientId, ownerName }),
                });

                setState({ loading: false, error: null });
                return true;
            } catch (error: unknown) {
                const errorMessage = error instanceof AppError ? error.userMessage : (error instanceof Error ? error.message : 'Paylaşma başarısız');
                const errorCode = error instanceof AppError ? error.code : 'SHARE_ERROR';
                logError(error instanceof Error ? error : String(error), { context: 'useShareWorksheet' });
                const errorState = {
                    message: errorMessage,
                    code: errorCode,
                };
                setState({
                    loading: false,
                    error: errorState,
                });
                throw error;
            }
        },
        [userId, userRole]
    );

    return { ...state, shareWorksheet };
};

/**
 * Hook: Get worksheets shared with user
 */
export const useGetSharedWorksheets = ({
    userId,
    userRole,
    page = 0,
    pageSize = 20,
}: UseWorksheetsOptions) => {
    const [state, setState] = useState<ApiState<{ items: SavedWorksheet[]; count: number; page: number; pageSize: number }>>({
        data: null,
        loading: true,
        error: null,
    });

    useEffect(() => {
        const fetchShared = async () => {
            try {
                setState(prev => ({ ...prev, loading: true, error: null }));

                const params = new URLSearchParams({
                    page: page.toString(),
                    pageSize: pageSize.toString(),
                });

                const result = await safeFetch<ApiResponse<{ items: SavedWorksheet[]; count: number; page: number; pageSize: number }>>(
                    `/api/worksheets/shared/with-me?${params}`,
                    {
                        method: 'GET',
                        headers: await getAuthHeaders(userId, userRole),
                    }
                );

                setState({
                    data: result.data,
                    loading: false,
                    error: null,
                });
            } catch (error: unknown) {
                const errMessage = error instanceof AppError ? error.userMessage : (error instanceof Error ? error.message : 'Paylaşılan çalışma sayfaları yükleme başarısız');
                const errCode = error instanceof AppError ? error.code : 'FETCH_ERROR';
                logError(error instanceof Error ? error : String(error), { context: 'useGetSharedWorksheets' });
                setState({
                    data: null,
                    loading: false,
                    error: {
                        message: errMessage,
                        code: errCode,
                    },
                });
            }
        };

        if (userId) {
            fetchShared();
        }
    }, [userId, userRole, page, pageSize]);

    return state;
};

/**
 * Export all hooks
 */
export const worksheetHooks = {
    useGetUserWorksheets,
    useGetWorksheet,
    useCreateWorksheet,
    useUpdateWorksheet,
    useDeleteWorksheet,
    useShareWorksheet,
    useGetSharedWorksheets,
    getAuthHeaders,
};
