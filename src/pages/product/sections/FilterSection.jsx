import React from 'react';
import { useNavigate, useSearchParams, useLocation } from 'react-router-dom';

import Button from '../../../components/common/Button';
import Fields from '../../../components/forms/Fields';
import Modal from '../../../components/common/Modal';
import Skeleton from '../../../components/common/Skeleton';
import ProductCard from '../../../components/layout/sections/CardLayout';
import { getUsersApi } from '../../../api';
import { useProducts, useProductCategories, useUsers, normalizeUser, useVendorConfig } from '../../../feature';
import { findVendorByMobile, getStickyTop, matchesVendorRef, slugify, unwrapUserList } from '../../../utils';

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || '').trim();

const SORT_OPTIONS = [
  { label: 'Trending', value: 'trending' },
  { label: 'Price: Low to High', value: 'price-low' },
  { label: 'Price: High to Low', value: 'price-high' },
];

const DEFAULT_SPECIFY_PARAGRAPHS = [
  'PVC strip curtains are manufactured from premium-grade flexible polyvinyl chloride (PVC) engineered to form an effective thermal, environmental, and acoustic barrier across doorway openings. Designed with high optical clarity, UV resistance, and excellent tensile strength, these strip curtains minimize conditioned air loss in temperature-sensitive areas such as cold storages, blast freezers, warehouses, food processing units, and commercial spaces—reducing HVAC and refrigeration energy costs by up to 45% while facilitating unobstructed passage for personnel and motorized vehicles.',
  'In addition to exceptional thermal insulation, industrial PVC strip curtains effectively block airborne dust, dirt, pests, chemical fumes, and ambient noise to maintain strict workplace hygiene and safety standards. Available in versatile formulations including Standard Clear, Sub-Zero Polar Grade (-40°C), Anti-Insect Amber, and Heavy-Duty Ribbed profiles for high-traffic forklift bays, they integrate seamlessly with corrosion-resistant Stainless Steel (SS 304) hanging hardware for rapid installation, adjustable overlap configurations, and easy maintenance.',
];

export const ProductSpecify = React.memo(({ title, contentParagraphs, currentProduct }) => {
  const [isExpanded, setIsExpanded] = React.useState(false);

  const resolvedTitle =
    title ||
    (currentProduct?.productName || currentProduct?.name
      ? `About ${currentProduct.productName || currentProduct.name}`
      : 'About PVC Strip Curtains');

  const paragraphs = React.useMemo(() => {
    if (contentParagraphs?.length) return contentParagraphs;
    const desc = currentProduct?.description || currentProduct?.shortDesc;
    return desc ? [desc, ...DEFAULT_SPECIFY_PARAGRAPHS.slice(1)] : DEFAULT_SPECIFY_PARAGRAPHS;
  }, [contentParagraphs, currentProduct]);

  return (
    <div className="w-full pb-60">
      <div className="bg-forth p-40 sm-p-18 rounded-10">
        <h3 className="title-text text-dark font-600">{resolvedTitle}</h3>
        <p className={`${isExpanded ? '' : 'line-clamp4'} text-gray small-text font-400 mt-5`}>
          {paragraphs[0]}
        </p>
        {isExpanded &&
          paragraphs.slice(1).map((paragraph, index) => (
            <p key={index} className="text-gray small-text font-400 mt-10">
              {paragraph}
            </p>
          ))}
        {paragraphs.length > 1 && (
          <Button
            text={isExpanded ? 'View Less' : 'View More'}
            icon={isExpanded ? 'ChevronUp' : 'ChevronDown'}
            iconPosition="right"
            variant="outline"
            color="dark"
            border="dark"
            version="v0"
            className="rounded-20 mt-14"
            onClick={() => setIsExpanded((prev) => !prev)}
          />
        )}
      </div>
    </div>
  );
});
ProductSpecify.displayName = 'ProductSpecify';

const parseNumPrice = (p) => {
  const raw = p?.rawPrice ?? p?.price;
  if (typeof raw === 'number') return Number.isFinite(raw) ? raw : 0;
  const n = parseFloat(String(raw || '').replace(/[^0-9.]/g, ''));
  return Number.isFinite(n) ? n : 0;
};

