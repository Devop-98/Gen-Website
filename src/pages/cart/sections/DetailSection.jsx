import { memo, useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import { useNavigate } from 'react-router-dom';

import Button from '../../../components/common/Button';
import Icon from '../../../components/common/Icon';
import Image from '../../../components/common/Image';
import Fields from '../../../components/forms/Fields';
import { SoftShake } from '../../../components/common/animation';
import { showToast } from '../../../components/common/Toast';

import { createLeadApi, getUserProfileApi } from '../../../api';
import { useCart, useVendorConfig } from '../../../feature';
import { useVendorCatalog } from '../../../components/layout/sections/CardLayout';
import {
    buildLeadMeta,
    extractUserAddresses,
    parseSocialArray,
    resolveImagePath,
    sendEmail,
    slugify,
    useCurrentUser,
} from '../../../utils';

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || '').trim();
const subscribeNoop = () => () => { };
const getTrue = () => true;
const getFalse = () => false;

const readProfileSnapshot = (userObj = {}) => ({
    fullname: String(userObj?.fullname || userObj?.name || '').trim(),
    email: String(userObj?.email || '').trim(),
    mobile: String(userObj?.mobile || userObj?.phone || '').trim(),
    addresses: extractUserAddresses(userObj?.address || userObj?.location),
});

const formatMoney = (amount) => `₹${(Number(amount) || 0).toFixed(2)}`;

const CalloutCard = memo(({ title, text, buttonText, onAction }) => (
    <div
        className="p-14 rounded-10 mt-12"
        style={{ background: '#fdf6e7', border: '1px dashed #e2b866' }}
    >
        <p className="small-text font-700 text-dark">{title}</p>
        <p className="mini-text text-gray mt-4">{text}</p>
        <Button
            type="button"
            text={buttonText}
            version="v3"
            bg="primary"
            color="white"
            onClick={onAction}
            className="rounded-30 mt-12 w-full justify-center"
        />
    </div>
));
CalloutCard.displayName = 'CalloutCard';

