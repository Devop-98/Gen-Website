import React, { useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';

import Skeleton from '../../../components/common/Skeleton';
import CardLayout, { useVendorCatalog } from '../../../components/layout/sections/CardLayout';

const CatSection = memo(({ items = [], loading = false }) => {
  const navigate = useNavigate();
  const { isSkeleton } = useVendorCatalog();

  const handleCategoryClick = useCallback(
    (cat) => {
      const query = typeof cat === 'object' ? (cat.categoryName || cat.name || cat.title || cat.id) : cat;
      navigate(`/product?category=${encodeURIComponent(query)}`);
    },
    [navigate]
  );

  return (
    <div className="w-full py-60 sm-py-40">
      {isSkeleton || (loading && !items.length) ? (
        <Skeleton variant="array-card" count={6} className="grid-cols-3 sm-grid-cols-1 gap-20" imageHeight="180px" />
      ) : items.length > 0 ? (
        <CardLayout version="category" variant={3} showAll items={items} onCategoryClick={handleCategoryClick} />
      ) : (
        <div className="bg-forth rounded-10 p-40 text-center">
          <h3 className="head-text font-600 text-dark">No Categories Found</h3>
          <p className="text-gray mt-8">Product categories are being updated.</p>
        </div>
      )}
    </div>
  );
});

CatSection.displayName = 'CatSection';
export default CatSection;
