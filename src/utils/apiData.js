import headerData from "../data/header.json";
import footerData from "../data/footer.json";
import cmsData from "../data/cms.json";
import rawConfig from "../data/config.json";
import seoConfig from "../seo/seoConfig";
import chatbotData from "../data/chatbot.json";
import supplierData from "../data/supplier.json";
import filterData from "../data/filter.json";
import { slugify } from "./slugify";

const productsData = [];
const categoriesData = [];
const blogData = [];
const blogCategoriesData = [];

export const AVATAR_PALETTE = [
  "#031134",
  "#2d88ca",
  "#4bb543",
  "#fb5711",
  "#c21b1b",
  "#6366f1",
  "#0d9488",
  "#d97706",
];

export const STATUS_OPTIONS = [
  { label: "Active", value: "active" },
  { label: "Inactive", value: "inactive" },
  { label: "Pending", value: "pending" },
  { label: "Approved", value: "approved" },
  { label: "Rejected", value: "rejected" },
];

export const ROLE_ACCESS_CONFIG = [
  { page: "Full_Access", label: "Full Access", permissions: ["view", "create", "edit", "delete"] },
  { page: "Products", label: "Products", permissions: ["view", "create", "edit", "delete"] },
  { page: "Categories", label: "Categories", permissions: ["view", "create", "edit", "delete"] },
  { page: "Blogs", label: "Blogs", permissions: ["view", "create", "edit", "delete"] },
  { page: "Leads", label: "Leads", permissions: ["view", "create", "edit", "delete"] },
  { page: "Users", label: "Users", permissions: ["view", "create", "edit", "delete"] },
  { page: "Roles", label: "Roles", permissions: ["view", "create", "edit", "delete"] },
];

export const getPermissionsForPages = (pages = []) => {
  const list = Array.isArray(pages) ? pages : [pages].filter(Boolean);
  if (!list.length || list.includes("Full_Access")) {
    return ["view", "create", "edit", "delete"];
  }
  const perms = new Set();
  list.forEach((p) => {
    const cfg = ROLE_ACCESS_CONFIG.find((c) => c.page === p);
    (cfg?.permissions || ["view"]).forEach((perm) => perms.add(perm));
  });
  return Array.from(perms);
};

const norm = (arr, extra = {}) =>
  Array.isArray(arr) ? Object.assign([...arr], arr[0], extra) : arr;

export const header = {
  ...headerData,
  navLinks: headerData.navLinks?.filter((i) => i.ecomOnly !== false),
};

export const configData = {
  ...rawConfig,
  Header: norm(rawConfig.Header, { HeaderSticky: rawConfig.Header?.[0]?.HeaderSticky }),
  HeaderSticky: rawConfig.Header?.[0]?.HeaderSticky ?? rawConfig.HeaderSticky ?? false,
  About: norm(rawConfig.About, { AboutVersion: rawConfig.About?.[0]?.AboutVersion }),
  Footer: norm(rawConfig.Footer, {
    FooterVersion: rawConfig.Footer?.[0]?.FooterVersion,
    FooterSocial: rawConfig.Footer?.[0]?.FooterSocial,
    FooterTopBar: rawConfig.Footer?.[0]?.FooterTopBar,
    FooterBottomBar: rawConfig.Footer?.[0]?.FooterBottomBar,
  }),
};

export const cmsMap = (Array.isArray(cmsData) ? cmsData : []).reduce(
  (acc, curr) => {
    if (curr?.section) {
      acc[curr.section] = curr;
      if (curr.section === "HeroBanner") acc.HeroSections = curr;
      if (curr.section === "AboutSection") acc.AboutSections = curr;
    }
    return acc;
  },
  typeof cmsData === "object" && !Array.isArray(cmsData) ? { ...cmsData } : {}
);

export const {
  HeroSections: heroCMS,
  AboutSections: aboutCMS,
  ServiceSection: serviceCMS,
  FeedSection: feedCMS,
  BlogSection: blogCMS,
  PatchSection: patchCMS,
} = cmsMap;

export {
  headerData,
  footerData as footer,
  footerData,
  cmsData,
  productsData,
  productsData as products,
  categoriesData,
  categoriesData as categories,
  blogData,
  blogData as blogs,
  blogCategoriesData,
  blogCategoriesData as blogCategories,
  seoConfig as seoData,
  seoConfig as seo,
  seoConfig,
  chatbotData,
  chatbotData as chatbot,
  supplierData,
  supplierData as supplier,
  filterData,
  filterData as filter,
};

export default {
  header,
  footer: footerData,
  cmsData,
  cmsMap,
  configData,
  productsData,
  categoriesData,
  blogData,
  blogCategoriesData,
  seoData: seoConfig,
  seoConfig,
  chatbotData,
  supplierData,
  filterData,
};
