import React from "react";
import { useNavigate, useSearchParams } from "react-router-dom";
import Icon from "../../components/common/Icon";
import Image from "../../components/common/Image";
import Badge from "../../components/common/Badge";
import Button from "../../components/common/Button";
import Container from "../../components/common/Container";
import Skeleton from "../../components/common/Skeleton";
import FormBuilder from "../../components/forms/FormBuilder";
import { TabGlide, TabPanelSlide } from "../../components/common/animation";
import {
    getUserProfileApi,
    updateProfileApi,
    getUserByIdApi,
    updateUserApi,
    getLeadsApi,
} from "../../api";
import { resetPasswordApi } from "../../api/endpoints/userApi";
import {
    getCurrentUser,
    setCurrentUser,
    resolveImagePath,
    fileToBase64,
    formatDate,
    slugify,
    showToast,
} from "../../utils";
import { useRoles } from "../../feature/roleSlice";
import { useUsers, setUsersDirectly, userApi } from "../../feature/userSlice";
import { useAuth, setAuthUser } from "../../feature/authSlice";
import { useCart, useVendorConfig } from "../../feature";

const VENDOR_MOBILE = String(import.meta.env.VITE_VENDOR || "").trim();

const PROFILE_TABS = [
    { id: "account", title: "Account Information", subtitle: "Change your information", icon: "Users" },
    { id: "orders", title: "My Orders", subtitle: "Track order status & history", icon: "Bag" },
    { id: "address", title: "Address", subtitle: "Change your Address", icon: "MapPin" },
    { id: "password", title: "Password", subtitle: "Change your Password", icon: "Lock" },
];

const ACCOUNT_FIELD_DEFS = [
    ["fullname", "Full Name", "Users", "e.g. Monir UX Designer", { validation: { required: true } }],
    ["email", "Email Address", "Mail", "e.g. monir@example.com", { type: "email", validation: { required: true, email: true } }],
    ["mobile", "Mobile Number", "Phone", "e.g. 9876543210", { type: "tel", validation: { required: true } }],
    ["roleName", "Assigned Role", "Shield", "", { disabled: true }],
];

const ADDRESS_FIELD_DEFS = [
    ["street", "Street Address / Line 1", "MapPin", "Street Number / Line 1", { validation: { required: true } }],
    ["apt", "Apt / House Number / Line 2", "Home", "Apt / House Number"],
    ["city", "City", "Building", "City", { validation: { required: true } }],
    ["state", "State / Region", "Map", "State", { validation: { required: true } }],
    ["pincode", "Pincode", "MapPin", "e.g. 400001"],
];

const toFields = (defs, values = {}) =>
    defs.map(([name, label, icon, placeholder, extra]) => ({
        name,
        label,
        type: "text",
        icon,
        iconPosition: "left",
        placeholder,
        defaultValue: values[name] || "",
        ...extra,
    }));

const PASSWORD_FIELDS = toFields([
    ["currentPassword", "Current Password", "Lock", "Enter current password", { type: "password", validation: { required: true }, colSpan: 1 }],
    ["newPassword", "New Password", "Lock", "Enter new password (min 6 characters)", { type: "password", validation: { required: true, minLength: 6 }, colSpan: 1 }],
    ["confirmPassword", "Confirm New Password", "Lock", "Confirm your new password", { type: "password", validation: { required: true }, colSpan: 1 }],
]);

const EMPTY_ADDRESS = { street: "", apt: "", city: "", state: "", pincode: "" };

const isValidUser = (u) => Boolean(u && typeof u === "object" && (u._id || u.id || u.email || u.fullname));

const extractImageValue = (u) => {
    const raw = u?.image || u?.avatar || u?.profileImage || u?.profilePicture || u?.photo || "";
    const item = Array.isArray(raw) ? raw[0] : raw;
    if (typeof item === "string") return item.trim();
    if (item && typeof item === "object") return (item.url || item.src || item.path || item.secure_url || item.preview || "").trim();
    return "";
};

const unwrapUserPayload = (res) => {
    let data = res?.data !== undefined ? res.data : res;
    if (data?.data && typeof data.data === "object" && !Array.isArray(data.data)) data = data.data;
    if (data?.user && typeof data.user === "object") return data.user;
    return Array.isArray(data) ? data[0] : data;
};

const toAddressFields = (obj = {}) => ({
    street: obj.street || obj.line1 || "",
    apt: obj.apt || obj.line2 || "",
    city: obj.city || "",
    state: obj.state || "",
    pincode: obj.pincode || obj.pin || obj.zip || obj.postalCode || "",
});

const parseAddressString = (addrStr) => {
    if (!addrStr) return { ...EMPTY_ADDRESS };
    if (typeof addrStr === "object") return toAddressFields(addrStr);
    if (typeof addrStr !== "string") return { ...EMPTY_ADDRESS };

    const trimmed = addrStr.trim();
    if (trimmed.startsWith("{") && trimmed.endsWith("}")) {
        try {
            return toAddressFields(JSON.parse(trimmed));
        } catch {
            // fallback to comma-separated parse
        }
    }

    const parts = trimmed.split(",").map((s) => s.trim());
    if (parts.length >= 5) {
        return {
            street: parts.slice(0, -4).join(", "),
            apt: parts[parts.length - 4] || "",
            city: parts[parts.length - 3] || "",
            state: parts[parts.length - 2] || "",
            pincode: parts[parts.length - 1] || "",
        };
    }
    if (parts.length === 4) {
        const last = parts[3];
        const isPin = /^\d{5,6}$/.test(last) || (/^[A-Za-z0-9\s-]{4,8}$/.test(last) && !isNaN(Number(last)));
        return isPin
            ? { street: parts[0] || "", apt: "", city: parts[1] || "", state: parts[2] || "", pincode: last || "" }
            : { street: parts[0] || "", apt: parts[1] || "", city: parts[2] || "", state: last || "", pincode: "" };
    }
    return { ...EMPTY_ADDRESS, street: parts[0] || "", city: parts[1] || "", state: parts[2] || "" };
};

const formatAddressString = (addr) => {
    if (!addr) return "";
    if (typeof addr === "string") return addr.trim();
    return [addr.street, addr.apt, addr.city, addr.state, addr.pincode]
        .map((s) => (s || "").trim())
        .filter(Boolean)
        .join(", ");
};

