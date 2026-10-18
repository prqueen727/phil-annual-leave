/** @type {import('next').NextConfig} */
export default {
  experimental: { serverComponentsExternalPackages: ["pg", "exceljs"] },
  // 비밀번호 사용 여부 (로그아웃 버튼 표시용, 빌드 시 결정)
  env: { NEXT_PUBLIC_AUTH_ON: process.env.APP_PASSWORD ? "1" : "" },
};
