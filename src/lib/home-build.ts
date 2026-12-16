/** "Board is building" flag: armed on every sign-in, played once by Home, then cleared. */
const KEY = "ni-home-build";
const CHECK = "ni-status-check";
export const homeBuild = {
  arm: () => { try { sessionStorage.setItem(KEY, "1"); sessionStorage.setItem(CHECK, "1"); } catch {} },
  /** Status check after sign-in: separate key so it survives the build-up clearing its own. */
  checkDue: (): boolean => { try { return sessionStorage.getItem(CHECK) === "1"; } catch { return false; } },
  checkDone: () => { try { sessionStorage.removeItem(CHECK); } catch {} },
  peek: (): boolean => { try { return sessionStorage.getItem(KEY) === "1"; } catch { return false; } },
  clear: () => { try { sessionStorage.removeItem(KEY); } catch {} },
};
