import { fileURLToPath } from "node:url";
export default {
  poweredByHeader: false,
  webpack(config) {
    config.module.rules.push({
      test: /voice-agents-sdk[\\/].*socket-manager\.js$/,
      use: fileURLToPath(
        new URL("./build-tools/voice-privacy.cjs", import.meta.url),
      ),
    });
    return config;
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: [
          {
            key: "Permissions-Policy",
            value: "microphone=(self),camera=(),geolocation=()",
          },
          { key: "Referrer-Policy", value: "no-referrer" },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "X-Frame-Options", value: "DENY" },
        ],
      },
    ];
  },
};
