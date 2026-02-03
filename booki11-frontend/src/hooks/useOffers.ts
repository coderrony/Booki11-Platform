import { useEffect, useRef, useState } from 'react';
import { io, Socket } from 'socket.io-client';
import { offersApi } from '@/lib/apis/offersApi';

export function useOffers(
  params: { fixtureId: number; innings: number; optionKey: string },
  enabled: boolean = true
) {
  const { fixtureId, innings, optionKey } = params;
  const [offers, setOffers] = useState<any[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const socketRef = useRef<Socket | null>(null);

  useEffect(() => {
    let mounted = true;
    if (!enabled) {
      setOffers([]);
      return () => {};
    }
    
    (async () => {
      try {
        setLoading(true);
        setError(null);
        const res: any = await offersApi.list({ fixtureId, innings, optionKey, limit: 100 });
        
        if (!mounted) return;
        
        // Remove duplicates based on offerId
        const uniqueOffers = Array.from(
          new Map((res.data || []).map((offer: any) => [offer.offerId, offer])).values()
        );
        
        setOffers(uniqueOffers);
      } catch {
        if (!mounted) return;
        setError('Failed to load offers');
      } finally {
        if (mounted) setLoading(false);
      }
    })();

    const s = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000', {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });
    socketRef.current = s;
    s.emit('join_option_room', { fixtureId, innings, optionKey });

    const onNew = (payload: any) => {
      setOffers((prev) => {
        // Check if offer already exists to prevent duplicates
        const exists = prev.some(o => o.offerId === payload.offerId);
        if (exists) return prev;
        return [payload, ...prev];
      });
    };
    const onUpdate = (payload: any) => {
      setOffers((prev) => {
        const updated = prev.map(o => 
          o.offerId === payload.offerId 
            ? { 
                ...o, 
                amountOpen: payload.amountOpen,
                amountTotal: payload.amountTotal || o.amountTotal,
                status: payload.status || (payload.amountOpen > 0 ? 'open' : 'closed')
              } 
            : o
        );
        
        // Remove fully filled offers (amountOpen <= 0)
        return updated.filter(o => o.amountOpen > 0);
      });
    };
    const onCancelled = (payload: any) => {
      setOffers((prev) => prev.filter(o => o.offerId !== payload.offerId));
    };

    s.on('offer:new', onNew);
    s.on('offer:update', onUpdate);
    s.on('offer:cancelled', onCancelled);

    return () => {
      mounted = false;
      try {
        s.emit('leave_option_room', { fixtureId, innings, optionKey });
        s.off('offer:new', onNew);
        s.off('offer:update', onUpdate);
        s.off('offer:cancelled', onCancelled);
        s.disconnect();
      } catch {}
    };
  }, [fixtureId, innings, optionKey, enabled]);

  return { offers, loading, error, create: offersApi.create, accept: offersApi.accept, cancel: offersApi.cancel };
}


