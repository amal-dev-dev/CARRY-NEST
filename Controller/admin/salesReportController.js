
import salesReportService from "../../Service/admin/salesReportService.js";

const loadSalesReport = async (req, res) => {
    try {
        const reportData =
            await salesReportService.getSalesReportData({
                ...req.query,
                page: req.query.page
            });

        const responseData = {
            ...reportData,
            startDate: req.query.startDate || "",
            endDate: req.query.endDate || ""
        };

        // AJAX request: return JSON
        if (
            req.xhr ||
            req.headers.accept?.includes("application/json")
        ) {
            return res.status(200).json({
                success: true,
                data: responseData
            });
        }

        // Normal request: render EJS
        return res.render("admin/sales-report", responseData);

    } catch (error) {
        console.error("Sales report error:", error);

        const statusCode = error.statusCode || 500;

        const message = error.statusCode === 400
            ? error.message
            : "Failed to load sales report";

        // AJAX error response
        if (
            req.xhr ||
            req.headers.accept?.includes("application/json")
        ) {
            return res.status(statusCode).json({
                success: false,
                message
            });
        }

        // Normal request error response
        if (error.statusCode === 400) {
            return res.status(400).send(error.message);
        }

        return res.status(500).send(
            "Failed to load sales report"
        );
    }
};

export default loadSalesReport;
