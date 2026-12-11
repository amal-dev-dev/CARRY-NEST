
import Coupon from "../../Model/couponModel.js";
import Offer from "../../Model/offerModel.js";
import Product from "../../Model/productModel.js";
import Category from "../../Model/categoryModel.js";

const ITEMS_PER_PAGE = 5;

// Escape special regex characters in search input
const escapeRegex = (value) => {
    return value.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
};

// Get allowed coupon sorting
const getCouponSort = (sort) => {
    const sortOptions = {
        newest: { createdAt: -1 },
        oldest: { createdAt: 1 },
        "discount-high": { discountValue: -1 },
        "discount-low": { discountValue: 1 },
        "expiry-soon": { validTo: 1 },
        "expiry-late": { validTo: -1 }
    };

    return sortOptions[sort] || sortOptions.newest;
};

// Get allowed offer sorting
const getOfferSort = (sort) => {
    const sortOptions = {
        newest: { createdAt: -1 },
        oldest: { createdAt: 1 },
        "discount-high": { discountPercentage: -1 },
        "discount-low": { discountPercentage: 1 },
        "expiry-soon": { validTo: 1 },
        "expiry-late": { validTo: -1 }
    };

    return sortOptions[sort] || sortOptions.newest;
};


// GET COUPONS AND OFFERS PAGE DATA
const getCouponsPageData = async (
    couponPage = 1,
    offerPage = 1,
    filters = {}
) => {
    const {
        couponSearch = "",
        couponSort = "newest",
        offerSearch = "",
        offerSort = "newest"
    } = filters;

    // -----------------------------
    // COUPON SEARCH
    // -----------------------------

    const couponQuery = {};

    if (couponSearch.trim()) {
        const searchRegex = new RegExp(
            escapeRegex(couponSearch.trim()),
            "i"
        );

        couponQuery.$or = [
            { discountName: searchRegex },
            { discountCode: searchRegex },
            { description: searchRegex }
        ];
    }

    // -----------------------------
    // OFFER SEARCH
    // -----------------------------

    const offerQuery = {};

    if (offerSearch.trim()) {
        const searchRegex = new RegExp(
            escapeRegex(offerSearch.trim()),
            "i"
        );

        const [
            matchingProducts,
            matchingCategories
        ] = await Promise.all([
            Product.find({
                productName: searchRegex
            }).distinct("_id"),

            Category.find({
                name: searchRegex
            }).distinct("_id")
        ]);

        offerQuery.$or = [
            { title: searchRegex },
            { offerType: searchRegex },
            { productId: { $in: matchingProducts } },
            { categoryId: { $in: matchingCategories } }
        ];
    }

    // -----------------------------
    // GET FILTERED COUNTS
    // -----------------------------

    const [totalCoupons, totalOffers] = await Promise.all([
        Coupon.countDocuments(couponQuery),
        Offer.countDocuments(offerQuery)
    ]);

    // -----------------------------
    // CALCULATE PAGINATION
    // -----------------------------

    const couponTotalPages = Math.max(
        1,
        Math.ceil(totalCoupons / ITEMS_PER_PAGE)
    );

    const offerTotalPages = Math.max(
        1,
        Math.ceil(totalOffers / ITEMS_PER_PAGE)
    );

    const currentCouponPage = Math.min(
        Math.max(1, Number.parseInt(couponPage, 10) || 1),
        couponTotalPages
    );

    const currentOfferPage = Math.min(
        Math.max(1, Number.parseInt(offerPage, 10) || 1),
        offerTotalPages
    );

    // -----------------------------
    // FETCH FILTERED DATA
    // -----------------------------

    const [coupons, offers] = await Promise.all([
        Coupon.find(couponQuery)
            .sort({
                ...getCouponSort(couponSort),
                _id: -1
            })
            .skip((currentCouponPage - 1) * ITEMS_PER_PAGE)
            .limit(ITEMS_PER_PAGE)
            .lean(),

        Offer.find(offerQuery)
            .populate("productId", "productName")
            .populate("categoryId", "name")
            .sort({
                ...getOfferSort(offerSort),
                _id: -1
            })
            .skip((currentOfferPage - 1) * ITEMS_PER_PAGE)
            .limit(ITEMS_PER_PAGE)
            .lean()
    ]);

    return {
        coupons,
        offers,

        couponPage: currentCouponPage,
        couponTotalPages,
        totalCoupons,

        offerPage: currentOfferPage,
        offerTotalPages,
        totalOffers,

        couponSearch,
        couponSort,
        offerSearch,
        offerSort
    };
};



