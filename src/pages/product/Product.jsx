import React, { lazy, Suspense, memo } from 'react';

import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import SEO from '../../seo';

const FilterSection = lazy(() => import('./sections/FilterSection'));

const BREADCRUMBS = [
  { label: 'Home', path: '/' },
  { label: 'Products', path: '/product' },
];

const Product = () => (
  <>
    <SEO page="product" breadcrumbs={BREADCRUMBS} />
    <Banner title="Products Collection" desc="Products" breadcrumbs={BREADCRUMBS} />
    <Container>
      <Suspense fallback={<Skeleton variant="array-card" count={5} className="grid-cols-5 sm-grid-cols-2 gap-12 py-40" imageHeight="220px" />}>
        <FilterSection showSpecify />
      </Suspense>
    </Container>
  </>
);

export default memo(Product);
