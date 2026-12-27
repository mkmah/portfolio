import { visit } from 'unist-util-visit'
import path from 'node:path'
import { existsSync } from 'node:fs'
import sharp from 'sharp'

function packColor11bit(c) {
  const r = Math.round((c.r / 0xff) * 0b1111)
  const g = Math.round((c.g / 0xff) * 0b1111)
  const b = Math.round((c.b / 0xff) * 0b111)
  return (r << 7) | (g << 3) | b
}

function packColor10bit(c) {
  const r = Math.round((c.r / 0xff) * 0b111)
  const g = Math.round((c.g / 0xff) * 0b1111)
  const b = Math.round((c.b / 0xff) * 0b111)
  return (r << 7) | (g << 3) | b
}

async function extractColors(imagePath) {
  try {
    const { data, info } = await sharp(imagePath)
      .resize(3, 3, {
        fit: 'fill',
        kernel: 'lanczos3',
      })
      .raw()
      .toBuffer({ resolveWithObject: true })

    const pixels = []

    for (let a = 0; a < data.length; a += info.channels) {
      pixels.push({
        r: data[a],
        g: data[a + 1],
        b: data[a + 2],
      })
    }

    const [c0, c1, c2] = [pixels[0], pixels[4], pixels[8]]

    return [c0, c1, c2]
  } catch (error) {
    console.warn(`Could not read the colours of: ${imagePath}`, error.message)
    return null
  }
}

function packColorsToHex(colors) {
  const [c0, c1, c2] = colors

  const pc0 = packColor11bit(c0)
  const pc1 = packColor11bit(c1)
  const pc2 = packColor10bit(c2)

  const combined = (BigInt(pc0) << 21n) | (BigInt(pc1) << 10n) | BigInt(pc2)

  const hex = '#' + combined.toString(16).padStart(8, '0')
  return hex
}

async function analyzeImageForLQIP(imagePath) {
  try {
    const metadata = await sharp(imagePath).metadata()
    const { width, height } = metadata

    const stats = await sharp(imagePath).stats()
    if (!stats.isOpaque) {
      return null
    }

    const colors = await extractColors(imagePath)
    if (!colors) {
      return null
    }

    const lqipHex = packColorsToHex(colors)

    return {
      width,
      height,
      lqipHex,
      colors,
    }
  } catch (error) {
    console.warn(`Could not make a placeholder for: ${imagePath}`, error.message)
    return null
  }
}

function resolveImagePath(imageUrl, filePath) {
  if (path.isAbsolute(imageUrl)) {
    return imageUrl
  }

  if (imageUrl.startsWith('~/')) {
    const contentDir = path.dirname(filePath)
    const srcDir = path.dirname(path.dirname(contentDir))
    return path.resolve(srcDir, imageUrl.slice(2))
  }

  const fileDir = path.dirname(filePath || '')
  return path.resolve(fileDir, imageUrl)
}

async function processImageNode(node, filePath) {
  const imagePath = resolveImagePath(node.url, filePath)

  if (!existsSync(imagePath)) {
    return
  }

  const lqipData = await analyzeImageForLQIP(imagePath)
  if (!lqipData) {
    return
  }

  node.data = node.data || {}
  node.data.hProperties = node.data.hProperties || {}

  if (lqipData.width && lqipData.height) {
    node.data.hProperties.width = lqipData.width
    node.data.hProperties.height = lqipData.height
  }

  const style = node.data.hProperties.style || ''
  const lqipStyle = `--lqip:${lqipData.lqipHex}`

  node.data.hProperties.style = style ? `${style};${lqipStyle}` : lqipStyle
}

function remarkLQIP() {
  return async (tree, file) => {
    const imagesToProcess = []

    visit(tree, 'image', (node) => {
      if (node.url && !node.url.match('^([a-z]+:)?//')) {
        imagesToProcess.push(node)
      }
    })

    await Promise.all(
      imagesToProcess.map(async (node) => {
        try {
          await processImageNode(node, file.path)
        } catch (error) {
          console.warn(`Could not make a placeholder for: ${node.url}`, error.message)
        }
      })
    )
  }
}

export default remarkLQIP

export async function placeholderOf(image) {
  const result = await analyzeImageForLQIP(image.fsPath)
  return result ? result.lqipHex : null
}
