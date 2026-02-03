import { useEffect, useLayoutEffect } from 'react';

/**
 * Custom hook to handle SSR/hydration issues
 * Uses useLayoutEffect on client and useEffect on server
 */
export const useIsomorphicLayoutEffect = typeof window !== 'undefined' ? useLayoutEffect : useEffect;

