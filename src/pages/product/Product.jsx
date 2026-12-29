import React, { lazy, Suspense, memo } from 'react';

import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo/seoConfig';
import { useVendorConfig } from '../../feature';

const FilterSection = lazy(() => import('./sections/FilterSection'));

const BREADCRUMBS = [
  { label: 'Home', path: '/' },
  { label: 'Products', path: '/product' },
];

const Product = () => {
  const { flags } = useVendorConfig();

  return (
    <>
      <SEO page="product" breadcrumbs={BREADCRUMBS} />
      <Banner title="Products Collection" desc="Products" breadcrumbs={BREADCRUMBS} />
      <Container>
        <Suspense fallback={<Skeleton variant="product-page" count={5} />}>
          {flags.SKELETON ? (
            <Skeleton variant="product-page" count={5} />
          ) : (
            <FilterSection showSpecify />
          )}
        </Suspense>
      </Container>
    </>
  );
};

export default memo(Product);
