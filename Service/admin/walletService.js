
import Order from "../../Model/orderModel.js";

const getWalletData = async ({
    search = "",
    type = "all",
    status = "all",
    fromDate = "",
    toDate = "",
    page = 1,
    limit = 10
}) => {
    const pageLimit = Math.max(1, Number(limit) || 10);
    const searchText = search.trim().toLowerCase();

    // Get orders with customer details
    const orders = await Order.find({})
        .populate("userId")
        .sort({ createdAt: -1 })
        .lean();

    // Search by customer name
    let filteredOrders = orders;

    if (searchText) {
        filteredOrders = filteredOrders.filter(order =>
            order.userId?.name
                ?.toLowerCase()
                .includes(searchText)
        );
    }

    // Filter by transaction type
    filteredOrders = filteredOrders.filter(order => {
        let transactionType = "Purchase";

        if (
            order.orderStatus === "cancelled" ||
            order.orderStatus === "return_requested"
        ) {
            transactionType = "Refund";
        }

        return type === "all" || transactionType === type;
    });

    // Filter by transaction status
    filteredOrders = filteredOrders.filter(order => {
        const transactionStatus =
            order.orderStatus === "return_requested"
                ? "Pending"
                : "Success";

        return status === "all" ||
            transactionStatus === status;
    });

    // Filter by date range
    if (fromDate) {
        const startDate = new Date(fromDate);
        startDate.setHours(0, 0, 0, 0);

        filteredOrders = filteredOrders.filter(order =>
            new Date(order.createdAt) >= startDate
        );
    }

    if (toDate) {
        const endDate = new Date(toDate);
        endDate.setHours(23, 59, 59, 999);

        filteredOrders = filteredOrders.filter(order =>
            new Date(order.createdAt) <= endDate
        );
    }

    const totalTransactions = filteredOrders.length;

    const totalPages = Math.max(
        1,
        Math.ceil(totalTransactions / pageLimit)
    );

    const currentPage = Math.min(
        Math.max(Number(page) || 1, 1),
        totalPages
    );

    const skip = (currentPage - 1) * pageLimit;

    const revenue = filteredOrders.reduce((total, order) => {
        if (
            order.paymentMethod === "RAZORPAY" &&
            order.paymentStatus === "completed"
        ) {
            return total + Number(order.totalAmount || 0);
        }

        return total;
    }, 0);

    const refundsDue = filteredOrders.filter(order =>
        order.orderStatus === "return_requested"
    ).length;

    const allTransactions = filteredOrders.map(order => {
        let transactionType = "Purchase";

        if (
            order.orderStatus === "cancelled" ||
            order.orderStatus === "return_requested"
        ) {
            transactionType = "Refund";
        }

        return {
            _id: order._id,
            transactionId: order.orderId,
            user: order.userId,
            type: transactionType,
            amount: Number(order.totalAmount || 0),
            status:
                order.orderStatus === "return_requested"
                    ? "Pending"
                    : "Success",
            createdAt: order.createdAt
        };
    });

    const transactions = allTransactions.slice(
        skip,
        skip + pageLimit
    );

    return {
        search,
        type,
        status,
        fromDate,
        toDate,
        totalTransactions,
        revenue,
        refundsDue,
        transactions,
        currentPage,
        totalPages
    };
};

export default {
    getWalletData
};
