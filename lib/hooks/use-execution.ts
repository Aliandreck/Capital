"use client";

import { useMemo } from "react";

import { getServices } from "@/lib/services";
import type {
  ClosePositionResult,
  DataMode,
  PlaceOrderRequest,
  PlaceOrderResult,
} from "@/lib/services/types";

export type ExecutionState = {
  mode: DataMode;
  placeOrder: (request: PlaceOrderRequest) => PlaceOrderResult;
  closePosition: (id: string, price: number) => ClosePositionResult;
};

export function useExecution(): ExecutionState {
  const services = getServices();

  return useMemo(
    () => ({
      mode: services.execution.mode,
      placeOrder: services.execution.placeOrder,
      closePosition: services.execution.closePosition,
    }),
    [services],
  );
}