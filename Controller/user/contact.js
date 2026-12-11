import { HTTP_STATUS } from "../../Utils/constants.js";

const loadContact = (req, res) => {
    try {
        res.render("user/contact");
    } catch (error) {
        console.error("Contact page error:", error);
        res.status(HTTP_STATUS.INTERNAL_SERVER_ERROR).send("Something went wrong");
    }
};

const loadAbout = (req, res) => {
    res.render("user/about");
};


export {
    loadContact,
    loadAbout
};