const normalizeAddressList = (addr) => {
    let list = [];
    if (Array.isArray(addr)) {
        list = addr;
    } else if (typeof addr === "string" && addr.trim()) {
        try {
            const parsed = JSON.parse(addr);
            list = Array.isArray(parsed) ? parsed : [addr];
        } catch {
            list = [addr];
        }
    }
    const cleaned = list.map((a) => (typeof a === "string" ? a : String(a || "")).trim()).filter(Boolean);
    return cleaned.length > 0 ? cleaned : [""];
};

const SectionHeader = ({ title, subtitle, action }) => (
    <div className={`bg-white p-15 rounded-5${action ? " flex items-center justify-between" : ""}`}>
        <div>
            <div className="flex items-center gap-8">
                <span style={{ width: "3px", height: "22px", background: "var(--primary)" }} />
                <h3 className="title-text font-600 text-dark">{title}</h3>
            </div>
            <p className="small-text text-gray font-400 mt-3">{subtitle}</p>
        </div>
        {action}
    </div>
);

const AccountSection = React.memo(({ profile, resolvedAvatar, onDeletePhoto, onUpdateAccount, saving, fileInputRef }) => {
    const accountFields = React.useMemo(
        () => toFields(ACCOUNT_FIELD_DEFS, { ...profile, roleName: profile.roleName || "Admin" }),
        [profile]
    );

    return (
        <div>
            <SectionHeader
                title="Personal Informations"
                subtitle="Manage your personal details and keep your account up to date."
            />
            <div className="mt-8 bg-white p-15 rounded-5">
                <div className="w-full h-200 rounded-5 overflow-hidden relative bg-forth border-ec flex items-center justify-center">
                    <Image
                        src={resolvedAvatar}
                        alt={profile.fullname || "User Profile"}
                        fallbackIcon="Users"
                        fallbackText="No profile photo uploaded"
                        className="w-full h-full object-cover"
                    />
                    <Button
                        icon="Upload"
                        type="button"
                        onClick={() => fileInputRef.current?.click()}
                        title="Upload photo"
                        className="absolute bottom-0 right-0 rounded-30 m-5"
                        version="icon"
                    />
                    {(profile.image || resolvedAvatar) && (
                        <Button
                            icon="Trash"
                            type="button"
                            bg="danger"
                            color="white"
                            onClick={onDeletePhoto}
                            title="Remove photo"
                            className="absolute top-0 right-0 rounded-30 m-5"
                            version="icon"
                        />
                    )}
                </div>

                <div className="mt-15 bg-forth p-20 rounded-5">
                    <FormBuilder
                        col="2"
                        smcol="1"
                        fields={accountFields}
                        onSubmit={onUpdateAccount}
                        submitType="json"
                        submitText={saving ? "Updating..." : "Update Account"}
                        buttonBg="primary"
                        buttonVersion="v2"
                        isSubmitting={saving}
                        buttonClassName="flex justify-start mt-20"
                    />
                </div>
            </div>
        </div>
    );
});
AccountSection.displayName = "AccountSection";

const PasswordSection = React.memo(({ onUpdatePassword, saving }) => (
    <div>
        <SectionHeader
            title="Change Password"
            subtitle="Ensure your account is using a secure and random password to stay protected."
        />
        <div className="mt-8 bg-white p-15 rounded-5">
            <div className="w-50 bg-forth p-20 rounded-5">
                <FormBuilder
                    col="1"
                    smcol="1"
                    fields={PASSWORD_FIELDS}
                    onSubmit={onUpdatePassword}
                    submitType="json"
                    submitText={saving ? "Updating Password..." : "Update Password"}
                    buttonBg="primary"
                    buttonVersion="v1"
                    isSubmitting={saving}
                    buttonClassName="mt-20"
                />
            </div>
        </div>
    </div>
));
PasswordSection.displayName = "PasswordSection";

let addressIdSeq = 0;
const toAddressItem = (addr, idx = 0) => ({
    _key: `addr_${idx}_${++addressIdSeq}`,
    ...parseAddressString(addr),
});

const AddressCard = React.memo(({ index, initialData, onFieldChange, onRemove, canRemove }) => {
    const fields = React.useMemo(() => toFields(ADDRESS_FIELD_DEFS, initialData), [initialData]);

    return (
        <div className="bg-forth py-10 px-15 rounded-5">
            {canRemove && (
                <div className="flex items-center justify-end">
                    <Button
                        type="button"
                        version="icon"
                        bg="transparent"
                        color="danger"
                        icon="Trash"
                        iconWidth="16"
                        iconHeight="16"
                        title="Remove Address"
                        onClick={() => onRemove(index)}
                    />
                </div>
            )}
            <FormBuilder
                col="1"
                smcol="1"
                fields={fields}
                showButton={false}
                showSubmitButton={false}
                onChange={(name, value, updatedForm) => onFieldChange(index, name, value, updatedForm)}
            />
        </div>
    );
});
AddressCard.displayName = "AddressCard";

const AddressSection = React.memo(({ profile, onUpdateAddress, saving }) => {
    const [addressList, setAddressList] = React.useState(() =>
        normalizeAddressList(profile.address).map((a, i) => toAddressItem(a, i))
    );
    const addressListRef = React.useRef(addressList);

    React.useEffect(() => {
        addressListRef.current = addressList;
    }, [addressList]);

    const handleAddAddress = React.useCallback(() => {
        const updated = [...addressListRef.current, toAddressItem({}, addressListRef.current.length)];
        addressListRef.current = updated;
        setAddressList(updated);
    }, []);

    const handleRemoveAddress = React.useCallback(
        async (idx) => {
            const nextList = addressListRef.current.filter((_, i) => i !== idx);
            const finalList = nextList.length > 0 ? nextList : [toAddressItem({}, 0)];
            addressListRef.current = finalList;
            setAddressList(finalList);
            await onUpdateAddress(finalList.map(formatAddressString).filter(Boolean));
        },
        [onUpdateAddress]
    );

    const handleFieldChange = React.useCallback((index, fieldName, value, updatedForm) => {
        if (addressListRef.current[index]) {
            addressListRef.current[index] = {
                ...addressListRef.current[index],
                ...(updatedForm || {}),
                [fieldName]: value,
            };
        }
    }, []);

    const handleSaveAllAddresses = React.useCallback(async () => {
        const currentList = addressListRef.current;
        for (let i = 0; i < currentList.length; i++) {
            const a = currentList[i];
            const hasAnyField = Boolean(a.street?.trim() || a.apt?.trim() || a.city?.trim() || a.state?.trim() || a.pincode?.trim());
            if (hasAnyField && (!a.street?.trim() || !a.city?.trim() || !a.state?.trim())) {
                showToast(`Please complete required fields (Street, City, State) in Address ${i + 1}`, "warning");
                return;
            }
        }
        await onUpdateAddress(currentList.map(formatAddressString).filter(Boolean));
    }, [onUpdateAddress]);

    return (
        <div>
            <SectionHeader
                title="Address Information"
                subtitle="Manage your residential street, apartment, city, state, and pincode information."
                action={<Button type="button" version="v2" bg="primary" icon="Plus" text="Add Address" onClick={handleAddAddress} />}
            />
            <div className="mt-8 bg-white p-15 rounded-5">
                <div className="grid-cols-2 sm-grid-cols-1 gap-12">
                    {addressList.map((addrObj, index) => (
                        <AddressCard
                            key={addrObj._key}
                            index={index}
                            initialData={addrObj}
                            onFieldChange={handleFieldChange}
                            onRemove={handleRemoveAddress}
                            canRemove={addressList.length > 1}
                        />
                    ))}
                </div>
                <div className="mt-20">
                    <Button type="button" version="v1" bg="primary" disabled={saving} onClick={handleSaveAllAddresses}>
                        {saving ? "Updating Address..." : "Update Address"}
                    </Button>
                </div>
            </div>
        </div>
    );
});
AddressSection.displayName = "AddressSection";

