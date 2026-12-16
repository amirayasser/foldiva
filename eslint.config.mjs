export default [
    {
        ignores: ["node_modules/**", ".vscode-test/**"],
    },
    {
        files: ["**/*.js"],
        languageOptions: {
            globals: {
                console: "readonly",
                module: "readonly",
                require: "readonly",
                __dirname: "readonly",
                __filename: "readonly",
                process: "readonly",
                exports: "readonly",
                Buffer: "readonly",
                setTimeout: "readonly",
                clearTimeout: "readonly",
                suite: "readonly",
                test: "readonly",
                setup: "readonly",
                teardown: "readonly",
                suiteSetup: "readonly",
                suiteTeardown: "readonly",
            },
            ecmaVersion: 2022,
            sourceType: "commonjs",
        },
        rules: {
            "no-const-assign": "warn",
            "no-this-before-super": "warn",
            "no-undef": "warn",
            "no-unreachable": "warn",
            "no-unused-vars": "warn",
            "constructor-super": "warn",
            "valid-typeof": "warn",
        },
    },
];
