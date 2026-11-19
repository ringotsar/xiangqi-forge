const KEY = 'xiangqi-forge_analysis_banner_v1';

export function loadAnalysisBanner(): boolean {
  try {
    return window.localStorage.getItem(KEY) === 'true';
  } catch {
    return false;
  }
}

export function saveAnalysisBanner(enabled: boolean): void {
  try {
    window.localStorage.setItem(KEY, String(enabled));
  } catch {
    // The display choice remains available for the current session.
  }
}
