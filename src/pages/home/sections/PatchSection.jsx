import { memo } from 'react';

import Badge from '../../../components/common/Badge';
import { patchCMS } from '../../../utils/apiData';

const PatchSection = () => (
  <div className="w-full py-90 sm-py-40">
    <div className="w-75 sm-w-full">
      <Badge
        text={patchCMS?.badge || 'PREMIER MANUFACTURER'}
        icon="Award"
        bg="var(--primary)"
        textColor="var(--white)"
        iconColor="var(--white)"
        size="lg"
        shape="pill"
      />
      <h3 className="text-white large-text font-600 uppercase mt-15">
        {patchCMS?.title || 'Engineered Industrial Solutions Built for Global Supply'}
      </h3>
      <p className="text-white para-text font-400 mt-18 leading-relaxed" style={{ opacity: 0.9 }}>
        {patchCMS?.description || 'Delivering precision-grade materials, custom sizing, and dependable nationwide and export logistics tailored to commercial and industrial operations.'}
      </p>
    </div>
  </div>
);

export default memo(PatchSection);
