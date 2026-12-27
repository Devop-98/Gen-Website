import React, { lazy, Suspense, memo } from 'react';
import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo';
import { carpetPatchBanner } from '../../utils';

const FilterSection = lazy(() => import('./sections/FilterSection'));
const PatchSection = lazy(() => import('../home/sections/PatchSection'));

const BREADCRUMBS = [
  { label: 'Home', path: '/' },
  { label: 'News & Media', path: '/blog' },
];

const PATCH_STYLE = {
  backgroundImage: `linear-gradient(90deg, rgba(10, 15, 25, 0.94) 0%, rgba(10, 15, 25, 0.82) 50%, rgba(10, 15, 25, 0.45) 100%), url(${carpetPatchBanner})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundAttachment: 'fixed',
};

const patchFallback = (
  <Container className="relative z-10" style={PATCH_STYLE}>
    <Skeleton variant="banner" height="280px" theme="translucent" className="my-20" />
  </Container>
);

const Blog = () => (
  <>
    <SEO page="blog" breadcrumbs={BREADCRUMBS} />
    <Banner title="News & Articles" desc="News & Media" breadcrumbs={BREADCRUMBS} />
    <Container>
      <Suspense fallback={<Skeleton variant="supplier" count={4} className="py-40" imageHeight="220px" />}>
        <FilterSection />
      </Suspense>
    </Container>
    <LazySection placeholderHeight="300px" placeholder={patchFallback}>
      <Suspense fallback={patchFallback}>
        <Container className="relative z-10" style={PATCH_STYLE}>
          <PatchSection />
        </Container>
      </Suspense>
    </LazySection>
  </>
);

export default memo(Blog);
