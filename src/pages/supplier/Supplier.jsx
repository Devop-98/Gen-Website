import React, { lazy, Suspense, memo, useMemo } from 'react';
import { useParams } from 'react-router-dom';

import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Skeleton from '../../components/common/Skeleton';
import Banner from '../../components/layout/generic/Banner';
import { useVendorCatalog } from '../../components/layout/sections/CardLayout';
import SEO from '../../seo';
import { metalPatchBanner } from '../../utils';

const DetailSection = lazy(() => import('./sections/DetailSection'));
const PatchSection = lazy(() => import('../home/sections/PatchSection'));

const PATCH_STYLE = {
  backgroundImage: `linear-gradient(90deg, rgba(10, 15, 25, 0.94) 0%, rgba(10, 15, 25, 0.82) 50%, rgba(10, 15, 25, 0.45) 100%), url(${metalPatchBanner})`,
  backgroundPosition: 'center',
  backgroundSize: 'cover',
  backgroundRepeat: 'no-repeat',
  backgroundAttachment: 'fixed',
};

const KNOWN_NAMES = {
  foxecom: 'Jubilant Metal And Alloys',
  united: 'Jubilant Metal And Alloys',
  unitedbrothers: 'Jubilant Metal And Alloys',
  jubilant: 'Jubilant Metal And Alloys',
  jubilantmetal: 'Jubilant Metal And Alloys',
  jubilantmetalandalloys: 'Jubilant Metal And Alloys',
  ashmita: 'Jubilant Metal And Alloys',
  ashmitaenterprises: 'Jubilant Metal And Alloys',
  ashmitavinyls: 'Jubilant Metal And Alloys',
  wsi: 'Jubilant Metal And Alloys',
};

const Supplier = () => {
  const { brandName } = useParams();
  const { vendorUser } = useVendorCatalog();
  const brandKey = (brandName || 'jubilantmetal').toLowerCase().replace(/[^a-z0-9]/g, '');
  const displayName = useMemo(
    () =>
      vendorUser?.fullname ||
      vendorUser?.name ||
      KNOWN_NAMES[brandKey] ||
      (brandName ? brandName.charAt(0).toUpperCase() + brandName.slice(1) : 'Jubilant Metal And Alloys'),
    [vendorUser, brandKey, brandName]
  );

  const breadcrumbs = useMemo(() => [
    { label: 'Home', path: '/' },
    { label: 'Products', path: '/product' },
    { label: displayName, path: brandName ? `/supplier/${brandKey}` : '/supplier' },
  ], [displayName, brandKey, brandName]);

  const patchFallback = (
    <Container className="relative z-10" style={PATCH_STYLE}>
      <Skeleton variant="banner" height="280px" theme="translucent" className="my-20" />
    </Container>
  );

  return (
    <>
      <SEO
        title={`${displayName} - Verified Supplier & Product Catalog`}
        description={`Browse verified product catalog, business factsheet, and certifications for ${displayName}.`}
        path={brandName ? `/supplier/${brandKey}` : '/supplier'}
        breadcrumbs={breadcrumbs}
      />
      <Banner
        title={displayName}
        desc="Verified Supplier, Stockist & Manufacturer Product Catalog"
        breadcrumbs={breadcrumbs}
      />
      <Suspense fallback={<Container><Skeleton variant="supplier" className="py-40" /></Container>}>
        <DetailSection supplierName={displayName} brandKey={brandKey} />
      </Suspense>
      <LazySection placeholderHeight="300px" placeholder={patchFallback}>
        <Suspense fallback={patchFallback}>
          <Container className="relative z-10" style={PATCH_STYLE}>
            <PatchSection />
          </Container>
        </Suspense>
      </LazySection>
    </>
  );
};

export default memo(Supplier);