const ORDER_STEPS = [
    { key: "pending", label: "Order Placed" },
    { key: "approved", label: "Approved" },
    { key: "shipped", label: "Shipped" },
    { key: "delivered", label: "Delivered" },
];

const ORDER_STATUS_META = {
    pending: { label: "Pending", theme: "warning", step: 0 },
    new: { label: "Pending", theme: "warning", step: 0 },
    approved: { label: "Approved", theme: "info", step: 1 },
    confirmed: { label: "Confirmed", theme: "info", step: 1 },
    processing: { label: "Processing", theme: "info", step: 1 },
    packed: { label: "Packed", theme: "info", step: 1 },
    shipped: { label: "Shipped", theme: "info", step: 2 },
    dispatched: { label: "Dispatched", theme: "info", step: 2 },
    in_transit: { label: "In Transit", theme: "info", step: 2 },
    delivered: { label: "Delivered", theme: "success", step: 3 },
    completed: { label: "Delivered", theme: "success", step: 3 },
    cancelled: { label: "Cancelled", theme: "danger", step: -1 },
    canceled: { label: "Cancelled", theme: "danger", step: -1 },
    rejected: { label: "Rejected", theme: "danger", step: -1 },
    declined: { label: "Declined", theme: "danger", step: -1 },
};

const getOrderStatusKey = (order) => {
    const raw = String(order?.orderStatus || order?.status || "pending").trim().toLowerCase().replace(/[\s-]+/g, "_");
    return ORDER_STATUS_META[raw] ? raw : "pending";
};

const formatCurrency = (val) => `₹${(Number(val) || 0).toFixed(2)}`;

const OrderProgressTrack = React.memo(({ statusKey }) => {
    const meta = ORDER_STATUS_META[statusKey] || ORDER_STATUS_META.pending;
    if (meta.step < 0) {
        return (
            <div
                className="rounded-10 p-12 mt-12 flex items-center gap-8"
                style={{ background: "rgba(194, 27, 27, 0.08)", border: "1px solid rgba(194, 27, 27, 0.25)" }}
            >
                <Icon name="Close" width="16" height="16" stroke="var(--danger)" />
                <p className="mini-text font-600 text-danger">This order was {meta.label.toLowerCase()}.</p>
            </div>
        );
    }

    const fillPct = (meta.step / (ORDER_STEPS.length - 1)) * 100;

    return (
        <div className="bg-forth rounded-10 p-12 mt-12">
            <div className="relative flex items-start justify-between">
                <div
                    className="absolute"
                    style={{
                        top: "11px",
                        left: "12%",
                        right: "12%",
                        height: "3px",
                        background: "#e2e8f0",
                        borderRadius: "999px",
                        zIndex: 0,
                    }}
                >
                    <div
                        style={{
                            width: `${fillPct}%`,
                            height: "100%",
                            background: meta.step === 3 ? "var(--success)" : "var(--primary)",
                            borderRadius: "999px",
                            transition: "width 0.35s ease",
                        }}
                    />
                </div>

                {ORDER_STEPS.map((st, idx) => {
                    const reached = idx <= meta.step;
                    const doneColor = meta.step === 3 ? "var(--success)" : "var(--primary)";
                    return (
                        <div key={st.key} className="relative flex flex-column items-center text-center" style={{ flex: 1, zIndex: 1 }}>
                            <div
                                className="rounded-full flex items-center justify-center"
                                style={{
                                    width: "24px",
                                    height: "24px",
                                    background: reached ? doneColor : "#ffffff",
                                    border: `2px solid ${reached ? doneColor : "#cbd5e1"}`,
                                    color: reached ? "#ffffff" : "#94a3b8",
                                    fontSize: "11px",
                                    fontWeight: "700",
                                }}
                            >
                                {reached ? <Icon name="Check" width="12" height="12" stroke="#ffffff" strokeWidth="3" /> : idx + 1}
                            </div>
                            <span
                                className={`mini-text mt-6 ${reached ? "font-600 text-dark" : "font-400 text-gray"}`}
                                style={{ fontSize: "11px" }}
                            >
                                {st.label}
                            </span>
                        </div>
                    );
                })}
            </div>
        </div>
    );
});
OrderProgressTrack.displayName = "OrderProgressTrack";

