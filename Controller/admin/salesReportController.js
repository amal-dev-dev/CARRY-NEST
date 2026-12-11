
import salesReportService from "../../Service/admin/salesReportService.js";
import { HTTP_STATUS } from "../../Utils/constants.js";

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
            return res.status(HTTP_STATUS.OK).json({
                success: true,
                data: responseData
            });
        }

        // Normal request: render EJS
        return res.render("admin/sales-report", responseData);

    } catch (error) {
        console.error("Sales report error:", error);

        const statusCode = error.statusCode || HTTP_STATUS.INTERNAL_SERVER_ERROR;

        const message = error.statusCode === HTTP_STATUS.BAD_REQUEST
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
        if (error.statusCode === HTTP_STATUS.BAD_REQUEST) {
            return res.status(HTTP_STATUS.BAD_REQUEST).send(error.message);
        }

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send(
            "Failed to load sales report"
        );
    }
};

export default loadSalesReport;
