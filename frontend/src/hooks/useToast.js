import { useState, useCallback } from 'react';

/**
 * Custom hook to manage stacked toast notifications with auto-dismiss.
 */
export function useToast() {
    const [toasts, setToasts] = useState([]);

    const dismissToast = useCallback((id) => {
        setToasts((prev) => prev.filter((toast) => toast.id !== id));
    }, []);

    const addToast = useCallback(
        (message, type = 'info') => {
            const id = Date.now() + Math.random();
            setToasts((prev) => [...prev, { id, message, type }]);
            setTimeout(() => dismissToast(id), 4000);
        },
        [dismissToast]
    );

    return { toasts, addToast, dismissToast };
}