const getCatId = (c) => String(c?._id?.$oid || c?._id || c?.id || '').trim();
const getCatName = (c) => c?.categoryName || c?.name || c?.title || '';

const FilterTopBar = React.memo(({
  isFilterVisible,
  totalCount,
  activeCount,
  compareEnabled,
  sortBy,
  onToggleFilter,
  onCompareChange,
  onSortChange,
}) => (
  <div className="flex sm-grid-cols-1 items-center w-full gap-12 justify-between">
    <div className="flex items-center gap-12">
      <Button
        onClick={onToggleFilter}
        icon="Filter"
        text={`Filter By${activeCount ? ` (${activeCount})` : ''}`}
        iconWidth="11"
        iconHeight="11"
        version="v2"
        variant={isFilterVisible ? 'primary' : 'outline'}
        color={isFilterVisible ? 'white' : 'dark'}
        bg={isFilterVisible ? 'dark' : 'tertiary'}
        className="rounded-30 font-500"
      />
      <p className="small-text text-gray font-500">{totalCount} Products</p>
    </div>

    <div className="flex items-center gap-12">
      <div className="flex items-center gap-8">
        <p className="small-text font-500 text-dark">Compare:</p>
        <Fields type="switch" value={compareEnabled} onChange={onCompareChange} />
      </div>

      <div className="flex items-center gap-8">
        <p className="small-text font-500 text-dark">Sort by:</p>
        <div style={{ width: '170px' }}>
          <Fields type="select" version="v2" value={sortBy} onChange={onSortChange} options={SORT_OPTIONS} />
        </div>
      </div>
    </div>
  </div>
));
FilterTopBar.displayName = 'FilterTopBar';

const FilterSidebarContent = React.memo(({
  availability,
  onAvailabilityChange,
  availabilityOptions,
  selectedCategories,
  onCategoryChange,
  categoryOptions,
  priceMax,
  maxPriceLimit,
  onPriceChange,
  selectedColors,
  colorFilters,
  onToggleColor,
}) => (
  <div className="pr-10 pl-5 pb-50 sm-pb-5">
    <div className="bordb pb-20">
      <h4 className="headmini-text font-500 text-dark mb-12">Price Range</h4>
      <Fields type="slider" min={0} max={maxPriceLimit} step={10} value={priceMax} onChange={onPriceChange} />
    </div>

    <div className="bordb py-20">
      <h4 className="headmini-text font-500 text-dark mb-12">Availability</h4>
      <Fields type="checkbox" options={availabilityOptions} position="y" value={availability} onChange={onAvailabilityChange} />
    </div>

    {categoryOptions.length > 0 && (
      <div className="bordb py-20">
        <h4 className="headmini-text font-500 text-dark mb-12">Category</h4>
        <Fields type="checkbox" options={categoryOptions} position="y" value={selectedCategories} onChange={onCategoryChange} />
      </div>
    )}

    {colorFilters.length > 0 && (
      <div className="py-20">
        <h4 className="headmini-text font-500 text-dark mb-12">Color</h4>
        <div className="flex flex-column gap-10">
          {colorFilters.map((c) => {
            const isSelected = selectedColors.includes(c.color);
            return (
              <div
                key={c.color}
                onClick={() => onToggleColor(c.color)}
                className="flex items-center justify-between cursor-pointer"
              >
                <div className="flex items-center gap-8">
                  <span
                    style={{
                      width: '16px',
                      height: '16px',
                      borderRadius: '10px',
                      backgroundColor: c.color,
                      outline: isSelected ? '1px solid var(--danger)' : '1px solid var(--white)',
                      outlineOffset: '2px',
                    }}
                  />
                  <p className={`small-text font-400 ${isSelected ? 'text-danger' : 'text-gray'}`}>{c.name}</p>
                </div>
                <p className={`mini-text font-400 ${isSelected ? 'text-danger' : 'text-gray'}`}>{c.count}</p>
              </div>
            );
          })}
        </div>
      </div>
    )}
  </div>
));
FilterSidebarContent.displayName = 'FilterSidebarContent';

