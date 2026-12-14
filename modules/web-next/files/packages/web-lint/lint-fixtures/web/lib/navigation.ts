// Navigation that skips the Next router, and the module variable Next reserves
export function leave() {
  window.location.assign('/login');
}

export function reset() {
  let module = { ready: false };
  module = { ready: true };
  return module;
}
