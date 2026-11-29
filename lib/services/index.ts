import { createDemoAccountService } from "@/lib/services/demo/account";
import { createDemoExecutionService } from "@/lib/services/demo/execution";
import { createDemoMarketDataService } from "@/lib/services/demo/market-data";
import { createLiveAccountService } from "@/lib/services/live/account";
import { createLiveExecutionService } from "@/lib/services/live/execution";
import { createLiveMarketDataService } from "@/lib/services/live/market-data";
import type { DataMode, Services } from "@/lib/services/types";

let demo: Services | null = null;
let live: Services | null = null;

export function createDemoServices(): Services {
  if (!demo) {
    const account = createDemoAccountService();
    demo = {
      mode: "demo",
      marketData: createDemoMarketDataService(),
      execution: createDemoExecutionService(account),
      account,
    };
  }
  return demo;
}

export function createLiveServices(): Services {
  if (!live) {
    live = {
      mode: "live",
      marketData: createLiveMarketDataService(),
      execution: createLiveExecutionService(),
      account: createLiveAccountService(),
    };
  }
  return live;
}

export function getDataMode(): DataMode {
  return process.env.NEXT_PUBLIC_DATA_MODE === "live" ? "live" : "demo";
}

/**
 * Adapter factory. Components must not call this directly — they read data
 * through the hooks in `lib/hooks` so the active mode can change without
 * touching UI code.
 */
export function getServices(): Services {
  return getDataMode() === "live" ? createLiveServices() : createDemoServices();
}