import React, {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useState,
} from 'react';
import { CollectionPiece } from '../data/collection';
import { TitaniumFinishId, getTitaniumFinish } from '../data/titaniumFinishes';

export interface CartItem {
  piece: CollectionPiece;
  size: string;
  finishId: TitaniumFinishId;
  quantity: number;
}

export interface ClientOrder {
  orderId: string;
  dateIso: string;
  items: {
    pieceId: string;
    name: string;
    image: string;
    size: string;
    finishName: string;
    quantity: number;
    unitPrice: number;
  }[];
  subtotal: number;
  status: string;
}

export interface ClientAccount {
  id: string;
  name: string;
  email: string;
  memberSince: string;
}

interface StoredAccountRecord {
  id: string;
  name: string;
  email: string;
  passwordHash: string;
  memberSince: string;
}

export type AppRoute =
  | { page: 'home' }
  | { page: 'shop'; query: string }
  | { page: 'product'; productId: string }
  | { page: 'blog' }
  | { page: 'blog-article'; slug: string }
  | { page: 'privacy-policy' }
  | { page: 'faq' }
  | { page: 'contact' }
  | { page: 'track-order' }
  | { page: 'our-company' }
  | { page: 'careers' }
  | { page: 'vision-mission' };

function parseLocationToRoute(): AppRoute {
  if (typeof window === 'undefined') return { page: 'home' };
  const pathname = window.location.pathname.replace(/\/+$/, '') || '/';
  const search = window.location.search || '';

  if (pathname === '/shop' || pathname === '/shop-all') {
    return { page: 'shop', query: search };
  }
  if (pathname.startsWith('/product/')) {
    const productId = decodeURIComponent(pathname.slice('/product/'.length));
    if (productId) return { page: 'product', productId };
  }
  if (pathname === '/blog') {
    return { page: 'blog' };
  }
  if (pathname.startsWith('/blog/')) {
    const slug = decodeURIComponent(pathname.slice('/blog/'.length));
    if (slug) return { page: 'blog-article', slug };
  }
  if (pathname === '/privacy-policy') return { page: 'privacy-policy' };
  if (pathname === '/faq') return { page: 'faq' };
  if (pathname === '/contact') return { page: 'contact' };
  if (pathname === '/track-order') return { page: 'track-order' };
  if (pathname === '/our-company') return { page: 'our-company' };
  if (pathname === '/careers') return { page: 'careers' };
  if (pathname === '/vision-mission') return { page: 'vision-mission' };
  return { page: 'home' };
}

function simpleHash(input: string): string {
  let h = 2166136261;
  for (let i = 0; i < input.length; i++) {
    h ^= input.charCodeAt(i);
    h = Math.imul(h, 16777619);
  }
  return (h >>> 0).toString(16);
}

const CART_STORAGE_KEY = 'titanium_co_cart_v2';
const ACCOUNT_SESSION_KEY = 'titanium_co_session_v1';
const ACCOUNTS_DB_KEY = 'titanium_co_accounts_v1';
const ORDERS_STORAGE_KEY = 'titanium_co_orders_v1';
const WISHLIST_STORAGE_KEY = 'titanium_co_wishlist_v1';

interface StoreContextValue {
  // Routing
  route: AppRoute;
  navigate: (path: string) => void;

  // Cart
  cartItems: CartItem[];
  cartOpen: boolean;
  setCartOpen: (open: boolean) => void;
  totalCartCount: number;
  cartSubtotal: number;
  lastAddedPieceId: string | null;
  cartToast: string | null;
  addToCart: (
    piece: CollectionPiece,
    options?: { size?: string; finishId?: TitaniumFinishId; openDrawer?: boolean }
  ) => void;
  updateCartQuantity: (
    pieceId: string,
    size: string,
    finishId: TitaniumFinishId,
    delta: number
  ) => void;
  removeFromCart: (pieceId: string, size: string, finishId: TitaniumFinishId) => void;
  clearCart: () => void;
  placeOrder: (shippingDetails?: {
    name?: string;
    email?: string;
    phone?: string;
    address?: string;
  }) => ClientOrder;

  // Account & Auth
  user: ClientAccount | null;
  accountOpen: boolean;
  setAccountOpen: (open: boolean) => void;
  login: (email: string, password: string) => { ok: boolean; error?: string };
  register: (name: string, email: string, password: string) => { ok: boolean; error?: string };
  logout: () => void;
  orders: ClientOrder[];
  wishlistIds: string[];
  toggleWishlist: (pieceId: string) => void;
  wishlistOpen: boolean;
  setWishlistOpen: (open: boolean) => void;
}

const StoreContext = createContext<StoreContextValue | null>(null);

