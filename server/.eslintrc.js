module.exports = {
    "env": {
        "node": true,
        "es2021": true,
        "jest": true
    },
    "extends": [
        "eslint:recommended",
        "plugin:@typescript-eslint/recommended",
        "plugin:@typescript-eslint/recommended-requiring-type-checking",
        "prettier"
    ],
    "parser": "@typescript-eslint/parser",
    "parserOptions": {
        "ecmaVersion": "latest",
        "sourceType": "module",
        "project": "./tsconfig.json",
        "tsconfigRootDir": __dirname
    },
    "plugins": [
        "@typescript-eslint",
        "import",
        "no-loops",
        "sonarjs"
    ],
    "rules": {
        "no-console": ["error", {
            "allow": ["warn", "error"]
        }],

        // 2. NO ANY TYPE (Section III.2)
        "@typescript-eslint/no-explicit-any": "error",
        "@typescript-eslint/no-unsafe-assignment": "warn",
        "@typescript-eslint/no-unsafe-member-access": "warn",
        "@typescript-eslint/no-unsafe-call": "warn",
        "@typescript-eslint/no-unsafe-return": "warn",

        // 3. EXPLICIT RETURN TYPES (Section III)
        "@typescript-eslint/explicit-function-return-type": ["error", {
            "allowExpressions": true,
            "allowTypedFunctionExpressions": true,
            "allowHigherOrderFunctions": true
        }],
        "@typescript-eslint/explicit-module-boundary-types": "error",

        // 4. NAMING CONVENTIONS (Section II.1)
        "@typescript-eslint/naming-convention": [
            "error",
            // Variables: camelCase
            {
                "selector": "variable",
                "format": ["camelCase"],
                "leadingUnderscore": "allow"
            },
            // Constants: SCREAMING_SNAKE_CASE
            {
                "selector": "variable",
                "modifiers": ["const"],
                "format": ["camelCase", "UPPER_CASE"],
                "leadingUnderscore": "allow"
            },
            // Functions: camelCase
            {
                "selector": "function",
                "format": ["camelCase"]
            },
            // Classes: PascalCase
            {
                "selector": "class",
                "format": ["PascalCase"]
            },
            // Interfaces: PascalCase (with or without I prefix)
            {
                "selector": "interface",
                "format": ["PascalCase"],
                "custom": {
                    "regex": "^I?[A-Z]",
                    "match": true
                }
            },
            // Type aliases: PascalCase
            {
                "selector": "typeAlias",
                "format": ["PascalCase"]
            },
            // Enums: PascalCase
            {
                "selector": "enum",
                "format": ["PascalCase"]
            },
            // Enum members: PascalCase or UPPER_CASE
            {
                "selector": "enumMember",
                "format": ["PascalCase", "UPPER_CASE"]
            },
            // Methods: camelCase
            {
                "selector": "method",
                "format": ["camelCase"]
            },
            // Properties: camelCase
            {
                "selector": "property",
                "format": ["camelCase", "UPPER_CASE"],
                "leadingUnderscore": "allow"
            },
            // Parameters: camelCase
            {
                "selector": "parameter",
                "format": ["camelCase"],
                "leadingUnderscore": "allow"
            },
            // Boolean variables: is/has/should/can prefix
            {
                "selector": "variable",
                "types": ["boolean"],
                "format": ["PascalCase"],
                "prefix": ["is", "has", "should", "can", "will", "did"]
            }
        ],

        // 5. MAX FUNCTION COMPLEXITY (Section II.6)
        // "complexity": ["error", 10],
        // "max-lines-per-function": ["error", {
        //     "max": 30,
        //     "skipBlankLines": true,
        //     "skipComments": true
        // }],
        "max-params": ["error", 3],
        "max-depth": ["error", 3],
        "max-nested-callbacks": ["error", 3],

        // 6. NO MAGIC NUMBERS (Section II.7)
        "@typescript-eslint/no-magic-numbers": ["error", {
            "ignore": [-1, 0, 1, 2],
            "ignoreArrayIndexes": true,
            "ignoreDefaultValues": true,
            "ignoreEnums": true,
            "ignoreNumericLiteralTypes": true,
            "ignoreReadonlyClassProperties": true
        }],

        // 7. NO DUPLICATE CODE (Section II.3 - DRY)
        "sonarjs/no-duplicate-string": ["error", { "threshold": 3 }],
        "sonarjs/no-identical-functions": "error",

        // 8. ASYNC/AWAIT (Section II.9)
        "no-async-promise-executor": "error",
        "require-await": "error",
        "@typescript-eslint/await-thenable": "error",
        "@typescript-eslint/no-floating-promises": "error",
        "@typescript-eslint/no-misused-promises": "error",
        "prefer-promise-reject-errors": "error",

        // 9. ERROR HANDLING (Section V)
        "no-throw-literal": "off",
        "@typescript-eslint/no-throw-literal": "error",
        "@typescript-eslint/prefer-promise-reject-errors": "error",
        "no-empty": ["error", {
            "allowEmptyCatch": false
        }],

        // 10. IMMUTABILITY (Section II.10)
        "@typescript-eslint/prefer-readonly": "error",
        "no-param-reassign": ["error", {
            "props": true
        }],
        "prefer-const": "error",

        // 11. UNUSED VARIABLES (Section III.1 - Strict Mode)
        "@typescript-eslint/no-unused-vars": ["error", {
            "argsIgnorePattern": "^_",
            "varsIgnorePattern": "^_"
        }],
        "no-unused-expressions": "error",

        // 12. RETURN EARLY (Section II.5)
        "no-else-return": ["error", {
            "allowElseIf": false
        }],
        "sonarjs/no-collapsible-if": "error",
        "sonarjs/prefer-immediate-return": "error",

        // 13. AVOID LOOPS (prefer map/filter/reduce)
        "no-loops/no-loops": "warn",

        // 14. IMPORT/EXPORT RULES
        "import/no-default-export": "off",
        "import/prefer-default-export": "off",
        "import/order": ["error", {
            "groups": [
                "builtin",
                "external",
                "internal",
                "parent",
                "sibling",
                "index"
            ],
            "newlines-between": "always",
            "alphabetize": {
                "order": "asc",
                "caseInsensitive": true
            }
        }],
        "import/no-duplicates": "error",

        // 15. BEST PRACTICES
        "no-var": "error",
        "prefer-arrow-callback": "error",
        "prefer-template": "error",
        "object-shorthand": "error",
        "no-nested-ternary": "error",
        "eqeqeq": ["error", "always"],
        "curly": ["error", "all"],
        "no-eval": "error",
        "no-implied-eval": "error",
        "no-new-func": "error",
        "no-return-await": "error",

        // 16. TYPESCRIPT SPECIFIC
        "@typescript-eslint/array-type": ["error", {
            "default": "array"
        }],
        "@typescript-eslint/consistent-type-assertions": "error",
        "@typescript-eslint/consistent-type-definitions": ["error", "interface"],
        "@typescript-eslint/no-inferrable-types": "error",
        "@typescript-eslint/prefer-nullish-coalescing": "error",
        "@typescript-eslint/prefer-optional-chain": "error",
        "@typescript-eslint/prefer-as-const": "error",
        "@typescript-eslint/strict-boolean-expressions": ["error", {
            "allowString": false,
            "allowNumber": false,
            "allowNullableObject": false
        }],

        // 17. SONARJS COMPLEXITY RULES
        "sonarjs/cognitive-complexity": ["error", 15],
        "sonarjs/no-identical-expressions": "error",
        "sonarjs/no-inverted-boolean-check": "error",
        "sonarjs/no-redundant-boolean": "error",
        "sonarjs/no-small-switch": "error",
        "sonarjs/no-useless-catch": "error",
        "sonarjs/prefer-single-boolean-return": "error",

        // 18. COMMENTS (Section II.8)
        "spaced-comment": ["error", "always", {
            "markers": ["/"]
        }],
        "capitalized-comments": ["warn", "always", {
            "ignorePattern": "pragma|ignored",
            "ignoreInlineComments": true
        }],

        // 19. SECURITY
        "no-eval": "error",
        "no-new-func": "error",
        "no-implied-eval": "error"
    },
    "overrides": [
        // Platform API types use snake_case (Facebook, Instagram, TikTok APIs)
        {
            "files": ["src/types/platform/*.ts"],
            "rules": {
                "@typescript-eslint/naming-convention": [
                    "error",
                    // Variables: camelCase
                    {
                        "selector": "variable",
                        "format": ["camelCase"],
                        "leadingUnderscore": "allow"
                    },
                    // Constants: SCREAMING_SNAKE_CASE
                    {
                        "selector": "variable",
                        "modifiers": ["const"],
                        "format": ["camelCase", "UPPER_CASE"],
                        "leadingUnderscore": "allow"
                    },
                    // Functions: camelCase
                    {
                        "selector": "function",
                        "format": ["camelCase"]
                    },
                    // Classes: PascalCase
                    {
                        "selector": "class",
                        "format": ["PascalCase"]
                    },
                    // Interfaces: PascalCase (with or without I prefix)
                    {
                        "selector": "interface",
                        "format": ["PascalCase"],
                        "custom": {
                            "regex": "^I?[A-Z]",
                            "match": true
                        }
                    },
                    // Type aliases: PascalCase
                    {
                        "selector": "typeAlias",
                        "format": ["PascalCase"]
                    },
                    // Enums: PascalCase
                    {
                        "selector": "enum",
                        "format": ["PascalCase"]
                    },
                    // Enum members: PascalCase or UPPER_CASE
                    {
                        "selector": "enumMember",
                        "format": ["PascalCase", "UPPER_CASE"]
                    },
                    // Methods: camelCase
                    {
                        "selector": "method",
                        "format": ["camelCase"]
                    },
                    // Properties: camelCase OR snake_case (for API responses)
                    {
                        "selector": "property",
                        "format": ["camelCase", "UPPER_CASE", "snake_case"],
                        "leadingUnderscore": "allow"
                    },
                    // Parameters: camelCase
                    {
                        "selector": "parameter",
                        "format": ["camelCase"],
                        "leadingUnderscore": "allow"
                    },
                    // Boolean variables: is/has/should/can prefix
                    {
                        "selector": "variable",
                        "types": ["boolean"],
                        "format": ["PascalCase"],
                        "prefix": ["is", "has", "should", "can", "will", "did"]
                    }
                ]
            }
        },
        // Test files can be more relaxed
        {
            "files": ["**/*.test.ts", "**/*.spec.ts", "**/__tests__/**"],
            "rules": {
                "@typescript-eslint/no-explicit-any": "warn",
                "@typescript-eslint/no-magic-numbers": "off",
                "max-lines-per-function": "off",
                "sonarjs/no-duplicate-string": "off"
            }
        },
        // Config files can use default exports
        {
            "files": ["*.config.ts", "*.config.js"],
            "rules": {
                "import/no-default-export": "off"
            }
        }
    ]
};
