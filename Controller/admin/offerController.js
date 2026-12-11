
import offerService from "../../Service/admin/offerService.js";
import { HTTP_STATUS } from "../../Utils/constants.js";

// =========================================
// 1. LOAD OFFERS
// =========================================

const loadOffers = async (req, res) => {
    try {
        const offers = await offerService.getAllOffers();

        if (req.headers.accept?.includes("application/json")) {
            return res.json({
                success: true,
                offers
            });
        }

        return res.render("admin/coupons", {
            offers,
            error: null,
            success: null
        });

    } catch (error) {
        console.error("Load offers error:", error);

        if (req.headers.accept?.includes("application/json")) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to load offers"
            });
        }

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send("Unable to load offers.");
    }
};

// =========================================
// 2. LOAD ADD OFFER PAGE
// =========================================

const loadAddOffer = async (req, res) => {
    try {
        const data = await offerService.getAddOfferData(
            req.query.categoryId || ""
        );

        return res.render("admin/add-offer", {
            ...data,
            error: null
        });

    } catch (error) {
        console.error("Load add offer error:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send(
            "Unable to load the add offer page."
        );
    }
};

// =========================================
// 3. ADD OFFER
// =========================================

const addOffer = async (req, res) => {
    try {
        const result = await offerService.createOffer(req.body);

        if (!result.success) {
            return res.status(HTTP_STATUS.BAD_REQUEST).render("admin/add-offer", {
                products: result.products,
                categories: result.categories,
                error: result.message,
                formData: result.formData
            });
        }

        return res.redirect("/admin/coupons");

    } catch (error) {
        console.error("Add offer error:", error);

        if (error.name === "ValidationError") {
            return res.status(HTTP_STATUS.BAD_REQUEST).send(
                Object.values(error.errors)
                    .map(item => item.message)
                    .join(", ")
            );
        }

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send("Unable to save offer.");
    }
};

// =========================================
// 4. LOAD EDIT OFFER PAGE
// =========================================

const loadEditOffer = async (req, res) => {
    try {
        const data = await offerService.getEditOfferData(
            req.params.id
        );

        if (!data) {
            return res.redirect("/admin/coupons");
        }

        return res.render("admin/edit-offer", {
            ...data,
            error: null
        });

    } catch (error) {
        console.error("Error loading edit offer:", error);
        return res.redirect("/admin/coupons");
    }
};

// =========================================
// 5. EDIT OFFER
// =========================================

const editOffer = async (req, res) => {
    try {
        const result = await offerService.updateOffer(
            req.params.id,
            req.body
        );

        if (result.notFound) {
            return res.redirect("/admin/coupons");
        }

        if (!result.success) {
            return res.status(HTTP_STATUS.BAD_REQUEST).render("admin/edit-offer", {
                offer: result.offer,
                products: result.products,
                categories: result.categories,
                error: result.message,
                formData: result.formData
            });
        }

        return res.redirect("/admin/coupons");

    } catch (error) {
        console.error("Error updating offer:", error);

        if (error.name === "ValidationError") {
            return res.status(HTTP_STATUS.BAD_REQUEST).send(
                Object.values(error.errors)
                    .map(item => item.message)
                    .join(", ")
            );
        }

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send("Unable to update offer.");
    }
};

// =========================================
// 6. TOGGLE OFFER STATUS
// =========================================

const toggleOfferStatus = async (req, res) => {
    try {
        const result = await offerService.toggleOfferStatus(
            req.params.id
        );

        if (!result.success) {
            if (req.headers.accept?.includes("application/json")) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: "Offer not found or unable to update"
                });
            }

            return res.redirect("/admin/coupons");
        }

        if (req.headers.accept?.includes("application/json")) {
            return res.json({
                success: true,
                isActive: result.isActive,
                message: result.isActive
                    ? "Offer activated successfully"
                    : "Offer deactivated successfully"
            });
        }

        return res.redirect("/admin/coupons");

    } catch (error) {
        console.error("Toggle offer status error:", error);

        if (req.headers.accept?.includes("application/json")) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to update offer status"
            });
        }

        return res.redirect("/admin/coupons");
    }
};

// =========================================
// 7. DELETE OFFER
// =========================================

const deleteOffer = async (req, res) => {
    try {
        const result = await offerService.deleteOffer(
            req.params.id
        );

        if (!result.success) {
            if (req.headers.accept?.includes("application/json")) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: "Offer not found or unable to delete"
                });
            }

            return res.redirect("/admin/coupons");
        }

        if (req.headers.accept?.includes("application/json")) {
            return res.json({
                success: true,
                message: "Offer deleted successfully"
            });
        }

        return res.redirect("/admin/coupons");

    } catch (error) {
        console.error("Delete offer error:", error);

        if (req.headers.accept?.includes("application/json")) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to delete offer"
            });
        }

        return res.redirect("/admin/coupons");
    }
};

export default {
    loadOffers,
    loadAddOffer,
    addOffer,
    loadEditOffer,
    editOffer,
    toggleOfferStatus,
    deleteOffer
};
