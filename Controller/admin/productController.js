import productService from "../../Service/admin/productService.js";
import { HTTP_STATUS } from "../../Utils/constants.js";


const isAjaxRequest = (req) =>
    req.headers.accept?.includes("application/json");


const loadProducts = async (req, res) => {
    try {
        const search = req.query.search || "";
        const page = req.query.page || 1;
        const categoryId = req.query.categoryId || "";
        const stockStatus = req.query.stockStatus || "all";
        const visibility = req.query.visibility || "all";

        const data = await productService.getProductsPageData({
            search,
            page,
            limit: 4,
            categoryId,
            stockStatus,
            visibility
        });

        // AJAX request: return JSON
        if (isAjaxRequest(req)) {
            return res.json({
                success: true,
                ...data
            });
        }

        // Normal browser request: render EJS
        const message = req.session.message;
        req.session.message = null;

        return res.render("admin/products", {
            ...data,
            search,
            message
        });

    } catch (error) {
        console.log("PRODUCT PAGE ERROR:", error);

        if (isAjaxRequest(req)) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to load products."
            });
        }

        return res.redirect("/admin/pageerror");
    }
};



const loadAddProduct = async (req, res) => {

    try {

        const data = await productService.getAddProductPageData();

        return res.render("admin/add-product", {
            ...data,
            message: null,
            formData: {}
        });

    } catch (error) {

        console.log("LOAD ADD PRODUCT ERROR:", error);

        return res.redirect("/admin/pageerror");

    }

};



const addProduct = async (req, res) => {

    try {

        const result = await productService.createProduct(
            req.body,
            req.files || []
        );

        if (!result.success) {

            const data = await productService.getAddProductPageData();

            return res.status(HTTP_STATUS.BAD_REQUEST).render("admin/add-product", {
                ...data,
                message: result.message,
                formData: req.body
            });
        }

        return res.redirect("/admin/products");

    } catch (error) {

        console.error("ADD PRODUCT ERROR:", error);

        return res.redirect("/admin/add-product");

    }
};



const loadEditProduct = async (req, res) => {
    try {
        const id = req.params.id;

        const data = await productService.getEditProductPageData(id);

        if (!data.product) {
            return res.redirect("/admin/products");
        }

        return res.render("admin/edit-product", {
            ...data
        });

    } catch (error) {
        console.log("LOAD EDIT PRODUCT ERROR:", error);
        return res.redirect("/admin/pageerror");
    }
};



const editProduct = async (req, res) => {
    try {

        const id = req.params.id;

        const result = await productService.updateProduct(
            id,
            req.body,
            req.files || []
        );

        if (result.notFound) {
            return res.redirect("/admin/products");
        }

        if (!result.success) {

            const data = await productService.getEditProductPageData(id);

            return res.status(HTTP_STATUS.BAD_REQUEST).render("admin/edit-product", {
                ...data,
                message: result.message
            });
        }

        return res.redirect("/admin/products");

    } catch (error) {

        console.log("EDIT PRODUCT ERROR:", error);

        req.session.message = "Unable to update product. Please try again.";

        return res.redirect("/admin/products");
    }
};


const blockProduct = async (req, res) => {
    try {
        const result = await productService.toggleProductBlockStatus(
            req.params.id
        );

        if (result.notFound) {
            if (isAjaxRequest(req)) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: "Product not found."
                });
            }

            req.session.message = "Product not found.";
            return res.redirect("/admin/products");
        }

        const message = result.isBlocked
            ? "Product blocked successfully."
            : "Product unblocked successfully.";

        // AJAX response
        if (isAjaxRequest(req)) {
            return res.json({
                success: true,
                isBlocked: result.isBlocked,
                message
            });
        }

        // Normal form response
        req.session.message = message;
        return res.redirect("/admin/products");

    } catch (error) {
        console.log("BLOCK PRODUCT ERROR:", error);

        if (isAjaxRequest(req)) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to update product visibility."
            });
        }

        req.session.message = "Unable to update product.";
        return res.redirect("/admin/products");
    }
};


const unblockProduct = async (req, res) => {
    try {
        const result = await productService.unblockProduct(
            req.params.id
        );

        if (result.notFound) {
            if (isAjaxRequest(req)) {
                return res.status(HTTP_STATUS.NOT_FOUND).json({
                    success: false,
                    message: "Product not found."
                });
            }

            req.session.message = "Product not found.";
            return res.redirect("/admin/products");
        }

        const message = "Product unblocked successfully.";

        // AJAX response
        if (isAjaxRequest(req)) {
            return res.json({
                success: true,
                isBlocked: false,
                message
            });
        }

        // Normal form response
        req.session.message = message;
        return res.redirect("/admin/products");

    } catch (error) {
        console.log("UNBLOCK PRODUCT ERROR:", error);

        if (isAjaxRequest(req)) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to unblock product."
            });
        }

        req.session.message = "Unable to unblock product.";
        return res.redirect("/admin/products");
    }
};



export default {

    loadProducts,
    loadAddProduct,
    addProduct,
    loadEditProduct,
    editProduct,
    blockProduct,
    unblockProduct

};