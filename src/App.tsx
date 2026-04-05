import React, { useState, useEffect, useRef } from 'react';
import { 
  Store, MapPin, Search, LayoutDashboard, PlusCircle, TrendingUp, 
  TrendingDown, User, ShieldCheck, Clock, ArrowRight, LogOut,
  CheckCircle2, XCircle, Menu, X, Star, ShoppingBag, Navigation,
  ChevronRight, Filter, Map as MapIcon, Info, Heart, ExternalLink
} from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';
import { cn } from './lib/utils';
import L from 'leaflet';

// --- Types ---
interface Vendor {
  id: number;
  shop_name: string;
  category: string;
  latitude: number;
  longitude: number;
  is_verified: number;
  is_open: number;
  opening_time: string;
  closing_time: string;
  services_description: string;
  tags: string;
  avg_rating: number | null;
  review_count: number;
  distance?: number;
}

interface MenuItem {
  id: number;
  name: string;
  description: string;
  price: number;
  category: string;
  is_available: number;
}

interface Review {
  id: number;
  rating: number;
  comment: string;
  timestamp: string;
}

interface Order {
  id: number;
  total_price: number;
  pickup_time: string;
  status: string;
  items_json: string;
  created_at: string;
}

// --- Helper: Check if Open ---
const isShopCurrentlyOpen = (open: string, close: string) => {
  const now = new Date();
  const time = now.getHours() * 60 + now.getMinutes();
  const [oH, oM] = open.split(':').map(Number);
  const [cH, cM] = close.split(':').map(Number);
  const openTime = oH * 60 + oM;
  const closeTime = cH * 60 + cM;
  return time >= openTime && time <= closeTime;
};

// --- Components ---

const Navbar = ({ user, onLogout, onNavigate, currentView }: any) => {
  const [isOpen, setIsOpen] = useState(false);
  return (
    <nav className="bg-white border-b border-gray-100 sticky top-0 z-50">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8">
        <div className="flex justify-between h-16 items-center">
          <div className="flex items-center gap-2 cursor-pointer" onClick={() => onNavigate('marketplace')}>
            <div className="bg-orange-500 p-2 rounded-lg"><Store className="text-white w-6 h-6" /></div>
            <span className="text-xl font-bold tracking-tight text-gray-900">Street Setu</span>
          </div>
          <div className="hidden md:flex items-center gap-6">
            <button onClick={() => onNavigate('marketplace')} className={cn("text-sm font-medium", currentView === 'marketplace' ? "text-orange-500" : "text-gray-600")}>Marketplace</button>
            <button onClick={() => onNavigate('my-orders')} className={cn("text-sm font-medium", currentView === 'my-orders' ? "text-orange-500" : "text-gray-600")}>My Orders</button>
            <button onClick={() => onNavigate('admin')} className={cn("text-sm font-medium", currentView === 'admin' ? "text-orange-500" : "text-gray-600")}>Admin</button>
            {user ? (
              <>
                <button onClick={() => onNavigate('dashboard')} className={cn("text-sm font-medium", currentView === 'dashboard' ? "text-orange-500" : "text-gray-600")}>Dashboard</button>
                <div className="flex items-center gap-3 pl-4 border-l border-gray-200">
                  <span className="text-xs font-semibold">{user.shop_name}</span>
                  <button onClick={onLogout} className="p-2 hover:bg-gray-100 rounded-full"><LogOut className="w-5 h-5 text-gray-500" /></button>
                </div>
              </>
            ) : (
              <button onClick={() => onNavigate('login')} className="bg-orange-500 text-white px-4 py-2 rounded-lg text-sm font-semibold">Vendor Login</button>
            )}
          </div>
          <button className="md:hidden p-2" onClick={() => setIsOpen(!isOpen)}>{isOpen ? <X /> : <Menu />}</button>
        </div>
      </div>
      <AnimatePresence>{isOpen && (
        <motion.div initial={{ height: 0 }} animate={{ height: 'auto' }} exit={{ height: 0 }} className="md:hidden bg-white border-b overflow-hidden">
          <div className="px-4 py-4 space-y-2">
            <button onClick={() => { onNavigate('marketplace'); setIsOpen(false); }} className="block w-full text-left py-2">Marketplace</button>
            {user ? <button onClick={() => { onNavigate('dashboard'); setIsOpen(false); }} className="block w-full text-left py-2">Dashboard</button> : <button onClick={() => { onNavigate('login'); setIsOpen(false); }} className="block w-full text-left py-2 text-orange-500">Login</button>}
          </div>
        </motion.div>
      )}</AnimatePresence>
    </nav>
  );
};

