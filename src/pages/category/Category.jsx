import React, { lazy, Suspense, memo } from 'react';

import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import { useVendorCatalog } from '../../components/layout/sections/CardLayout';
import SEO from '../../seo/seoConfig';
import { carpetPatchBanner } from '../../utils';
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

const FORTH_STYLE = { background: 'var(--forth)' };

const CATEGORY_SECTIONS = [
  {
    id: 'trending',
    Component: TrendingSection,
    minHeight: '360px',
    containerStyle: FORTH_STYLE,
    skeleton: <Skeleton variant="trending" count={5} />,
  },
  {
    id: 'offer',
    Component: OfferSection,
    minHeight: '360px',
    skeleton: <Skeleton variant="offer" count={3} />,
  },
  {
    id: 'patch',
    Component: PatchSection,
    minHeight: '300px',
    containerClass: 'relative z-10',
    containerStyle: PATCH_STYLE,
    skeletonStyle: { background: 'var(--forth)', borderTop: '1px solid #e2e8f0' },
    skeleton: <Skeleton variant="patch" />,
  },
];

const Category = () => {
  const { activeCategories, categoriesLoading, isSkeleton } = useVendorCatalog({ withCategories: true });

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
      {CATEGORY_SECTIONS.map(({ id, Component, minHeight, containerClass, containerStyle, skeletonStyle, skeleton }) => {
        const placeholder = <Container className={containerClass} style={isSkeleton ? (skeletonStyle || containerStyle) : containerStyle}>{skeleton}</Container>;
        if (isSkeleton) return <React.Fragment key={id}>{placeholder}</React.Fragment>;
        return (
          <LazySection key={id} placeholderHeight={minHeight} placeholder={placeholder}>
            <Container className={containerClass} style={containerStyle}>
              <Suspense fallback={skeleton}>
                <Component />
              </Suspense>
            </Container>
          </LazySection>
        );
      })}
    </>
  );
};

export default memo(Category);
