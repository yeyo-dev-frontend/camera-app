import { registerRemoteFilters } from "../../constants/filters";
import type {
  ParanormalPhase,
  RemoteFrequenciesResult,
} from "../../types/paranormal";
import { filterFallbackByCollection } from "./fallbackPresets";
import { fetchJsonWithTimeout } from "./httpClient";

interface RemoteFrequenciesApiResponse {
  readonly presets?: unknown[];
  readonly phase?: ParanormalPhase | null;
}

export async function fetchRemoteFrequencies(
  collection: string = "all",
): Promise<RemoteFrequenciesResult> {
  const query = encodeURIComponent(collection || "all");
  try {
    const data = await fetchJsonWithTimeout<RemoteFrequenciesApiResponse>(
      `/api/frequencies?collection=${query}`,
    );
    const presets = registerRemoteFilters(data?.presets || []);
    return {
      online: true,
      phase: data?.phase || null,
      presets,
    };
  } catch {
    const fallbackRemote = filterFallbackByCollection(collection);
    const presets = registerRemoteFilters(fallbackRemote);
    return {
      online: false,
      phase: null,
      presets,
    };
  }
}