const Marketplace = ({ onSelectVendor }: { onSelectVendor: (v: Vendor) => void }) => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  const [search, setSearch] = useState('');
  const [sort, setSort] = useState('nearest');
  const [userLoc, setUserLoc] = useState<{lat: number, lon: number} | null>(null);
  const [favorites, setFavorites] = useState<number[]>([]);

  useEffect(() => {
    navigator.geolocation.getCurrentPosition(
      (pos) => setUserLoc({ lat: pos.coords.latitude, lon: pos.coords.longitude }),
      () => setUserLoc({ lat: 28.6139, lon: 77.2090 }) // Mock Delhi
    );
    fetch('/api/favorites/1').then(res => res.json()).then(setFavorites);
  }, []);

  useEffect(() => {
    if (!userLoc) return;
    fetch(`/api/marketplace?lat=${userLoc.lat}&lon=${userLoc.lon}&sort=${sort}`)
      .then(res => res.json())
      .then(setVendors);
  }, [userLoc, sort]);

  const filtered = vendors.filter(v => v.shop_name.toLowerCase().includes(search.toLowerCase()) || v.category.toLowerCase().includes(search.toLowerCase()));

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <div className="flex flex-col md:flex-row justify-between items-start md:items-end gap-6 mb-10">
        <div className="space-y-2">
          <h1 className="text-4xl font-black text-gray-900 tracking-tight">Street Marketplace</h1>
          <p className="text-gray-500 text-lg">Find verified vendors within 5km of your location.</p>
        </div>
        <div className="flex flex-wrap gap-3 w-full md:w-auto">
          <div className="relative flex-1 md:w-64">
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-4 h-4" />
            <input 
              type="text" placeholder="Search shops..." 
              className="w-full pl-10 pr-4 py-2.5 bg-white border rounded-xl outline-none focus:ring-2 focus:ring-orange-500"
              value={search} onChange={e => setSearch(e.target.value)}
            />
          </div>
          <select 
            className="px-4 py-2.5 bg-white border rounded-xl outline-none focus:ring-2 focus:ring-orange-500 text-sm font-medium"
            value={sort} onChange={e => setSort(e.target.value)}
          >
            <option value="nearest">Nearest First</option>
            <option value="popularity">Most Popular</option>
          </select>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-8">
        {filtered.map(v => {
          const isOpen = isShopCurrentlyOpen(v.opening_time, v.closing_time);
          return (
            <motion.div 
              layout key={v.id} onClick={() => onSelectVendor(v)}
              className="bg-white rounded-3xl border border-gray-100 p-6 hover:shadow-2xl hover:shadow-orange-500/10 transition-all cursor-pointer group relative overflow-hidden"
            >
              <div className="flex justify-between items-start mb-6">
                <div className="bg-orange-50 p-4 rounded-2xl group-hover:bg-orange-500 transition-colors">
                  <Store className="w-7 h-7 text-orange-500 group-hover:text-white" />
                </div>
                <div className="flex flex-col items-end gap-2">
                  <div className="flex gap-2">
                    {favorites.includes(v.id) && <Heart className="w-4 h-4 text-red-500 fill-current" />}
                    <span className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest", isOpen ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>
                      {isOpen ? '● Open Now' : '○ Closed'}
                    </span>
                  </div>
                  {v.avg_rating && v.avg_rating >= 4 && (
                    <span className="bg-amber-100 text-amber-700 px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest flex items-center gap-1">
                      <Star className="w-3 h-3 fill-current" /> Top Rated
                    </span>
                  )}
                </div>
              </div>
              <h3 className="text-xl font-bold text-gray-900 mb-1">{v.shop_name}</h3>
              <p className="text-sm text-gray-500 mb-4">{v.category} • {v.distance?.toFixed(1)}km away</p>
              <div className="flex items-center gap-4">
                <div className="flex items-center gap-1 text-amber-500 font-bold">
                  <Star className="w-4 h-4 fill-current" />
                  <span>{v.avg_rating?.toFixed(1) || 'New'}</span>
                  <span className="text-gray-400 font-normal text-xs">({v.review_count})</span>
                </div>
                {v.is_verified === 1 && <div className="flex items-center gap-1 text-blue-600 font-bold text-xs"><ShieldCheck className="w-4 h-4" /> Verified</div>}
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
};

const VendorDetail = ({ vendor, onBack }: { vendor: Vendor, onBack: () => void }) => {
  const [details, setDetails] = useState<{menu: MenuItem[], reviews: Review[]} | null>(null);
  const [pickupTime, setPickupTime] = useState('12:00');
  const [cart, setCart] = useState<{item: MenuItem, quantity: number}[]>([]);
  const [isFinalizing, setIsFinalizing] = useState(false);
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [isInterested, setIsInterested] = useState(false);
  const [quantities, setQuantities] = useState<{[key: number]: number}>({});
  const mapRef = useRef<HTMLDivElement>(null);
  const leafletMap = useRef<L.Map | null>(null);

  useEffect(() => {
    fetch(`/api/vendor/${vendor.id}/details`).then(res => res.json()).then(setDetails);
    // Check if interested (mocking user_id = 1 for demo)
    fetch('/api/favorites/1').then(res => res.json()).then(favs => setIsInterested(favs.includes(vendor.id)));
    
    if (mapRef.current && !leafletMap.current) {
      leafletMap.current = L.map(mapRef.current).setView([vendor.latitude, vendor.longitude], 15);
      L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png').addTo(leafletMap.current);
      L.marker([vendor.latitude, vendor.longitude]).addTo(leafletMap.current).bindPopup(vendor.shop_name).openPopup();
    }
    return () => { leafletMap.current?.remove(); leafletMap.current = null; };
  }, [vendor]);

  const handleOrder = (e: React.FormEvent) => {
    e.preventDefault();
    if (cart.length === 0) return;
    const totalPrice = cart.reduce((sum, entry) => sum + (entry.item.price * entry.quantity), 0);
    fetch('/api/orders', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ 
        vendor_id: vendor.id, 
        total_price: totalPrice, 
        pickup_time: pickupTime, 
        items: cart.map(c => ({ ...c.item, quantity: c.quantity }))
      })
    }).then(() => { 
      alert('Order placed! Check your pickup time in "My Orders".'); 
      setCart([]);
      setIsFinalizing(false);
    });
  };

  const addToCart = (item: MenuItem) => {
    const qty = quantities[item.id] || 1;
    const existingIndex = cart.findIndex(c => c.item.id === item.id);
    if (existingIndex > -1) {
      const newCart = [...cart];
      newCart[existingIndex].quantity += qty;
      setCart(newCart);
    } else {
      setCart([...cart, { item, quantity: qty }]);
    }
    setQuantities({ ...quantities, [item.id]: 1 });
  };

  const updateQuantity = (id: number, delta: number) => {
    setQuantities(prev => ({
      ...prev,
      [id]: Math.max(1, (prev[id] || 1) + delta)
    }));
  };

  const removeFromCart = (index: number) => {
    const newCart = [...cart];
    newCart.splice(index, 1);
    setCart(newCart);
  };

  const handleReview = (e: React.FormEvent) => {
    e.preventDefault();
    fetch('/api/reviews', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vendor_id: vendor.id, rating: reviewRating, comment: reviewComment })
    }).then(() => { setReviewComment(''); fetch(`/api/vendor/${vendor.id}/details`).then(res => res.json()).then(setDetails); });
  };

  const toggleInterested = () => {
    fetch('/api/favorites/toggle', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ vendor_id: vendor.id, user_id: 1 })
    }).then(res => res.json()).then(data => setIsInterested(data.status === 'added'));
  };

  const openGoogleMaps = () => {
    window.open(`https://www.google.com/maps?q=${vendor.latitude},${vendor.longitude}`, '_blank');
  };

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <button onClick={onBack} className="flex items-center gap-2 text-gray-500 hover:text-gray-900 mb-8 font-medium transition-colors">
        <ChevronRight className="w-5 h-5 rotate-180" /> Back to Marketplace
      </button>

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-10">
        <div className="lg:col-span-2 space-y-10">
          <section>
            <div className="flex justify-between items-start mb-4">
              <div className="space-y-2">
                <div className="flex items-center gap-3">
                  <h1 className="text-4xl font-black text-gray-900">{vendor.shop_name}</h1>
                  <button 
                    onClick={toggleInterested}
                    className={cn("p-2 rounded-full transition-all", isInterested ? "bg-red-50 text-red-500" : "bg-gray-100 text-gray-400 hover:text-red-500")}
                  >
                    <Heart className={cn("w-6 h-6", isInterested && "fill-current")} />
                  </button>
                </div>
                <div className="flex flex-wrap gap-2 items-center">
                  <span className="bg-blue-600 text-white px-3 py-1 rounded-full text-xs font-bold flex items-center gap-1">
                    <MapPin className="w-3 h-3" /> {vendor.distance?.toFixed(1)} km away from you
                  </span>
                  {vendor.tags?.split(',').map(tag => (
                    <span key={tag} className="text-[10px] font-bold uppercase tracking-wider bg-gray-100 text-gray-600 px-2 py-1 rounded-md">
                      {tag.trim()}
                    </span>
                  ))}
                </div>
              </div>
              <div className="flex flex-col items-end gap-2">
                <div className="flex items-center gap-1 text-amber-500 text-xl font-bold">
                  <Star className="w-6 h-6 fill-current" /> {vendor.avg_rating?.toFixed(1) || 'N/A'}
                </div>
                <span className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest", isShopCurrentlyOpen(vendor.opening_time, vendor.closing_time) ? "bg-green-100 text-green-700" : "bg-red-100 text-red-700")}>
                  {isShopCurrentlyOpen(vendor.opening_time, vendor.closing_time) ? '● Open Now' : '○ Closed'}
                </span>
              </div>
            </div>
            <p className="text-gray-600 text-lg leading-relaxed mb-6">{vendor.services_description}</p>
            <div className="flex flex-wrap gap-4 text-sm font-medium">
              <div className="flex items-center gap-2 bg-gray-100 px-4 py-2 rounded-full text-gray-700"><Clock className="w-4 h-4" /> {vendor.opening_time} - {vendor.closing_time}</div>
              <button 
                onClick={openGoogleMaps}
                className="flex items-center gap-2 bg-orange-500 text-white px-4 py-2 rounded-full font-bold hover:bg-orange-600 transition-colors"
              >
                <Navigation className="w-4 h-4" /> Start Navigation
              </button>
            </div>
          </section>

          <section className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h2 className="text-2xl font-bold mb-6 flex items-center gap-2"><ShoppingBag className="text-orange-500" /> Menu & Pre-Order</h2>
            <div className="grid grid-cols-1 gap-6">
              {details?.menu.map(item => (
                <div key={item.id} className="flex flex-col sm:flex-row justify-between items-start sm:items-center p-6 border rounded-3xl hover:border-orange-500 transition-all group bg-white shadow-sm hover:shadow-md">
                  <div className="mb-4 sm:mb-0">
                    <p className="font-black text-lg text-gray-900">{item.name}</p>
                    <p className="text-sm text-gray-500 mb-1">{item.category}</p>
                    <p className="text-xs text-gray-400 italic">{item.description}</p>
                  </div>
                  <div className="flex items-center gap-6 w-full sm:w-auto justify-between">
                    <span className="font-black text-xl text-orange-500">₹{item.price}</span>
                    <div className="flex items-center gap-4">
                      <div className="flex items-center bg-gray-100 rounded-xl p-1">
                        <button 
                          onClick={() => updateQuantity(item.id, -1)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-lg transition-colors"
                        >
                          -
                        </button>
                        <span className="w-8 text-center font-bold">{quantities[item.id] || 1}</span>
                        <button 
                          onClick={() => updateQuantity(item.id, 1)}
                          className="w-8 h-8 flex items-center justify-center hover:bg-white rounded-lg transition-colors"
                        >
                          +
                        </button>
                      </div>
                      <button 
                        onClick={() => addToCart(item)}
                        className="bg-gray-900 text-white px-6 py-2.5 rounded-xl text-sm font-black hover:bg-orange-500 transition-colors shadow-lg shadow-gray-900/10"
                      >
                        Add
                      </button>
                    </div>
                  </div>
                </div>
              ))}
            </div>
          </section>

          <section className="bg-white p-8 rounded-3xl border border-gray-100 shadow-sm">
            <h2 className="text-2xl font-bold mb-6">Customer Reviews</h2>
            <form onSubmit={handleReview} className="mb-8 p-6 bg-gray-50 rounded-2xl space-y-4">
              <div className="flex gap-2">
                {[1,2,3,4,5].map(s => <Star key={s} onClick={() => setReviewRating(s)} className={cn("w-6 h-6 cursor-pointer", s <= reviewRating ? "text-amber-500 fill-current" : "text-gray-300")} />)}
              </div>
              <textarea 
                className="w-full p-4 border rounded-xl outline-none focus:ring-2 focus:ring-orange-500" 
                placeholder="Share your experience..." value={reviewComment} onChange={e => setReviewComment(e.target.value)}
              />
              <button type="submit" className="bg-orange-500 text-white px-6 py-2 rounded-xl font-bold">Post Review</button>
            </form>
            <div className="space-y-6">
              {details?.reviews.map(r => (
                <div key={r.id} className="border-b pb-6 last:border-0">
                  <div className="flex gap-1 mb-2">
                    {[...Array(5)].map((_, i) => <Star key={i} className={cn("w-3 h-3", i < r.rating ? "text-amber-500 fill-current" : "text-gray-200")} />)}
                  </div>
                  <p className="text-gray-700 mb-1">{r.comment}</p>
                  <p className="text-[10px] text-gray-400 font-bold uppercase">{new Date(r.timestamp).toLocaleDateString()}</p>
                </div>
              ))}
            </div>
          </section>
        </div>

        <div className="space-y-8">
          {cart.length > 0 && (
            <div className="bg-white p-6 rounded-3xl border-2 border-orange-500 shadow-xl">
              <h3 className="text-lg font-bold mb-4 flex items-center gap-2 text-orange-500"><ShoppingBag /> Your Order</h3>
              <div className="space-y-3 mb-6">
                {cart.map((entry, i) => (
                  <div key={i} className="flex justify-between items-center text-sm">
                    <div className="flex flex-col">
                      <span className="text-gray-700 font-bold">{entry.item.name}</span>
                      <span className="text-[10px] text-gray-400">Qty: {entry.quantity}</span>
                    </div>
                    <div className="flex items-center gap-3">
                      <span className="font-bold">₹{entry.item.price * entry.quantity}</span>
                      <button onClick={() => removeFromCart(i)} className="text-red-500 p-1 hover:bg-red-50 rounded-lg"><X className="w-4 h-4" /></button>
                    </div>
                  </div>
                ))}
                <div className="pt-3 border-t flex justify-between items-center font-black text-lg">
                  <span>Total</span>
                  <span className="text-orange-500">₹{cart.reduce((s, e) => s + (e.item.price * e.quantity), 0)}</span>
                </div>
              </div>
              <button 
                onClick={() => setIsFinalizing(true)}
                className="w-full py-4 bg-orange-500 text-white rounded-2xl font-black shadow-lg shadow-orange-500/20 hover:bg-orange-600 transition-colors"
              >
                Finalize Pre-Order
              </button>
            </div>
          )}

          <div className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm sticky top-24">
            <div className="flex justify-between items-center mb-4">
              <h3 className="text-lg font-bold flex items-center gap-2"><MapIcon className="text-blue-500" /> Location</h3>
              <button 
                onClick={openGoogleMaps}
                className="text-xs font-bold text-blue-600 flex items-center gap-1 hover:underline"
              >
                <ExternalLink className="w-3 h-3" /> Google Maps
              </button>
            </div>
            <div ref={mapRef} className="h-64 w-full rounded-2xl z-0 mb-4" />
            <button 
              onClick={() => leafletMap.current?.setView([vendor.latitude, vendor.longitude], 18)}
              className="w-full py-3 bg-gray-50 text-gray-700 rounded-xl text-sm font-bold hover:bg-gray-100 transition-colors mb-4"
            >
              Get Precise Location
            </button>
            <div className="space-y-4">
              <div className="p-4 bg-blue-50 rounded-2xl flex gap-3">
                <Info className="text-blue-500 w-5 h-5 shrink-0" />
                <p className="text-xs text-blue-700 leading-relaxed">Pre-ordering helps vendors manage inventory and reduces sidewalk crowding.</p>
              </div>
            </div>
          </div>
        </div>
      </div>

      <AnimatePresence>
        {isFinalizing && (
          <div className="fixed inset-0 bg-black/50 z-[100] flex items-center justify-center p-4">
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} className="bg-white p-8 rounded-[40px] max-w-sm w-full">
              <h2 className="text-2xl font-black mb-2">Finalize Order</h2>
              <p className="text-gray-500 mb-6">Set your pickup time for <span className="font-bold text-gray-900">{vendor.shop_name}</span></p>
              <form onSubmit={handleOrder} className="space-y-6">
                <div>
                  <label className="block text-xs font-black uppercase text-gray-400 mb-2 tracking-widest">Select Pickup Time</label>
                  <input type="time" className="w-full p-4 bg-gray-50 border rounded-2xl font-bold" value={pickupTime} onChange={e => setPickupTime(e.target.value)} />
                </div>
                <div className="flex gap-3">
                  <button type="button" onClick={() => setIsFinalizing(false)} className="flex-1 py-4 border rounded-2xl font-bold hover:bg-gray-50">Cancel</button>
                  <button type="submit" className="flex-1 py-4 bg-orange-500 text-white rounded-2xl font-black shadow-lg shadow-orange-500/20">Confirm Order</button>
                </div>
              </form>
            </motion.div>
          </div>
        )}
      </AnimatePresence>
    </div>
  );
};

