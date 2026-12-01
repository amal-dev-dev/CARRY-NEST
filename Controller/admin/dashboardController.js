
import dashboardService from "../../Service/admin/dashboardService.js";

const loadDashboard = async (req, res) => {
    try {

        // =========================================
        // 1. GET DATE FILTER
        // =========================================

        const period = req.query.period || "30";

        const customStartDate = req.query.startDate;

        const customEndDate = req.query.endDate;


        // =========================================
        // 2. GET DASHBOARD DATA FROM SERVICE
        // =========================================

        const result = await dashboardService.getDashboardData({
            period,
            customStartDate,
            customEndDate
        });


        // =========================================
        // 3. HANDLE VALIDATION ERRORS
        // =========================================

        if (!result.success) {

            // AJAX request -> send JSON error
            if (req.headers.accept?.includes("application/json")) {

                return res.status(400).json({
                    success: false,
                    message: result.message
                });

            }

            // Normal request -> send existing error response
            return res.status(400).send(result.message);

        }


        // =========================================
        // 4. PREPARE DASHBOARD DATA
        // =========================================

        const dashboardData = {

            totalRevenue: result.totalRevenue,
            totalOrders: result.totalOrders,
            totalProducts: result.totalProducts,
            activeCustomers: result.activeCustomers,
            pendingActions: result.pendingActions,

            pendingOrders: result.pendingOrders,
            returnRequests: result.returnRequests,
            refundPending: result.refundPending,
            pendingRefundOrderId: result.pendingRefundOrderId,
            cancellationRefundPending: result.cancellationRefundPending,

            lowStockProducts: result.lowStockProducts,
            recentOrders: result.recentOrders,

            // Analytics data
            salesChart: result.salesChart,
            ordersChart: result.ordersChart,
            statusOrders: result.statusOrders,
            topProducts: result.topProducts,

            // Selected date filter
            period: result.period,
            startDateInput: result.startDateInput,
            endDateInput: result.endDateInput

        };


        // =========================================
        // 5. AJAX REQUEST -> RETURN JSON
        // =========================================

        if (req.headers.accept?.includes("application/json")) {

            return res.status(200).json({
                success: true,

                // Analytics data
                salesChart: result.salesChart,
                ordersChart: result.ordersChart,
                statusOrders: result.statusOrders,
                topProducts: result.topProducts,

                // Selected filter
                period: result.period,
                startDateInput: result.startDateInput,
                endDateInput: result.endDateInput

            });

        }


        // =========================================
        // 6. NORMAL REQUEST -> RENDER EJS
        // =========================================

        return res.render("admin/dashboard", dashboardData);


    } catch (error) {

        console.error("ADMIN DASHBOARD CONTROLLER ERROR:", error);


        // AJAX request -> return JSON error
        if (req.headers.accept?.includes("application/json")) {

            return res.status(500).json({
                success: false,
                message: "Failed to update dashboard analytics."
            });

        }


        // Normal request -> redirect
        return res.redirect("/admin/pageNotFound");

    }
};

export default {
    loadDashboard
};
