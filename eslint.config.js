
import js from "@eslint/js";
import globals from "globals";

export default [
    // Ignore generated files, uploads and dependencies
    {
        ignores: [
            "node_modules/**",
            "coverage/**",
            "dist/**",
            "build/**",
            "Public/uploads/**",
            "public/uploads/**"
        ]
    },

    // Recommended JavaScript rules for all project JS files
    js.configs.recommended,

    // Backend JavaScript files (Node.js + ES Modules)
    {
        files: ["**/*.js"],

        languageOptions: {
            ecmaVersion: "latest",
            sourceType: "module",
            globals: {
                ...globals.node
            }
        },

        rules: {
            // Warn about unused variables without blocking initially
            "no-unused-vars": [
                "warn",
                {
                    argsIgnorePattern: "^_",
                    varsIgnorePattern: "^_",
                    caughtErrorsIgnorePattern: "^_"
                }
            ],

            // Allow console statements (useful for logs and debugging)
            "no-console": "off",

            // Warn if loose equality is used
            "eqeqeq": ["warn", "always"]
        }
    },

    // Frontend JS files running in the browser
    {
        files: [
            "Public/**/*.js",
            "public/**/*.js"
        ],

        languageOptions: {
            globals: {
                ...globals.browser
            }
        }
    }
];
