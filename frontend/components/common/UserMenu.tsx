'use client';

import { useAppSelector, useAppDispatch } from '@/lib/hooks';
import { logout } from '@/lib/features/auth/authSlice';
import { useRouter } from 'next/navigation';

export default function UserMenu() {
    const { user, isAuthenticated } = useAppSelector((state) => state.auth);
    const dispatch = useAppDispatch();
    const router = useRouter();

    const handleLogout = () => {
        dispatch(logout());
        router.push('/auth/sign-in');
    };

    if (!isAuthenticated || !user) {
        return null;
    }

    return (
        <div className="flex items-center gap-4 p-4 bg-white rounded-lg shadow">
            <div className="flex-1">
                <p className="font-semibold text-slate-900">{user.name}</p>
                <p className="text-sm text-slate-500">{user.email}</p>
                <span className="inline-block mt-1 px-2 py-1 text-xs font-medium rounded-full bg-slate-100 text-slate-700 capitalize">
                    {user.role}
                </span>
            </div>
            <button
                onClick={handleLogout}
                className="px-4 py-2 text-sm font-medium text-white bg-red-500 rounded-lg hover:bg-red-600 transition-colors"
            >
                Logout
            </button>
        </div>
    );
}
