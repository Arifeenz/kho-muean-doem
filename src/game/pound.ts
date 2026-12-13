export const POUND_MS = 450;

export function createPound() {
  let timer: ReturnType<typeof setTimeout> | undefined;
  return {
    start(done: () => void) {
      if (timer !== undefined) return false;
      timer = setTimeout(() => {
        timer = undefined;
        done();
      }, POUND_MS);
      return true;
    },
    cancel() {
      clearTimeout(timer);
      timer = undefined;
    },
  };
}

export function rhythmPraise(hit: boolean, perfect: boolean) {
  return hit && perfect ? "เข้าจังหวะ!" : "";
}
