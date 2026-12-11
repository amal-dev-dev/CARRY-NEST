
import authService from "../../Service/admin/authService.js";
import { HTTP_STATUS } from "../../Utils/constants.js";


const loadLogin = (req, res) => {
    res.render("admin/login", {
        message: null
    });
};


const login = async (req, res) => {
    try {
        const { email, password } = req.body;

        const result = await authService.authenticateAdmin(
            email,
            password
        );

        if (!result.success) {
            return res.render("admin/login", {
                message: result.message
            });
        }

        req.session.admin = result.adminId;

        req.session.save((err) => {
            if (err) {
                console.error("ADMIN SESSION ERROR:", err);

                return res.render("admin/login", {
                    message: "Login failed"
                });
            }

            return res.redirect("/admin/dashboard");
        });

    } catch (error) {
        console.error("ADMIN LOGIN ERROR:", error);

        return res.render("admin/login", {
            message: "Something went wrong"
        });
    }
};



const blockUser = async (req, res) => {
    try {
        await authService.updateCustomerBlockStatus(
            req.params.id,
            true
        );

        if (req.headers.accept?.includes("application/json")) {
            return res.json({
                success: true,
                message: "Customer blocked successfully"
            });
        }

        return res.redirect("/admin/customers");

    } catch (error) {
        console.error("BLOCK USER ERROR:", error);

        if (req.headers.accept?.includes("application/json")) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to block customer"
            });
        }

        return res.redirect("/admin/customers");
    }
};


const unblockUser = async (req, res) => {
    try {
        await authService.updateCustomerBlockStatus(
            req.params.id,
            false
        );

        if (req.headers.accept?.includes("application/json")) {
            return res.json({
                success: true,
                message: "Customer unblocked successfully"
            });
        }

        return res.redirect("/admin/customers");

    } catch (error) {
        console.error("UNBLOCK USER ERROR:", error);

        if (req.headers.accept?.includes("application/json")) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to unblock customer"
            });
        }

        return res.redirect("/admin/customers");
    }
};


const loadCustomers = async (req, res) => {
    try {
        const search = typeof req.query.search === "string"
            ? req.query.search.trim()
            : "";

        const sort = req.query.sort === "oldest"
            ? "oldest"
            : "latest";

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const data = await authService.getCustomersPageData({
            search,
            sort,
            page,
            limit: 5
        });

        const responseData = {
            users: data.customers,
            search: data.search,
            sort: data.sort,
            currentPage: data.currentPage,
            totalPages: data.totalPages,
            totalUsers: data.totalUsers,
            activeCustomers: data.activeCustomers,
            blockedCustomers: data.blockedCustomers
        };

        // AJAX request
        if (req.headers.accept?.includes("application/json")) {
            return res.json({
                success: true,
                ...responseData
            });
        }

        // Normal page request
        return res.render("admin/customers", responseData);

    } catch (error) {
        console.error("LOAD CUSTOMERS ERROR:", error);

        if (req.headers.accept?.includes("application/json")) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to load customers"
            });
        }

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send("Unable to load customers");
    }
};



const logout = (req, res) => {
    delete req.session.admin;

    req.session.save((err) => {
        if (err) {
            console.error("ADMIN LOGOUT ERROR:", err);

            return res.redirect("/admin/dashboard");
        }

        return res.redirect("/admin/login");
    });
};


export default {
    loadLogin,
    login,
    blockUser,
    unblockUser,
    loadCustomers,
    logout
};
