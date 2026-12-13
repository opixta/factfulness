import { router, type Href } from "expo-router";

const DEFAULT_HOME: Href = "/";

/** Safe back navigation for web/direct links where history may be empty. */
export function goBackOrHome(fallback: Href = DEFAULT_HOME): void {
  if (router.canGoBack()) {
    router.back();
    return;
  }
  router.replace(fallback);
}

export { DEFAULT_HOME };