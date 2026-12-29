import React, { memo, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import Skeleton from '../../../components/common/Skeleton';
import CardLayout, { useVendorCatalog } from '../../../components/layout/sections/CardLayout';
import { slugify } from '../../../utils';

const ProductSection = () => {
  const navigate = useNavigate();
  const { activeProducts, productsLoading, isSkeleton } = useVendorCatalog({ withProducts: true });

  const rows = useMemo(() => {
    if (!activeProducts.length) return [];
    const first = activeProducts.slice(0, 6);
    const second = activeProducts.slice(6, 12);
    return second.length ? [first, second] : [first];
  }, [activeProducts]);

  const handleProductClick = useCallback((item) => {
    navigate(`/product/${slugify(item.name) || item.id || item._id}`, { state: { product: item } });
  }, [navigate]);

  const handleCategoryClick = useCallback((cat) => {
    navigate(`/product?category=${encodeURIComponent(cat)}`);
  }, [navigate]);

  if (isSkeleton || (productsLoading && !activeProducts.length)) {
    return <Skeleton variant="product-row" rows={2} count={5} />;
  }

  if (!rows.length) return null;

  return (
    <div className="w-full py-10">
      {rows.map((items, idx) => (
        <CardLayout
          key={idx}
          version="btnslide"
          cardVersion="product2"
          items={items}
          className={idx === 0 ? 'py-30' : 'py-10'}
          title="FEATURED PRODUCTS & POPULAR DESIGNS"
          onItemClick={handleProductClick}
          onCategoryClick={handleCategoryClick}
        />
      ))}
    </div>
  );
};

export default memo(ProductSection);