const Dashboard = ({ user }: { user: any }) => {
  const [orders, setOrders] = useState<Order[]>([]);
  const [loading, setLoading] = useState(true);

  const fetchOrders = () => {
    fetch(`/api/vendor/${user.id}/orders`).then(res => res.json()).then(o => { setOrders(o); setLoading(false); });
  };

  useEffect(() => { fetchOrders(); }, [user.id]);

  const updateStatus = (id: number, status: string) => {
    fetch(`/api/orders/${id}/status`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ status })
    }).then(fetchOrders);
  };

  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Incoming Pre-Orders</h1>
      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
        {orders.map(order => (
          <div key={order.id} className="bg-white p-6 rounded-3xl border border-gray-100 shadow-sm">
            <div className="flex justify-between items-start mb-4">
              <span className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase", 
                order.status === 'Pending' ? "bg-amber-100 text-amber-700" : 
                order.status === 'Accepted' ? "bg-blue-100 text-blue-700" : "bg-green-100 text-green-700"
              )}>{order.status}</span>
              <span className="text-xs font-bold text-gray-400">{new Date(order.created_at).toLocaleTimeString()}</span>
            </div>
            <div className="mb-6">
              {JSON.parse(order.items_json).map((item: any, i: number) => (
                <p key={i} className="font-bold text-gray-900">{item.name} <span className="text-gray-400 font-normal">x 1</span></p>
              ))}
              <p className="text-orange-500 font-black mt-2">₹{order.total_price}</p>
            </div>
            <div className="flex items-center gap-2 text-sm text-gray-500 mb-6 bg-gray-50 p-3 rounded-xl">
              <Clock className="w-4 h-4" /> Pickup: <span className="font-bold text-gray-900">{order.pickup_time}</span>
            </div>
            <div className="flex gap-2">
              {order.status === 'Pending' && <button onClick={() => updateStatus(order.id, 'Accepted')} className="flex-1 py-2 bg-gray-900 text-white rounded-xl text-xs font-bold">Accept</button>}
              {order.status === 'Accepted' && <button onClick={() => updateStatus(order.id, 'Ready')} className="flex-1 py-2 bg-green-500 text-white rounded-xl text-xs font-bold">Mark Ready</button>}
              {order.status === 'Ready' && <button onClick={() => updateStatus(order.id, 'Completed')} className="flex-1 py-2 bg-blue-500 text-white rounded-xl text-xs font-bold">Complete</button>}
            </div>
          </div>
        ))}
        {orders.length === 0 && <div className="col-span-full py-20 text-center text-gray-400">No orders yet.</div>}
      </div>
    </div>
  );
};

