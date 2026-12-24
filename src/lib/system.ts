// SPDX-License-Identifier: AGPL-3.0-or-later
//
// Which system the reader is on, from what every browser says of itself. Nothing is sent anywhere.

export type System = 'mac' | 'windows' | 'linux' | 'android' | 'ios';

/**
 * The system there's a download for, or undefined. The page runs this from its source text, before
 * it paints, so it uses nothing from outside itself.
 */
export function detect(browser: Navigator): System | undefined {
  const { userAgent, platform, maxTouchPoints } = browser;
  const hint = (browser as Navigator & { userAgentData?: { platform?: string } }).userAgentData?.platform ?? '';
  const said = `${hint} ${platform} ${userAgent}`;
  if (/android/i.test(said)) return 'android';
  // An iPad says it's a Mac, but no Mac has a touch screen.
  if (/iphone|ipad|ipod/i.test(said) || (/mac/i.test(platform) && maxTouchPoints > 1)) return 'ios';
  if (/\bcros\b|chrome ?os/i.test(said)) return undefined;
  if (/windows|win32|win64/i.test(said)) return 'windows';
  if (/mac/i.test(said)) return 'mac';
  // The Linux files are for x86_64 only.
  if (/linux/i.test(said) && !/aarch64|arm|riscv/i.test(said)) return 'linux';
  return undefined;
}
