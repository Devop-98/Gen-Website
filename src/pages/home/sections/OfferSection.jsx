import React, { useState, useCallback, useEffect, useMemo, memo } from 'react';
import { useNavigate } from 'react-router-dom';

import Image from '../../../components/common/Image';
import Button from '../../../components/common/Button';
import Badge from '../../../components/common/Badge';
import Skeleton from '../../../components/common/Skeleton';
import Heading from '../../../components/layout/generic/Heading';
import CardLayout, { useVendorCatalog } from '../../../components/layout/sections/CardLayout';
import { useCart } from '../../../feature';
import { resolveImagePath, slugify } from '../../../utils';

const ShopLookPopup = memo(({ products = [], onClose, onProductClick }) => (
  <div
    className="absolute rounded-10 bg-white top-0 right-0 p-12 m-20 z-20"
    style={{ width: '280px', maxWidth: 'calc(100% - 48px)' }}
    onClick={(e) => e.stopPropagation()}
  >
    <div className="flex items-center justify-between pb-12 bordb">
      <div className="flex items-center gap-8">
        <h4 className="headmini-text font-500 text-dark capitalize">Material Scope</h4>
        <Badge text={`${products.length} items`} size="xs" color="forth" shape="rounded" />
      </div>
      <Button aria-label="Close shop look" onClick={onClose} icon="Close" iconWidth="14" iconHeight="14" version="icon" bg="forth" color="danger" />
    </div>

    <div className="grid-cols-1">
      {products.map((p, idx) => (
        <div
          key={p.id || idx}
          onClick={() => onProductClick(p)}
          className={`flex items-center justify-between gap-12 py-10 cursor-pointer group ${idx < products.length - 1 ? 'bordb' : ''}`}
        >
          <div className="flex items-center gap-12 overflow-hidden">
            <Image src={resolveImagePath(p.image)} alt={p.name} width="45px" height="45px" className="flex object-cover rounded-5 flex-shrink-0" style={{ width: '45px', height: '45px' }} />
            <div className="overflow-hidden w-85">
              <h5 className="headmini-text font-600 text-dark line-clamp1">{p.name}</h5>
              <div className="flex items-center gap-6 mt-2">
                <p className={`mini-text font-500 ${p.originalPrice ? 'text-danger' : 'text-dark'}`}>{p.priceFormatted || p.price}</p>
                {p.originalPrice && <p className="mini-text text-gray line-through font-400">{p.originalPrice}</p>}
              </div>
            </div>
          </div>

          <Button
            aria-label={`View ${p.name}`}
            onClick={(e) => { e.stopPropagation(); onProductClick(p); }}
            icon="ChevronRight"
            iconWidth="12"
            iconHeight="12"
            iconStrokeWidth="2.5"
            version="icon"
            variant="outline"
            color="dark"
            border="gray"
            className="rounded-full flex-shrink-0 group-hover:bg-primary group-hover:text-white group-hover:border-primary transition-colors"
            style={{ width: '28px', height: '28px' }}
          />
        </div>
      ))}
    </div>
  </div>
));
ShopLookPopup.displayName = 'ShopLookPopup';

const SpaceCard = memo(({ space, isFirst, isMobile, isOpen, onToggle, onProductClick }) => (
  <div
    className="rounded-10 relative overflow-hidden h-450 sm-h-400 flex-shrink-0"
    style={{ minWidth: isMobile ? (isFirst ? '360px' : '340px') : isFirst ? '650px' : '390px' }}
  >
    <Image src={resolveImagePath(space.image)} alt={space.title} className="w-full h-full flex object-cover" />
    {isOpen && <ShopLookPopup products={space.products} onClose={onToggle} onProductClick={onProductClick} />}
    <Badge
      text={space.products.length}
      icon="Bag"
      iconSize={12}
      iconStrokeWidth="2"
      shape="pill"
      size="md"
      color="white"
      onClick={onToggle}
      className="absolute z-10 bottom-0 right-0 m-15"
      aria-label={`Shop ${space.products.length} items from this look`}
    />
  </div>
));
SpaceCard.displayName = 'SpaceCard';

const OfferSection = () => {
  const navigate = useNavigate();
  const { addToCart } = useCart();
  const { activeProducts, activeCategories, productsLoading, categoriesLoading } = useVendorCatalog({ withProducts: true, withCategories: true });

  const [activeLookId, setActiveLookId] = useState(null);
  const [isMobile, setIsMobile] = useState(() => (typeof window !== 'undefined' ? window.innerWidth < 768 : false));

  useEffect(() => {
    const onResize = () => setIsMobile(window.innerWidth < 768);
    window.addEventListener('resize', onResize);
    return () => window.removeEventListener('resize', onResize);
  }, []);

  const spaces = useMemo(() => {
    if (!activeProducts.length) return [];
    const grouped = activeCategories
      .map((cat) => {
        const cid = String(cat._id?.$oid || cat._id || cat.id || '');
        const cname = cat.categoryName || cat.name || cat.title || '';
        const catItems = activeProducts.filter(
          (p) => String(p.categoryId?._id || p.categoryId || '') === cid || String(p.category || '').toLowerCase() === cname.toLowerCase()
        );
        if (!catItems.length) return null;
        return { id: cid || cname, title: cname, image: cat.image || cat.avatar || cat.icon || catItems[0].image, products: catItems.slice(0, 3) };
      })
      .filter(Boolean);
    return grouped.length ? grouped : [{ id: 'featured', title: 'Featured Packages', image: activeProducts[0].image, products: activeProducts.slice(0, 3) }];
  }, [activeProducts, activeCategories]);

  useEffect(() => {
    if (spaces.length && activeLookId === null) setActiveLookId(spaces[0].id);
  }, [spaces, activeLookId]);

  const handleProductClick = useCallback((p) => {
    addToCart(p);
    navigate(`/product/${slugify(p.name) || p.id || p._id}`, { state: { product: p } });
  }, [addToCart, navigate]);

  const isLoading = (productsLoading || categoriesLoading) && !spaces.length;
  if (!isLoading && !spaces.length) return null;

  return (
    <div className="w-full py-40">
      <Heading
        version="v2"
        tag="ENGINEERED PRODUCT PACKAGES"
        title="Stainless Steel & Carbon Steel Seamless Pipes, Flanges & Pipe Fittings"
        subtitle="Browse ASTM/ASME specified piping components from Jubilant Metal's product range."
      />
      {isLoading ? (
        <Skeleton variant="array-card" count={3} className="grid-cols-3 sm-grid-cols-1 gap-12 mt-30" imageHeight="320px" />
      ) : (
        <CardLayout
          version="slide"
          className="mt-30"
          scrollStep={420}
          items={spaces}
          renderItem={(space, index) => (
            <SpaceCard
              key={space.id}
              space={space}
              isFirst={index === 0}
              isMobile={isMobile}
              isOpen={activeLookId === space.id}
              onToggle={() => setActiveLookId((prev) => (prev === space.id ? null : space.id))}
              onProductClick={handleProductClick}
            />
          )}
        />
      )}
    </div>
  );
};

export default memo(OfferSection);