const FilterSection = ({ showSpecify = false }) => {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const location = useLocation();
  const [apiVendorUser, setApiVendorUser] = React.useState(null);

  const { users } = useUsers();
  const { flags } = useVendorConfig();
  const isSkeleton = flags.SKELETON;
  const { products, loading, lastFetchedAt: productsLastFetchedAt, getProducts } = useProducts();
  const { productCategories, lastFetchedAt: categoriesLastFetchedAt, getProductCategories } = useProductCategories();

  const fetchProductFilterData = React.useCallback((force = false) => {
    const baseParams = { limit: 100, isDeleted: false, isActive: true, website: true };
    if (force || !products?.length || !productsLastFetchedAt) getProducts({ ...baseParams, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => { });
    if (force || !productCategories?.length || !categoriesLastFetchedAt) getProductCategories({ ...baseParams, ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }) }).catch(() => { });
    if (VENDOR_MOBILE && (force || !users?.length)) {
      getUsersApi({ ...baseParams, mobile: VENDOR_MOBILE })
        .then((res) => {
          const found = findVendorByMobile(unwrapUserList(res).map(normalizeUser), VENDOR_MOBILE);
          if (found) setApiVendorUser(found);
        })
        .catch(() => { });
    }
  }, [getProducts, getProductCategories, products?.length, productsLastFetchedAt, productCategories?.length, categoriesLastFetchedAt, users?.length]);

  React.useEffect(() => {
    fetchProductFilterData(false);
  }, [fetchProductFilterData]);

  React.useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onRealtime = (e) => {
      const entityType = e?.detail?.entityType;
      if (!entityType || ['Product', 'ProductCategory', 'User'].includes(entityType)) fetchProductFilterData(true);
    };
    window.addEventListener('realtime-entity-updated', onRealtime);
    return () => window.removeEventListener('realtime-entity-updated', onRealtime);
  }, [fetchProductFilterData]);

  const vendorUser = React.useMemo(
    () => (VENDOR_MOBILE ? findVendorByMobile([...(apiVendorUser ? [apiVendorUser] : []), ...(users || [])], VENDOR_MOBILE) : null),
    [apiVendorUser, users]
  );

  const activeCategories = React.useMemo(
    () => (productCategories || []).filter((c) => c && !c.isDeleted && c.isActive !== false && matchesVendorRef(c, vendorUser, VENDOR_MOBILE)),
    [productCategories, vendorUser]
  );

  const activeProducts = React.useMemo(() => {
    const catById = new Map();
    activeCategories.forEach((c) => {
      [c._id?.$oid, c._id, c.id].filter(Boolean).forEach((k) => catById.set(String(k), getCatName(c)));
    });
    return (products || [])
      .filter((p) => p && !p.isBanner && !p.isDeleted && p.isActive !== false && matchesVendorRef(p, vendorUser, VENDOR_MOBILE))
      .map((p) => {
        const numPrice = parseNumPrice(p);
        const catId = String(p.categoryId?._id || p.categoryId?.id || p.categoryId || '').trim();
        const catName = p.category || p.categoryName || p.categoryId?.categoryName || catById.get(catId) || '';
        const name = p.productName || p.name || p.title || 'Product';
        const inStock = typeof p.inStock === 'boolean' ? p.inStock : Number(p.totalStock ?? p.stockCount ?? 1) > 0;
        return {
          ...p,
          id: String(p.id || p._id || ''),
          name,
          category: catName,
          catId,
          numPrice,
          price: numPrice || p.price,
          priceFormatted: p.priceFormatted || (numPrice ? `₹${numPrice}` : 'Price on Request'),
          inStock,
        };
      });
  }, [products, activeCategories, vendorUser]);

  const maxPriceLimit = React.useMemo(() => {
    const maxVal = Math.max(...activeProducts.map((p) => p.numPrice), 300);
    return Math.ceil(maxVal / 50) * 50;
  }, [activeProducts]);

  const [compareEnabled, setCompareEnabled] = React.useState(false);
  const [sortBy, setSortBy] = React.useState('trending');
  const [priceMax, setPriceMax] = React.useState(null);
  const [selectedCategories, setSelectedCategories] = React.useState([]);
  const [selectedColors, setSelectedColors] = React.useState([]);
  const [availability, setAvailability] = React.useState([]);
  const [isFilterVisible, setIsFilterVisible] = React.useState(false);
  const [isMobileFilterOpen, setIsMobileFilterOpen] = React.useState(false);

  const effectivePriceMax = priceMax ?? maxPriceLimit;

  React.useEffect(() => {
    const catQuery =
      searchParams.get('category') ||
      searchParams.get('categoryId') ||
      location.state?.categoryId ||
      location.state?.categoryName ||
      location.state?.category;

    if (!catQuery) return;
    const q = String(catQuery).trim().toLowerCase();
    const matched = activeCategories.find(
      (c) =>
        getCatId(c).toLowerCase() === q ||
        String(c.id || '').toLowerCase() === q ||
        getCatName(c).toLowerCase() === q ||
        String(c.slug || '').toLowerCase() === q
    );
    setSelectedCategories([matched ? getCatId(matched) : String(catQuery)]);
    if (typeof window !== 'undefined' && window.innerWidth > 768) setIsFilterVisible(true);
  }, [searchParams, location.state, activeCategories]);

  const categoryOptions = React.useMemo(
    () =>
      activeCategories.map((cat) => {
        const cid = getCatId(cat);
        const cname = getCatName(cat);
        const count = activeProducts.filter((p) => p.catId === cid || p.category.toLowerCase() === cname.toLowerCase()).length;
        return { label: `${cname}${count ? ` (${count})` : ''}`, value: cid };
      }),
    [activeCategories, activeProducts]
  );

  const availabilityOptions = React.useMemo(() => {
    const inCount = activeProducts.filter((p) => p.inStock).length;
    const outCount = activeProducts.length - inCount;
    return [
      { label: `In Stock (${inCount})`, value: 'in-stock' },
      { label: `Out of Stock (${outCount})`, value: 'out-of-stock' },
    ];
  }, [activeProducts]);

  const colorFilters = React.useMemo(() => {
    const counts = {};
    activeProducts.forEach((p) => {
      if (Array.isArray(p.colors)) {
        p.colors.forEach((hex) => {
          const norm = String(hex || '').toLowerCase().trim();
          if (norm) counts[norm] = (counts[norm] || 0) + 1;
        });
      }
    });
    return Object.entries(counts).map(([color, count]) => ({ color, name: color, count }));
  }, [activeProducts]);

  const handleToggleFilter = React.useCallback(() => {
    if (typeof window !== 'undefined' && window.innerWidth <= 768) setIsMobileFilterOpen(true);
    else setIsFilterVisible((prev) => !prev);
  }, []);

  const handleToggleColor = React.useCallback((color) => {
    setSelectedColors((prev) => (prev.includes(color) ? prev.filter((c) => c !== color) : [...prev, color]));
  }, []);

  const handleResetFilters = React.useCallback(() => {
    setPriceMax(maxPriceLimit);
    setSelectedCategories([]);
    setSelectedColors([]);
    setAvailability([]);
  }, [maxPriceLimit]);

  const handleProductClick = React.useCallback(
    (item) => {
      const target = slugify(item.name) || item.id || item._id;
      navigate(`/product/${target}`, { state: { product: item } });
    },
    [navigate]
  );

  const filteredProducts = React.useMemo(() => {
    return activeProducts
      .filter((item) => {
        if (availability.length === 1) {
          if (availability.includes('in-stock') && !item.inStock) return false;
          if (availability.includes('out-of-stock') && item.inStock) return false;
        }
        if (selectedCategories.length > 0) {
          const matchesCat = selectedCategories.some((catVal) => {
            const catObj = activeCategories.find((c) => getCatId(c) === String(catVal) || getCatName(c) === catVal);
            const catObjName = catObj ? getCatName(catObj).toLowerCase() : '';
            return (
              item.catId === String(catVal) ||
              item.category.toLowerCase() === String(catVal).toLowerCase() ||
              (catObj && (item.catId === getCatId(catObj) || item.category.toLowerCase() === catObjName))
            );
          });
          if (!matchesCat) return false;
        }
        if (item.numPrice > effectivePriceMax) return false;
        if (selectedColors.length > 0 && !item.colors?.some((c) => selectedColors.includes(String(c).toLowerCase()))) {
          return false;
        }
        return true;
      })
      .sort((a, b) => {
        if (sortBy === 'trending') return Boolean(b.trending) - Boolean(a.trending);
        if (sortBy === 'price-low') return a.numPrice - b.numPrice;
        if (sortBy === 'price-high') return b.numPrice - a.numPrice;
        return 0;
      });
  }, [activeProducts, activeCategories, availability, selectedCategories, effectivePriceMax, selectedColors, sortBy]);

  const activeFiltersCount =
    selectedCategories.length +
    selectedColors.length +
    availability.length +
    (effectivePriceMax < maxPriceLimit ? 1 : 0);

  const filterProps = {
    availability,
    onAvailabilityChange: (val) => setAvailability(Array.isArray(val) ? val : []),
    availabilityOptions,
    selectedCategories,
    onCategoryChange: (val) => setSelectedCategories(Array.isArray(val) ? val : []),
    categoryOptions,
    priceMax: effectivePriceMax,
    maxPriceLimit,
    onPriceChange: (val) => setPriceMax(Number(val) || 0),
    selectedColors,
    colorFilters,
    onToggleColor: handleToggleColor,
  };

  return (
    <div>
      <div className="w-full py-40">
        <FilterTopBar
          isFilterVisible={isFilterVisible}
          totalCount={filteredProducts.length}
          activeCount={activeFiltersCount}
          compareEnabled={compareEnabled}
          sortBy={sortBy}
          onToggleFilter={handleToggleFilter}
          onCompareChange={setCompareEnabled}
          onSortChange={setSortBy}
        />

        <div className="mt-30 flex sm-grid-cols-1 items-start gap-12">
          {isFilterVisible && (
            <div className="w-20 sm-hidden overflow-auto h-550 sticky" style={{ top: getStickyTop(flags) }}>
              <FilterSidebarContent {...filterProps} />
            </div>
          )}

          <div className={isFilterVisible ? 'w-80 sm-w-full' : 'w-full'}>
            {isSkeleton || (loading && !activeProducts.length) ? (
              <div className={`${isFilterVisible ? 'grid-cols-4' : 'grid-cols-5'} sm-grid-cols-2 gap-12`}>
                {[1, 2, 3, 4].map((n) => (
                  <Skeleton key={n} variant="card" />
                ))}
              </div>
            ) : filteredProducts.length > 0 ? (
              <div className={`${isFilterVisible ? 'grid-cols-4' : 'grid-cols-5'} sm-grid-cols-2 gap-12`}>
                {filteredProducts.map((item) => (
                  <ProductCard
                    version="product2"
                    key={item.id || item._id}
                    item={item}
                    onProductClick={handleProductClick}
                    isFluid
                  />
                ))}
              </div>
            ) : (
              <div className="bg-forth rounded-10 p-40 text-center">
                <h3 className="head-text font-600 text-dark">No Products Found</h3>
                <p className="text-gray mt-8 mb-20">No products match your selected filters.</p>
                {activeFiltersCount > 0 && (
                  <Button text="Reset Filters" version="v2" bg="primary" color="white" onClick={handleResetFilters} />
                )}
              </div>
            )}
          </div>
        </div>

        <Modal
          type="sidebar"
          placement="left"
          size="sm"
          title="Filters"
          isOpen={isMobileFilterOpen}
          onClose={() => setIsMobileFilterOpen(false)}
          footer={
            <div className="flex items-center gap-12 w-full">
              <Button text="Reset" version="v2" variant="outline" color="dark" className="w-50" onClick={handleResetFilters} />
              <Button
                text="Apply"
                version="v2"
                variant="primary"
                color="white"
                bg="primary"
                className="w-50"
                onClick={() => setIsMobileFilterOpen(false)}
              />
            </div>
          }
        >
          <FilterSidebarContent {...filterProps} />
        </Modal>
      </div>

      {showSpecify && <ProductSpecify />}
    </div>
  );
};

export default React.memo(FilterSection);
