
import brandService from "../../Service/admin/brandService.js";
import { HTTP_STATUS } from "../../Utils/constants.js";


// BRANDS PAGE
const loadBrands = async (req, res) => {
    try {

        const search = req.query.search || "";
        const page = parseInt(req.query.page, 10) || 1;

        const data = await brandService.getBrandsPageData({
            search,
            page,
            limit: 5
        });

        // AJAX REQUEST
        if (req.headers.accept?.includes("application/json")) {
            return res.json({
                success: true,
                ...data
            });
        }

        // NORMAL PAGE REQUEST
        return res.render("admin/brands", {
            ...data,
            error: null
        });

    } catch (error) {
        console.error("LOAD BRANDS ERROR:", error);

        if (req.headers.accept?.includes("application/json")) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to load brands"
            });
        }

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send("Unable to load brands");
    }
};


// ADD BRAND
const addBrand = async (req, res) => {
    try {
        const { name, logo } = req.body;

        const result = await brandService.addBrand(name, logo);

        if (!result.success) {
            return res.status(result.statusCode).json({
                success: false,
                message: result.message
            });
        }

        return res.status(result.statusCode).json({
            success: true,
            message: result.message,
            brand: result.brand
        });

    } catch (error) {
        console.error("ADD BRAND ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Unable to add brand"
        });
    }
};


// EDIT BRAND
const updateBrand = async (req, res) => {
    try {
        const { name, logo } = req.body;

        const result = await brandService.updateBrand(
            req.params.id,
            name,
            logo
        );

        if (!result.success) {
            return res.status(result.statusCode).json({
                success: false,
                message: result.message
            });
        }

        return res.json({
            success: true,
            message: result.message,
            brand: result.brand
        });

    } catch (error) {
        console.error("UPDATE BRAND ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Unable to update brand"
        });
    }
};


// CHANGE BRAND STATUS
const toggleBrandStatus = async (req, res) => {
    try {
        const result = await brandService.toggleBrandStatus(req.params.id);

        if (!result.success) {
            return res.status(result.statusCode).json({
                success: false,
                message: result.message
            });
        }

        return res.json({
            success: true,
            message: result.message,
            isActive: result.isActive
        });

    } catch (error) {
        console.error("TOGGLE BRAND ERROR:", error);

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
            success: false,
            message: "Unable to change brand status"
        });
    }
};


export default {
    loadBrands,
    addBrand,
    updateBrand,
    toggleBrandStatus
};
