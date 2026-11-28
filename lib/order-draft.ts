import { useMemo, useSyncExternalStore } from "react";

export type OrderDraftItem = {
  id: string;
  productSlug: string;
  productName: string;
  quantity: number;
  dimensions: string;
  material: string;
  pages: string;
  finishing: string;
  note: string;
};

export const CART_KEY = "bardia-order-draft-v1";
const CHANGE_EVENT = "bardia-order-draft-updated";

export function readOrderDraft(): OrderDraftItem[] {
  if (typeof window === "undefined") return [];
  try {
    const saved = window.sessionStorage.getItem(CART_KEY);
    return saved ? (JSON.parse(saved) as OrderDraftItem[]) : [];
  } catch {
    return [];
  }
}

export function writeOrderDraft(items: OrderDraftItem[]) {
  if (typeof window === "undefined") return;
  window.sessionStorage.setItem(CART_KEY, JSON.stringify(items));
  window.dispatchEvent(new Event(CHANGE_EVENT));
}

function subscribe(callback: () => void) {
  window.addEventListener(CHANGE_EVENT, callback);
  window.addEventListener("storage", callback);
  return () => {
    window.removeEventListener(CHANGE_EVENT, callback);
    window.removeEventListener("storage", callback);
  };
}

function getSnapshot() {
  return window.sessionStorage.getItem(CART_KEY) ?? "[]";
}

export function useOrderDraft() {
  const snapshot = useSyncExternalStore(subscribe, getSnapshot, () => "[]");
  return useMemo(() => {
    try { return JSON.parse(snapshot) as OrderDraftItem[]; }
    catch { return []; }
  }, [snapshot]);
}
