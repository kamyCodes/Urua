// Generates the PWA icons from the same mark as app/icon.svg.
// Run with: npm run icons
import { mkdir } from 'node:fs/promises'
import path from 'node:path'
import sharp from 'sharp'

const outDir = path.join(process.cwd(), 'public', 'icons')
await mkdir(outDir, { recursive: true })

function iconSvg({ rounded, inset = 0 }) {
  const scale = (512 - inset * 2) / 512
  const bg = rounded
    ? '<rect width="512" height="512" rx="112" fill="#191713"/>'
    : '<rect width="512" height="512" fill="#191713"/>'
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 512 512" width="512" height="512">
    ${bg}
    <g transform="translate(${inset} ${inset}) scale(${scale})">
      <path d="M140 174v84c0 55 40 92 96 92s96-37 96-92v-84" fill="none" stroke="#C8F36B" stroke-width="52" stroke-linecap="round"/>
      <circle cx="374" cy="158" r="26" fill="#C8F36B"/>
    </g>
  </svg>`
}

const jobs = [
  { file: 'icon-192.png', size: 192, svg: iconSvg({ rounded: true }) },
  { file: 'icon-512.png', size: 512, svg: iconSvg({ rounded: true }) },
  // Maskable icons need a full-bleed background and the mark inside the safe zone.
  { file: 'maskable-512.png', size: 512, svg: iconSvg({ rounded: false, inset: 64 }) },
  { file: 'apple-touch-icon.png', size: 180, svg: iconSvg({ rounded: false, inset: 44 }) },
]

for (const job of jobs) {
  await sharp(Buffer.from(job.svg)).resize(job.size, job.size).png().toFile(path.join(outDir, job.file))
  console.log(`wrote public/icons/${job.file}`)
}
