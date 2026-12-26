import React, { lazy, Suspense, memo, useMemo } from 'react';
import { useParams } from 'react-router-dom';

import LazySection from '../../components/common/LazySection';
import Container from '../../components/common/Container';
import Banner from '../../components/layout/generic/Banner';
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
  const brandKey = (brandName || 'jubilantmetal').toLowerCase().replace(/[^a-z0-9]/g, '');
  const displayName = useMemo(
    () => KNOWN_NAMES[brandKey] || (brandName ? brandName.charAt(0).toUpperCase() + brandName.slice(1) : 'Jubilant Metal And Alloys'),
    [brandKey, brandName]
  );

  const breadcrumbs = useMemo(() => [
    { label: 'Home', path: '/' },
    { label: 'Products', path: '/product' },
    { label: displayName, path: `/supplier/${brandKey}` },
  ], [displayName, brandKey]);

  return (
    <>
      <SEO
        title="Jubilant Metal And Alloys - Stainless Steel Pipes, Flanges, Fittings & Fasteners | Mumbai"
        description="Manufacturer, Stockist & Exporter of Stainless Steel Pipes, Tubes, Flanges, Pipe Fittings, Forged Fittings, Fasteners, Round Bars, Sheets & Plates. Girgaon, Mumbai - 400004."
        path={`/supplier/${brandKey}`}
        breadcrumbs={breadcrumbs}
      />
      <Banner
        title={displayName}
        desc="Your Trusted Partner in Stainless Steel & Alloy Products | Girgaon, Mumbai"
        breadcrumbs={breadcrumbs}
      />
      <Suspense fallback={<div className="w-full" style={{ minHeight: '600px' }} />}>
        <DetailSection supplierName={displayName} brandKey={brandKey} />
      </Suspense>
      <LazySection placeholderHeight="300px" placeholder={<div className="w-full" style={{ minHeight: '300px' }} />}>
        <Suspense fallback={<div className="w-full" style={{ minHeight: '300px' }} />}>
          <Container className="relative z-10" style={PATCH_STYLE}>
            <PatchSection />
          </Container>
        </Suspense>
      </LazySection>
    </>
  );
};

export default memo(Supplier);