const OrdersSection = React.memo(({ profile }) => {
    const navigate = useNavigate();
    const { addToCart } = useCart();
    const { flags } = useVendorConfig();
    const isPrice = flags.PRICE;

    const [orders, setOrders] = React.useState([]);
    const [loadingOrders, setLoadingOrders] = React.useState(true);
    const [statusFilter, setStatusFilter] = React.useState("all");

    const loadOrders = React.useCallback(() => {
        getLeadsApi({
            limit: 100,
            isDeleted: false,
            isActive: true,
            website: true,
            ...(VENDOR_MOBILE && { vendorMobile: VENDOR_MOBILE }),
        })
            .then((res) => {
                const raw = res?.data?.leads || res?.leads || (Array.isArray(res?.data) ? res.data : []);
                const userIds = new Set([profile._id, profile.id].filter(Boolean).map(String));
                const userEmail = String(profile.email || "").trim().toLowerCase();
                const userMobile = String(profile.mobile || "").replace(/\D/g, "").slice(-10);
                const vendorDigits = VENDOR_MOBILE.replace(/\D/g, "").slice(-10);

                const matched = (Array.isArray(raw) ? raw : [])
                    .filter((lead) => {
                        if (!lead || lead.isDeleted || lead.isActive === false) return false;
                        const cat = String(lead.category || lead.type || lead.leadCategory || "").toLowerCase();
                        const hasProducts = Array.isArray(lead.products) && lead.products.length > 0;
                        if (cat !== "product" && !hasProducts) return false;

                        if (vendorDigits) {
                            const lvMobile = String(lead.vendorBy?.mobile || lead.clientKey || "").replace(/\D/g, "").slice(-10);
                            if (lvMobile && lvMobile !== vendorDigits) return false;
                        }

                        const creatorId = String(lead.createdBy?._id || lead.createdBy?.id || lead.createdBy || "");
                        const leadEmail = String(lead.email || lead.createdBy?.email || "").trim().toLowerCase();
                        const leadMobile = String(lead.mobile || lead.createdBy?.mobile || "").replace(/\D/g, "").slice(-10);

                        return (
                            (creatorId && userIds.has(creatorId)) ||
                            (userEmail && leadEmail === userEmail) ||
                            (userMobile && leadMobile === userMobile)
                        );
                    })
                    .sort((a, b) => new Date(b.createdAt || 0).getTime() - new Date(a.createdAt || 0).getTime());

                setOrders(matched);
            })
            .catch(() => { })
            .finally(() => setLoadingOrders(false));
    }, [profile._id, profile.id, profile.email, profile.mobile]);

    React.useEffect(() => {
        loadOrders();
        const onSync = (e) => {
            const entityType = e?.detail?.entityType;
            if (!entityType || entityType === "Lead") loadOrders();
        };
        window.addEventListener("realtime-entity-updated", onSync);
        window.addEventListener("api-mutation-completed", onSync);
        return () => {
            window.removeEventListener("realtime-entity-updated", onSync);
            window.removeEventListener("api-mutation-completed", onSync);
        };
    }, [loadOrders]);

    const handleRefresh = React.useCallback(() => {
        setLoadingOrders(true);
        loadOrders();
    }, [loadOrders]);

    const filterTabs = React.useMemo(() => {
        const counts = orders.reduce((acc, o) => {
            const key = getOrderStatusKey(o);
            const bucket = ORDER_STATUS_META[key]?.label?.toLowerCase() || "pending";
            acc[bucket] = (acc[bucket] || 0) + 1;
            return acc;
        }, {});
        return [
            { key: "all", label: "All", count: orders.length },
            ...["pending", "approved", "shipped", "delivered", "cancelled"]
                .filter((k) => counts[k] > 0)
                .map((k) => ({ key: k, label: k.charAt(0).toUpperCase() + k.slice(1), count: counts[k] })),
        ];
    }, [orders]);

    const visibleOrders = React.useMemo(() => {
        if (statusFilter === "all") return orders;
        return orders.filter((o) => {
            const key = getOrderStatusKey(o);
            return (ORDER_STATUS_META[key]?.label || "").toLowerCase() === statusFilter;
        });
    }, [orders, statusFilter]);

    const handleReorder = React.useCallback((order) => {
        const items = Array.isArray(order?.products) ? order.products : [];
        if (!items.length) return;
        items.forEach((p) => {
            addToCart({
                id: p.id || p.productId || p.product,
                productId: p.product || p.productId || p.id,
                name: p.productName || p.name || "Product",
                price: Number(p.price) || 0,
                image: p.image || "",
                color: p.color || "",
                quantity: Math.max(1, Number(p.quantity) || 1),
            });
        });
        showToast("Items added to cart", "success");
        navigate("/cart");
    }, [addToCart, navigate]);

    return (
        <div>
            <SectionHeader
                title="My Orders"
                subtitle="Track your Cash on Delivery orders and live fulfilment status."
                action={
                    <Button
                        type="button"
                        version="v2"
                        bg="forth"
                        color="dark"
                        icon="Refresh"
                        text={loadingOrders ? "Refreshing..." : "Refresh"}
                        disabled={loadingOrders}
                        onClick={handleRefresh}
                        className="border-ec rounded-30"
                    />
                }
            />

            <div className="mt-8 bg-white p-15 rounded-5 border-ec">
                {filterTabs.length > 1 && (
                    <TabGlide
                        activeKey={statusFilter}
                        mode="pill"
                        className="inline-flex flex-wrap items-center gap-6 p-4 rounded-30 bg-forth border-ec mb-14"
                    >
                        {filterTabs.map((tab) => {
                            const active = statusFilter === tab.key;
                            return (
                                <button
                                    key={tab.key}
                                    type="button"
                                    data-tab-active={active ? "true" : "false"}
                                    onClick={() => setStatusFilter(tab.key)}
                                    className={`relative px-14 py-6 rounded-20 mini-text font-600 cursor-pointer border-0 bg-transparent transition-colors ${active ? "text-white" : "text-dark"}`}
                                    style={{ zIndex: 1 }}
                                >
                                    {tab.label} ({tab.count})
                                </button>
                            );
                        })}
                    </TabGlide>
                )}

                {loadingOrders ? (
                    <div className="flex flex-column gap-12">
                        {[0, 1].map((idx) => (
                            <div key={idx} className="border-ec rounded-10 p-16 flex flex-column gap-10">
                                <div className="flex items-center justify-between">
                                    <Skeleton width="180px" height="18px" />
                                    <Skeleton width="90px" height="24px" borderRadius="20px" />
                                </div>
                                <Skeleton width="100%" height="58px" borderRadius="10px" />
                                <Skeleton width="100%" height="64px" borderRadius="10px" />
                            </div>
                        ))}
                    </div>
                ) : !visibleOrders.length ? (
                    <div className="text-center py-40 px-20 bg-forth rounded-10 border-ec">
                        <div
                            className="mx-auto rounded-full flex items-center justify-center"
                            style={{ width: "60px", height: "60px", background: "#fdecee" }}
                        >
                            <Icon name="Bag" width="24" height="24" stroke="var(--primary)" />
                        </div>
                        <h4 className="title-text font-500 text-dark mt-14 capitalize">No orders yet</h4>
                        <p className="mini-text text-gray mt-6">
                            When you place a Cash on Delivery order, its live status will appear here.
                        </p>
                        <Button
                            type="button"
                            version="v1"
                            bg="secondary"
                            color="white"
                            text="Explore products"
                            onClick={() => navigate("/product")}
                            className="rounded-30 mt-16 px-24"
                        />
                    </div>
                ) : (
                    <TabPanelSlide activeKey={statusFilter} className="flex flex-column gap-12">
                        {visibleOrders.map((order) => {
                            const orderId = order.id || String(order._id || "").slice(-6).toUpperCase();
                            const statusKey = getOrderStatusKey(order);
                            const statusInfo = ORDER_STATUS_META[statusKey] || ORDER_STATUS_META.pending;
                            const items = Array.isArray(order.products) ? order.products : [];
                            const totalQty = Number(order.quantity) || items.reduce((s, p) => s + (Number(p?.quantity) || 1), 0);
                            const totalAmount = Number(order.totalAmount) || 0;
                            const deliveryAddr = order.location || order.address || "";

                            return (
                                <div key={order._id || orderId} className="bg-white border-ec rounded-10 p-16 anim-growing-card">
                                    <div className="flex sm-flex-column items-center sm-items-start justify-between gap-10 pb-12 bordb">
                                        <div className="flex flex-wrap items-center gap-8">
                                            <span className="px-10 py-4 rounded-5 bg-forth border-ec mini-text font-700 text-dark">
                                                {orderId}
                                            </span>
                                            <span className="mini-text text-gray">
                                                {order.createdAt ? formatDate(order.createdAt) : "Recent"}
                                            </span>
                                            <span className="mini-text text-gray">•</span>
                                            <span className="mini-text font-500 text-dark">
                                                {order.paymentMethod || "Cash on Delivery"}
                                            </span>
                                        </div>

                                        <div className="flex items-center gap-10">
                                            {isPrice && totalAmount > 0 && (
                                                <span className="mid-text font-700 text-dark">{formatCurrency(totalAmount)}</span>
                                            )}
                                            <Badge
                                                text={statusInfo.label}
                                                theme={statusInfo.theme}
                                                dot
                                                size="sm"
                                            />
                                        </div>
                                    </div>

                                    <OrderProgressTrack statusKey={statusKey} />

                                    {items.length > 0 && (
                                        <div className="flex flex-column gap-8 mt-12">
                                            {items.map((item, idx) => {
                                                const itemName = item.productName || item.name || "Product";
                                                const itemQty = Math.max(1, Number(item.quantity) || 1);
                                                const itemPrice = Number(item.price) || 0;
                                                const targetSlug = slugify(itemName) || item.id || item.productId || item.product;
                                                return (
                                                    <div
                                                        key={`${item.id || item.productId || idx}`}
                                                        onClick={() => targetSlug && navigate(`/product/${targetSlug}`)}
                                                        className="flex items-center justify-between gap-10 p-10 rounded-10 bg-forth cursor-pointer"
                                                    >
                                                        <div className="flex items-center gap-12" style={{ flex: 1, minWidth: 0 }}>
                                                            <div
                                                                className="rounded-5 overflow-hidden bg-white border-ec"
                                                                style={{ width: "52px", height: "52px", flexShrink: 0 }}
                                                            >
                                                                <Image
                                                                    src={resolveImagePath(item.image)}
                                                                    alt={itemName}
                                                                    width="52px"
                                                                    height="52px"
                                                                    hideFallbackText
                                                                    className="w-full h-full object-cover flex"
                                                                />
                                                            </div>
                                                            <div style={{ flex: 1, minWidth: 0 }}>
                                                                <p className="small-text font-600 text-dark line-clamp1">{itemName}</p>
                                                                <p className="mini-text text-gray mt-2">
                                                                    Qty: {itemQty}
                                                                    {isPrice && itemPrice > 0 ? ` × ${formatCurrency(itemPrice)}` : ""}
                                                                </p>
                                                            </div>
                                                        </div>
                                                        <p className="small-text font-700 text-dark" style={{ flexShrink: 0 }}>
                                                            {isPrice && itemPrice > 0 ? formatCurrency(itemPrice * itemQty) : `×${itemQty}`}
                                                        </p>
                                                    </div>
                                                );
                                            })}
                                        </div>
                                    )}

                                    <div className="bordh pt-12 mt-12 flex sm-flex-column items-center sm-items-start justify-between gap-10">
                                        <div className="flex items-center gap-6" style={{ flex: 1, minWidth: 0 }}>
                                            <Icon name="MapPin" width="14" height="14" stroke="var(--gray)" />
                                            <p className="mini-text text-gray line-clamp1">
                                                {deliveryAddr || "Delivery address on file"} ({totalQty} {totalQty === 1 ? "item" : "items"})
                                            </p>
                                        </div>
                                        <div className="flex items-center gap-8" style={{ flexShrink: 0 }}>
                                            {items.length > 0 && (
                                                <Button
                                                    type="button"
                                                    version="v2"
                                                    bg="forth"
                                                    color="dark"
                                                    icon="Cart"
                                                    text="Reorder"
                                                    onClick={() => handleReorder(order)}
                                                    className="border-ec rounded-30 mini-text"
                                                />
                                            )}
                                            <Button
                                                type="button"
                                                version="v2"
                                                bg="transparent"
                                                color="primary"
                                                text="Need Help?"
                                                onClick={() => navigate("/connect")}
                                                className="border-ec rounded-30 mini-text"
                                            />
                                        </div>
                                    </div>
                                </div>
                            );
                        })}
                    </TabPanelSlide>
                )}
            </div>
        </div>
    );
});
OrdersSection.displayName = "OrdersSection";

