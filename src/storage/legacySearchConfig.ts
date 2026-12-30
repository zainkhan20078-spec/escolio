// Web search once stored a Google API key. The feature is gone, so the secret goes too.
export async function removeLegacySearchConfig(): Promise<void> {
  await chrome.storage.local.remove("googleProgrammableSearchConfigV1");
}
