'use client';

import React, {
  createContext,
  useContext,
  useState,
  useCallback,
  useMemo,
  useSyncExternalStore,
} from 'react';
import { Artwork } from '@/data/artworks';
import { getArtworkShippingProfile } from '@/lib/shipping-rates';
import type { ShopArtwork } from '@/lib/managed-types';
import type { ShippingProfile } from '@/lib/shipping-types';

export interface CartItem {
  artwork: Artwork;
  quantity: number;
}

interface CartContextValue {
  items: CartItem[];
  isOpen: boolean;
  openCart: () => void;
  closeCart: () => void;
  addItem: (artwork: Artwork) => void;
  removeItem: (artworkId: string) => void;
  updateQuantity: (artworkId: string, quantity: number) => void;
  clearCart: () => void;
  totalCount: number;
  subtotalUsd: number;
  isHydrated: boolean;
  /** Published shop listings from the same source of truth as /manage and /shop. */
  shopArtworks: ShopArtwork[];
  shippingProfiles: ShippingProfile[];
  getShippingProfile: (artwork: Artwork) => ShippingProfile | null;
  getShopArtwork: (artworkId: string) => ShopArtwork | null;
}

const STORAGE_KEY = 'artist_studio_collector_bag_v1';
const BAG_CHANGE_EVENT = 'collector-bag-storage-change';
const EMPTY_SNAPSHOT = '[]';

const CartContext = createContext<CartContextValue | null>(null);

function subscribeToBag(callback: () => void) {
  window.addEventListener('storage', callback);
  window.addEventListener(BAG_CHANGE_EVENT, callback);
  return () => {
    window.removeEventListener('storage', callback);
    window.removeEventListener(BAG_CHANGE_EVENT, callback);
  };
}

function getBagSnapshot(): string {
  try {
    return window.localStorage.getItem(STORAGE_KEY) || EMPTY_SNAPSHOT;
  } catch {
    return EMPTY_SNAPSHOT;
  }
}

function getServerBagSnapshot(): string {
  return EMPTY_SNAPSHOT;
}

function writeBagSnapshot(nextItems: CartItem[]) {
  try {
    window.localStorage.setItem(STORAGE_KEY, JSON.stringify(nextItems));
    window.dispatchEvent(new Event(BAG_CHANGE_EVENT));
  } catch {
    // Ignore storage errors
  }
}

function subscribeHydrated() {
  return () => {};
}

export function CartProvider({
  children,
  shopArtworks = [],
  shippingProfiles = [],
}: {
  children: React.ReactNode;
  shopArtworks?: ShopArtwork[];
  shippingProfiles?: ShippingProfile[];
}) {
  const rawSnapshot = useSyncExternalStore(
    subscribeToBag,
    getBagSnapshot,
    getServerBagSnapshot
  );
  const isHydrated = useSyncExternalStore(
    subscribeHydrated,
    () => true,
    () => false
  );
  const [isOpen, setIsOpen] = useState(false);

  const publishedShopArtworks = useMemo(
    () => shopArtworks.filter((work) => work.published),
    [shopArtworks],
  );

  const items = useMemo<CartItem[]>(() => {
    try {
      const parsed = JSON.parse(rawSnapshot);
      if (!Array.isArray(parsed)) return [];
      // Only currently published shop listings remain eligible for acquisition.
      return parsed
        .filter(
          (entry): entry is CartItem =>
            Boolean(entry?.artwork?.id) &&
            publishedShopArtworks.some((work) => work.id === entry.artwork.id),
        )
        .map((entry) => ({
          artwork:
            publishedShopArtworks.find((work) => work.id === entry.artwork.id) ?? entry.artwork,
          quantity: entry.quantity,
        }));
    } catch {
      return [];
    }
  }, [rawSnapshot, publishedShopArtworks]);

  const openCart = useCallback(() => setIsOpen(true), []);
  const closeCart = useCallback(() => setIsOpen(false), []);

  const getShopArtwork = useCallback(
    (artworkId: string) => shopArtworks.find((work) => work.id === artworkId) ?? null,
    [shopArtworks],
  );

  const getShippingProfile = useCallback(
    (artwork: Artwork) => getArtworkShippingProfile(artwork, shippingProfiles),
    [shippingProfiles],
  );

  const addItem = useCallback((artwork: Artwork) => {
    const listing = publishedShopArtworks.find((work) => work.id === artwork.id);
    if (!listing || listing.priceUsd === null) return;
    // An artwork without a valid active shipping profile cannot be purchased or invoiced.
    if (!getShippingProfile(listing)) return;
    let current: CartItem[] = [];
    try {
      const parsed = JSON.parse(getBagSnapshot());
      if (Array.isArray(parsed)) current = parsed;
    } catch {
      current = [];
    }
    const existing = current.find((entry) => entry.artwork.id === listing.id);
    let next: CartItem[];
    if (existing) {
      if (listing.isUniqueOriginal) {
        next = current;
      } else {
        next = current.map((entry) =>
          entry.artwork.id === listing.id
            ? { ...entry, quantity: Math.min(10, entry.quantity + 1) }
            : entry
        );
      }
    } else {
      next = [...current, { artwork: listing, quantity: 1 }];
    }
    writeBagSnapshot(next);
    setIsOpen(true);
  }, [publishedShopArtworks, getShippingProfile]);

  const removeItem = useCallback((artworkId: string) => {
    let current: CartItem[] = [];
    try {
      const parsed = JSON.parse(getBagSnapshot());
      if (Array.isArray(parsed)) current = parsed;
    } catch {
      current = [];
    }
    writeBagSnapshot(current.filter((entry) => entry.artwork.id !== artworkId));
  }, []);

  const updateQuantity = useCallback((artworkId: string, quantity: number) => {
    let current: CartItem[] = [];
    try {
      const parsed = JSON.parse(getBagSnapshot());
      if (Array.isArray(parsed)) current = parsed;
    } catch {
      current = [];
    }
    if (quantity <= 0) {
      writeBagSnapshot(current.filter((entry) => entry.artwork.id !== artworkId));
      return;
    }
    writeBagSnapshot(
      current.map((entry) => {
        if (entry.artwork.id !== artworkId) return entry;
        const maxQty = entry.artwork.isUniqueOriginal ? 1 : 10;
        return { ...entry, quantity: Math.min(maxQty, Math.max(1, quantity)) };
      })
    );
  }, []);

  const clearCart = useCallback(() => {
    writeBagSnapshot([]);
  }, []);

  const totalCount = items.reduce((acc, item) => acc + item.quantity, 0);
  const subtotalUsd = items.reduce(
    (acc, item) => acc + (item.artwork.priceUsd ?? 0) * item.quantity,
    0
  );

  return (
    <CartContext.Provider
      value={{
        items,
        isOpen,
        openCart,
        closeCart,
        addItem,
        removeItem,
        updateQuantity,
        clearCart,
        totalCount,
        subtotalUsd,
        isHydrated,
        shopArtworks: publishedShopArtworks,
        shippingProfiles,
        getShippingProfile,
        getShopArtwork,
      }}
    >
      {children}
    </CartContext.Provider>
  );
}

export function useCart() {
  const ctx = useContext(CartContext);
  if (!ctx) {
    throw new Error('useCart must be used within CartProvider');
  }
  return ctx;
}
