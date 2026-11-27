import { useCallback, useEffect, useMemo, useRef, useState } from "react";

import {
  CAMERA_FILTERS,
  DEFAULT_FILTER_ID,
  getFilterById,
} from "../../constants/filters";
import { fetchRemoteFrequencies } from "../../services/api/paranormalApiService";
import { hapticsService } from "../../services/haptics/hapticsService";
import type {
  FilterCollectionKey,
  FilterPreset,
  ResolvedFilter,
} from "../../types/filters";
import type { ParanormalPhase } from "../../types/paranormal";
import { clampIntensity, resolveFilter } from "../../utils/filterSettings";

export interface UseCameraFiltersResult {
  readonly activeFilterId: string;
  readonly activeFilter: ResolvedFilter;
  readonly filterIntensity: number;
  readonly filterCollection: FilterCollectionKey;
  readonly availableFilters: FilterPreset[];
  readonly spectralPhase: ParanormalPhase | null;
  readonly selectFilter: (id: string) => void;
  readonly selectFilterCollection: (collection: FilterCollectionKey) => void;
  readonly changeFilterIntensity: (value: number) => void;
}

export function useCameraFilters(disabled: boolean): UseCameraFiltersResult {
  const [activeFilterId, setActiveFilterId] = useState(DEFAULT_FILTER_ID);
  const [filterIntensity, setFilterIntensity] = useState(1);
  const [filterCollection, setFilterCollection] =
    useState<FilterCollectionKey>("all");
  const [availableFilters, setAvailableFilters] =
    useState<FilterPreset[]>(CAMERA_FILTERS);
  const [spectralPhase, setSpectralPhase] = useState<ParanormalPhase | null>(
    null,
  );
  const disabledRef = useRef(disabled);
  const mountedRef = useRef(true);
  const collectionRequestIdRef = useRef(0);

  useEffect(() => {
    disabledRef.current = disabled;
  }, [disabled]);

  useEffect(() => {
    mountedRef.current = true;
    const reqId = ++collectionRequestIdRef.current;
    fetchRemoteFrequencies("all").then((result) => {
      if (!mountedRef.current || collectionRequestIdRef.current !== reqId) {
        return;
      }
      if (result.presets?.length) {
        setAvailableFilters(result.presets);
      }
      if (result.phase) {
        setSpectralPhase(result.phase);
      }
    });
    return () => {
      mountedRef.current = false;
    };
  }, []);

  const selectFilterCollection = useCallback(
    (collection: FilterCollectionKey) => {
      if (disabledRef.current) return;
      hapticsService.selection();
      setFilterCollection(collection);
      const reqId = ++collectionRequestIdRef.current;
      fetchRemoteFrequencies(collection).then((result) => {
        if (!mountedRef.current || collectionRequestIdRef.current !== reqId) {
          return;
        }
        if (result.presets?.length) {
          setAvailableFilters(result.presets);
          setActiveFilterId((prevId) => {
            if (result.presets.some((f) => f.id === prevId)) return prevId;
            return DEFAULT_FILTER_ID;
          });
        }
        if (result.phase) {
          setSpectralPhase(result.phase);
        }
      });
    },
    [],
  );

  const activeFilter = useMemo(() => {
    const preset =
      availableFilters.find((f) => f.id === activeFilterId) ||
      getFilterById(activeFilterId);
    return resolveFilter(preset, filterIntensity);
  }, [activeFilterId, filterIntensity, availableFilters]);

  const selectFilter = useCallback((id: string) => {
    if (disabledRef.current) return;
    const targetId = getFilterById(id).id;
    setActiveFilterId((prevId) => {
      if (prevId === targetId) return prevId;
      hapticsService.selection();
      return targetId;
    });
  }, []);

  const changeFilterIntensity = useCallback((value: number) => {
    if (disabledRef.current) return;
    setFilterIntensity(clampIntensity(value));
  }, []);

  return {
    activeFilterId,
    activeFilter,
    filterIntensity,
    filterCollection,
    availableFilters,
    spectralPhase,
    selectFilter,
    selectFilterCollection,
    changeFilterIntensity,
  };
}