// GET COUPON BY ID
const getCouponById = async (id) => {
    return await Coupon.findById(id);
};


// VALIDATE COUPON DATA
const validateCouponData = (data, isUpdate = false) => {
    const {
        discountName,
        discountCode,
        discountType,
        discountValue,
        maxDiscountAmount,
        description,
        minOrderDiscountAmount,
        validFrom,
        validTo,
        usageLimit
    } = data;

    // Support both field names
    const userLimit = data.userUsageLimit ?? data.userLimit;

    // Coupon name must contain at least one letter
    if (!/[a-zA-Z]/.test(discountName?.trim() || "")) {
        return {
            success: false,
            message: "Coupon name must contain at least one letter"
        };
    }

    if (
        !discountName?.trim() ||
        !discountCode?.trim() ||
        !discountType ||
        !discountValue ||
        !description?.trim() ||
        !validFrom ||
        !validTo ||
        !usageLimit ||
        !userLimit
    ) {
        return {
            success: false,
            message: "Please fill all required fields"
        };
    }

    const discount = Number(discountValue);
    const maxDiscount = Number(maxDiscountAmount);
    const minimumOrder = Number(minOrderDiscountAmount || 0);
    const totalUsage = Number(usageLimit);
    const userUsage = Number(userLimit);

    if (!Number.isFinite(discount) || discount <= 0) {
        return {
            success: false,
            message: "Discount value must be a valid positive number"
        };
    }

    if (!["percentage", "fixed"].includes(discountType)) {
        return {
            success: false,
            message: "Invalid discount type"
        };
    }

    // MAXIMUM DISCOUNT VALIDATION
    if (discountType === "percentage") {

        if (
            maxDiscountAmount === undefined ||
            maxDiscountAmount === null ||
            String(maxDiscountAmount).trim() === "" ||
            !Number.isFinite(maxDiscount) ||
            maxDiscount <= 0
        ) {
            return {
                success: false,
                message: "Maximum discount amount is required for percentage coupons and must be greater than 0"
            };
        }

    } else if (
        maxDiscountAmount !== undefined &&
        maxDiscountAmount !== null &&
        String(maxDiscountAmount).trim() !== "" &&
        (!Number.isFinite(maxDiscount) || maxDiscount < 0)
    ) {
        return {
            success: false,
            message: "Invalid maximum discount amount"
        };
    }

    if (
        !Number.isFinite(minimumOrder) ||
        minimumOrder < 0
    ) {
        return {
            success: false,
            message: "Minimum order amount cannot be negative"
        };
    }

    if (!Number.isFinite(totalUsage) || totalUsage <= 0) {
        return {
            success: false,
            message: "Total usage limit must be greater than 0"
        };
    }

    if (!Number.isFinite(userUsage) || userUsage <= 0) {
        return {
            success: false,
            message: "User usage limit must be greater than 0"
        };
    }

    if (userUsage > totalUsage) {
        return {
            success: false,
            message: "User usage limit cannot exceed total usage limit"
        };
    }

    if (
        discountType === "percentage" &&
        discount > 100
    ) {
        return {
            success: false,
            message: "Percentage discount cannot exceed 100%"
        };
    }

    if (
        discountType === "fixed" &&
        maxDiscount > 0
    ) {
        return {
            success: false,
            message: "Maximum discount amount is only applicable to percentage discounts"
        };
    }

    const startDate = new Date(validFrom);
    const endDate = new Date(validTo);

    if (
        Number.isNaN(startDate.getTime()) ||
        Number.isNaN(endDate.getTime())
    ) {
        return {
            success: false,
            message: "Invalid coupon dates"
        };
    }

    if (endDate <= startDate) {
        return {
            success: false,
            message: "Valid To date must be after Valid From date"
        };
    }

    // Include the complete expiry date
    endDate.setUTCHours(23, 59, 59, 999);

    // Prevent creating already expired coupons
    if (!isUpdate && endDate < new Date()) {
        return {
            success: false,
            message: "Coupon expiry date must be today or a future date"
        };
    }

    // Validate coupon application type
    if (!["cart_total", "each-product"].includes(data.applyTo)) {
        return {
            success: false,
            message: "Invalid coupon application type"
        };
    }

    return {
        success: true,
        data: {
            discountName: discountName.trim(),
            discountCode: discountCode.trim().toUpperCase(),
            discountType,
            discountValue: discount,
            maxDiscountAmount:
                discountType === "percentage" ? maxDiscount : 0,
            description: description.trim(),
            minOrderDiscountAmount: minimumOrder,
            applyTo: data.applyTo,
            validFrom: startDate,
            validTo: endDate,
            usageLimit: totalUsage,
            userUsageLimit: userUsage
        }
    };
};


