/**
 * Yahoo Finance v3 singleton helper.
 * In yahoo-finance2 v3, the default export is a class, not a pre-instantiated object.
 * This module creates a single shared instance for the whole server process.
 */

// eslint-disable-next-line @typescript-eslint/no-explicit-any
let _instance: any = null;

export async function getYahooFinance() {
  if (!_instance) {
    const { default: YahooFinance } = await import('yahoo-finance2');
    // eslint-disable-next-line @typescript-eslint/no-explicit-any
    _instance = new (YahooFinance as any)();
  }
  return _instance;
}
