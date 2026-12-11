import Brand from "../../Model/brandModel.js";
import Product from "../../Model/productModel.js";
import { HTTP_STATUS } from "../../Utils/constants.js";

const escapeRegex = (value) =>
    value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");


// GET BRANDS WITH SEARCH AND PAGINATION
const getBrandsPageData = async ({
    search = "",
    page = 1,
    limit = 5
}) => {

    const trimmedSearch =
        typeof search === "string" ? search.trim() : "";

    const currentSearch = escapeRegex(trimmedSearch);

    const query = currentSearch
        ? {
            name: {
                $regex: currentSearch,
                $options: "i"
            }
        }
        : {};

    // Get total matching brands
    const totalBrands = await Brand.countDocuments(query);

    // Calculate pagination
    const totalPages = Math.max(
        1,
        Math.ceil(totalBrands / limit)
    );

    const currentPage = Math.min(
        Math.max(Number(page) || 1, 1),
        totalPages
    );

    const skip = (currentPage - 1) * limit;

    // Get brands for current page
    const brands = await Brand.find(query)
        .sort({ createdAt: -1 })
        .skip(skip)
        .limit(limit)
        .lean();

    // Get product count for each brand
    const brandsWithCount = await Promise.all(
        brands.map(async (brand) => {

            const productCount = await Product.countDocuments({
                brand: brand.name
            });

            return {
                ...brand,
                productCount
            };
        })
    );

    return {
        brands: brandsWithCount,
        search: trimmedSearch,
        currentPage,
        totalPages,
        totalBrands
    };
};


// ADD BRAND
const addBrand = async (name, logo) => {

    if (
        typeof name !== "string" ||
        typeof logo !== "string" ||
        !name.trim() ||
        !logo.trim()
    ) {
        return {
            success: false,
            statusCode: HTTP_STATUS.BAD_REQUEST,
            message: "Brand name and logo are required"
        };
    }

    const trimmedName = name.trim();
    const trimmedLogo = logo.trim();

    const existingBrand = await Brand.findOne({
        name: {
            $regex: `^${escapeRegex(trimmedName)}$`,
            $options: "i"
        }
    });

    if (existingBrand) {
        return {
            success: false,
            statusCode: HTTP_STATUS.CONFLICT,
            message: "This brand already exists"
        };
    }

    const brand = await Brand.create({
        name: trimmedName,
        logo: trimmedLogo
    });

    return {
        success: true,
        statusCode: HTTP_STATUS.CREATED,
        message: "Brand added successfully",
        brand
    };
};


// UPDATE BRAND
const updateBrand = async (brandId, name, logo) => {

    if (
        typeof name !== "string" ||
        typeof logo !== "string" ||
        !name.trim() ||
        !logo.trim()
    ) {
        return {
            success: false,
            statusCode: HTTP_STATUS.BAD_REQUEST,
            message: "Brand name and logo are required"
        };
    }

    const brand = await Brand.findById(brandId);

    if (!brand) {
        return {
            success: false,
            statusCode: HTTP_STATUS.NOT_FOUND,
            message: "Brand not found"
        };
    }

    const trimmedName = name.trim();
    const trimmedLogo = logo.trim();

    const duplicate = await Brand.findOne({
        _id: { $ne: brand._id },
        name: {
            $regex: `^${escapeRegex(trimmedName)}$`,
            $options: "i"
        }
    });

    if (duplicate) {
        return {
            success: false,
            statusCode: HTTP_STATUS.CONFLICT,
            message: "Another brand already uses this name"
        };
    }

    brand.name = trimmedName;
    brand.logo = trimmedLogo;

    await brand.save();

    return {
        success: true,
        message: "Brand updated successfully",
        brand
    };
};


// CHANGE BRAND STATUS
const toggleBrandStatus = async (brandId) => {

    const brand = await Brand.findById(brandId);

    if (!brand) {
        return {
            success: false,
            statusCode: HTTP_STATUS.NOT_FOUND,
            message: "Brand not found"
        };
    }

    brand.isActive = !brand.isActive;

    await brand.save();

    return {
        success: true,
        message: `Brand ${brand.isActive ? "activated" : "deactivated"} successfully`,
        isActive: brand.isActive
    };
};


export default {
    getBrandsPageData,
    addBrand,
    updateBrand,
    toggleBrandStatus
};