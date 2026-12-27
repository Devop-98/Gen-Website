import React, { useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';

import Heading from '../../../components/layout/generic/Heading';
import Skeleton from '../../../components/common/Skeleton';
import CardLayout, { useVendorCatalog } from '../../../components/layout/sections/CardLayout';
import { configData } from '../../../utils';

const CategorySection = memo(() => {
  const navigate = useNavigate();
  const { activeCategories, categoriesLoading } = useVendorCatalog({ withCategories: true });
  const categoryVersion = configData?.Category?.[0]?.CategoryVersion ?? 1;

  const handleCategoryClick = useCallback((cat) => {
    const query = typeof cat === 'object' ? (cat.categoryName || cat.name || cat.title || cat.id) : cat;
    navigate(`/product?category=${encodeURIComponent(query)}`);
  }, [navigate]);

  if (!categoriesLoading && !activeCategories.length) return null;

  return (
    <div className="w-full py-50">
      <Heading
        version="v1"
        tag="PRODUCT SCOPE"
        title="Stainless Steel & Carbon Steel Seamless Pipes, Flanges & Pipe Fittings"
        subtitle="Direct mill stockholder and leading exporter of ASTM/ASME certified Stainless Steel and Carbon Steel piping solutions."
      />
      {categoriesLoading && !activeCategories.length ? (
        <Skeleton variant="array-card" count={6} className="grid-cols-6 sm-grid-cols-3 gap-12 mt-30" imageHeight="100px" />
      ) : (
        <CardLayout version="category" variant={categoryVersion} items={activeCategories} onCategoryClick={handleCategoryClick} />
      )}
    </div>
  );
});

CategorySection.displayName = 'CategorySection';
export default CategorySection;
