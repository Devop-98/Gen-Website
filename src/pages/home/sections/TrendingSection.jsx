import { memo, useMemo, useCallback } from 'react';
import { useNavigate } from 'react-router-dom';

import Heading from '../../../components/layout/generic/Heading';
import Skeleton from '../../../components/common/Skeleton';
import CardLayout, { useVendorCatalog } from '../../../components/layout/sections/CardLayout';
import { slugify } from '../../../utils';

const isTrendingItem = (item) => {
  const flag = item?.isTrending ?? item?.trending;
  return flag === true || flag === 'true';
};

const TrendingSection = () => {
  const navigate = useNavigate();
  const { activeProducts, productsLoading, isSkeleton } = useVendorCatalog({ withProducts: true });

  const trendingProducts = useMemo(
    () => activeProducts.filter(isTrendingItem),
    [activeProducts]
  );

  const handleSelect = useCallback((item) => {
    navigate(`/product/${slugify(item.name) || item.id || item._id}`, { state: { product: item } });
  }, [navigate]);

  if (!isSkeleton && !productsLoading && !trendingProducts.length) return null;

  if (isSkeleton || (productsLoading && !trendingProducts.length)) {
    return <Skeleton variant="trending" count={5} />;
  }

  return (
    <div className="w-full py-50 sm-py-20">
      <Heading version="v2" tag="BEST SELLING PRODUCTS" title="Featured Products & Engineering Solutions" actionText="View All Products" actionLink="/product" />
      <CardLayout version="slide" cardVersion="feature" className="mt-20" items={trendingProducts} onSelect={handleSelect} />
    </div>
  );
};

export default memo(TrendingSection);
