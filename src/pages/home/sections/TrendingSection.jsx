import React, { memo, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import Heading from '../../../components/layout/generic/Heading';
import Skeleton from '../../../components/common/Skeleton';
import CardLayout, { useVendorCatalog } from '../../../components/layout/sections/CardLayout';
import { slugify } from '../../../utils';

const TrendingSection = () => {
  const navigate = useNavigate();
  const { activeProducts, productsLoading } = useVendorCatalog({ withProducts: true });

  const trendingProducts = useMemo(() => {
    const flagged = activeProducts.filter((item) => item.trending);
    return flagged.length ? flagged : activeProducts.slice(0, 6);
  }, [activeProducts]);

  const handleSelect = useCallback((item) => {
    navigate(`/product/${slugify(item.name) || item.id || item._id}`, { state: { product: item } });
  }, [navigate]);

  if (!productsLoading && !trendingProducts.length) return null;

  return (
    <div className="w-full py-50 sm-py-20">
      <Heading version="v2" tag="BEST SELLING PRODUCTS" title="Featured Products & Engineering Solutions" actionText="View All Products" actionLink="/product" />
      {productsLoading && !trendingProducts.length ? (
        <Skeleton variant="array-card" count={4} className="mt-20" imageHeight="240px" />
      ) : (
        <CardLayout version="slide" cardVersion="feature" className="mt-20" items={trendingProducts} onSelect={handleSelect} />
      )}
    </div>
  );
};

export default memo(TrendingSection);
