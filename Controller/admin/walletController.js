
import walletService from "../../Service/admin/walletService.js";

const loadWallet = async (req, res) => {
    try {

        const search = typeof req.query.search === "string"
            ? req.query.search.trim()
            : "";

        const page = Math.max(
            1,
            parseInt(req.query.page, 10) || 1
        );

        const walletData = await walletService.getWalletData({
            search,
            page,
            limit: 10
        });

        // AJAX request
        if (req.headers.accept?.includes("application/json")) {
            return res.json({
                success: true,
                ...walletData
            });
        }

        // Normal page request
        return res.render("admin/wallet", walletData);

    } catch (error) {

        console.error("ADMIN WALLET ERROR:", error);

        if (req.headers.accept?.includes("application/json")) {
            return res.status(500).json({
                success: false,
                message: "Unable to load wallet transactions"
            });
        }

        return res.status(500).send("Something went wrong");

    }
};

export {
    loadWallet
};
