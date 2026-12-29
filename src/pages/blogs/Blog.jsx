import React, { lazy, Suspense, memo } from 'react';
import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo/seoConfig';
import { useVendorConfig } from '../../feature';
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
    <Skeleton variant="patch" />
  </Container>
);

const patchSkeleton = (
  <Container className="relative z-10" style={{ background: 'var(--forth)', borderTop: '1px solid #e2e8f0' }}>
    <Skeleton variant="patch" />
  </Container>
);

const Blog = () => {
  const { flags } = useVendorConfig();
  return (
    <>
      <SEO page="blog" breadcrumbs={BREADCRUMBS} />
      <Banner title="News & Articles" desc="News & Media" breadcrumbs={BREADCRUMBS} />
      <Container>
        <Suspense fallback={<Skeleton variant="blog-list" count={4} />}>
          {flags.SKELETON ? (
            <Skeleton variant="blog-list" count={4} />
          ) : (
            <FilterSection />
          )}
        </Suspense>
      </Container>
      {flags.SKELETON ? (
        patchSkeleton
      ) : (
        <LazySection placeholderHeight="300px" placeholder={patchFallback}>
          <Suspense fallback={patchFallback}>
            <Container className="relative z-10" style={PATCH_STYLE}>
              <PatchSection />
            </Container>
          </Suspense>
        </LazySection>
      )}
    </>
  );
};

export default memo(Blog);
