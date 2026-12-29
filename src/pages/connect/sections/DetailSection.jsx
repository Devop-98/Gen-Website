import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';

import Icon from '../../../components/common/Icon';
import Skeleton from '../../../components/common/Skeleton';
import FormBuilder from '../../../components/forms/FormBuilder';
import Heading from '../../../components/layout/generic/Heading';
import { showToast } from '../../../components/common/Toast';

import { getUsersApi, createLeadApi } from '../../../api';
import { useUsers, normalizeUser, useVendorConfig } from '../../../feature';
import {
  buildLeadMeta,
  findVendorByMobile,
  formatVendorAddress,
  parseSocialArray,
  sendEmail,
  unwrapUserList,
  useCurrentUser,
} from '../../../utils';

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || '').trim();

const BASE_ENQUIRY_FIELDS = [
  { name: 'name', label: 'Name', type: 'text', placeholder: 'Enter your name', validation: { required: true } },
  { name: 'email', label: 'Email', type: 'email', placeholder: 'Enter your email', validation: { required: true, email: true } },
  { name: 'phone', label: 'Phone Number', type: 'tel', placeholder: 'Enter your phone number', validation: { required: true } },
  { name: 'message', label: 'Your message', type: 'textarea', placeholder: 'Tell us about your project or inquiry...', style: { width: '97%' } },
];

const ContactItem = memo(({ item }) => (
  <div className="flex gap-12 items-start mb-16">
    <div className="icon-lg border-dark rounded-full center-div flex-shrink-0">
      <Icon name={item.icon} width="16" height="16" stroke="currentColor" />
    </div>
    <div className="w-90">
      <h4 className="text-dark mid-text font-600">{item.title}</h4>
      {item.link ? (
        <a href={item.link} className="text-gray mini-text font-400 mt-2 block hover:text-dark">
          {item.desc}
        </a>
      ) : (
        <p className="text-gray mini-text font-400 mt-2">{item.desc}</p>
      )}
      {item.sub && <p className="text-gray mini-text font-400 mt-2">{item.sub}</p>}
    </div>
  </div>
));
ContactItem.displayName = 'ContactItem';