const DetailSection = memo(() => {
    const navigate = useNavigate();
    const isClient = useSyncExternalStore(subscribeNoop, getTrue, getFalse);
    const { user: currentUser } = useCurrentUser();
    const { vendorUser, flags } = useVendorConfig();
    const { activeCategories } = useVendorCatalog({ withCategories: true });
    const isPrice = flags.PRICE;

    const { cartItems, cartQty, subtotal, removeFromCart, updateQuantity, clearCart } = useCart();

    const hasToken = isClient && Boolean(currentUser && typeof localStorage !== 'undefined' && localStorage.getItem('token'));
    const activeUserId = String(currentUser?._id || currentUser?.id || '');
    const fallbackProfile = useMemo(() => readProfileSnapshot(currentUser), [currentUser]);
    const [remoteProfile, setRemoteProfile] = useState(null);
    const [selectedAddressIdx, setSelectedAddressIdx] = useState(0);
    const [submitting, setSubmitting] = useState(false);
    const [shakeTrigger, setShakeTrigger] = useState(0);

    useEffect(() => {
        if (!hasToken) return;
        let cancelled = false;
        getUserProfileApi()
            .then((res) => {
                if (cancelled) return;
                const fetched = res?.data?.user || res?.user || res?.data || res;
                if (fetched && typeof fetched === 'object') {
                    setRemoteProfile({ userId: activeUserId, data: readProfileSnapshot(fetched) });
                }
            })
            .catch(() => { });
        return () => { cancelled = true; };
    }, [activeUserId, hasToken]);

    const profileData = useMemo(() => {
        const remote = hasToken && remoteProfile?.userId === activeUserId ? remoteProfile.data : null;
        return {
            fullname: remote?.fullname || fallbackProfile.fullname,
            email: remote?.email || fallbackProfile.email,
            mobile: remote?.mobile || fallbackProfile.mobile,
            addresses: remote?.addresses?.length ? remote.addresses : fallbackProfile.addresses,
        };
    }, [hasToken, remoteProfile, activeUserId, fallbackProfile]);

    const addresses = profileData.addresses;
    const safeAddrIdx = selectedAddressIdx < addresses.length ? selectedAddressIdx : 0;
    const activeAddress = addresses[safeAddrIdx] || '';
    const canPlaceOrder =
        hasToken &&
        Boolean(profileData.fullname && profileData.mobile && activeAddress) &&
        cartItems.length > 0 &&
        !submitting;

    const whatsappHref = useMemo(() => {
        const social = parseSocialArray(vendorUser?.social);
        const raw = social.whatsapp || vendorUser?.mobile || VENDOR_MOBILE;
        const digits = String(raw || '').replace(/\D/g, '');
        if (!digits) return '';
        const withCc = digits.length === 10 ? `91${digits}` : digits;
        return `https://wa.me/${withCc}?text=${encodeURIComponent('Hi, I need help choosing products for my order.')}`;
    }, [vendorUser]);

    const popularCategories = useMemo(
        () => activeCategories.slice(0, 4).map((c) => c.categoryName || c.name || c.title).filter(Boolean),
        [activeCategories]
    );

    const openSignIn = useCallback(() => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('open-auth-modal', { detail: 'login' }));
        }
    }, []);

    const goToAddAddress = useCallback(() => navigate('/profile?tab=address'), [navigate]);

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        if (!hasToken) {
            setShakeTrigger((n) => n + 1);
            openSignIn();
            return;
        }
        if (!activeAddress) {
            setShakeTrigger((n) => n + 1);
            showToast('Please add your delivery address in Profile before placing an order.', 'warning');
            return;
        }
        if (!cartItems.length) {
            showToast('Your cart is empty.', 'error');
            return;
        }

        setSubmitting(true);
        try {
            const itemsSummary = cartItems
                .map((i) => `${i.name} (Qty: ${Math.max(1, Number(i.quantity) || 1)})`)
                .join(', ');

            const payload = {
                type: 'product',
                category: 'product',
                leadCategory: 'product',
                name: profileData.fullname,
                fullname: profileData.fullname,
                email: profileData.email,
                mobile: profileData.mobile,
                location: activeAddress,
                address: activeAddress,
                paymentMethod: 'Cash on Delivery',
                products: cartItems.map((item) => ({
                    product: item.productId || item._id || item.id,
                    productId: String(item.productId || item.id || item._id || ''),
                    id: String(item.id || item._id || ''),
                    productName: item.name,
                    name: item.name,
                    image: item.image || '',
                    price: Number(item.price) || 0,
                    quantity: Math.max(1, Number(item.quantity) || 1),
                    color: item.color || '',
                })),
                quantity: cartQty,
                totalAmount: subtotal,
                description: `COD Order (${cartQty} items): ${itemsSummary} | Delivery: ${activeAddress}`,
                ...buildLeadMeta({ vendorUser, vendorMobile: VENDOR_MOBILE, currentUser }),
            };

            await createLeadApi(payload, { website: true });
            window.dispatchEvent(new CustomEvent('api-mutation-completed'));
            showToast('Order placed successfully! (Cash on Delivery)', 'success');

            sendEmail(
                { name: profileData.fullname, email: profileData.email, phone: profileData.mobile, items: itemsSummary },
                'New Product Order (Cash on Delivery)',
                `Customer: ${profileData.fullname}\nMobile: ${profileData.mobile}\nEmail: ${profileData.email}\nAddress: ${activeAddress}\nPayment: Cash on Delivery\nItems: ${itemsSummary}`
            ).catch(() => { });

            clearCart();
        } catch (err) {
            showToast(err?.message || 'Could not place order right now. Please try again.', 'error');
        } finally {
            setSubmitting(false);
        }
    };

    if (!cartItems.length) {
        const trustCards = [
            { title: 'Cash on Delivery', desc: 'Pay when your order arrives', icon: 'Payment' },
            { title: 'Free Delivery', desc: 'No delivery fee on your order', icon: 'Box' },
            { title: 'Quality Assured', desc: 'Industrial-grade certified products', icon: 'CheckCircle' },
            {
                title: 'Need Help Choosing?',
                desc: 'Message us on WhatsApp',
                icon: 'WhatsApp',
                onClick: () => {
                    if (whatsappHref) window.open(whatsappHref, '_blank', 'noopener,noreferrer');
                    else navigate('/connect');
                },
            },
        ];

        return (
            <div className="py-50 sm-py-30 w-full">
                <div className="bg-white border-ec rounded-10 py-60 px-24 text-center">
                    <div
                        className="mx-auto rounded-full flex items-center justify-center"
                        style={{ width: '68px', height: '68px', background: '#fdecee' }}
                    >
                        <Icon name="Bag" width="28" height="28" stroke="var(--primary)" />
                    </div>
                    <h2 className="head-text font-600 text-dark mt-16 capitalize">Your cart is empty</h2>
                    <p className="small-text text-gray mt-8 mx-auto" style={{ maxWidth: '420px' }}>
                        Browse our catalogue and add products to place your Cash on Delivery order.
                    </p>
                    <Button
                        type="button"
                        text="Explore Products"
                        icon="ArrowRight"
                        iconPosition="right"
                        version="v1"
                        bg="secondary"
                        color="white"
                        onClick={() => navigate('/product')}
                        className="rounded-30 mt-20 px-24"
                    />

                    {popularCategories.length > 0 && (
                        <div className="mt-24">
                            <p className="mini-text text-gray">Popular categories</p>
                            <div className="flex flex-wrap items-center justify-center gap-8 mt-10">
                                {popularCategories.map((catName) => (
                                    <button
                                        key={catName}
                                        type="button"
                                        onClick={() => navigate(`/product?category=${encodeURIComponent(catName)}`)}
                                        className="rounded-30 border-ec bg-white px-16 py-6 small-text font-500 text-dark cursor-pointer hover:bg-forth"
                                    >
                                        {catName}
                                    </button>
                                ))}
                            </div>
                        </div>
                    )}
                </div>

                <div className="grid-cols-4 md-grid-cols-2 sm-grid-cols-1 gap-12 mt-16">
                    {trustCards.map((card) => (
                        <div
                            key={card.title}
                            onClick={card.onClick}
                            className={`bg-white border-ec rounded-10 p-18 flex items-start gap-12 anim-growing-card ${card.onClick ? 'cursor-pointer hover:bg-forth' : ''}`}
                        >
                            <div className="icon-lg bg-forth border-ec rounded-10" style={{ flexShrink: 0 }}>
                                <Icon name={card.icon} width="18" height="18" stroke="var(--primary)" />
                            </div>
                            <div>
                                <h4 className="mid-text font-600 text-dark capitalize">{card.title}</h4>
                                <p className="mini-text text-gray mt-4">{card.desc}</p>
                            </div>
                        </div>
                    ))}
                </div>
            </div>
        );
    }

    const totalText = isPrice && subtotal > 0 ? formatMoney(subtotal) : 'Price on Request';
    const orderBtnText = submitting
        ? 'Placing order...'
        : isPrice && subtotal > 0
            ? `Place order · ${formatMoney(subtotal)}`
            : 'Place order';

    return (
        <div className="py-40 sm-py-20 w-full">
            <div className="flex sm-flex-column items-end sm-items-start justify-between gap-12 mb-20">
                <div>
                    <div className="flex items-center gap-10">
                        <h2 className="title-text font-700 text-dark">Your cart</h2>
                        <span className="px-10 py-3 rounded-20 bg-white border-ec mini-text font-600 text-dark">
                            {cartQty} {cartQty === 1 ? 'item' : 'items'}
                        </span>
                    </div>
                    <p className="small-text text-gray mt-4">Review your selected items and confirm delivery details.</p>
                </div>
                <button
                    type="button"
                    onClick={() => navigate('/product')}
                    className="small-text font-500 text-primary bg-white border-ec rounded-30 px-14 py-8 cursor-pointer flex items-center gap-6"
                >
                    <Icon name="ArrowLeft" width="14" height="14" stroke="var(--primary)" />
                    <span>Continue shopping</span>
                </button>
            </div>

            <form onSubmit={handlePlaceOrder} className="flex sm-grid-cols-1 items-start" style={{ gap: '20px' }}>
                <div className="flex flex-column gap-12 w-65 sm-w-full">
                    {cartItems.map((item, idx) => {
                        const qty = Math.max(1, Number(item.quantity) || 1);
                        const unitPrice = Number(item.price) || 0;
                        const lineTotal = unitPrice * qty;
                        const productUrl = `/product/${slugify(item.name) || item.id}`;
                        return (
                            <div
                                key={`${item.id}-${item.color || idx}`}
                                className="bg-white border-ec rounded-10 p-18 flex sm-flex-column items-center sm-items-start justify-between anim-growing-card"
                                style={{ gap: '16px' }}
                            >
                                <div className="flex items-center w-full" style={{ gap: '16px', flex: 1, minWidth: 0 }}>
                                    <div
                                        onClick={() => navigate(productUrl)}
                                        className="rounded-10 overflow-hidden border-ec cursor-pointer"
                                        style={{ width: '88px', height: '88px', flexShrink: 0 }}
                                    >
                                        <Image
                                            src={resolveImagePath(item.image)}
                                            alt={item.name}
                                            width="88px"
                                            height="88px"
                                            hideFallbackText
                                            className="w-full h-full object-cover flex"
                                        />
                                    </div>

                                    <div style={{ flex: 1, minWidth: 0 }}>
                                        {item.category && (
                                            <p className="mini-text font-600 uppercase text-gray line-clamp1">{item.category}</p>
                                        )}
                                        <h3
                                            onClick={() => navigate(productUrl)}
                                            className="mid-text font-700 text-dark capitalize line-clamp1 mt-2 cursor-pointer"
                                        >
                                            {item.name}
                                        </h3>
                                        <div className="flex flex-wrap items-center gap-8 mt-4">
                                            <p className="mini-text text-gray">
                                                {isPrice && unitPrice > 0 ? `${formatMoney(unitPrice)} per unit` : 'Price on Request'}
                                            </p>
                                            {item.color && item.color !== 'Default' && (
                                                <span className="inline-flex items-center gap-4 mini-text text-gray">
                                                    <span
                                                        style={{
                                                            width: '10px',
                                                            height: '10px',
                                                            borderRadius: '50%',
                                                            background: item.color,
                                                            border: '1px solid #cbd5e1',
                                                        }}
                                                    />
                                                    <span>{item.color}</span>
                                                </span>
                                            )}
                                        </div>
                                        <button
                                            type="button"
                                            onClick={() => removeFromCart(item.id)}
                                            className="mini-text font-500 text-primary bg-transparent border-0 p-0 cursor-pointer mt-8 inline-flex items-center gap-4"
                                        >
                                            <Icon name="Trash" width="12" height="12" stroke="var(--primary)" />
                                            <span>Remove</span>
                                        </button>
                                    </div>
                                </div>

                                <div className="flex items-center sm-w-full sm-justify-between" style={{ gap: '20px', flexShrink: 0 }}>
                                    <Fields
                                        type="quantity"
                                        value={qty}
                                        min={1}
                                        onChange={(val) => updateQuantity(item.id, val)}
                                    />
                                    <p className="mid-text font-700 text-dark text-right" style={{ minWidth: '82px' }}>
                                        {isPrice && lineTotal > 0 ? formatMoney(lineTotal) : `×${qty}`}
                                    </p>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="w-35 sm-w-full bg-white border-ec rounded-10 p-20" style={{ position: 'sticky', top: '96px' }}>
                    <SoftShake trigger={shakeTrigger}>
                        <div className="flex items-center justify-between gap-8 pb-12 bordb">
                            <h3 className="mid-text font-700 text-dark">Delivery details</h3>
                            <button
                                type="button"
                                onClick={() => (hasToken ? navigate('/profile') : openSignIn())}
                                className="mini-text font-500 text-primary bg-transparent border-0 cursor-pointer p-0"
                            >
                                {hasToken ? 'Edit profile' : 'Sign in'}
                            </button>
                        </div>

                        {!hasToken ? (
                            <CalloutCard
                                title="Sign in to place your order"
                                text="Sign in to load your profile details and delivery address."
                                buttonText="Sign in"
                                onAction={openSignIn}
                            />
                        ) : (
                            <>
                                <div className="mt-12 p-12 rounded-10 bg-forth border-ec">
                                    <p className="small-text font-700 text-dark">{profileData.fullname || '-'}</p>
                                    <p className="mini-text text-gray mt-2">
                                        {[profileData.email, profileData.mobile].filter(Boolean).join(' · ') || '-'}
                                    </p>
                                </div>

                                {addresses.length > 0 ? (
                                    <div className="grid-cols-1 gap-8 mt-12">
                                        {addresses.map((addr, idx) => {
                                            const selected = safeAddrIdx === idx;
                                            return (
                                                <label
                                                    key={idx}
                                                    className="flex items-start gap-8 p-10 rounded-10 bg-forth cursor-pointer"
                                                    style={{
                                                        border: selected ? '1px solid var(--primary)' : '1px solid #ececec',
                                                    }}
                                                >
                                                    <input
                                                        type="radio"
                                                        name="deliveryAddress"
                                                        checked={selected}
                                                        onChange={() => setSelectedAddressIdx(idx)}
                                                        style={{ accentColor: 'var(--primary)', marginTop: '3px' }}
                                                    />
                                                    <span className="mini-text text-dark">{addr}</span>
                                                </label>
                                            );
                                        })}
                                        <button
                                            type="button"
                                            onClick={goToAddAddress}
                                            className="mini-text font-500 text-primary bg-transparent border-0 cursor-pointer p-0 text-left mt-2"
                                        >
                                            + Add / manage addresses
                                        </button>
                                    </div>
                                ) : (
                                    <CalloutCard
                                        title="Add a delivery address"
                                        text="We need it before you can place the order."
                                        buttonText="+ Add address"
                                        onAction={goToAddAddress}
                                    />
                                )}
                            </>
                        )}
                    </SoftShake>

                    {isPrice && (
                        <div className="bordh mt-16 pt-14 grid-cols-1 gap-8">
                            <div className="flex items-center justify-between">
                                <p className="small-text text-gray">Subtotal ({cartQty} {cartQty === 1 ? 'item' : 'items'})</p>
                                <p className="small-text font-500 text-dark">{totalText}</p>
                            </div>
                            <div className="flex items-center justify-between">
                                <p className="small-text text-gray">Delivery fee</p>
                                <p className="small-text font-600 text-success">Free</p>
                            </div>
                            <div className="flex items-center justify-between bordh pt-12 mt-4">
                                <p className="small-text font-700 text-dark">Total</p>
                                <p className="title-text font-700 text-dark">{totalText}</p>
                            </div>
                        </div>
                    )}

                    <div
                        className="p-12 rounded-10 mt-14 flex items-center justify-between gap-10"
                        style={{ border: '1px solid var(--dark)' }}
                    >
                        <div className="flex items-center gap-10">
                            <input
                                type="radio"
                                name="paymentMethod"
                                value="Cash on Delivery"
                                checked
                                readOnly
                                aria-label="Cash on Delivery"
                                style={{ accentColor: 'var(--dark)', width: '16px', height: '16px' }}
                            />
                            <div>
                                <p className="small-text font-700 text-dark">Cash on Delivery</p>
                                <p className="mini-text text-gray">Pay with cash when it arrives</p>
                            </div>
                        </div>
                        <Icon name="CheckCircle" width="16" height="16" stroke="var(--success)" />
                    </div>

                    <Button
                        type="submit"
                        disabled={submitting}
                        aria-disabled={!canPlaceOrder}
                        tick={canPlaceOrder}
                        tickText="Order Placed"
                        text={orderBtnText}
                        icon={canPlaceOrder && !submitting ? 'ArrowRight' : undefined}
                        iconPosition="right"
                        version="v1"
                        bg={canPlaceOrder ? 'primary' : 'forth'}
                        color={canPlaceOrder ? 'white' : 'gray'}
                        className="w-full rounded-30 mt-14 justify-center"
                        style={!canPlaceOrder ? { background: '#e5e7eb', color: '#4b5563', border: 'none' } : undefined}
                    />

                    {(!hasToken || !activeAddress) && (
                        <p className="mini-text text-gray text-center mt-8">
                            {!hasToken ? 'Sign in and add an address to enable ordering' : 'Add an address to enable ordering'}
                        </p>
                    )}
                </div>
            </form>
        </div>
    );
});

DetailSection.displayName = 'DetailSection';
export default DetailSection;
