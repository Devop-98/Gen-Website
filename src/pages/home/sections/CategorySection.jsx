import React, { useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';

import Heading from '../../../components/layout/generic/Heading';
import Skeleton from '../../../components/common/Skeleton';
import CardLayout, { useVendorCatalog } from '../../../components/layout/sections/CardLayout';

const CategorySection = memo(() => {
  const navigate = useNavigate();
  const { activeCategories, categoriesLoading, isSkeleton } = useVendorCatalog({ withCategories: true });

  const handleCategoryClick = useCallback((cat) => {
    const query = typeof cat === 'object' ? (cat.categoryName || cat.name || cat.title || cat.id) : cat;
    navigate(`/product?category=${encodeURIComponent(query)}`);
  }, [navigate]);

  if (!isSkeleton && !categoriesLoading && !activeCategories.length) return null;

  return (
    <div className="w-full py-50">
      <Heading
        version="v1"
        tag="PRODUCT SCOPE"
        title="Stainless Steel & Carbon Steel Seamless Pipes, Flanges & Pipe Fittings"
        subtitle="Direct mill stockholder and leading exporter of ASTM/ASME certified Stainless Steel and Carbon Steel piping solutions."
        actionText="View All"
        actionLink="/category"
      />
      {isSkeleton || (categoriesLoading && !activeCategories.length) ? (
        <div className="grid-cols-6 md-grid-cols-3 sm-grid-cols-2 gap-12 mt-30">
          {Array.from({ length: 6 }, (_, idx) => (
            <div key={idx} className="bg-white border-ec rounded-5 p-20 flex flex-column items-center justify-center gap-12">
              <Skeleton variant="circle" width="72px" height="72px" />
              <Skeleton width="70%" height="12px" />
            </div>
          ))}
        </div>
      ) : (
        <CardLayout version="category" variant={1} items={activeCategories.slice(0, 6)} onCategoryClick={handleCategoryClick} />
      )}
    </div>
  );
});

CategorySection.displayName = 'CategorySection';
export default CategorySection;