const CompleteProfileCard = React.memo(({ completionPercentage, isIdentityVerified, onVerify }) => (
    <div className="rounded-5 p-20 text-white relative overflow-hidden bg-primary">
        <div className="flex items-center gap-12">
            <div style={{ position: "relative", width: "64px", height: "64px", flexShrink: 0 }}>
                <svg width="64" height="64" viewBox="0 0 64 64" style={{ transform: "rotate(-90deg)" }}>
                    <circle cx="32" cy="32" r="26" stroke="rgba(255, 255, 255, 0.2)" strokeWidth="5" fill="none" />
                    <circle
                        cx="32"
                        cy="32"
                        r="26"
                        stroke="#f59e0b"
                        strokeWidth="5"
                        strokeDasharray={163.36}
                        strokeDashoffset={163.36 - (163.36 * completionPercentage) / 100}
                        strokeLinecap="round"
                        fill="none"
                        style={{ transition: "stroke-dashoffset 0.6s ease" }}
                    />
                </svg>
                <div
                    style={{
                        position: "absolute",
                        inset: 0,
                        display: "flex",
                        alignItems: "center",
                        justifyContent: "center",
                        fontWeight: "700",
                        fontSize: "14px",
                    }}
                >
                    {completionPercentage}%
                </div>
            </div>
            <div>
                <h4 className="font-500 mid-text text-white capitalize">Complete profile</h4>
                <p className="font-400 mini-text text-white text-muted mt-3">
                    Complete your profile to unlock all features!
                </p>
            </div>
        </div>
        <Button
            type="button"
            version="v3"
            bg="white"
            color="primary"
            className="mt-12 font-500"
            onClick={onVerify}
            icon={isIdentityVerified ? "CheckCircle" : "Box"}
            text={isIdentityVerified ? "Identity Verified" : "Not Verified"}
        />
    </div>
));
CompleteProfileCard.displayName = "CompleteProfileCard";

