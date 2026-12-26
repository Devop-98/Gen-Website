import React, { lazy, Suspense, memo } from 'react';

import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Banner from '../../components/layout/generic/Banner';
import { useVendorCatalog } from '../../components/layout/sections/CardLayout';
import SEO from '../../seo';
import { SectionFallback, carpetPatchBanner } from '../../utils';
import CatSection from './sections/CatSection';

const TrendingSection = lazy(() => import('../home/sections/TrendingSection'));
const OfferSection = lazy(() => import('../home/sections/OfferSection'));
const PatchSection = lazy(() => import('../home/sections/PatchSection'));

const PATCH_STYLE = {
  backgroundImage: `linear-gradient(90deg, rgba(10, 15, 25, 0.94) 0%, rgba(10, 15, 25, 0.82) 50%, rgba(10, 15, 25, 0.45) 100%), url(${carpetPatchBanner})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundAttachment: 'fixed',
};

const BREADCRUMBS = [
  { label: 'Home', path: '/' },
  { label: 'Categories', path: '/category' },
];

const Category = () => {
  const { activeCategories, categoriesLoading } = useVendorCatalog({ withCategories: true });

  return (
    <>
      <SEO page="category" breadcrumbs={BREADCRUMBS} />
      <Banner
        title="Product Categories"
        desc="Explore All Product Categories & Industrial Solutions"
        breadcrumbs={BREADCRUMBS}
      />
      <Container>
        <CatSection items={activeCategories} loading={categoriesLoading} />
      </Container>
      <LazySection placeholderHeight="360px" placeholder={<SectionFallback minHeight="360px" />}>
        <Suspense fallback={<SectionFallback minHeight="360px" />}>
          <Container style={{ background: 'var(--forth)' }}>
            <TrendingSection />
          </Container>
        </Suspense>
      </LazySection>
      <LazySection placeholderHeight="360px" placeholder={<SectionFallback minHeight="360px" />}>
        <Suspense fallback={<SectionFallback minHeight="360px" />}>
          <Container>
            <OfferSection />
          </Container>
        </Suspense>
      </LazySection>
      <LazySection placeholderHeight="300px" placeholder={<SectionFallback minHeight="300px" />}>
        <Suspense fallback={<SectionFallback minHeight="300px" />}>
          <Container className="relative z-10" style={PATCH_STYLE}>
            <PatchSection />
          </Container>
        </Suspense>
      </LazySection>
    </>
  );
};

export default memo(Category);
