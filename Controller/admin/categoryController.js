import categoryService from "../../Service/admin/categoryService.js";
import { HTTP_STATUS } from "../../Utils/constants.js";


const isAjaxRequest = (req) =>
    req.headers.accept?.includes("application/json");

// Load categories page
const loadCategory = async (req, res) => {
    try {
        const search = (req.query.search || "").trim();
        const sort = req.query.sort === "asc" ? "asc" : "desc";

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const data = await categoryService.getCategoriesPageData({
            search,
            sort,
            page,
            limit: 5
        });

        // AJAX request: return JSON
        if (isAjaxRequest(req)) {
            return res.json({
                success: true,
                ...data,
                search,
                sort
            });
        }

        // Normal request: render EJS
        return res.render("admin/category", {
            ...data,
            search,
            sort
        });

    } catch (error) {
        console.error("Error loading categories:", error);

        if (isAjaxRequest(req)) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to load categories."
            });
        }

        return res.redirect("/admin/pageerror");
    }
};

// Load add category page
const loadAddCategory = (req, res) => {
    return res.render("admin/add-category", {
        message: null
    });
};

// Add category
const addCategory = async (req, res) => {
    try {
        const { name, description } = req.body;

        const result = await categoryService.addCategory(
            name,
            description
        );

        if (!result.success) {
            return res.status(HTTP_STATUS.BAD_REQUEST).render("admin/add-category", {
                message: result.message
            });
        }

        return res.redirect("/admin/category");

    } catch (error) {
        console.error("ADD CATEGORY ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).render("admin/add-category", {
            message: "Unable to add category. Please try again."
        });
    }
};

// Load edit category page
const loadEditCategory = async (req, res) => {
    try {
        const category = await categoryService.getCategoryById(
            req.params.id
        );

        if (!category) {
            return res.redirect("/admin/category");
        }

        return res.render("admin/edit-category", {
            category,
            message: null
        });

    } catch (error) {
        console.error("LOAD EDIT CATEGORY ERROR:", error);
        return res.redirect("/admin/category");
    }
};

// Edit category
const editCategory = async (req, res) => {
    try {
        const { name, description } = req.body;

        const result = await categoryService.updateCategory(
            req.params.id,
            name,
            description
        );

        if (result.notFound) {
            return res.redirect("/admin/category");
        }

        if (!result.success) {
            return res.status(HTTP_STATUS.BAD_REQUEST).render("admin/edit-category", {
                category: result.category,
                message: result.message
            });
        }

        return res.redirect("/admin/category");

    } catch (error) {
        console.error("EDIT CATEGORY ERROR:", error);
        return res.redirect("/admin/category");
    }
};

// Unlist category
const unlistCategory = async (req, res) => {
    try {
        const category =
            await categoryService.updateCategoryListingStatus(
                req.params.id,
                false
            );

        if (!category) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: "Category not found."
            });
        }

        return res.json({
            success: true,
            isListed: category.isListed,
            message: "Category unlisted successfully."
        });

    } catch (error) {
        console.error("UNLIST CATEGORY ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Unable to unlist category."
        });
    }
};

// List category
const listCategory = async (req, res) => {
    try {
        const category =
            await categoryService.updateCategoryListingStatus(
                req.params.id,
                true
            );

        if (!category) {
            return res.status(HTTP_STATUS.NOT_FOUND).json({
                success: false,
                message: "Category not found."
            });
        }

        return res.json({
            success: true,
            isListed: category.isListed,
            message: "Category listed successfully."
        });

    } catch (error) {
        console.error("LIST CATEGORY ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Unable to list category."
        });
    }
};

export default {
    loadCategory,
    loadAddCategory,
    addCategory,
    loadEditCategory,
    editCategory,
    unlistCategory,
    listCategory
};