const ProfileSkeleton = React.memo(() => (
    <Container version="v0" className="bg-forth" style={{ minHeight: "calc(100vh - 60px)" }}>
        <div className="flex md-flex-column sm-flex-column items-start gap-12 p-12">
            <div className="grid-cols-1 gap-12 w-25 md-w-full sm-w-full">
                <div className="bg-white rounded-5 p-20 border-ec">
                    <div className="flex items-center gap-12">
                        <Skeleton variant="circle" width="64px" height="64px" />
                        <div className="flex-1">
                            <Skeleton width="75%" height="16px" />
                            <Skeleton width="90%" height="12px" style={{ marginTop: "8px" }} />
                        </div>
                    </div>
                    <Skeleton width="100%" height="40px" borderRadius="20px" style={{ marginTop: "14px" }} />
                </div>
                <div className="bg-white rounded-5 p-12 border-ec">
                    <Skeleton width="45%" height="16px" />
                    <Skeleton width="65%" height="12px" style={{ marginTop: "6px" }} />
                    <div className="bg-forth p-12 rounded-5 mt-12 grid-cols-1 gap-10">
                        {[0, 1, 2, 3].map((idx) => (
                            <div key={idx} className="bg-white rounded-5 p-12 flex items-center gap-10">
                                <Skeleton width="38px" height="38px" borderRadius="6px" />
                                <div className="flex-1">
                                    <Skeleton width="60%" height="14px" />
                                    <Skeleton width="80%" height="11px" style={{ marginTop: "6px" }} />
                                </div>
                            </div>
                        ))}
                    </div>
                </div>
            </div>
            <div className="w-75 md-w-full sm-w-full grid-cols-1 gap-12">
                <div className="bg-white p-15 rounded-5 border-ec">
                    <Skeleton width="220px" height="20px" />
                    <Skeleton width="320px" height="12px" style={{ marginTop: "8px" }} />
                </div>
                <div className="bg-white p-20 rounded-5 border-ec">
                    <div className="flex items-center gap-14 mb-20">
                        <Skeleton variant="circle" width="76px" height="76px" />
                        <div className="flex items-center gap-10">
                            <Skeleton width="120px" height="38px" borderRadius="6px" />
                            <Skeleton width="90px" height="38px" borderRadius="6px" />
                        </div>
                    </div>
                    <div className="grid-cols-2 sm-grid-cols-1 gap-12">
                        {[0, 1, 2, 3].map((idx) => (
                            <div key={idx}>
                                <Skeleton width="35%" height="12px" />
                                <Skeleton width="100%" height="45px" borderRadius="8px" style={{ marginTop: "6px" }} />
                            </div>
                        ))}
                    </div>
                    <Skeleton width="160px" height="40px" borderRadius="20px" style={{ marginTop: "20px" }} />
                </div>
            </div>
        </div>
    </Container>
));
ProfileSkeleton.displayName = "ProfileSkeleton";

const VALID_PROFILE_TABS = new Set(["account", "orders", "address", "password"]);

