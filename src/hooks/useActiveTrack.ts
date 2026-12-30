// The Drill and Studio tabs open without route params, so they need to know
// which track the learner picked. An explicit route param always wins.
import { useCallback, useState } from 'react';
import AsyncStorage from '@react-native-async-storage/async-storage';
import { useFocusEffect } from '@react-navigation/native';
import { getPrepReadiness, type TrackId } from '../services/prepClient';

const KEY = 'eduxl_prep_active_track';

export const rememberActiveTrack = (id: TrackId) => AsyncStorage.setItem(KEY, id).catch(() => {});

/** null until the track is known. */
export function useActiveTrack(routeTrackId?: TrackId): TrackId | null {
  const [saved, setSaved] = useState<TrackId | null>(null);

  useFocusEffect(
    useCallback(() => {
      if (routeTrackId) return;
      let alive = true;
      (async () => {
        let id = (await AsyncStorage.getItem(KEY).catch(() => null)) as TrackId | null;
        if (!id) {
          id = await getPrepReadiness().then((r) => r.settings.activeTrackId).catch(() => 'graduate-trainee' as const);
        }
        if (alive) setSaved(id);
      })();
      return () => { alive = false; };
    }, [routeTrackId]),
  );

  return routeTrackId ?? saved;
}
