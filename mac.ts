import { $ } from "bun";

export async function listApps(): Promise<string[]> {
  const result = await $`osascript -e 'tell application "System Events" to get name of every process where background only is false'`
    .text();

  return result.trim().split(", ");
}

async function validateAppName(appName: string): Promise<void> {
  const runningApps = await listApps();
  if (!runningApps.includes(appName)) {
    throw new Error(`App "${appName}" is not a running application. Running apps: ${runningApps.join(", ")}`);
  }
}

export async function screenshotApp(appName: string): Promise<string> {
  await validateAppName(appName);

  const escapedAppName = appName.replace(/"/g, '""');
  await $`osascript -e ${`tell application "${escapedAppName}" to activate`}`;
  await Bun.sleep(500);

  const safeName = appName.replace(/[^a-zA-Z0-9 ]/g, "_");
  const outputPath = `${process.env.HOME}/Desktop/${safeName}_${Date.now()}.png`;

  try {
    const windowId = await $`osascript -e ${`tell application "${escapedAppName}" to id of window 1`}`
      .text();
    const result = await $`screencapture -l ${windowId.trim()} ${outputPath}`.nothrow();
    if (result.exitCode === 0 && result.stderr.length === 0) {
      return outputPath;
    }
  } catch {}

  // Fallback: capture by window bounds (needed for GPU-accelerated apps like Chrome)
  const bounds = await $`osascript -e ${`tell application "${escapedAppName}" to get bounds of window 1`}`
    .text();
  const parts = bounds.trim().split(", ").map(Number);
  if (parts.length !== 4 || parts.some(isNaN)) {
    throw new Error(`Invalid window bounds for "${appName}": ${bounds.trim()}`);
  }
  const [x, y, w, h] = parts;
  await $`screencapture -R${x},${y},${w},${h} ${outputPath}`;

  return outputPath;
}