const Profile = () => {
    const [searchParams, setSearchParams] = useSearchParams();
    const { roles, getRoles, fetchRoles: fetchRolesList } = useRoles();
    const { users, resetPassword: resetPasswordUser, dispatch } = useUsers();
    const { user: authUser } = useAuth();

    const [loading, setLoading] = React.useState(true);
    const [saving, setSaving] = React.useState(false);
    const requestedTab = searchParams.get("tab");
    const activeTab = VALID_PROFILE_TABS.has(requestedTab) ? requestedTab : "account";
    const setActiveTab = React.useCallback(
        (tabId) => setSearchParams({ tab: tabId }, { replace: true }),
        [setSearchParams]
    );
    const [previewImage, setPreviewImage] = React.useState("");

    const fileInputRef = React.useRef(null);
    const rolesRef = React.useRef(roles);
    const authUserRef = React.useRef(authUser);

    React.useEffect(() => {
        rolesRef.current = roles;
        authUserRef.current = authUser;
    }, [roles, authUser]);

    const [profile, setProfile] = React.useState({
        _id: "",
        id: "",
        fullname: "",
        email: "",
        mobile: "",
        image: "",
        address: ["", ""],
        social: [],
        roleId: "",
        roleName: "Admin",
        isOtpVerified: false,
        isActive: true,
    });

    React.useEffect(() => {
        (fetchRolesList || getRoles)?.({ isDeleted: false, limit: 100 });
    }, [fetchRolesList, getRoles]);

    const normalizeUserData = React.useCallback((u) => {
        if (!u || typeof u !== "object") return null;

        const rawId = u.id || u._id?.$oid || u._id || "USR-001";
        const rawRoleObj = typeof u.roleId === "object" ? u.roleId : null;
        const targetRoleId = String(u.roleId?._id || u.roleId || "").toLowerCase();
        const matchedRole = (rolesRef.current || []).find(
            (r) => String(r._id || r.id).toLowerCase() === targetRoleId
        );

        return {
            _id: u._id || rawId,
            id: String(rawId),
            fullname: u.fullname || u.name || "",
            email: (u.email || "").toLowerCase().trim(),
            mobile: u.mobile || "",
            image: extractImageValue(u),
            address: normalizeAddressList(u.address),
            social: Array.isArray(u.social) ? u.social : [],
            roleId: u.roleId?._id || u.roleId || matchedRole?._id || "",
            roleName: rawRoleObj?.rolename || matchedRole?.rolename || matchedRole?.name || u.rolename || u.role || "Admin",
            isOtpVerified: Boolean(u.isOtpVerified),
            isActive: u.isActive !== undefined ? Boolean(u.isActive) : true,
        };
    }, []);

    React.useEffect(() => {
        let active = true;

        (async () => {
            try {
                const cached = getCurrentUser();
                const reduxUser = authUserRef.current;
                let remoteUser = null;
                try {
                    remoteUser = unwrapUserPayload(await getUserProfileApi());
                } catch {
                    // fallback to getUserByIdApi below
                }

                const validRemote = isValidUser(remoteUser) ? remoteUser : null;
                let byIdUser = null;
                const lookupId = validRemote?._id || validRemote?.id || cached?._id || cached?.id || reduxUser?._id || reduxUser?.id;
                if (lookupId && (!validRemote || !extractImageValue(validRemote))) {
                    try {
                        const parsed = unwrapUserPayload(await getUserByIdApi(lookupId));
                        if (isValidUser(parsed)) byIdUser = parsed;
                    } catch {
                        // keep remote/cached fallback
                    }
                }

                const avatarCleared = Boolean(cached?._avatarCleared && !extractImageValue(validRemote) && !extractImageValue(byIdUser));
                const resolvedImage = avatarCleared
                    ? ""
                    : extractImageValue(validRemote) || extractImageValue(byIdUser) || extractImageValue(cached) || extractImageValue(reduxUser) || "";

                const normalized = normalizeUserData({
                    ...(cached || {}),
                    ...(reduxUser || {}),
                    ...(byIdUser || {}),
                    ...(validRemote || {}),
                    image: resolvedImage,
                });
                if (active && normalized) {
                    setProfile(normalized);
                    setPreviewImage(normalized.image || "");
                    setCurrentUser({ ...normalized, avatar: normalized.image || "" });
                }
            } catch {
                if (active) showToast("Unable to load latest profile from server", "warning");
            } finally {
                if (active) setLoading(false);
            }
        })();

        return () => {
            active = false;
        };
    }, [normalizeUserData]);

    const resolvedRoleName = React.useMemo(() => {
        if (roles?.length && profile.roleId) {
            const matched = roles.find((r) => String(r._id || r.id).toLowerCase() === String(profile.roleId).toLowerCase());
            if (matched?.rolename || matched?.name) return matched.rolename || matched.name;
        }
        return profile.roleName || "Admin";
    }, [roles, profile.roleId, profile.roleName]);

    const completionPercentage = React.useMemo(() => {
        const hasAccount = Boolean(profile.fullname?.trim() && profile.email?.trim() && profile.mobile?.trim() && (profile.image || previewImage));
        const hasAddress = Boolean(profile.address?.some((a) => {
            const parsed = parseAddressString(a);
            return Boolean(parsed.street?.trim() && parsed.city?.trim() && parsed.state?.trim());
        }));
        return (hasAccount ? 60 : 0) + (hasAddress ? 40 : 0);
    }, [profile.fullname, profile.email, profile.mobile, profile.image, profile.address, previewImage]);

    const saveProfilePatch = React.useCallback(
        async (patch, successMessage, failMessage, rawFile = null) => {
            setSaving(true);
            try {
                const payload = {
                    id: profile.id,
                    fullname: profile.fullname,
                    email: profile.email,
                    mobile: profile.mobile,
                    image: profile.image || previewImage || "",
                    address: profile.address || ["", ""],
                    social: profile.social || [],
                    isOtpVerified: Boolean(profile.isOtpVerified),
                    isActive: Boolean(profile.isActive),
                    ...patch,
                };

                const buildFormData = (fileObj) => {
                    const fd = new FormData();
                    Object.entries(payload).forEach(([k, v]) => {
                        if (k === "image" && fileObj) fd.append("image", fileObj);
                        else if (Array.isArray(v) || (v && typeof v === "object")) fd.append(k, JSON.stringify(v));
                        else if (v !== undefined) fd.append(k, String(v));
                    });
                    return fd;
                };

                const saveByUserId = async () => {
                    const targetId = profile._id || profile.id;
                    return targetId ? unwrapUserPayload(await updateUserApi(targetId, payload)) : null;
                };

                let updated = null;
                try {
                    updated = unwrapUserPayload(await updateProfileApi(payload));
                } catch {
                    if (rawFile) {
                        try {
                            updated = unwrapUserPayload(await updateProfileApi(buildFormData(rawFile)));
                        } catch {
                            updated = await saveByUserId();
                        }
                    } else {
                        updated = await saveByUserId();
                    }
                }

                const validUpdated = isValidUser(updated) ? updated : null;
                const isClearingImg = patch?.image === "";
                const resolvedImg = isClearingImg ? "" : extractImageValue(validUpdated) || payload.image || "";
                const normalized = normalizeUserData({ ...profile, ...payload, ...(validUpdated || {}), image: resolvedImg });
                const merged = normalized
                    ? {
                        ...normalized,
                        image: resolvedImg,
                        avatar: resolvedImg,
                        _avatarCleared: isClearingImg,
                        rolename: normalized.roleName || profile.roleName || "Admin",
                        role: String(normalized.roleName || profile.roleName || "Admin").toLowerCase(),
                    }
                    : null;

                if (merged) {
                    setProfile(merged);
                    setPreviewImage(isClearingImg ? "" : resolvedImg);
                    setCurrentUser(merged);
                    dispatch?.(setAuthUser(merged));
                    dispatch?.(userApi.util.invalidateTags(["User", "Auth"]));
                    if (Array.isArray(users) && users.length > 0) {
                        const mIds = [merged._id, merged.id].filter(Boolean).map(String);
                        const mEmail = String(merged.email || "").toLowerCase().trim();
                        dispatch?.(
                            setUsersDirectly(
                                users.map((u) => {
                                    const uIds = [u._id, u.id].filter(Boolean).map(String);
                                    const uEmail = String(u.email || "").toLowerCase().trim();
                                    const isSame = uIds.some((id) => mIds.includes(id)) || (mEmail && uEmail === mEmail);
                                    return isSame ? { ...u, ...merged, image: resolvedImg, avatar: resolvedImg } : u;
                                })
                            )
                        );
                    }
                }
                showToast(successMessage, "success");
            } catch (err) {
                showToast(err?.message || failMessage, "danger");
            } finally {
                setSaving(false);
            }
        },
        [profile, previewImage, normalizeUserData, dispatch, users]
    );

    const handlePhotoUpload = React.useCallback(
        async (e) => {
            const file = e.target.files?.[0];
            if (!file) return;
            try {
                const base64 = await fileToBase64(file);
                setPreviewImage(base64);
                setProfile((prev) => ({ ...prev, image: base64 }));
                await saveProfilePatch({ image: base64 }, "Profile photo updated!", "Failed to save profile photo", file);
            } catch {
                showToast("Failed to process image file", "danger");
            }
        },
        [saveProfilePatch]
    );

    const handleDeletePhoto = React.useCallback(async () => {
        setPreviewImage("");
        setProfile((prev) => ({ ...prev, image: "" }));
        if (fileInputRef.current) fileInputRef.current.value = "";
        await saveProfilePatch({ image: "" }, "Profile photo removed!", "Failed to remove profile photo");
    }, [saveProfilePatch]);

    const handleUpdateAccount = React.useCallback(
        (formData) =>
            saveProfilePatch(
                {
                    fullname: (formData.fullname || "").trim(),
                    email: (formData.email || "").toLowerCase().trim(),
                    mobile: (formData.mobile || "").trim(),
                },
                "Account details updated successfully!",
                "Failed to update account details"
            ),
        [saveProfilePatch]
    );

    const handleUpdatePassword = React.useCallback(
        async (formData) => {
            const currentPassword = (formData.currentPassword || "").trim();
            const newPassword = (formData.newPassword || "").trim();
            const confirmPassword = (formData.confirmPassword || "").trim();

            if (!currentPassword) return showToast("Current password is required", "danger");
            if (!newPassword) return showToast("New password is required", "danger");
            if (newPassword.length < 6) return showToast("New password must be at least 6 characters", "danger");
            if (newPassword === currentPassword) return showToast("New password cannot be the same as current password", "danger");
            if (newPassword !== confirmPassword) return showToast("New passwords do not match", "danger");

            setSaving(true);
            try {
                const payload = {
                    id: profile._id || profile.id,
                    userId: profile.id || profile._id,
                    email: profile.email || undefined,
                    mobile: profile.mobile || undefined,
                    currentPassword,
                    password: newPassword,
                };
                if (typeof resetPasswordUser === "function") await resetPasswordUser(payload).unwrap();
                else await resetPasswordApi(payload);
                showToast("Password updated successfully!", "success");
                setActiveTab("account");
            } catch (err) {
                showToast(err?.message || (typeof err === "string" ? err : "Failed to change password"), "danger");
            } finally {
                setSaving(false);
            }
        },
        [profile._id, profile.id, profile.email, profile.mobile, resetPasswordUser, setActiveTab]
    );

    const handleUpdateAddress = React.useCallback(
        (addressData) => {
            let addressArray = [];
            if (Array.isArray(addressData)) {
                addressArray = addressData.map((a) => (typeof a === "string" ? a.trim() : formatAddressString(a))).filter(Boolean);
            } else if (addressData && typeof addressData === "object") {
                addressArray = [formatAddressString(addressData)].filter(Boolean);
            } else if (typeof addressData === "string" && addressData.trim()) {
                addressArray = [addressData.trim()];
            }
            return saveProfilePatch({ address: addressArray }, "Address updated successfully!", "Failed to update address");
        },
        [saveProfilePatch]
    );

    const handleVerifyIdentity = React.useCallback(() => {
        showToast(
            profile.isOtpVerified ? "Identity is verified!" : "Account verification is pending.",
            profile.isOtpVerified ? "success" : "warning"
        );
    }, [profile.isOtpVerified]);

    const accountProfile = React.useMemo(() => ({ ...profile, roleName: resolvedRoleName }), [profile, resolvedRoleName]);
    const resolvedAvatar = React.useMemo(() => resolveImagePath(previewImage || profile.image || ""), [previewImage, profile.image]);

    if (loading) return <ProfileSkeleton />;

    return (
        <Container className="bg-forth">
            <div className="w-full py-50">
                <input ref={fileInputRef} type="file" accept="image/*" onChange={handlePhotoUpload} style={{ display: "none" }} />

                <div className="flex md-flex-column sm-flex-column items-start gap-12 mt-90">
                    <div className="grid-cols-1 gap-12 w-25 md-w-full sm-w-full">
                        <CompleteProfileCard
                            completionPercentage={completionPercentage}
                            isIdentityVerified={Boolean(profile.isOtpVerified)}
                            onVerify={handleVerifyIdentity}
                        />

                        <div className="p-12 bg-white rounded-5 grid-cols-1">
                            <h5 className="mid-text capitalize font-600 text-dark">Profile INFO</h5>
                            <p className="mini-text capitalize font-400 text-gray">Manage your personal details.</p>
                            <div className="bg-forth p-12 rounded-5 mt-8">
                                {PROFILE_TABS.map((tab) => {
                                    const isActive = activeTab === tab.id;
                                    return (
                                        <div
                                            key={tab.id}
                                            onClick={() => setActiveTab(tab.id)}
                                            className={`flex items-center justify-between rounded-5 p-15 cursor-pointer ${isActive ? "bg-white" : "bordb"}`}
                                        >
                                            <div className="flex items-center gap-10">
                                                <div className={`icon-lg ${isActive ? "bg-forth" : "bg-forth border-ec"} rounded-5`}>
                                                    <Icon name={tab.icon} width="17" height="17" stroke="currentColor" className="flex" />
                                                </div>
                                                <div>
                                                    <h5 className="headmini-text text-dark font-600">{tab.title}</h5>
                                                    <p className="mini-text text-gray font-400">{tab.subtitle}</p>
                                                </div>
                                            </div>
                                            <Icon name="ChevronRight" width="20" height="20" stroke="#94a3b8" />
                                        </div>
                                    );
                                })}
                            </div>
                        </div>
                    </div>

                    <div className="w-75 md-w-full sm-w-full">
                        {activeTab === "account" && (
                            <AccountSection
                                profile={accountProfile}
                                resolvedAvatar={resolvedAvatar}
                                onDeletePhoto={handleDeletePhoto}
                                onUpdateAccount={handleUpdateAccount}
                                saving={saving}
                                fileInputRef={fileInputRef}
                            />
                        )}
                        {activeTab === "orders" && <OrdersSection profile={profile} />}
                        {activeTab === "password" && <PasswordSection onUpdatePassword={handleUpdatePassword} saving={saving} />}
                        {activeTab === "address" && (
                            <AddressSection
                                key={(profile.address || []).join("|")}
                                profile={profile}
                                onUpdateAddress={handleUpdateAddress}
                                saving={saving}
                            />
                        )}
                    </div>
                </div>
            </div>
        </Container>
    );
};

export default React.memo(Profile);
