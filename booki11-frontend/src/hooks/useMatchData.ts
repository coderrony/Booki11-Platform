import { useEffect, useState } from 'react';
import { cricketApi } from '@/lib/apis/cricketApi';
import { io, Socket } from 'socket.io-client';

export const useMatchData = (fixtureId: number) => {
  const [matchData, setMatchData] = useState<any>(null);
  const [bettingOptions, setBettingOptions] = useState<any[]>([]);
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [, setSocket] = useState<Socket | null>(null);

  useEffect(() => {
    if (!fixtureId) return;
    
    let mounted = true;
    const lastFetchRef = { t: 0 };
    
    const fetchData = async () => {
      try {
        setLoading(true);
        setError(null);
        
        const [fixture, optionsResponse] = await Promise.all([
          cricketApi.getFixtureById(fixtureId),
          fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/cricket/fixtures/${fixtureId}/options`)
            .then(r => r.json())
            .catch(() => ({ options: [] }))
        ]);
        
        if (!mounted) return;
        
        setMatchData(fixture.data || fixture);
        setBettingOptions(optionsResponse?.options || []);
      } catch (e: any) {
        if (!mounted) return;
        console.error('Error fetching match data:', e);
        setError('SERVICE_ERROR');
      } finally {
        if (mounted) {
          setLoading(false);
        }
      }
    };

    fetchData();

    const socketInstance = io(process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000', {
      withCredentials: true,
      transports: ['websocket', 'polling']
    });
    
    setSocket(socketInstance);

    const onMatchUpdate = async (payload: any) => {
      if (payload.fixtureId !== fixtureId) return;

      // console.log(`[useMatchData] Received match_update for ${fixtureId}:`, {
      //   hasMatchData: !!payload.matchData,
      //   scoreboards: payload.matchData?.scoreboards?.length || 0
      // });

      if (payload.matchData) {
        setMatchData((prev: any) => {
          // console.log(`[useMatchData] Updating matchData for ${fixtureId}:`, {
          //   prevScoreboards: prev?.scoreboards?.length || 0,
          //   newScoreboards: payload.matchData?.scoreboards?.length || 0,
          //   newData: payload.matchData
          // });
          return {
            ...(prev || {}),
            ...(payload.matchData || {}),
          };
        });
        return;
      }

      const now = Date.now();
      if (now - lastFetchRef.t < 800) return;
      lastFetchRef.t = now;

      try {
        const updated = await cricketApi.getFixtureById(fixtureId);
        if (updated?.success) {
          setMatchData(updated.data);
        }
        } catch {
      }
    };

    const onOptionsUpdate = (payload: any) => {
      if (payload.fixtureId === fixtureId) {
        setBettingOptions(payload.options);
      }
    };

    const onOptionsDeactivated = (payload: any) => {
      if (payload.fixtureId === fixtureId) {
        setBettingOptions((prev) => 
          prev.map(o => 
            payload.deactivatedOptions.includes(o.type) 
              ? { ...o, active: false } 
              : o
          )
        );
      }
    };

    socketInstance.emit('join_match_room', fixtureId);
    socketInstance.on('match_update', onMatchUpdate);
    socketInstance.on('betting_options_updated', onOptionsUpdate);
    socketInstance.on('betting_options_deactivated', onOptionsDeactivated);

    return () => {
      socketInstance.emit('leave_match_room', fixtureId);
      socketInstance.off('match_update', onMatchUpdate);
      socketInstance.off('betting_options_updated', onOptionsUpdate);
      socketInstance.off('betting_options_deactivated', onOptionsDeactivated);
      socketInstance.disconnect();
      mounted = false;
    };
  }, [fixtureId]);

  const retry = () => {
    setError(null);
    setLoading(true);
    
    const fetchData = async () => {
      try {
        const [fixture, optionsResponse] = await Promise.all([
          cricketApi.getFixtureById(fixtureId),
          fetch(`${process.env.NEXT_PUBLIC_API_URL || 'http://localhost:8000'}/api/v1/cricket/fixtures/${fixtureId}/options`)
            .then(r => r.json())
            .catch(() => ({ options: [] }))
        ]);
        
        setMatchData(fixture.data || fixture);
        setBettingOptions(optionsResponse?.options || []);
      } catch (e: any) {
        console.error('Error retrying match data:', e);
        setError('SERVICE_ERROR');
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  };

  return { matchData, bettingOptions, error, loading, retry };
};
