import { useCallback, useEffect, useState } from "react";
import { listProviders } from "../ai/keyPool";
import type { AIProvider } from "../storage/db";
import { errorText, type Report } from "./useStatus";

export function useProviders(reportError: Report) {
  const [providers, setProviders] = useState<AIProvider[]>([]);
  const [selectedProviderId, setSelectedProviderId] = useState<number | null>(null);

  const refresh = useCallback(async () => {
    try {
      const loaded = await listProviders();
      setProviders(loaded);
      setSelectedProviderId((current) => current ?? loaded[0]?.id ?? null);
    } catch (error) {
      console.error("Unable to load AI provider settings.", error);
      reportError(`AI providers failed to load: ${errorText(error, "Unknown provider storage error")}`);
    }
  }, [reportError]);

  useEffect(() => {
    // Initial load + subscription; setState happens in async continuations.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    void refresh();
    const onUpdated = () => void refresh();
    window.addEventListener("ai-providers-updated", onUpdated);
    return () => window.removeEventListener("ai-providers-updated", onUpdated);
  }, [refresh]);

  return { providers, selectedProviderId, setSelectedProviderId };
}
