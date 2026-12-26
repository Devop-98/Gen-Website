import React, { lazy, Suspense, memo } from 'react';

import Container from '../../components/common/Container';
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
    <Suspense fallback={<div className="w-full" style={{ minHeight: '600px' }} />}>
      <Container>
        <div>
          <FilterSection showSpecify />
        </div>
      </Container>
    </Suspense>
  </>
);

export default memo(Product);
