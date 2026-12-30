'use client';

import { useEffect, useState } from 'react';
import { useAuth } from '@/components/AuthProvider';
import TopBar from '@/components/TopBar';
import BottomNav from '@/components/BottomNav';
import { backend } from '@/lib/backend';
import type { ProductDoc } from '@/lib/types';

const CATEGORIES = ['All', 'Women', 'Ladies', 'Kids', 'Boys', 'Girls', 'Baby'];

export default function ShoppingPage() {
  const { user } = useAuth();
  const [category, setCategory] = useState('All');
  const [products, setProducts] = useState<ProductDoc[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    backend.listProducts(category).then((rows) => {
      if (!active) return;
      setProducts(rows);
      setLoading(false);
    });
    return () => {
      active = false;
    };
  }, [category]);

  if (!user) return null;

  return (
    <>
      <TopBar />
      <main className="flex-1 px-3 py-3">
        <h1 className="mb-2 text-base font-extrabold text-[#7C3AED]">Shopping</h1>
        <div className="no-scrollbar mb-3 flex gap-2 overflow-x-auto">
          {CATEGORIES.map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setCategory(item)}
              className={`shrink-0 rounded-full px-3 py-1.5 text-xs font-bold ${category === item ? 'skp-grad text-white' : 'bg-white text-[#7C3AED]'}`}
            >
              {item}
            </button>
          ))}
        </div>

        {loading ? (
          <p className="py-8 text-center text-xs text-slate-400">Loading products…</p>
        ) : (
          <div className="grid grid-cols-2 gap-3" data-testid="product-grid">
            {products.map((product) => (
              <article key={product.id} className="overflow-hidden rounded-2xl bg-white shadow-sm shadow-pink-100">
                <img src={product.imageUrl} alt={product.name} className="h-36 w-full object-cover" />
                <div className="p-2">
                  <p className="truncate text-xs font-bold text-slate-700">{product.name}</p>
                  <p className="text-[11px] text-slate-400">{product.category} • ⭐ {product.rating}</p>
                  <p className="mt-1 text-sm font-extrabold text-[#EC4899]">৳{product.price}</p>
                </div>
              </article>
            ))}
          </div>
        )}
      </main>
      <BottomNav gender={user.gender} />
    </>
  );
}
