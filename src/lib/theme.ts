import { isNightHour } from "./impact-store";

/** A saved choice wins; automatic mode follows the device's local hour. */
export function resolveDarkTheme(choice: boolean | null, hour: number): boolean {
  return choice ?? isNightHour(hour);
}