/** localStorage/sessionStorage can throw (private mode, blocked cookies). Never let that crash the app. */
function make(kind: "localStorage" | "sessionStorage") {
  return {
    get(key: string): string | null {
      try {
        return window[kind].getItem(key);
      } catch {
        return null;
      }
    },
    set(key: string, value: string): void {
      try {
        window[kind].setItem(key, value);
      } catch {
        /* ignore */
      }
    },
    remove(key: string): void {
      try {
        window[kind].removeItem(key);
      } catch {
        /* ignore */
      }
    },
  };
}

export const local = make("localStorage");
/** Volunteer and caretaker codes only ever go here (or in memory). */
export const session = make("sessionStorage");
