const { execSync } = require('child_process');
const fs = require('fs');

console.log("[Icon:Terminal] Bắt đầu cài đặt công cụ cần thiết...");
try {
    execSync('npm install --no-save eslint eslint-plugin-simple-import-sort eslint-plugin-unused-imports eslint-plugin-react jscodeshift prettier', { stdio: 'inherit' });
} catch (error) {
    console.log("[Icon:AlertCircle] Lỗi khi cài đặt công cụ.");
}

const eslintConfig = {
    "parserOptions": {
        "ecmaVersion": "latest",
        "sourceType": "module",
        "ecmaFeatures": { "jsx": true }
    },
    "env": {
        "browser": true,
        "es2021": true,
        "node": true
    },
    "plugins": ["simple-import-sort", "unused-imports", "react"],
    "rules": {
        "simple-import-sort/imports": [
            "error",
            {
                "groups": [
                    ["^react(.*)$"],
                    ["^@?\\w"],
                    ["^@/"],
                    ["^\\.\\.(?!/?$)", "^\\.\\./?$"],
                    ["^\\./(?=.*/)(?!/?$)", "^\\.(?!/?$)", "^\\./?$"]
                ]
            }
        ],
        "unused-imports/no-unused-imports": "error",
        "arrow-body-style": ["error", "as-needed"],
        "prefer-arrow-callback": "error"
    }
};

fs.writeFileSync('.eslintrc-refactor.json', JSON.stringify(eslintConfig, null, 2));

console.log("\n[Icon:Code] 1. Đang dùng jscodeshift xóa Comments / Console.logs...");
try {
    execSync('npx jscodeshift -t remove-junk-transform.js "src/**/*.jsx" --parser=babel', { stdio: 'inherit' });
} catch (e) {
    console.log("[Icon:AlertCircle] Lỗi hoặc không có file nào khớp khi chạy jscodeshift.");
}

console.log("\n[Icon:List] 2. Định dạng lại phân cấp & loại bỏ Import thừa, đưa về dạng Arrow Functions...");
try {
    execSync('npx eslint --config .eslintrc-refactor.json --fix "src/**/*.jsx"', { stdio: 'inherit' });
} catch (e) {
    console.log("[Icon:AlertCircle] Đã chạy xong ESLint. Có thể còn vài lỗi thủ công cần sửa (đã fix những gì có thể tự động).");
}

console.log("\n[Icon:AlignLeft] 3. Xử lý khoảng trắng thừa bằng Prettier...");
try {
    execSync('npx prettier --write "src/**/*.jsx"', { stdio: 'inherit' });
} catch (e) {
    console.log("[Icon:AlertCircle] Lỗi khi chạy Prettier.");
}

// Cleanup scripts
if (fs.existsSync('.eslintrc-refactor.json')) fs.unlinkSync('.eslintrc-refactor.json');
if (fs.existsSync('remove-junk-transform.js')) fs.unlinkSync('remove-junk-transform.js');

console.log("\n[Icon:CheckCircle] Đã hoàn tất Refactor tự động trên hệ thống Client!");
