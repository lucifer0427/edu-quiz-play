import { useCallback, useEffect, useState } from 'react';
import type { Grade, LocalProfileMeta, PlayerProgress } from '../types/quiz';
import { setSoundEnabled } from '../utils/sound';
import {
  createProfile,
  deleteProfile,
  getActiveProfileId,
  listProfiles,
  loadProgress,
  saveProgress,
  switchProfile,
  syncActiveProfileMeta,
} from '../utils/storage';

export function useProfileStorage() {
  const [activeProfileId, setActiveProfileId] = useState<string>(() =>
    getActiveProfileId(),
  );
  const [profiles, setProfiles] = useState<LocalProfileMeta[]>(() =>
    listProfiles(),
  );
  const [progress, setProgress] = useState<PlayerProgress>(() => {
    const loaded = loadProgress(activeProfileId);
    setSoundEnabled(loaded.soundEnabled);
    return loaded;
  });
  const [profileSelectorOpen, setProfileSelectorOpen] = useState(() => {
    if (typeof window === 'undefined') return false;
    return (
      listProfiles().length >= 2 &&
      !window.sessionStorage.getItem('edu_profile_chosen')
    );
  });

  useEffect(() => {
    saveProgress(progress, activeProfileId);
  }, [activeProfileId, progress]);

  useEffect(() => {
    setProfiles(syncActiveProfileMeta(progress, activeProfileId));
  }, [
    activeProfileId,
    progress.defaultGrade,
    progress.nickname,
    progress.selectedAvatarId,
  ]);

  const applyProfileResult = useCallback(
    (res: {
      activeProfileId: string;
      progress: PlayerProgress;
      profiles: LocalProfileMeta[];
    }) => {
      setActiveProfileId(res.activeProfileId);
      setProgress(res.progress);
      setProfiles(res.profiles);
      setSoundEnabled(res.progress.soundEnabled);
      return res.progress;
    },
    [],
  );

  const switchActiveProfile = useCallback(
    (profileId: string) => applyProfileResult(switchProfile(profileId)),
    [applyProfileResult],
  );

  const createNewProfile = useCallback(
    (nickname: string, defaultGrade?: Grade) =>
      applyProfileResult(createProfile(nickname, defaultGrade)),
    [applyProfileResult],
  );

  const deleteExistingProfile = useCallback(
    (profileId: string) => applyProfileResult(deleteProfile(profileId)),
    [applyProfileResult],
  );

  const importProfileProgress = useCallback(
    (imported: PlayerProgress) => {
      setProgress(imported);
      setSoundEnabled(imported.soundEnabled);
      saveProgress(imported, activeProfileId);
      setProfiles(syncActiveProfileMeta(imported, activeProfileId));
    },
    [activeProfileId],
  );

  return {
    activeProfileId,
    profiles,
    progress,
    setProgress,
    profileSelectorOpen,
    setProfileSelectorOpen,
    switchActiveProfile,
    createNewProfile,
    deleteExistingProfile,
    importProfileProgress,
  };
}
