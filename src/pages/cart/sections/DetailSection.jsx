import React, { memo, useCallback, useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';

import Button from '../../../components/common/Button';
import Icon from '../../../components/common/Icon';
import Image from '../../../components/common/Image';
import Fields from '../../../components/forms/Fields';
import Heading from '../../../components/layout/generic/Heading';
import { showToast } from '../../../components/common/Toast';

import { createLeadApi, getUserProfileApi, getUsersApi } from '../../../api';
import { normalizeUser, useCart, useUsers, useVendorConfig } from '../../../feature';
import {
    buildLeadMeta,
    extractUserAddresses,
    findVendorByMobile,
    resolveImagePath,
    sendEmail,
    unwrapUserList,
    useCurrentUser,
} from '../../../utils';

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || '').trim();

const readProfileSnapshot = (userObj = {}) => ({
    fullname: String(userObj?.fullname || userObj?.name || '').trim(),
    email: String(userObj?.email || '').trim(),
    mobile: String(userObj?.mobile || userObj?.phone || '').trim(),
    addresses: extractUserAddresses(userObj?.address || userObj?.location),
});

const DetailSection = memo(() => {
    const navigate = useNavigate();
    const { user: currentUser } = useCurrentUser();
    const { users } = useUsers();
    const { flags } = useVendorConfig();
    const isPrice = flags.PRICE;

    const {
        cartItems,
        cartQty,
        subtotal,
        removeFromCart,
        updateQuantity,
        clearCart,
    } = useCart();

    const hasToken =
        Boolean(currentUser) && typeof localStorage !== 'undefined' && Boolean(localStorage.getItem('token'));

    const [apiVendorUser, setApiVendorUser] = useState(null);
    const [profileData, setProfileData] = useState(() => readProfileSnapshot(currentUser));
    const [selectedAddressIdx, setSelectedAddressIdx] = useState(0);
    const [submitting, setSubmitting] = useState(false);

    const vendorUser = useMemo(
        () =>
            VENDOR_MOBILE
                ? findVendorByMobile([...(apiVendorUser ? [apiVendorUser] : []), ...(users || [])], VENDOR_MOBILE)
                : null,
        [apiVendorUser, users]
    );

    useEffect(() => {
        setProfileData(readProfileSnapshot(currentUser));
        setSelectedAddressIdx(0);

        if (VENDOR_MOBILE && !vendorUser) {
            getUsersApi({ limit: 50, isDeleted: false, isActive: true, website: true, mobile: VENDOR_MOBILE })
                .then((res) => {
                    const found = findVendorByMobile(unwrapUserList(res).map(normalizeUser), VENDOR_MOBILE);
                    if (found) setApiVendorUser(found);
                })
                .catch(() => { });
        }

        if (hasToken) {
            getUserProfileApi()
                .then((res) => {
                    const fetched = res?.data?.user || res?.user || res?.data || res;
                    if (fetched && typeof fetched === 'object') {
                        const snap = readProfileSnapshot(fetched);
                        setProfileData((prev) => ({
                            fullname: snap.fullname || prev.fullname,
                            email: snap.email || prev.email,
                            mobile: snap.mobile || prev.mobile,
                            addresses: snap.addresses.length ? snap.addresses : prev.addresses,
                        }));
                    }
                })
                .catch(() => { });
        }
    }, [currentUser, hasToken, vendorUser]);

    const addresses = profileData.addresses;
    const activeAddress = addresses[selectedAddressIdx] || addresses[0] || '';
    const canPlaceOrder =
        hasToken &&
        Boolean(profileData.fullname && profileData.mobile && activeAddress) &&
        cartItems.length > 0 &&
        !submitting;

    const openSignIn = useCallback(() => {
        if (typeof window !== 'undefined') {
            window.dispatchEvent(new CustomEvent('open-auth-modal', { detail: 'login' }));
        }
    }, []);

    const goToAddAddress = useCallback(() => navigate('/profile?tab=address'), [navigate]);

    const handlePlaceOrder = async (e) => {
        e.preventDefault();
        if (!hasToken) {
            openSignIn();
            return;
        }
        if (!activeAddress) {
            showToast('Please add your delivery address in Profile before placing an order.', 'warning');
            goToAddAddress();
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
        return (
            <div className="py-50">
                <div className="text-center py-60 border-ec rounded-10 bg-forth">
                    <Icon name="Bag" width="52" height="52" stroke="var(--primary)" className="mx-auto mb-12" />
                    <h3 className="title-text font-600 text-dark">Your cart is empty</h3>
                    <p className="small-text text-gray mt-6 mb-16">
                        Browse our catalog and add products to place your Cash on Delivery order.
                    </p>
                    <Button
                        text="Explore Products"
                        version="v3"
                        bg="dark"
                        color="white"
                        onClick={() => navigate('/product')}
                        className="rounded-30"
                    />
                </div>
            </div>
        );
    }

    return (
        <div className="py-50 sm-py-20 w-full">
            <form onSubmit={handlePlaceOrder} className="flex sm-grid-cols-1 items-start gap-12">
                <div className="grid-cols-1 gap-12 w-65">
                    {cartItems.map((item, idx) => {
                        const qty = Math.max(1, Number(item.quantity) || 1);
                        const lineTotal = (Number(item.price) || 0) * qty;
                        const isLast = idx === cartItems.length - 1;
                        return (
                            <div
                                key={`${item.id}-${item.color || idx}`}
                                className={`flex gap-12 bg-forth p-16 ${isLast ? '' : 'pb-15'}`}
                            >
                                <div
                                    className="w-30 h-150 rounded-5 overflow-hidden"
                                >
                                    <Image
                                        src={resolveImagePath(item.image)}
                                        alt={item.name}
                                        className="w-full h-full object-cover flex"
                                    />
                                </div>

                                <div className="w-70">
                                    <h4 className="mid-text text-dark font-500 capitalize line-clamp1">{item.name}</h4>
                                    {item.category && <p className="mini-text text-gray mt-2">{item.category}</p>}
                                    {item.color && item.color !== 'Default' && (
                                        <p className="mini-text text-gray">Color: {item.color}</p>
                                    )}
                                    <p className="mid-text font-600 text-dark mt-6">
                                        {isPrice
                                            ? lineTotal > 0
                                                ? `₹${lineTotal.toFixed(2)}`
                                                : 'Price on Request'
                                            : `Qty: ${qty}`}
                                    </p>

                                    <div className="flex items-center gap-10 mt-10">
                                        <Fields
                                            type="quantity"
                                            value={qty}
                                            min={1}
                                            onChange={(val) => updateQuantity(item.id, val)}
                                        />
                                        <Button
                                            type="button"
                                            text="Remove"
                                            icon="Trash"
                                            version="v2"
                                            bg="forth"
                                            color="dark"
                                            onClick={() => removeFromCart(item.id)}
                                            className="rounded-8 border-ec mini-text"
                                        />
                                    </div>
                                </div>
                            </div>
                        );
                    })}
                </div>

                <div className="w-35 sm-w-full grid-cols-1 gap-12">
                    <div className="">
                        {!hasToken ? (
                            <div>
                                <p className="small-text font-600 text-dark">Customer Profile Required</p>
                                <p className="mini-text text-gray mt-4">
                                    Sign in to load your name, mobile number, and delivery address from Profile.
                                </p>
                                <Button
                                    type="button"
                                    text="Sign In"
                                    icon="Users"
                                    version="v3"
                                    bg="primary"
                                    color="white"
                                    onClick={openSignIn}
                                    className="rounded-30 mt-10 w-full"
                                />
                            </div>
                        ) : (
                            <div className="grid-cols-1 gap-10">
                                <div className="flex items-center justify-between">
                                    <div className="flex items-center gap-6">
                                        <Icon name="CheckCircle" width="16" height="16" stroke="var(--success)" />
                                        <p className="small-text font-600 text-dark">Customer & Delivery Details</p>
                                    </div>
                                    <button
                                        type="button"
                                        onClick={() => navigate('/profile')}
                                        className="mini-text font-600 text-primary bg-transparent border-0 cursor-pointer"
                                    >
                                        Edit Profile
                                    </button>
                                </div>

                                <div className="p-10 rounded-8 bg-forth border-ec grid-cols-1 gap-4">
                                    <p className="small-text font-600 text-dark">{profileData.fullname || '-'}</p>
                                    <p className="mini-text text-gray">{profileData.email || '-'}</p>
                                    <p className="mini-text text-gray">{profileData.mobile || '-'}</p>
                                </div>

                                <div>
                                    <div className="flex items-center justify-between mb-6">
                                        <p className="mini-text font-600 uppercase text-gray">Delivery Address</p>
                                        <button
                                            type="button"
                                            onClick={goToAddAddress}
                                            className="mini-text font-600 text-primary bg-transparent border-0 cursor-pointer"
                                        >
                                            {addresses.length ? 'Change / Add' : 'Add Address'}
                                        </button>
                                    </div>

                                    {addresses.length > 0 ? (
                                        <div className="grid-cols-1 gap-8">
                                            {addresses.map((addr, idx) => (
                                                <label
                                                    key={idx}
                                                    className="flex items-start gap-8 p-8 rounded-6 bg-forth border-ec cursor-pointer"
                                                >
                                                    <input
                                                        type="radio"
                                                        name="deliveryAddress"
                                                        checked={selectedAddressIdx === idx}
                                                        onChange={() => setSelectedAddressIdx(idx)}
                                                        style={{ accentColor: 'var(--primary)', marginTop: '3px' }}
                                                    />
                                                    <span className="mini-text text-dark">{addr}</span>
                                                </label>
                                            ))}
                                        </div>
                                    ) : (
                                        <div>
                                            <p className="mini-text text-danger font-500">
                                                No delivery address added in your Profile yet. Add an address to place your order.
                                            </p>
                                            <Button
                                                type="button"
                                                text="Add Address in Profile"
                                                icon="MapPin"
                                                version="v3"
                                                bg="primary"
                                                color="white"
                                                onClick={goToAddAddress}
                                                className="rounded-30 mt-10 w-full"
                                            />
                                        </div>
                                    )}
                                </div>
                            </div>
                        )}
                    </div>

                    <div className="mt-12">
                        <h4 className="mid-text text-dark font-600 mb-12">Order Summary</h4>

                        {isPrice && (
                            <div className="grid-cols-1 gap-8 p-15 bg-forth">
                                <div className="flex items-center justify-between">
                                    <p className="text-gray mini-text">
                                        Subtotal ({cartQty} {cartQty === 1 ? 'item' : 'items'})
                                    </p>
                                    <p className="font-600 text-dark mini-text">
                                        {subtotal > 0 ? `₹${subtotal.toFixed(2)}` : 'Price on Request'}
                                    </p>
                                </div>
                                <div className="flex items-center justify-between">
                                    <p className="text-gray mini-text">Delivery Fee</p>
                                    <p className="font-600 text-success mini-text">Free</p>
                                </div>
                                <div className="flex items-center justify-between pt-6">
                                    <p className="small-text font-500 text-dark">Total</p>
                                    <p className="small-text font-500 text-dark">
                                        {subtotal > 0 ? `₹${subtotal.toFixed(2)}` : 'Price on Request'}
                                    </p>
                                </div>
                            </div>
                        )}

                        <div className="p-10 rounded-5 mt-12 bg-forth flex items-center justify-between gap-8">
                            <div className="flex items-center gap-8">
                                <input
                                    type="radio"
                                    name="paymentMethod"
                                    value="Cash on Delivery"
                                    checked
                                    readOnly
                                    style={{ accentColor: 'var(--primary)', width: '15px', height: '15px' }}
                                />
                                <div>
                                    <p className="small-text font-600 text-dark">Cash on Delivery</p>
                                    <p className="mini-text text-gray">Pay with cash upon delivery</p>
                                </div>
                            </div>
                            <Icon name="CheckCircle" width="16" height="16" stroke="var(--success)" />
                        </div>

                        <Button
                            type="submit"
                            disabled={!canPlaceOrder}
                            text={submitting ? 'Placing Order...' : 'Place Order'}
                            icon={submitting ? undefined : 'ArrowRight'}
                            iconPosition="right"
                            version="v3"
                            bg="dark"
                            color="white"
                            className="w-full mt-14"
                        />
                    </div>
                </div>
            </form>
        </div>
    );
});

DetailSection.displayName = 'DetailSection';
export default DetailSection;
