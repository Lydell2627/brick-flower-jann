import type { NextConfig } from 'next'
import { networkInterfaces } from 'node:os'

/** This computer's own addresses, so a phone on the same Wi-Fi can use `npm run dev`. */
const lanAddresses = Object.values(networkInterfaces())
  .flatMap((addresses) => addresses ?? [])
  .filter(({ family, internal }) => family === 'IPv4' && !internal)
  .map(({ address }) => address)

const nextConfig: NextConfig = {
  allowedDevOrigins: lanAddresses,
  // CLAUDE.md already covers this project; don't generate an AGENTS.md as well.
  agentRules: false,
  experimental: { agentUpgrade: false },
  // The badge would sit on top of the block tray.
  devIndicators: false,
}

export default nextConfig
