import React from 'react';
import Icon from '../../../components/common/Icon';
import Heading from '../../../components/layout/generic/Heading';

const HIGHLIGHTS = [
  {
    icon: 'Shield',
    title: 'Certified Quality Standards',
    desc: 'Every batch is tested to ASTM, ASME, and ISO specifications for durability, corrosion resistance, and dimensional precision.',
  },
  {
    icon: 'Award',
    title: 'Mill Test Certificates',
    desc: 'Complete chemical and mechanical test traceability delivered with every domestic and export consignment.',
  },
  {
    icon: 'Truck',
    fallbackIcon: 'Box',
    title: 'Pan-India & Global Dispatch',
    desc: 'Streamlined warehousing and multimodal logistics ensuring on-time industrial supply across India and overseas ports.',
  },
  {
    icon: 'Users',
    title: 'Dedicated Technical Support',
    desc: 'Experienced metallurgical and commercial specialists guiding custom sizing, grade selection, and rapid RFQ turnaround.',
  },
];

const DetailSection = React.memo(() => (
  <div className="py-60 w-full">
    <Heading
      version="v2"
      tag="WHY CHOOSE US"
      tagIcon="Award"
      title="Built on Precision & Reliability"
      subtitle="Supplying high-grade industrial materials, alloy solutions, and dependable commercial fulfillment."
      className="mb-30"
    />

    <div className="grid-cols-2 sm-grid-cols-1 gap-12">
      {HIGHLIGHTS.map((item) => (
        <div key={item.title} className="bg-forth rounded-10 p-20 flex items-start gap-14">
          <div className="icon-lg bg-primary text-white rounded-8 flex-shrink-0">
            <Icon name={item.fallbackIcon || item.icon} width="18" height="18" stroke="var(--white)" />
          </div>
          <div>
            <h4 className="mid-text font-600 text-dark">{item.title}</h4>
            <p className="small-text text-gray mt-6">{item.desc}</p>
          </div>
        </div>
      ))}
    </div>
  </div>
));

DetailSection.displayName = 'AboutDetailSection';

export default DetailSection;
