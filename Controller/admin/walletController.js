
import walletService from "../../Service/admin/walletService.js";
import { HTTP_STATUS } from "../../Utils/constants.js";

const loadWallet = async (req, res) => {
    try {
        const search = typeof req.query.search === "string"
            ? req.query.search.trim()
            : "";

        const type = typeof req.query.type === "string"
            ? req.query.type
            : "all";

        const status = typeof req.query.status === "string"
            ? req.query.status
            : "all";

        const fromDate = typeof req.query.fromDate === "string"
            ? req.query.fromDate
            : "";

        const toDate = typeof req.query.toDate === "string"
            ? req.query.toDate
            : "";

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const walletData = await walletService.getWalletData({
            search,
            type,
            status,
            fromDate,
            toDate,
            page,
            limit: 10
        });

        if (req.headers.accept?.includes("application/json")) {
            return res.json({
                success: true,
                ...walletData
            });
        }

        return res.render("admin/wallet", walletData);

    } catch (error) {
        console.error("ADMIN WALLET ERROR:", error);

        if (req.headers.accept?.includes("application/json")) {
            return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).json({
                success: false,
                message: "Unable to load wallet transactions"
            });
        }

        return res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send("Something went wrong");
    }
};

export {
    loadWallet
};