const Login = ({ onLogin }: any) => {
  const [username, setUsername] = useState('vendor1');
  const [password, setPassword] = useState('pass123');
  const handleSubmit = (e: any) => {
    e.preventDefault();
    fetch('/api/login', { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify({ username, password }) })
      .then(res => res.json()).then(data => data.success ? onLogin(data.vendor) : alert(data.message));
  };
  return (
    <div className="min-h-[80vh] flex items-center justify-center px-4">
      <div className="bg-white p-10 rounded-[40px] border border-gray-100 shadow-2xl w-full max-w-md">
        <h1 className="text-3xl font-black mb-2">Vendor Portal</h1>
        <p className="text-gray-500 mb-8">Manage your shop and orders.</p>
        <form onSubmit={handleSubmit} className="space-y-6">
          <input type="text" className="w-full p-4 bg-gray-50 border rounded-2xl" value={username} onChange={e => setUsername(e.target.value)} />
          <input type="password" className="w-full p-4 bg-gray-50 border rounded-2xl" value={password} onChange={e => setPassword(e.target.value)} />
          <button className="w-full py-4 bg-orange-500 text-white rounded-2xl font-black shadow-lg shadow-orange-500/20">Sign In</button>
        </form>
      </div>
    </div>
  );
};

const AdminPanel = () => {
  const [vendors, setVendors] = useState<Vendor[]>([]);
  useEffect(() => { fetch('/api/marketplace').then(res => res.json()).then(setVendors); }, []);
  const toggleVerify = (id: number, current: number) => {
    fetch(`/api/admin/verify/${id}`, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ is_verified: current === 1 ? 0 : 1 })
    }).then(() => fetch('/api/marketplace').then(res => res.json()).then(setVendors));
  };
  return (
    <div className="max-w-7xl mx-auto px-4 py-8">
      <h1 className="text-3xl font-bold mb-8">Admin Control</h1>
      <div className="bg-white rounded-3xl border border-gray-100 overflow-hidden shadow-sm">
        <table className="w-full text-left">
          <thead className="bg-gray-50 border-b">
            <tr>
              <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Shop Name</th>
              <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Status</th>
              <th className="px-6 py-4 text-xs font-bold uppercase text-gray-500">Action</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-gray-100">
            {vendors.map(v => (
              <tr key={v.id}>
                <td className="px-6 py-4 font-bold">{v.shop_name}</td>
                <td className="px-6 py-4">
                  {v.is_verified === 1 ? <span className="text-blue-600 text-xs font-bold uppercase">Verified</span> : <span className="text-gray-400 text-xs font-bold uppercase">Pending</span>}
                </td>
                <td className="px-6 py-4">
                  <button onClick={() => toggleVerify(v.id, v.is_verified)} className="text-xs font-bold text-orange-500 hover:underline">
                    {v.is_verified === 1 ? 'Revoke' : 'Verify'}
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
};

const MyOrders = () => {
  const [orders, setOrders] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/user/1/orders') // Mock user_id = 1
      .then(res => res.json())
      .then(data => { setOrders(data); setLoading(false); });
  }, []);

  return (
    <div className="max-w-5xl mx-auto px-4 py-8">
      <h1 className="text-4xl font-black text-gray-900 mb-10 tracking-tight">My Order History</h1>
      <div className="space-y-6">
        {orders.map(order => (
          <div key={order.id} className="bg-white p-8 rounded-[40px] border border-gray-100 shadow-sm flex flex-col md:flex-row justify-between items-start md:items-center gap-6">
            <div className="space-y-2">
              <div className="flex items-center gap-3">
                <h3 className="text-xl font-bold text-gray-900">{order.shop_name}</h3>
                <span className={cn("px-3 py-1 rounded-full text-[10px] font-black uppercase tracking-widest", 
                  order.status === 'Pending' ? "bg-amber-100 text-amber-700" : 
                  order.status === 'Accepted' ? "bg-blue-100 text-blue-700" : 
                  order.status === 'Ready' ? "bg-green-100 text-green-700" : "bg-gray-100 text-gray-700"
                )}>
                  {order.status}
                </span>
              </div>
              <div className="text-sm text-gray-500">
                {JSON.parse(order.items_json).map((it: any) => `${it.name} (x${it.quantity || 1})`).join(', ')}
              </div>
              <div className="flex items-center gap-4 text-xs font-bold text-gray-400 uppercase tracking-widest">
                <span className="flex items-center gap-1"><Clock className="w-3 h-3" /> Pickup: {order.pickup_time}</span>
                <span>•</span>
                <span>{new Date(order.created_at).toLocaleDateString()}</span>
              </div>
            </div>
            <div className="text-2xl font-black text-orange-500">
              ₹{order.total_price}
            </div>
          </div>
        ))}
        {orders.length === 0 && !loading && (
          <div className="text-center py-20 bg-white rounded-[40px] border border-dashed border-gray-200">
            <ShoppingBag className="w-12 h-12 text-gray-200 mx-auto mb-4" />
            <p className="text-gray-400 font-bold">No orders found yet.</p>
          </div>
        )}
      </div>
    </div>
  );
};

export default function App() {
  const [user, setUser] = useState<any>(null);
  const [view, setView] = useState('marketplace');
  const [selectedVendor, setSelectedVendor] = useState<Vendor | null>(null);

  return (
    <div className="min-h-screen bg-[#FAFAFA] font-sans">
      <Navbar user={user} onLogout={() => { setUser(null); setView('marketplace'); }} onNavigate={setView} currentView={view} />
      <main className="pb-20">
        <AnimatePresence mode="wait">
          <motion.div key={view + (selectedVendor?.id || '')} initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }}>
            {view === 'marketplace' && !selectedVendor && <Marketplace onSelectVendor={setSelectedVendor} />}
            {view === 'marketplace' && selectedVendor && <VendorDetail vendor={selectedVendor} onBack={() => setSelectedVendor(null)} />}
            {view === 'dashboard' && user && <Dashboard user={user} />}
            {view === 'login' && <Login onLogin={(u: any) => { setUser(u); setView('dashboard'); }} />}
            {view === 'admin' && <AdminPanel />}
            {view === 'my-orders' && <MyOrders />}
          </motion.div>
        </AnimatePresence>
      </main>
    </div>
  );
}