const DetailSection = memo(() => {
  const { users } = useUsers();
  const { user: currentUser } = useCurrentUser();
  const { flags } = useVendorConfig();
  const isSkeleton = flags.SKELETON;
  const [apiVendorUser, setApiVendorUser] = useState(null);
  const [loadingVendor, setLoadingVendor] = useState(Boolean(VENDOR_MOBILE));
  const [submitting, setSubmitting] = useState(false);
  const [formKey, setFormKey] = useState(0);

  const vendorUser = useMemo(
    () => (VENDOR_MOBILE ? findVendorByMobile([...(apiVendorUser ? [apiVendorUser] : []), ...(users || [])], VENDOR_MOBILE) : null),
    [apiVendorUser, users]
  );

  const enquiryFields = useMemo(
    () =>
      BASE_ENQUIRY_FIELDS.map((field) => ({
        ...field,
        defaultValue:
          field.name === 'name'
            ? currentUser?.fullname || currentUser?.name || ''
            : field.name === 'email'
              ? currentUser?.email || ''
              : field.name === 'phone'
                ? currentUser?.mobile || ''
                : '',
      })),
    [currentUser?.fullname, currentUser?.name, currentUser?.email, currentUser?.mobile]
  );

  const fetchVendor = useCallback((force = false) => {
    if (!VENDOR_MOBILE) {
      setLoadingVendor(false);
      return;
    }
    if (!force && vendorUser) {
      setLoadingVendor(false);
      return;
    }
    getUsersApi({ limit: 100, isDeleted: false, isActive: true, website: true, mobile: VENDOR_MOBILE })
      .then((res) => {
        const found = findVendorByMobile(unwrapUserList(res).map(normalizeUser), VENDOR_MOBILE);
        if (found) setApiVendorUser(found);
      })
      .catch(() => { })
      .finally(() => setLoadingVendor(false));
  }, [vendorUser]);

  useEffect(() => {
    fetchVendor(false);
  }, [fetchVendor]);

  useEffect(() => {
    if (typeof window === 'undefined') return undefined;
    const onRealtime = (e) => {
      if (!e?.detail?.entityType || e.detail.entityType === 'User') fetchVendor(true);
    };
    window.addEventListener('realtime-entity-updated', onRealtime);
    return () => window.removeEventListener('realtime-entity-updated', onRealtime);
  }, [fetchVendor]);

  const contactDetails = useMemo(() => {
    const social = parseSocialArray(vendorUser?.social);
    const phone = vendorUser?.mobile || import.meta.env.VITE_PHONE || '+91 9820171740';
    const email = vendorUser?.email || import.meta.env.VITE_EMAIL || 'info@jubilantmetal.com';
    const address =
      formatVendorAddress(vendorUser?.address) ||
      import.meta.env.VITE_ADDRESS ||
      'Shop No 6, A Wing, 1st Floor, Nakoda Mehta Sunshine Heights, Kakadwadi, Girgaon, Mumbai - 400004';
    const whatsappVal = social.whatsapp || phone;
    const whatsappDigits = String(whatsappVal).replace(/\D/g, '');
    const contactName = vendorUser?.fullname || vendorUser?.name || import.meta.env.VITE_SITE_NAME || 'Director & Sales';
    const gstText = social.gst ? `GSTIN: ${social.gst}` : 'Verified Business Supplier';

    return [
      { icon: 'MapPin', title: 'Office & Registered Address', desc: address, sub: 'Maharashtra, India' },
      { icon: 'Phone', title: 'Call Us (Director & Sales)', desc: phone, link: `tel:${String(phone).replace(/[^\d+]/g, '')}`, sub: `Contact Person: ${contactName}` },
      {
        icon: 'Phone',
        title: 'WhatsApp Inquiries',
        desc: whatsappVal,
        link: whatsappDigits ? `https://wa.me/${whatsappDigits}` : undefined,
        sub: 'Quick RFQ, Catalog & Dimension Charts',
      },
      { icon: 'Mail', title: 'Email Us', desc: email, link: `mailto:${email}`, sub: gstText },
      {
        icon: 'Clock',
        title: 'Working Hours',
        desc: import.meta.env.VITE_WORKING_HOURS || 'Mon to Sat: 9:30 AM - 7:00 PM',
        sub: import.meta.env.VITE_WEEKEND_HOURS || 'Sun: Closed',
      },
    ];
  }, [vendorUser]);

  const handleFormSubmit = useCallback(async (data) => {
    if (submitting) return;
    setSubmitting(true);
    try {
      const payload = {
        category: 'enquiry',
        type: 'enquiry',
        name: String(data.name || '').trim(),
        fullname: String(data.name || '').trim(),
        email: String(data.email || '').trim(),
        mobile: String(data.phone || '').trim(),
        description: String(data.message || '').trim(),
        notes: String(data.message || '').trim(),
        ...buildLeadMeta({ vendorUser, vendorMobile: VENDOR_MOBILE, currentUser }),
      };
      await createLeadApi(payload, { website: true });
      window.dispatchEvent(new CustomEvent('api-mutation-completed'));
      setFormKey((prev) => prev + 1);
      showToast('Thank you! Your enquiry has been submitted successfully.', 'success');

      const messageLines = BASE_ENQUIRY_FIELDS.map((f) => (data[f.name] ? `${f.label}: ${data[f.name]}` : null))
        .filter(Boolean)
        .join('\n');
      sendEmail(data, 'New Product Enquiry', messageLines).catch((err) => {
        console.error('Enquiry email delivery issue:', err);
      });
    } catch (err) {
      showToast(err?.message || 'Could not submit enquiry. Please try again.', 'error');
    } finally {
      setSubmitting(false);
    }
  }, [submitting, vendorUser, currentUser]);

  const businessName = vendorUser?.fullname || vendorUser?.name || import.meta.env.VITE_SITE_NAME || 'Jubilant Metal And Alloys';

  return (
    <div className="flex sm-grid-cols-1 items-start w-full gap-12 py-60">
      <div className="w-60 sm-w-full pr-20 sm-pr-1 bordr">
        <Heading
          version="v2"
          tag="GET IN TOUCH"
          tagIcon="Phone"
          title={`Contact ${businessName}`}
          subtitle="Send your product enquiry, specification requirements, or connect directly with our team."
          className="mb-20"
        />

        <div className="w-80 sm-w-full">
          <FormBuilder
            key={formKey}
            version="2"
            fields={enquiryFields}
            onSubmit={handleFormSubmit}
            submitType="json"
            col="1"
            submitText={submitting ? 'Submitting...' : 'Submit Enquiry'}
            buttonVersion="v1"
            buttonBg="dark"
            buttonClassName="flex items-center justify-start mt-20"
          />
        </div>
      </div>

      <div className="w-40 sm-w-full pl-20 sm-pl-1 sm-mt-16">
        <Heading
          version="v2"
          tag=""
          title={import.meta.env.VITE_SUPPORT_TITLE || 'Industrial Supply & Solutions'}
          subtitle={import.meta.env.VITE_SUPPORT_SUBTITLE || 'Trust • Quality • Long Term Partner'}
          className="mb-20"
        />

        {isSkeleton || (loadingVendor && !vendorUser) ? (
          <Skeleton variant="array-text" count={5} height="48px" className="mt-20" />
        ) : (
          <div className="grid-cols-1 gap-12 mt-20">
            {contactDetails.map((item, idx) => (
              <ContactItem key={idx} item={item} />
            ))}
          </div>
        )}
      </div>
    </div>
  );
});

DetailSection.displayName = 'DetailSection';
export default DetailSection;
