/**
 * Mixed-cart state for the PickRV shop. Holds both equipment and merch line
 * items, persisted to AsyncStorage so the cart survives app reloads.
 *
 * The cart is intentionally client-only — pricing is finalised by the server
 * at checkout time (`POST /api/shop/orders`).
 */
import { createContext, ReactNode, useCallback, useContext, useEffect, useMemo, useState } from "react";
import AsyncStorage from "@react-native-async-storage/async-storage";

const STORAGE_KEY = "pickrv_cart_v1";

export interface EquipmentCartItem {
  key: string;
  itemType: "equipment";
  productId: string;
  title: string;
  imageUrl: string | null;
  unitPrice: number; // total for one unit (per-day × days for rentals; price for buy)
  quantity: number;
  rentalDays?: number;
  saleType: "rent" | "buy";
}

export interface MerchCartItem {
  key: string;
  itemType: "merch";
  merchProductId: string;
  designId: string;
  title: string; // e.g. "Alaska Mountains — tshirt"
  imageUrl: string | null;
  unitPrice: number;
  quantity: number;
  size: string;
  color: string;
}

export type CartItem = EquipmentCartItem | MerchCartItem;

interface CartContextValue {
  items: CartItem[];
  count: number;
  subtotal: number;
  isReady: boolean;
  addEquipment: (item: Omit<EquipmentCartItem, "key" | "itemType">) => void;
  addMerch: (item: Omit<MerchCartItem, "key" | "itemType">) => void;
  updateQuantity: (key: string, quantity: number) => void;
  removeItem: (key: string) => void;
  clear: () => void;
  /** Convert local cart items into the shape `POST /api/shop/orders` expects. */
  toCheckoutItems: () => Array<
    | { itemType: "equipment"; productId: string; quantity: number; rentalDays?: number }
    | { itemType: "merch"; merchProductId: string; quantity: number; size: string }
  >;
}

const CartContext = createContext<CartContextValue | null>(null);

function makeKey(prefix: string): string {
  return `${prefix}-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 8)}`;
}

function sameEquipment(a: EquipmentCartItem, b: Omit<EquipmentCartItem, "key" | "itemType">): boolean {
  return a.productId === b.productId && a.saleType === b.saleType && (a.rentalDays ?? null) === (b.rentalDays ?? null);
}

function sameMerch(a: MerchCartItem, b: Omit<MerchCartItem, "key" | "itemType">): boolean {
  return a.merchProductId === b.merchProductId && a.size === b.size;
}

export function CartProvider({ children }: { children: ReactNode }) {
  const [items, setItems] = useState<CartItem[]>([]);
  const [isReady, setIsReady] = useState(false);

  // Hydrate from storage
  useEffect(() => {
    let active = true;
    AsyncStorage.getItem(STORAGE_KEY)
      .then((raw) => {
        if (!active) return;
        if (raw) {
          try {
            const parsed = JSON.parse(raw) as CartItem[];
            if (Array.isArray(parsed)) setItems(parsed);
          } catch {}
        }
      })
      .finally(() => {
        if (active) setIsReady(true);
      });
    return () => {
      active = false;
    };
  }, []);

  // Persist on change
  useEffect(() => {
    if (!isReady) return;
    AsyncStorage.setItem(STORAGE_KEY, JSON.stringify(items)).catch(() => {});
  }, [items, isReady]);

  const addEquipment = useCallback((input: Omit<EquipmentCartItem, "key" | "itemType">) => {
    setItems((prev) => {
      const existing = prev.findIndex((it) => it.itemType === "equipment" && sameEquipment(it as EquipmentCartItem, input));
      if (existing >= 0) {
        const next = prev.slice();
        const cur = next[existing] as EquipmentCartItem;
        next[existing] = { ...cur, quantity: cur.quantity + input.quantity };
        return next;
      }
      const item: EquipmentCartItem = { ...input, key: makeKey("eq"), itemType: "equipment" };
      return [...prev, item];
    });
  }, []);

  const addMerch = useCallback((input: Omit<MerchCartItem, "key" | "itemType">) => {
    setItems((prev) => {
      const existing = prev.findIndex((it) => it.itemType === "merch" && sameMerch(it as MerchCartItem, input));
      if (existing >= 0) {
        const next = prev.slice();
        const cur = next[existing] as MerchCartItem;
        next[existing] = { ...cur, quantity: cur.quantity + input.quantity };
        return next;
      }
      const item: MerchCartItem = { ...input, key: makeKey("mc"), itemType: "merch" };
      return [...prev, item];
    });
  }, []);

  const updateQuantity = useCallback((key: string, quantity: number) => {
    setItems((prev) => {
      if (quantity <= 0) return prev.filter((it) => it.key !== key);
      return prev.map((it) => (it.key === key ? { ...it, quantity: Math.min(99, quantity) } : it));
    });
  }, []);

  const removeItem = useCallback((key: string) => {
    setItems((prev) => prev.filter((it) => it.key !== key));
  }, []);

  const clear = useCallback(() => setItems([]), []);

  const toCheckoutItems = useCallback(() => {
    return items.map((it) => {
      if (it.itemType === "equipment") {
        return {
          itemType: "equipment" as const,
          productId: it.productId,
          quantity: it.quantity,
          rentalDays: it.saleType === "rent" ? it.rentalDays ?? 1 : undefined,
        };
      }
      return {
        itemType: "merch" as const,
        merchProductId: it.merchProductId,
        quantity: it.quantity,
        size: it.size,
      };
    });
  }, [items]);

  const value = useMemo<CartContextValue>(
    () => ({
      items,
      count: items.reduce((s, it) => s + it.quantity, 0),
      subtotal: items.reduce((s, it) => s + it.unitPrice * it.quantity, 0),
      isReady,
      addEquipment,
      addMerch,
      updateQuantity,
      removeItem,
      clear,
      toCheckoutItems,
    }),
    [items, isReady, addEquipment, addMerch, updateQuantity, removeItem, clear, toCheckoutItems],
  );

  return <CartContext.Provider value={value}>{children}</CartContext.Provider>;
}

export function useCart(): CartContextValue {
  const ctx = useContext(CartContext);
  if (!ctx) throw new Error("useCart must be used inside <CartProvider>");
  return ctx;
}