export const StoreProvider: React.FC<{ children: React.ReactNode }> = ({ children }) => {
  const [route, setRoute] = useState<AppRoute>(() => parseLocationToRoute());

  const [cartItems, setCartItems] = useState<CartItem[]>(() => {
    try {
      const raw = localStorage.getItem(CART_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore storage errors
    }
    return [];
  });

  const [cartOpen, setCartOpen] = useState(false);
  const [lastAddedPieceId, setLastAddedPieceId] = useState<string | null>(null);
  const [cartToast, setCartToast] = useState<string | null>(null);

  const [user, setUser] = useState<ClientAccount | null>(() => {
    try {
      const raw = localStorage.getItem(ACCOUNT_SESSION_KEY);
      return raw ? (JSON.parse(raw) as ClientAccount) : null;
    } catch {
      return null;
    }
  });

  const [accountOpen, setAccountOpen] = useState(false);
  const [wishlistOpen, setWishlistOpen] = useState(false);

  const [orders, setOrders] = useState<ClientOrder[]>(() => {
    try {
      const raw = localStorage.getItem(ORDERS_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  const [wishlistIds, setWishlistIds] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem(WISHLIST_STORAGE_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  });

  // Sync browser back/forward navigation
  useEffect(() => {
    const onPopState = () => {
      setRoute(parseLocationToRoute());
      window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
    };
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const navigate = useCallback((path: string) => {
    if (typeof window === 'undefined') return;
    const currentFull = window.location.pathname + window.location.search;
    if (currentFull !== path) {
      window.history.pushState({}, '', path);
    }
    setRoute(parseLocationToRoute());
    window.scrollTo({ top: 0, behavior: 'instant' as ScrollBehavior });
  }, []);

  // Persist cart
  useEffect(() => {
    try {
      localStorage.setItem(CART_STORAGE_KEY, JSON.stringify(cartItems));
    } catch {
      // ignore
    }
  }, [cartItems]);

  // Persist orders
  useEffect(() => {
    try {
      localStorage.setItem(ORDERS_STORAGE_KEY, JSON.stringify(orders));
    } catch {
      // ignore
    }
  }, [orders]);

  // Persist wishlist
  useEffect(() => {
    try {
      localStorage.setItem(WISHLIST_STORAGE_KEY, JSON.stringify(wishlistIds));
    } catch {
      // ignore
    }
  }, [wishlistIds]);

  const totalCartCount = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.quantity, 0),
    [cartItems]
  );

  const cartSubtotal = useMemo(
    () => cartItems.reduce((sum, item) => sum + item.piece.price * item.quantity, 0),
    [cartItems]
  );

  const addToCart = useCallback(
    (
      piece: CollectionPiece,
      options?: { size?: string; finishId?: TitaniumFinishId; openDrawer?: boolean }
    ) => {
      const chosenSize = options?.size || piece.sizes[0] || 'One Size';
      const chosenFinish: TitaniumFinishId =
        options?.finishId || piece.availableFinishes[0] || 'natural';

      setCartItems((prev) => {
        const idx = prev.findIndex(
          (i) =>
            i.piece.id === piece.id &&
            i.size === chosenSize &&
            i.finishId === chosenFinish
        );
        if (idx >= 0) {
          return prev.map((item, k) =>
            k === idx ? { ...item, quantity: item.quantity + 1 } : item
          );
        }
        return [
          ...prev,
          { piece, size: chosenSize, finishId: chosenFinish, quantity: 1 },
        ];
      });

      setLastAddedPieceId(piece.id);
      const finishLabel = getTitaniumFinish(chosenFinish).name;
      setCartToast(`${piece.name} (${finishLabel}) added to cart`);

      if (options?.openDrawer) {
        setCartOpen(true);
      }

      window.setTimeout(() => {
        setLastAddedPieceId((curr) => (curr === piece.id ? null : curr));
      }, 1700);

      window.setTimeout(() => {
        setCartToast((curr) =>
          curr === `${piece.name} (${finishLabel}) added to cart` ? null : curr
        );
      }, 2800);
    },
    []
  );

  const updateCartQuantity = useCallback(
    (pieceId: string, size: string, finishId: TitaniumFinishId, delta: number) => {
      setCartItems((prev) =>
        prev
          .map((item) =>
            item.piece.id === pieceId &&
            item.size === size &&
            item.finishId === finishId
              ? { ...item, quantity: item.quantity + delta }
              : item
          )
          .filter((item) => item.quantity > 0)
      );
    },
    []
  );

  const removeFromCart = useCallback(
    (pieceId: string, size: string, finishId: TitaniumFinishId) => {
      setCartItems((prev) =>
        prev.filter(
          (item) =>
            !(
              item.piece.id === pieceId &&
              item.size === size &&
              item.finishId === finishId
            )
        )
      );
    },
    []
  );

  const clearCart = useCallback(() => setCartItems([]), []);

  const placeOrder = useCallback((): ClientOrder => {
    const subtotal = cartItems.reduce((sum, i) => sum + i.piece.price * i.quantity, 0);
    const orderId = `TC-${Math.floor(8100 + ((Date.now() % 1800) + subtotal) % 1800)}`;
    const newOrder: ClientOrder = {
      orderId,
      dateIso: new Date().toLocaleDateString('en-US', {
        month: 'short',
        day: 'numeric',
        year: 'numeric',
      }),
      items: cartItems.map((i) => ({
        pieceId: i.piece.id,
        name: i.piece.name,
        image: i.piece.image,
        size: i.size,
        finishName: getTitaniumFinish(i.finishId).name,
        quantity: i.quantity,
        unitPrice: i.piece.price,
      })),
      subtotal,
      status: 'Confirmed · Preparing SoHo Dispatch',
    };
    setOrders((prev) => [newOrder, ...prev]);
    setCartItems([]);
    return newOrder;
  }, [cartItems]);

  const readAccountsDb = (): StoredAccountRecord[] => {
    try {
      const raw = localStorage.getItem(ACCOUNTS_DB_KEY);
      if (raw) {
        const parsed = JSON.parse(raw);
        if (Array.isArray(parsed)) return parsed;
      }
    } catch {
      // ignore
    }
    return [];
  };

  const register = useCallback(
    (name: string, email: string, password: string): { ok: boolean; error?: string } => {
      const cleanName = name.trim();
      const cleanEmail = email.trim().toLowerCase();
      if (cleanName.length < 2) {
        return { ok: false, error: 'Please enter your full name.' };
      }
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (password.length < 6) {
        return { ok: false, error: 'Password must be at least 6 characters.' };
      }

      const db = readAccountsDb();
      if (db.some((a) => a.email === cleanEmail)) {
        return {
          ok: false,
          error: 'An account with this email already exists. Please sign in instead.',
        };
      }

      const record: StoredAccountRecord = {
        id: `usr_${Date.now().toString(36)}`,
        name: cleanName,
        email: cleanEmail,
        passwordHash: simpleHash(`${cleanEmail}:${password}`),
        memberSince: new Date().toLocaleDateString('en-US', {
          month: 'long',
          year: 'numeric',
        }),
      };

      const nextDb = [...db, record];
      try {
        localStorage.setItem(ACCOUNTS_DB_KEY, JSON.stringify(nextDb));
      } catch {
        // ignore
      }

      const session: ClientAccount = {
        id: record.id,
        name: record.name,
        email: record.email,
        memberSince: record.memberSince,
      };
      setUser(session);
      try {
        localStorage.setItem(ACCOUNT_SESSION_KEY, JSON.stringify(session));
      } catch {
        // ignore
      }
      return { ok: true };
    },
    []
  );

  const login = useCallback(
    (email: string, password: string): { ok: boolean; error?: string } => {
      const cleanEmail = email.trim().toLowerCase();
      if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanEmail)) {
        return { ok: false, error: 'Please enter a valid email address.' };
      }
      if (!password) {
        return { ok: false, error: 'Please enter your password.' };
      }

      const db = readAccountsDb();
      const found = db.find((a) => a.email === cleanEmail);
      if (!found) {
        return {
          ok: false,
          error: 'No account found for this email. Switch to Create Account to register.',
        };
      }
      if (found.passwordHash !== simpleHash(`${cleanEmail}:${password}`)) {
        return { ok: false, error: 'Incorrect password. Please try again.' };
      }

      const session: ClientAccount = {
        id: found.id,
        name: found.name,
        email: found.email,
        memberSince: found.memberSince,
      };
      setUser(session);
      try {
        localStorage.setItem(ACCOUNT_SESSION_KEY, JSON.stringify(session));
      } catch {
        // ignore
      }
      return { ok: true };
    },
    []
  );

  const logout = useCallback(() => {
    setUser(null);
    try {
      localStorage.removeItem(ACCOUNT_SESSION_KEY);
    } catch {
      // ignore
    }
  }, []);

  const toggleWishlist = useCallback((pieceId: string) => {
    setWishlistIds((prev) =>
      prev.includes(pieceId) ? prev.filter((id) => id !== pieceId) : [...prev, pieceId]
    );
  }, []);

  const value = useMemo<StoreContextValue>(
    () => ({
      route,
      navigate,
      cartItems,
      cartOpen,
      setCartOpen,
      totalCartCount,
      cartSubtotal,
      lastAddedPieceId,
      cartToast,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      placeOrder,
      user,
      accountOpen,
      setAccountOpen,
      login,
      register,
      logout,
      orders,
      wishlistIds,
      toggleWishlist,
      wishlistOpen,
      setWishlistOpen,
    }),
    [
      route,
      navigate,
      cartItems,
      cartOpen,
      totalCartCount,
      cartSubtotal,
      lastAddedPieceId,
      cartToast,
      addToCart,
      updateCartQuantity,
      removeFromCart,
      clearCart,
      placeOrder,
      user,
      accountOpen,
      login,
      register,
      logout,
      orders,
      wishlistIds,
      toggleWishlist,
      wishlistOpen,
    ]
  );

  return <StoreContext.Provider value={value}>{children}</StoreContext.Provider>;
};

export function useStore(): StoreContextValue {
  const ctx = useContext(StoreContext);
  if (!ctx) {
    throw new Error('useStore must be used inside StoreProvider');
  }
  return ctx;
}
