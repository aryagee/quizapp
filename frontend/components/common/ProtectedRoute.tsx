'use client';

import { useEffect } from 'react';
import { useRouter } from 'next/navigation';
import { useAppSelector, useAppDispatch } from '@/lib/hooks';
import { initializeAuth } from '@/lib/features/auth/authSlice';

interface ProtectedRouteProps {
    children: React.ReactNode;
    allowedRoles?: ('teacher' | 'student')[];
}

export default function ProtectedRoute({
    children,
    allowedRoles
}: ProtectedRouteProps) {
    const router = useRouter();
    const dispatch = useAppDispatch();
    const { isAuthenticated, user, token } = useAppSelector((state) => state.auth);

    useEffect(() => {
        // Initialize auth from localStorage on mount
        if (!isAuthenticated && typeof window !== 'undefined') {
            dispatch(initializeAuth());
        }
    }, [dispatch, isAuthenticated]);

    useEffect(() => {
        // Check authentication
        if (!isAuthenticated && !token) {
            router.push('/auth/sign-in');
            return;
        }

        // Check role-based access
        if (allowedRoles && user && !allowedRoles.includes(user.role)) {
            router.push('/auth/sign-in');
        }
    }, [isAuthenticated, user, token, allowedRoles, router]);

    if (!isAuthenticated || !user) {
        return (
            <div className="min-h-screen flex items-center justify-center">
                <div className="animate-spin rounded-full h-12 w-12 border-t-2 border-b-2 border-slate-900"></div>
            </div>
        );
    }

    if (allowedRoles && !allowedRoles.includes(user.role)) {
        return null;
    }

    return <>{children}</>;
}