// ADD COUPON
const addCoupon = async (data) => {
    const validation = validateCouponData(data);

    if (!validation.success) {
        return validation;
    }

    const existingCoupon = await Coupon.findOne({
        discountCode: validation.data.discountCode
    });

    if (existingCoupon) {
        return {
            success: false,
            message: "Coupon code already exists"
        };
    }

    const coupon = new Coupon({
        ...validation.data,
        usedCount: 0,
        isActive: true
    });

    await coupon.save();


    return {
        success: true,
        coupon
    };
};


// UPDATE COUPON
const updateCoupon = async (id, data) => {
    const coupon = await Coupon.findById(id);

    if (!coupon) {
        return {
            success: false,
            notFound: true,
            message: "Coupon not found"
        };
    }

    const validation = validateCouponData(data, true);

    if (!validation.success) {
        return validation;
    }

    const existingCoupon = await Coupon.findOne({
        discountCode: validation.data.discountCode,
        _id: { $ne: id }
    });

    if (existingCoupon) {
        return {
            success: false,
            message: "Coupon code already exists"
        };
    }

    Object.assign(coupon, validation.data);

    await coupon.save();

    return {
        success: true,
        coupon
    };
};


// TOGGLE COUPON STATUS
const toggleCouponStatus = async (id) => {
    const coupon = await Coupon.findById(id);

    if (!coupon) {
        return {
            success: false,
            notFound: true,
            message: "Coupon not found"
        };
    }

    const newStatus = !coupon.isActive;

    const updatedCoupon = await Coupon.findByIdAndUpdate(
        id,
        {
            $set: {
                isActive: newStatus
            }
        },
        {
            returnDocument: "after",
            runValidators: true
        }
    );

    if (!updatedCoupon) {
        return {
            success: false,
            message: "Unable to update coupon status"
        };
    }

    return {
        success: true,
        isActive: newStatus,
        coupon: updatedCoupon
    };
};


// DELETE COUPON
const deleteCoupon = async (id) => {
    const coupon = await Coupon.findByIdAndDelete(id);

    if (!coupon) {
        return {
            success: false,
            notFound: true,
            message: "Coupon not found"
        };
    }

    return {
        success: true,
        coupon
    };
};


export default {
    getCouponsPageData,
    getCouponById,
    addCoupon,
    updateCoupon,
    toggleCouponStatus,
    deleteCoupon
};
