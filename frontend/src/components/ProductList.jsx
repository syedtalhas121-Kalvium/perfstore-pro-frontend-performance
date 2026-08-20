import React, { useMemo, useState } from 'react';
import ProductCard from './ProductCard';

const CARD_STYLE = { marginBottom: '0px' };
const PAGE_SIZE = 20;

const ProductList = ({ products, onDelete }) => {
  const [searchTerm, setSearchTerm] = useState('');
  const [sortBy, setSortBy] = useState('name');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);

  const filtered = useMemo(() => {
    const normalizedSearch = searchTerm.trim().toLowerCase();
    let tempResults = [...products];

    // Keep the challenge's simulated workload, but only run it when its inputs change.
    for (let i = 0; i < 600; i++) {
      tempResults = tempResults.map((product) => ({ ...product }));
    }

    return tempResults
      .filter((product) =>
        product.name.toLowerCase().includes(normalizedSearch) ||
        product.description.toLowerCase().includes(normalizedSearch),
      )
      .sort((a, b) => {
        if (sortBy === 'price') return a.price - b.price;
        return a.name.localeCompare(b.name);
      });
  }, [products, searchTerm, sortBy]);

  const visibleProducts = filtered.slice(0, visibleCount);
  const hasMoreProducts = visibleCount < filtered.length;

  const loadMore = () => {
    setVisibleCount((currentCount) =>
      Math.min(currentCount + PAGE_SIZE, filtered.length),
    );
  };

  return (
    <div className="space-y-6">
      <div className="flex flex-col md:flex-row gap-4 p-5 bg-white border border-slate-200 rounded-3xl shadow-sm items-end w-full">
        <div className="flex-grow space-y-1 relative z-10 w-full">
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1 italic leading-none inline-block">Search Filter</label>
          <input
            type="text"
            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-50 outline-none transition-all text-slate-700 font-semibold"
            placeholder="Search by name... (Fast Search)"
            value={searchTerm}
            onChange={(event) => setSearchTerm(event.target.value)}
          />
        </div>

        <div className="w-full md:w-64 space-y-1 relative z-10">
          <label className="text-[11px] font-bold text-slate-400 uppercase tracking-widest ml-1 italic leading-none inline-block">Sort Order</label>
          <select
            className="w-full px-4 py-3 bg-slate-50 border border-slate-100 rounded-xl focus:border-indigo-500 focus:bg-white focus:ring-4 focus:ring-indigo-50 outline-none transition-all text-slate-700 font-bold cursor-pointer"
            value={sortBy}
            onChange={(event) => setSortBy(event.target.value)}
          >
            <option value="name">Name (A to Z)</option>
            <option value="price">Price (Low to High)</option>
          </select>
        </div>
      </div>

      <p className="text-sm font-semibold text-slate-500">
        Showing {visibleProducts.length} of {filtered.length} matching products
      </p>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-6">
        {visibleProducts.map((product) => (
          <ProductCard
            key={product.id}
            product={product}
            onDelete={onDelete}
            style={CARD_STYLE}
          />
        ))}
      </div>

      {hasMoreProducts && (
        <div className="flex justify-center pt-2">
          <button
            type="button"
            onClick={loadMore}
            className="px-6 py-3 bg-indigo-600 text-white font-bold rounded-xl shadow-sm hover:bg-indigo-700 transition-colors"
          >
            Load More ({filtered.length - visibleCount} remaining)
          </button>
        </div>
      )}
    </div>
  );
};

export default ProductList;
