import React, { useCallback, memo } from 'react';
import { useNavigate } from 'react-router-dom';

import Heading from '../../../components/layout/generic/Heading';
import CardLayout, { useVendorCatalog } from '../../../components/layout/sections/CardLayout';
import { configData } from '../../../utils';

const CategorySection = memo(() => {
  const navigate = useNavigate();
  const { activeCategories } = useVendorCatalog({ withCategories: true });
  const categoryVersion = configData?.Category?.[0]?.CategoryVersion ?? 1;

  const handleCategoryClick = useCallback((cat) => {
    const query = typeof cat === 'object' ? (cat.categoryName || cat.name || cat.title || cat.id) : cat;
    navigate(`/product?category=${encodeURIComponent(query)}`);
  }, [navigate]);

  if (!activeCategories.length) return null;

  return (
    <div className="w-full py-50">
      <Heading
        version="v1"
        tag="PRODUCT SCOPE"
        title="Stainless Steel & Carbon Steel Seamless Pipes, Flanges & Pipe Fittings"
        subtitle="Direct mill stockholder and leading exporter of ASTM/ASME certified Stainless Steel and Carbon Steel piping solutions."
      />
      <CardLayout version="category" variant={categoryVersion} items={activeCategories} onCategoryClick={handleCategoryClick} />
    </div>
  );
});

CategorySection.displayName = 'CategorySection';
export default CategorySection;
